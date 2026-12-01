-- Attendance analytics for the principal. Only the backend (service_role) can reach these.

create table public.no_class_days (
  id uuid primary key default gen_random_uuid(),
  school_year_id uuid not null references public.school_years (id),
  day date not null,
  reason text not null check (length(trim(reason)) between 1 and 120),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (school_year_id, day)
);
create index no_class_days_created_by_idx on public.no_class_days (created_by);
create trigger no_class_days_closed_year before insert or update or delete on public.no_class_days
  for each row execute function public.block_closed_year();

-- The date a student transfers or drops. They are not counted from this date on.
alter table public.enrollments add column left_on date;
create function public.set_left_on() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status in ('transferred', 'dropped') and old.status not in ('transferred', 'dropped') then
    new.left_on := (now() at time zone 'Asia/Manila')::date;
  end if;
  return new;
end $$;
create trigger enrollments_left_on before update on public.enrollments
  for each row execute function public.set_left_on();

-- School days: Monday to Friday within the year, from the first gate scan to today, except no-class days.
create function public.attendance_school_days(p_year uuid, p_from date, p_to date, p_now timestamptz)
returns setof date language sql stable set search_path = '' as $$
  select g::date
  from public.school_years y
  cross join (select min(s.scan_date) as first_scan from public.attendance_scans s where s.school_year_id = p_year) f
  cross join lateral generate_series(
    greatest(p_from, f.first_scan, y.starts_on)::timestamp,
    least(p_to, (p_now at time zone 'Asia/Manila')::date, y.ends_on)::timestamp,
    interval '1 day') g
  where y.id = p_year
    and f.first_scan is not null
    and extract(isodow from g) < 6
    and not exists (select 1 from public.no_class_days n where n.school_year_id = p_year and n.day = g::date)
$$;

-- One row per student and school day. Time in closes at 11:30 AM and 2:30 PM.
-- Late: first time in after 7:45 AM, or after 1:15 PM in the afternoon.
create function public.attendance_rows(p_year uuid, p_from date, p_to date, p_now timestamptz)
returns table (day date, student_id uuid, section_id uuid, am boolean, pm boolean, late boolean, state text)
language sql stable set search_path = '' as $$
  with clock as (
    select l::date as today, extract(hour from l) * 60 + extract(minute from l) as minute
    from (select p_now at time zone 'Asia/Manila' as l) x
  ),
  ins as (
    select s.student_id, s.scan_date,
           bool_or(s.period = 'morning') as am,
           bool_or(s.period = 'afternoon') as pm,
           min(m.minute) filter (where s.period = 'morning') as first_am,
           min(m.minute) filter (where s.period = 'afternoon') as first_pm
    from public.attendance_scans s
    cross join lateral (
      select extract(hour from l) * 60 + extract(minute from l) as minute
      from (select s.scanned_at at time zone 'Asia/Manila' as l) x
    ) m
    where s.school_year_id = p_year and s.kind = 'in' and s.scan_date between p_from and p_to
    group by s.student_id, s.scan_date
  ),
  joined as (
    select d as day, e.student_id, e.section_id,
           coalesce(i.am, false) as am, coalesce(i.pm, false) as pm,
           coalesce(i.first_am > 465, false) or coalesce(i.first_pm > 795, false) as late,
           d < c.today or c.minute > 690 as am_closed,
           d < c.today or c.minute > 870 as pm_closed
    from public.attendance_school_days(p_year, p_from, p_to, p_now) d
    cross join clock c
    join public.enrollments e
      on e.school_year_id = p_year and e.section_id is not null and e.enrolled_at is not null
     and (e.enrolled_at at time zone 'Asia/Manila')::date <= d
     and (e.left_on is null or d < e.left_on)
    left join ins i on i.student_id = e.student_id and i.scan_date = d
  )
  select j.day, j.student_id, j.section_id, j.am, j.pm, j.late,
         case
           when j.am and (j.pm or not j.pm_closed) then 'present'
           when j.am or j.pm then 'half'
           when j.pm_closed then 'absent'
           when j.am_closed then 'half'
           else 'pending'
         end
  from joined j
$$;

-- p_chart_days: show that many school days up to p_to in the chart; null shows every day in the period.
create function public.attendance_report(p_year uuid, p_from date, p_to date, p_chart_days int, p_now timestamptz)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_chart_from date := p_from;
  v_days jsonb;
  v_sections jsonb;
begin
  if p_chart_days is not null then
    select coalesce(least(min(x.d), p_from), p_from) into v_chart_from
    from (select d from public.attendance_school_days(p_year, date '1900-01-01', p_to, p_now) d order by d desc limit p_chart_days) x;
  end if;

  with r as materialized (select * from public.attendance_rows(p_year, v_chart_from, p_to, p_now)),
  per_day as (
    select d as day, count(r.student_id) as enrolled,
           count(*) filter (where r.state = 'present') as present, count(*) filter (where r.state = 'half') as half,
           count(*) filter (where r.state = 'absent') as absent, count(*) filter (where r.state = 'pending') as pending,
           count(*) filter (where r.late) as late
    from public.attendance_school_days(p_year, v_chart_from, p_to, p_now) d
    left join r on r.day = d group by d
  ),
  per_section as (
    select sc.id, sc.grade_level, sc.name, p.first_name || ' ' || p.last_name as adviser_name, count(r.student_id) as enrolled,
           count(*) filter (where r.state = 'present') as present, count(*) filter (where r.state = 'half') as half,
           count(*) filter (where r.state = 'absent') as absent, count(*) filter (where r.state = 'pending') as pending,
           count(*) filter (where r.late) as late
    from public.sections sc
    left join public.profiles p on p.id = sc.adviser_id
    left join r on r.section_id = sc.id and r.day >= p_from
    where sc.school_year_id = p_year
    group by sc.id, p.id
  )
  select (select jsonb_agg(to_jsonb(d) order by d.day) from per_day d),
         (select jsonb_agg(to_jsonb(s) order by s.grade_level, s.name) from per_section s)
  into v_days, v_sections;

  return jsonb_build_object(
    'days', coalesce(v_days, '[]'::jsonb),
    'sections', coalesce(v_sections, '[]'::jsonb),
    'first_scan', (select min(scan_date) from public.attendance_scans where school_year_id = p_year));
end $$;

-- Absent and half-day students of one section on one day. No LRN, address or guardian details.
create function public.attendance_names(p_year uuid, p_section uuid, p_day date, p_now timestamptz)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', st.id, 'last_name', st.last_name, 'first_name', st.first_name, 'middle_name', st.middle_name, 'suffix', st.suffix,
           'missed', case when r.state = 'absent' then 'day' when r.pm or not r.am then 'morning' else 'afternoon' end)
           order by st.last_name, st.first_name), '[]'::jsonb)
  from public.attendance_rows(p_year, p_day, p_day, p_now) r
  join public.students st on st.id = r.student_id
  where r.section_id = p_section and r.state in ('half', 'absent')
$$;

alter table public.no_class_days enable row level security;
revoke all on public.no_class_days from anon, authenticated, service_role;
grant select, insert, delete on public.no_class_days to service_role;
revoke all on function public.set_left_on() from public, anon, authenticated;
revoke all on function public.attendance_school_days(uuid, date, date, timestamptz) from public, anon, authenticated;
revoke all on function public.attendance_rows(uuid, date, date, timestamptz) from public, anon, authenticated;
revoke all on function public.attendance_report(uuid, date, date, int, timestamptz) from public, anon, authenticated;
revoke all on function public.attendance_names(uuid, uuid, date, timestamptz) from public, anon, authenticated;
grant execute on function public.attendance_school_days(uuid, date, date, timestamptz) to service_role;
grant execute on function public.attendance_rows(uuid, date, date, timestamptz) to service_role;
grant execute on function public.attendance_report(uuid, date, date, int, timestamptz) to service_role;
grant execute on function public.attendance_names(uuid, uuid, date, timestamptz) to service_role;
