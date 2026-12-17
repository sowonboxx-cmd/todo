-- Cache des rendez-vous pour le widget Claude de l'iPhone (lu par le connecteur Supabase).
-- Toutes les 15 min, pg_cron appelle la fonction « widget » (clé lue dans widget_keys, jamais écrite ici)
-- et garde sa dernière réponse dans widget_agenda.
create table if not exists public.widget_agenda (
  id int primary key default 1 check (id = 1),
  body jsonb,
  at timestamptz,
  req bigint
);
alter table public.widget_agenda enable row level security;
insert into public.widget_agenda (id) values (1) on conflict do nothing;

create or replace function public.widget_agenda_refresh() returns void
language plpgsql security definer set search_path = public, net as $$
declare r record; k text; rid bigint;
begin
  select req into rid from widget_agenda where id = 1;
  if rid is not null then
    select status_code, content into r from net._http_response where id = rid;
    if found and r.status_code = 200 then
      update widget_agenda set body = r.content::jsonb, at = now() where id = 1;
    end if;
  end if;
  select key into k from widget_keys limit 1;
  if k is null then return; end if;
  rid := net.http_get(url := 'https://pjjpsvohzeueoivtbenp.supabase.co/functions/v1/widget?key=' || k, timeout_milliseconds := 15000);
  update widget_agenda set req = rid where id = 1;
end $$;
revoke all on function public.widget_agenda_refresh() from public, anon, authenticated;

select cron.schedule('widget-agenda', '*/15 * * * *', 'select public.widget_agenda_refresh()');
