-- Pages de type « pack » (ex. Valise) : checklist à part, hors Today / Demain / widget
alter table pages drop constraint if exists pages_page_type_check;
alter table pages add constraint pages_page_type_check check (page_type = any (array['tasks','doc','pack']));
