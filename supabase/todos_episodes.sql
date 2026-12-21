-- Suivi des épisodes d'une série sur une tâche : cocher la tâche passe à l'épisode suivant
-- episodes = { "show": "Dexter: Resurrection", "i": 8, "list": [ { "c": "S02E01", "d": "2026-10-30", "n": "Titre" }, ... ] }
alter table todos add column if not exists episodes jsonb;
