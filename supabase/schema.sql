-- Kal Pakka database. Load it into an EMPTY project:
--   npm run db:load

create table sessions (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'story' check (kind in ('story', 'game')),
  today date not null,
  created_at timestamptz not null default now()
);

create table contacts (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  name text not null,
  closed_weekday int check (closed_weekday between 0 and 6),
  do_not_call boolean not null default false
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  title text not null,
  owner text not null check (owner in ('contact', 'you')),
  contact_id uuid references contacts(id),
  status text not null default 'open' check (status in ('open', 'done', 'stopped')),
  due date,
  calls int not null default 0 check (calls between 0 and 3),
  last_call date,
  nudge_ok boolean not null default false,
  blocked_by uuid references tasks(id),
  question text,
  answer text,
  created_at timestamptz not null default now(),
  check (blocked_by is null or blocked_by <> id)
);

create table promises (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references tasks(id) on delete cascade,
  words text not null,
  said_on date not null,
  due date,
  kept boolean,
  clip_start real,
  clip_end real,
  created_at timestamptz not null default now()
);

create table calls (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  task_id uuid not null references tasks(id) on delete cascade,
  mode text not null check (mode in ('voice', 'text')),
  type text not null check (type in ('first', 'reminder', 'follow_up')),
  ip_hash text,
  url_issued boolean not null default false, -- one signed URL per call
  minutes int not null default 0,            -- rounded up, for the daily cap
  interaction_id text,
  turns jsonb not null default '[]',
  understanding jsonb,                       -- { understanding, outcome, proposal }
  created_at timestamptz not null default now(),
  ended_at timestamptz
);

create table bahana (
  id uuid primary key default gen_random_uuid(),
  words text not null,
  label text,
  consent boolean not null check (consent),
  created_at timestamptz not null default now()
);

-- No policies on purpose: only the server's service key can read or write.
alter table sessions enable row level security;
alter table contacts enable row level security;
alter table tasks enable row level security;
alter table promises enable row level security;
alter table calls enable row level security;
alter table bahana enable row level security;

create index on contacts (session_id);
create index on tasks (session_id);
create index on promises (task_id);
create index on calls (created_at);

-- The project doesn't expose new tables by default, so let our server in.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
revoke all on all tables in schema public from anon, authenticated;
