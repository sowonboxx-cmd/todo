-- Durée d'une tâche : heure de fin (l'heure de début reste due_time)
alter table public.todos add column if not exists due_end_time time;
