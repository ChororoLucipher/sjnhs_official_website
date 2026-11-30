-- SJNHS system: accounts, school years, sections, students, enrollments.
-- Only the backend (service_role) can reach these tables. anon and authenticated get nothing.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete restrict,
  first_name text not null check (length(trim(first_name)) between 1 and 80),
  last_name text not null check (length(trim(last_name)) between 1 and 80),
  email text not null unique check (email = lower(email)),
  role text not null check (role in ('principal', 'registrar', 'adviser')),
  is_active boolean not null default true,
  must_change_password boolean not null default true,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);
create unique index profiles_one_principal on public.profiles (role) where role = 'principal' and is_active;
create index profiles_created_by_idx on public.profiles (created_by);

-- Login sessions. Only a hash of the cookie value is kept.
create table public.sessions (
  token_hash text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index sessions_user_id_idx on public.sessions (user_id);

create table public.school_years (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (name ~ '^[0-9]{4}-[0-9]{4}$'),
  starts_on date not null,
  ends_on date not null,
  status text not null default 'draft' check (status in ('draft', 'active', 'closed')),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  check (ends_on > starts_on)
);
create unique index school_years_one_active on public.school_years (status) where status = 'active';
create index school_years_created_by_idx on public.school_years (created_by);

create table public.sections (
  id uuid primary key default gen_random_uuid(),
  school_year_id uuid not null references public.school_years (id),
  grade_level smallint not null check (grade_level between 7 and 12),
  name text not null check (length(trim(name)) between 1 and 60),
  strand text,
  adviser_id uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  check ((grade_level >= 11) = (strand is not null and length(trim(strand)) > 0)),
  unique (id, school_year_id, grade_level)
);
create unique index sections_name_per_grade on public.sections (school_year_id, grade_level, lower(name));
create unique index sections_one_per_adviser on public.sections (school_year_id, adviser_id) where adviser_id is not null;
create index sections_adviser_idx on public.sections (adviser_id);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  lrn text not null unique check (lrn ~ '^[0-9]{12}$'),
  last_name text not null check (length(trim(last_name)) between 1 and 80),
  first_name text not null check (length(trim(first_name)) between 1 and 80),
  middle_name text,
  suffix text,
  sex text not null check (sex in ('Male', 'Female')),
  birthdate date not null,
  house_street text,
  barangay text not null,
  municipality text not null,
  province text not null,
  guardian_name text not null,
  guardian_contact text not null check (guardian_contact ~ '^09[0-9]{9}$'),
  photo_public_id text,
  qr_token uuid not null unique default gen_random_uuid(),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index students_name_idx on public.students (last_name, first_name);
create index students_created_by_idx on public.students (created_by);

create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students (id),
  school_year_id uuid not null references public.school_years (id),
  grade_level smallint not null check (grade_level between 7 and 12),
  section_id uuid,
  status text not null default 'registered' check (status in ('registered', 'enrolled', 'transferred', 'dropped')),
  registered_by uuid references public.profiles (id),
  enrolled_by uuid references public.profiles (id),
  enrolled_at timestamptz,
  created_at timestamptz not null default now(),
  unique (student_id, school_year_id),
  check (status <> 'enrolled' or section_id is not null),
  check (status <> 'registered' or section_id is null),
  -- The section must belong to the same school year and grade level.
  foreign key (section_id, school_year_id, grade_level) references public.sections (id, school_year_id, grade_level)
);
create index enrollments_year_idx on public.enrollments (school_year_id, grade_level, status);
create index enrollments_section_idx on public.enrollments (section_id, school_year_id, grade_level);
create index enrollments_registered_by_idx on public.enrollments (registered_by);
create index enrollments_enrolled_by_idx on public.enrollments (enrolled_by);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id),
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_logs_actor_idx on public.audit_logs (actor_id);

-- A closed school year is read-only.
create function public.block_closed_year() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_year uuid := case when tg_op = 'DELETE' then old.school_year_id else new.school_year_id end;
begin
  if exists (select 1 from public.school_years y where y.id = v_year and y.status = 'closed') then
    raise exception 'YEAR_CLOSED' using errcode = 'P0001';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger sections_closed_year before insert or update or delete on public.sections
  for each row execute function public.block_closed_year();
create trigger enrollments_closed_year before insert or update or delete on public.enrollments
  for each row execute function public.block_closed_year();

-- Closes the current year and activates another (also used to reopen a closed one).
create function public.activate_school_year(p_year uuid, p_actor uuid) returns void
language plpgsql set search_path = '' as $$
begin
  perform 1 from public.school_years where id = p_year for update;
  if not found then raise exception 'NOT_FOUND' using errcode = 'P0001'; end if;
  update public.school_years set status = 'closed' where status = 'active' and id <> p_year;
  update public.school_years set status = 'active' where id = p_year;
  insert into public.audit_logs (actor_id, action, entity, entity_id)
  values (p_actor, 'activate', 'school_year', p_year::text);
end $$;

-- Registers an existing student for a year; p_section enrolls in the same step.
create function public.register_student(p_student uuid, p_year uuid, p_grade int, p_section uuid, p_actor uuid)
returns void language plpgsql set search_path = '' as $$
begin
  insert into public.enrollments (student_id, school_year_id, grade_level, section_id, status, registered_by, enrolled_by, enrolled_at)
  values (p_student, p_year, p_grade, p_section,
          case when p_section is null then 'registered' else 'enrolled' end, p_actor,
          case when p_section is null then null else p_actor end,
          case when p_section is null then null else now() end);
  insert into public.audit_logs (actor_id, action, entity, entity_id, details)
  values (p_actor, case when p_section is null then 'register' else 'register_and_enroll' end, 'student', p_student::text,
          jsonb_build_object('school_year_id', p_year, 'grade_level', p_grade, 'section_id', p_section));
end $$;

create function public.add_student(p_student jsonb, p_year uuid, p_grade int, p_section uuid, p_actor uuid)
returns uuid language plpgsql set search_path = '' as $$
declare v_id uuid;
begin
  insert into public.students (lrn, last_name, first_name, middle_name, suffix, sex, birthdate, house_street,
                               barangay, municipality, province, guardian_name, guardian_contact, created_by)
  values (p_student->>'lrn', p_student->>'last_name', p_student->>'first_name', p_student->>'middle_name',
          p_student->>'suffix', p_student->>'sex', (p_student->>'birthdate')::date, p_student->>'house_street',
          p_student->>'barangay', p_student->>'municipality', p_student->>'province',
          p_student->>'guardian_name', p_student->>'guardian_contact', p_actor)
  returning id into v_id;
  insert into public.audit_logs (actor_id, action, entity, entity_id) values (p_actor, 'create', 'student', v_id::text);
  perform public.register_student(v_id, p_year, p_grade, p_section, p_actor);
  return v_id;
end $$;

-- All rows are saved, or none.
create function public.import_students(p_rows jsonb, p_year uuid, p_actor uuid)
returns int language plpgsql set search_path = '' as $$
declare r jsonb; n int := 0;
begin
  for r in select value from jsonb_array_elements(p_rows) loop
    perform public.add_student(r, p_year, (r->>'grade_level')::int, null, p_actor);
    n := n + 1;
  end loop;
  return n;
end $$;

-- Moves waiting students of the section's grade into the section. Returns how many were enrolled.
create function public.enroll_students(p_students uuid[], p_section uuid, p_actor uuid)
returns int language plpgsql set search_path = '' as $$
declare s public.sections; n int;
begin
  select * into s from public.sections where id = p_section;
  if not found then raise exception 'NOT_FOUND' using errcode = 'P0001'; end if;
  update public.enrollments e
     set section_id = s.id, status = 'enrolled', enrolled_by = p_actor, enrolled_at = now()
   where e.student_id = any (p_students) and e.school_year_id = s.school_year_id
     and e.grade_level = s.grade_level and e.status = 'registered';
  get diagnostics n = row_count;
  if n <> cardinality(p_students) then raise exception 'NOT_WAITING' using errcode = 'P0001'; end if;
  insert into public.audit_logs (actor_id, action, entity, entity_id, details)
  values (p_actor, 'enroll', 'section', s.id::text, jsonb_build_object('student_ids', to_jsonb(p_students)));
  return n;
end $$;

-- Student list for one school year, with search, filters and paging.
create function public.search_students(p_year uuid, p_q text, p_grade int, p_section uuid, p_status text, p_limit int, p_offset int)
returns jsonb language sql stable set search_path = '' as $$
  with found as (
    select st.id, st.lrn, st.last_name, st.first_name, st.middle_name, st.suffix, st.photo_public_id is not null as has_photo,
           e.grade_level, e.status, e.section_id, sc.name as section_name,
           case when p.role = 'registrar' then 'Registrar' else p.first_name || ' ' || p.last_name end as added_by
      from public.enrollments e
      join public.students st on st.id = e.student_id
      left join public.sections sc on sc.id = e.section_id
      left join public.profiles p on p.id = st.created_by
     where e.school_year_id = p_year
       and (p_grade is null or e.grade_level = p_grade)
       and (p_section is null or e.section_id = p_section)
       and (p_status is null or e.status = p_status)
       and (coalesce(p_q, '') = '' or position(p_q in st.lrn) > 0
            or position(lower(p_q) in lower(st.last_name || ', ' || st.first_name || ' ' || st.last_name)) > 0)
  )
  select jsonb_build_object(
    'total', (select count(*) from found),
    'rows', coalesce((select jsonb_agg(to_jsonb(x)) from (
      select * from found order by last_name, first_name, lrn limit p_limit offset p_offset) x), '[]'::jsonb));
$$;

create function public.list_sections(p_year uuid)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) from (
    select s.id, s.school_year_id, s.grade_level, s.name, s.strand, s.adviser_id,
           p.first_name || ' ' || p.last_name as adviser_name,
           (select count(*) from public.enrollments e where e.section_id = s.id and e.status = 'enrolled') as students
      from public.sections s left join public.profiles p on p.id = s.adviser_id
     where s.school_year_id = p_year order by s.grade_level, s.name) x;
$$;

create function public.year_counts(p_year uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'sections', (select count(*) from public.sections where school_year_id = p_year),
    'by_grade', (select jsonb_agg(jsonb_build_object(
        'grade_level', g,
        'registered', (select count(*) from public.enrollments where school_year_id = p_year and grade_level = g and status in ('registered', 'enrolled')),
        'enrolled', (select count(*) from public.enrollments where school_year_id = p_year and grade_level = g and status = 'enrolled')) order by g)
      from generate_series(7, 12) g));
$$;

-- Lock everything to the backend only.
alter table public.profiles enable row level security;
alter table public.sessions enable row level security;
alter table public.school_years enable row level security;
alter table public.sections enable row level security;
alter table public.students enable row level security;
alter table public.enrollments enable row level security;
alter table public.audit_logs enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete on public.profiles, public.sessions, public.school_years, public.sections,
  public.students, public.enrollments to service_role;
grant select, insert on public.audit_logs to service_role;
grant execute on all functions in schema public to service_role;
