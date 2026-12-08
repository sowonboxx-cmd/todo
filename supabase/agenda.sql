-- Agenda : calendriers externes (adresses iCal privées) et anniversaires, affichés dans la to-do.
-- Schéma seulement : les adresses elles-mêmes sont ajoutées dans la base, jamais dans ce dépôt.
create table if not exists public.agenda_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null,
  color text,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.agenda_sources enable row level security;
drop policy if exists "authenticated full access" on public.agenda_sources;
create policy "authenticated full access" on public.agenda_sources for all to authenticated using (true) with check (true);

create table if not exists public.birthdays (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  month int not null check (month between 1 and 12),
  day int not null check (day between 1 and 31),
  year int,
  source text,
  created_at timestamptz not null default now(),
  unique (name, month, day)
);
alter table public.birthdays enable row level security;
drop policy if exists "authenticated full access" on public.birthdays;
create policy "authenticated full access" on public.birthdays for all to authenticated using (true) with check (true);
