-- Room state and private invitations use the existing board-scoped, versioned store.
alter table items drop constraint items_kind_check;
alter table items add constraint items_kind_check check (kind in ('source', 'evidence', 'candidate', 'job', 'event',
  'memory', 'proposal', 'artifact', 'translation', 'preference', 'feedback', 'reply', 'room', 'seat', 'room_join'));

-- commit_changes holds the session lock. Count the contact in the same transaction as joining.
create function count_room_join() returns trigger language plpgsql set search_path = public as $$
declare day date;
begin
  select today into day from sessions where id = new.session_id;
  update tasks t set calls = calls + 1, last_call = day
   where t.session_id = new.session_id and t.id = new.task_id and t.status = 'open'
     and t.calls < 3 and t.last_call is distinct from day
     and exists (select 1 from contacts c where c.id = t.contact_id and c.session_id = t.session_id and not c.do_not_call)
     and not exists (select 1 from tasks other where other.session_id = t.session_id
       and other.contact_id = t.contact_id and other.last_call = day);
  if not found then raise exception 'stale' using errcode = 'KP001'; end if;
  return new;
end $$;
create trigger room_join_contact after insert on items for each row
  when (new.kind = 'room_join') execute function count_room_join();
