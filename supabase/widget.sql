-- Clés d'accès du widget iPhone (Scriptable) : lecture seule via la fonction « widget ».
-- RLS activé sans règle : seule la fonction (clé service) peut lire cette table.
create table if not exists widget_keys (
  key text primary key,
  label text,
  created_at timestamptz not null default now()
);
alter table widget_keys enable row level security;
