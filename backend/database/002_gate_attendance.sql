-- Gate attendance: guard accounts and one record per accepted scan.
-- Only the backend (service_role) can reach this table.

alter table public.profiles drop constraint profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('principal', 'registrar', 'adviser', 'guard'));

create table public.attendance_scans (
  id bigint generated always as identity primary key,
  student_id uuid not null references public.students (id),
  school_year_id uuid not null references public.school_years (id),
  -- The date and time at the school (Asia/Manila).
  scan_date date not null,
  scanned_at timestamptz not null,
  period text not null check (period in ('morning', 'afternoon')),
  kind text not null check (kind in ('in', 'out')),
  recorded_by uuid references public.profiles (id),
  check (scan_date = (scanned_at at time zone 'Asia/Manila')::date)
);
create index attendance_scans_student_idx on public.attendance_scans (student_id, scan_date, scanned_at);
create index attendance_scans_year_idx on public.attendance_scans (school_year_id, scan_date);
create index attendance_scans_recorded_by_idx on public.attendance_scans (recorded_by);

create trigger attendance_scans_closed_year before insert or update or delete on public.attendance_scans
  for each row execute function public.block_closed_year();

-- Saves one scan. Returns null when the student's last scan changed since it was read (p_last),
-- so two scanners cannot record the same student twice.
create function public.add_scan(p_student uuid, p_year uuid, p_at timestamptz, p_period text, p_kind text, p_last bigint, p_guard uuid)
returns bigint language plpgsql set search_path = '' as $$
declare
  v_date date := (p_at at time zone 'Asia/Manila')::date;
  v_last bigint;
  v_id bigint;
begin
  perform 1 from public.enrollments
  where student_id = p_student and school_year_id = p_year and status = 'enrolled' for update;
  if not found then raise exception 'NOT_FOUND' using errcode = 'P0001'; end if;

  select id into v_last from public.attendance_scans
  where student_id = p_student and scan_date = v_date order by scanned_at desc, id desc limit 1;
  if v_last is distinct from p_last then return null; end if;

  insert into public.attendance_scans (student_id, school_year_id, scan_date, scanned_at, period, kind, recorded_by)
  values (p_student, p_year, v_date, p_at, p_period, p_kind, p_guard)
  returning id into v_id;
  return v_id;
end $$;

alter table public.attendance_scans enable row level security;
revoke all on public.attendance_scans from anon, authenticated, service_role;
grant select, insert on public.attendance_scans to service_role;
revoke all on function public.add_scan(uuid, uuid, timestamptz, text, text, bigint, uuid) from public, anon, authenticated;
grant execute on function public.add_scan(uuid, uuid, timestamptz, text, text, bigint, uuid) to service_role;
