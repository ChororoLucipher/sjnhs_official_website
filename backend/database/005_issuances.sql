-- Memorandums and orders posted by the principal. The PDF itself stays in Google Drive.
-- Only the backend (service_role) can reach this table. The backend shows the list publicly.
create table public.issuances (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('memorandum', 'order')),
  year smallint not null check (year between 2000 and 2200),
  number int not null check (number between 1 and 9999),
  title text not null check (length(trim(title)) between 1 and 200),
  link text not null check (link ~ '^https://drive\.google\.com/file/d/[A-Za-z0-9_-]+/view(\?resourcekey=[A-Za-z0-9_-]+)?$'),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint issuances_number_once unique (type, year, number)
);
create index issuances_created_by_idx on public.issuances (created_by);

alter table public.issuances enable row level security;
revoke all on public.issuances from anon, authenticated, service_role;
grant select, insert, update, delete on public.issuances to service_role;
