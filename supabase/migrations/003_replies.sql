-- Reply links: one more kind of small record. Nothing else changes.
alter table items drop constraint items_kind_check;
alter table items add constraint items_kind_check check (kind in ('source', 'evidence', 'candidate', 'job', 'event',
  'memory', 'proposal', 'artifact', 'translation', 'preference', 'feedback', 'reply'));
