-- Running errands : une tâche « mission » qui rassemble des articles de Courses et d'autres tâches
-- errands = { "on": true, "items": [ { "k": "p", "id": "<cuisine_products.id>", "n": "nom", "c": "catégorie", "done": false }, { "k": "t", "id": "<todos.id>" } ] }
alter table todos add column if not exists errands jsonb;
