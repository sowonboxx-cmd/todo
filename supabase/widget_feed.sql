-- Données du widget Claude de l'iPhone (Ultimate Dashboard) : lues chaque heure par une tâche programmée
-- via le connecteur Supabase (select public.widget_feed()). Titres coupés à 40 caractères (rendez-vous 25) (au mot) pour tenir dans le widget.
-- Schéma seulement, aucune donnée.
create or replace function public.widget_feed() returns json
language sql stable security definer set search_path = public as $$
with d as (select (now() at time zone 'Europe/Paris')::date t),
k as (select t.id, t.title, left(t.due_time::text, 5) tm, t.priority p, pg.title pg, pr.name pj,
  case when t.repeat_rule in ('Daily', 'Every day') then (select t from d) else t.due_date end dd
  from todos t join pages pg on pg.id = t.page_id left join projects pr on pr.id = pg.project_id
  where not t.is_done and not t.is_archived and t.parent_todo_id is null and coalesce(pg.page_type, '') <> 'doc' and not pg.is_archived
  and t.due_date <= (select t from d) + 1),
sel as ((select * from k where dd >= (select t from d)) union all (select * from (select * from k where dd < (select t from d) order by dd desc limit 40) o))
select json_build_object(
 'at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
 'late', (select count(*) from k where dd < (select t from d)),
 'tasks', (select coalesce(json_agg(json_build_object('id', id, 'n', case when length(title) > 40 then regexp_replace(left(title, 41), '\s+\S*$', '') else title end, 'due', dd, 'tm', coalesce(tm, ''), 'p', coalesce(p, 'none'), 'where', left(concat_ws(' › ', pj, pg), 25)) order by dd desc), '[]') from (select * from sel order by dd desc limit 60) x),
 'bd', (select coalesce(json_agg(json_build_object('n', name, 'm', month, 'd', day, 'y', coalesce(year, 0))), '[]') from birthdays, d where (month, day) in ((extract(month from d.t)::int, extract(day from d.t)::int), (extract(month from d.t + 1)::int, extract(day from d.t + 1)::int))),
 'ev', (select coalesce(json_agg(json_build_object('date', e->>'date', 'all', coalesce((e->>'allDay')::boolean, false), 'start', coalesce(e->>'start', ''), 'end', coalesce(e->>'end', ''), 'title', case when length(e->>'title') > 25 then regexp_replace(left(e->>'title', 26), '\s+\S*$', '') else coalesce(e->>'title', '') end, 'place', case when length(e->>'location') > 40 then regexp_replace(left(e->>'location', 41), '\s+\S*$', '') else coalesce(e->>'location', '') end)), '[]') from widget_agenda w, jsonb_array_elements(coalesce(w.body->'today'->'events', '[]') || coalesce(w.body->'tomorrow'->'events', '[]')) e)
)
$$;
revoke all on function public.widget_feed() from public, anon, authenticated;
