-- Données du widget Claude de l'iPhone (Ultimate Dashboard) : lues chaque heure par une tâche programmée
-- via le connecteur Supabase (select public.widget_feed()). Schéma seulement, aucune donnée.
-- from / dots : un chiffre par jour du 1er du mois à la fin du mois +2 (1 anniversaire, 2 rendez-vous, 4 tâches, additionnés).
-- tasks : les 30 retards les plus récents + les tâches des 14 prochains jours ; ev : rendez-vous des 14 prochains jours ;
-- bd : anniversaires de toute la période. Titres coupés pour tenir sur une ligne (widget_cut : 28 caractères au mot, 15 en japonais).
create or replace function public.widget_cut(t text) returns text language sql immutable as $$
  select case when t is null then ''
    when octet_length(t) > length(t) * 2 then left(t, 15)
    when length(t) > 28 then coalesce(nullif(regexp_replace(left(t, 29), '\s+\S*$', ''), ''), left(t, 28))
    else t end
$$;
create or replace function public.widget_feed() returns json
language sql stable security definer set search_path = public as $$
with d as (select (now() at time zone 'Europe/Paris')::date t),
r as (select date_trunc('month', t)::date f, (date_trunc('month', t) + interval '3 months' - interval '1 day')::date l, t from d),
k as (select t.id, t.title, left(t.due_time::text, 5) tm, t.priority p,
  case when t.repeat_rule in ('Daily', 'Every day') then (select t from d) else t.due_date end dd
  from todos t join pages pg on pg.id = t.page_id
  where not t.is_done and not t.is_archived and t.parent_todo_id is null and coalesce(pg.page_type, '') <> 'doc' and not pg.is_archived
  and t.due_date is not null and t.due_date <= (select l from r)),
sel as ((select * from (select * from k where dd < (select t from d) order by dd desc limit 30) o)
  union all (select * from (select * from k where dd between (select t from d) and (select t from d) + 13 order by dd limit 50) u)),
days as (select g::date dt from r, generate_series(r.f, r.l, interval '1 day') g),
ev as (select (e->>'date')::date dt, e from widget_agenda w, jsonb_array_elements(coalesce(w.body->'range'->'events', '[]')) e),
bdd as (select days.dt, b.name, b.year from days join birthdays b on b.month = extract(month from days.dt) and b.day = extract(day from days.dt))
select json_build_object(
 'at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
 'late', (select count(*) from k where dd < (select t from d)),
 'from', (select f from r),
 'dots', (select string_agg(((case when exists (select 1 from bdd where bdd.dt = days.dt) then 1 else 0 end)
     + (case when exists (select 1 from ev where ev.dt = days.dt) then 2 else 0 end)
     + (case when exists (select 1 from k where k.dd = days.dt) then 4 else 0 end))::text, '' order by days.dt) from days),
 'tasks', (select coalesce(json_agg(json_build_object('id', id, 'n', public.widget_cut(title), 'due', dd, 'tm', coalesce(tm, ''), 'p', coalesce(p, 'none')) order by dd desc), '[]') from sel),
 'bd', (select coalesce(json_agg(json_build_object('n', left(name, 24), 'd', dt, 'a', case when year is null then 0 else extract(year from dt)::int - year end) order by dt), '[]') from bdd),
 'ev', (select coalesce(json_agg(json_build_object('date', dt, 'all', coalesce((e->>'allDay')::boolean, false), 'start', coalesce(e->>'start', ''), 'end', coalesce(e->>'end', ''), 'title', public.widget_cut(e->>'title')) order by dt, e->>'start'), '[]') from ev where dt between (select t from d) and (select t from d) + 13)
)
$$;
revoke all on function public.widget_feed() from public, anon, authenticated;
