-- A time out after 2:30 PM also counts as present in the afternoon.
-- The gate accepts it only from a student who has not scanned out since their last time in.
-- Late still uses time in only.
create or replace function public.attendance_rows(p_year uuid, p_from date, p_to date, p_now timestamptz)
returns table (day date, student_id uuid, section_id uuid, am boolean, pm boolean, late boolean, state text)
language sql stable set search_path = '' as $$
  with clock as (
    select l::date as today, extract(hour from l) * 60 + extract(minute from l) as minute
    from (select p_now at time zone 'Asia/Manila' as l) x
  ),
  ins as (
    select s.student_id, s.scan_date,
           bool_or(s.period = 'morning' and s.kind = 'in') as am,
           bool_or(s.period = 'afternoon' and (s.kind = 'in' or m.minute > 870)) as pm,
           min(m.minute) filter (where s.period = 'morning' and s.kind = 'in') as first_am,
           min(m.minute) filter (where s.period = 'afternoon' and s.kind = 'in') as first_pm
    from public.attendance_scans s
    cross join lateral (
      select extract(hour from l) * 60 + extract(minute from l) as minute
      from (select s.scanned_at at time zone 'Asia/Manila' as l) x
    ) m
    where s.school_year_id = p_year and s.scan_date between p_from and p_to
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
