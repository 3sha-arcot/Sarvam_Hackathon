-- Everything after Phase 4: the inbox, history, memory, jobs, files and usage. It only adds things, so Phase 4 keeps
-- working before and after. Run `npm run db:migrate`, then set DB_EXTRAS=1. To go back, unset DB_EXTRAS.

alter table sessions drop constraint if exists sessions_kind_check;
alter table sessions add constraint sessions_kind_check check (kind in ('story', 'game', 'own'));

-- One table for every small record that belongs to a board. `data` is checked by our server before it's saved.
-- See docs/enhancements/DECISIONS.md for why this isn't eleven tables.
create table items (
  session_id uuid not null references sessions(id) on delete cascade,
  kind text not null check (kind in ('source', 'evidence', 'candidate', 'job', 'event', 'memory', 'proposal',
    'artifact', 'translation', 'preference', 'feedback')),
  id uuid not null,
  key text,                                  -- the same key twice is the same thing twice
  task_id uuid references tasks(id) on delete cascade,
  state text not null default 'ready',
  version int not null default 1,            -- goes up with every change, so an old copy can't overwrite a new one
  data jsonb not null,
  created_at timestamptz not null default clock_timestamp(),
  primary key (session_id, kind, id),        -- nothing can be found by its ID alone
  unique (session_id, kind, key)
);
create index items_by_time on items (session_id, kind, created_at);
create index items_by_task on items (session_id, task_id);

-- Uploads and sound. Small, private, and gone with the board.
create table files (
  session_id uuid not null references sessions(id) on delete cascade,
  id uuid not null,
  mime text not null,
  body text not null check (length(body) <= 14000000), -- base64
  created_at timestamptz not null default now(),
  primary key (session_id, id)
);

-- What was spent. It has no link to sessions, so starting again never resets a limit. It holds no words and no names.
create table usage (
  id uuid primary key,
  session_id uuid not null,
  ip_hash text not null,
  product text not null,
  units numeric not null check (units >= 0),
  paise numeric not null check (paise >= 0),
  prices text not null,                       -- which price list the estimate used
  state text not null default 'reserved' check (state in ('reserved', 'spent', 'unknown', 'released')),
  created_at timestamptz not null default clock_timestamp()
);
create index usage_by_day on usage (created_at, product);

alter table items enable row level security;
alter table files enable row level security;
alter table usage enable row level security;
grant select, insert, update, delete on items, files, usage to service_role;
revoke all on items, files, usage from anon, authenticated;

-- Saves changes to tasks and records together, or not at all. False means something had changed in the meantime.
create function commit_changes(p_session uuid, p_changes jsonb, p_writes jsonb, p_tasks jsonb) returns boolean
language plpgsql set search_path = public as $$
declare c jsonb; s jsonb; n int;
begin
  perform 1 from sessions where id = p_session for update; -- one writer at a time for each board
  if not found then return false; end if;

  for c in select value from jsonb_array_elements(p_tasks) loop
    perform 1 from tasks where id = (c->>'id')::uuid and session_id = p_session and status = c->>'status'
      and due is not distinct from (c->>'due')::date
      and blocked_by is not distinct from (c->>'blockedBy')::uuid
      and answer is not distinct from c->>'answer';
    if not found then return false; end if;
  end loop;

  for c in select value from jsonb_array_elements(p_changes) loop
    case c->>'do'
      when 'add_contact' then
        s := c->'contact';
        insert into contacts (id, session_id, name, do_not_call)
          values ((s->>'id')::uuid, p_session, s->>'name', (s->>'doNotCall')::boolean);
      when 'opt_out' then
        update contacts set do_not_call = true where id = (c->>'contactId')::uuid and session_id = p_session;
      when 'add_task' then
        s := c->'task';
        insert into tasks (id, session_id, title, owner, contact_id, status, due, calls, last_call, nudge_ok,
            blocked_by, question, answer, created_at)
          values ((s->>'id')::uuid, p_session, s->>'title', s->>'owner', (s->>'contactId')::uuid, s->>'status',
            (s->>'due')::date, (s->>'calls')::int, (s->>'lastCall')::date, (s->>'nudgeOk')::boolean,
            (s->>'blockedBy')::uuid, s->>'question', s->>'answer', clock_timestamp());
      when 'set_task' then
        s := c->'set';
        update tasks set
          status = case when s ? 'status' then s->>'status' else status end,
          due = case when s ? 'due' then (s->>'due')::date else due end,
          nudge_ok = case when s ? 'nudgeOk' then (s->>'nudgeOk')::boolean else nudge_ok end,
          blocked_by = case when s ? 'blockedBy' then (s->>'blockedBy')::uuid else blocked_by end,
          answer = case when s ? 'answer' then s->>'answer' else answer end
        where id = (c->>'id')::uuid and session_id = p_session;
      when 'add_promise' then
        s := c->'promise';
        insert into promises (id, task_id, words, said_on, due, kept, created_at)
          select (s->>'id')::uuid, t.id, s->>'words', (s->>'saidOn')::date, (s->>'due')::date,
            (s->>'kept')::boolean, clock_timestamp()
          from tasks t where t.id = (s->>'taskId')::uuid and t.session_id = p_session;
      when 'judge_promise' then
        update promises p set kept = (c->>'kept')::boolean from tasks t
        where p.id = (c->>'id')::uuid and t.id = p.task_id and t.session_id = p_session;
    end case;
  end loop;

  for c in select value from jsonb_array_elements(p_writes) loop
    if c->>'do' = 'add' then
      s := c->'item';
      insert into items (session_id, kind, id, key, task_id, state, data)
        values (p_session, s->>'kind', (s->>'id')::uuid, s->>'key', (s->>'taskId')::uuid,
          coalesce(s->>'state', 'ready'), s->'data')
        on conflict do nothing;
      get diagnostics n = row_count;
      if n = 0 and not coalesce((c->>'ifNew')::boolean, false) then raise exception 'stale' using errcode = 'KP001'; end if;
    elsif c->>'do' = 'set' then
      update items set version = version + 1,
        state = coalesce(c->>'state', state),
        task_id = case when c ? 'taskId' then (c->>'taskId')::uuid else task_id end,
        data = case when c ? 'data' then c->'data' else data end
      where session_id = p_session and kind = c->>'kind' and id = (c->>'id')::uuid and version = (c->>'version')::int;
      get diagnostics n = row_count;
      if n = 0 then raise exception 'stale' using errcode = 'KP001'; end if;
    else
      delete from items where session_id = p_session and kind = c->>'kind' and id = (c->>'id')::uuid;
    end if;
  end loop;
  return true;
exception when sqlstate 'KP001' then return false; -- everything above is undone
end $$;

-- Sets money aside before a paid request. Null means go ahead. Otherwise it names the limit that is full.
create function reserve_usage(p_row jsonb, p_caps jsonb, p_since timestamptz) returns text
language plpgsql set search_path = public as $$
declare v_units numeric := (p_row->>'units')::numeric; v_paise numeric := (p_row->>'paise')::numeric; v record;
begin
  perform pg_advisory_xact_lock(hashtext('kal_pakka_usage')); -- so two requests at once can't both take the last one
  select
    coalesce(sum(units) filter (where product = p_row->>'product' and session_id = (p_row->>'sessionId')::uuid), 0) as mine,
    coalesce(sum(units) filter (where product = p_row->>'product' and ip_hash = p_row->>'ipHash'), 0) as address,
    coalesce(sum(units) filter (where product = p_row->>'product'), 0) as everyone,
    coalesce(sum(paise), 0) as spent
  into v from usage where created_at >= p_since and state <> 'released';
  if v.mine + v_units > (p_caps->>'session')::numeric then return 'session'; end if;
  if v.address + v_units > (p_caps->>'ip')::numeric then return 'ip'; end if;
  if v.everyone + v_units > (p_caps->>'all')::numeric then return 'all'; end if;
  if v.spent + v_paise > (p_caps->>'paise')::numeric then return 'budget'; end if;
  insert into usage (id, session_id, ip_hash, product, units, paise, prices)
    values ((p_row->>'id')::uuid, (p_row->>'sessionId')::uuid, p_row->>'ipHash', p_row->>'product', v_units, v_paise,
      p_row->>'prices');
  return null;
end $$;

-- Deletes a board and everything on it. Voice minutes stay counted, or starting again would give them back.
create function delete_board(p_session uuid) returns void
language sql set search_path = public as $$
  insert into usage (id, session_id, ip_hash, product, units, paise, prices, state, created_at)
    select id, session_id, coalesce(ip_hash, ''), 'voice', minutes, 0, '', 'spent', created_at from calls
    where session_id = p_session and minutes > 0 and (url_issued or created_at > now() - interval '10 minutes')
    on conflict (id) do nothing;
  delete from sessions where id = p_session;
$$;

revoke all on function commit_changes(uuid, jsonb, jsonb, jsonb), reserve_usage(jsonb, jsonb, timestamptz), delete_board(uuid)
  from public, anon, authenticated;
grant execute on function commit_changes(uuid, jsonb, jsonb, jsonb), reserve_usage(jsonb, jsonb, timestamptz), delete_board(uuid)
  to service_role;
