-- Sign-in: an account keeps one board and one pet, and can have a Telegram chat. It only adds things.
-- Run `npm run db:migrate`, then set ACCOUNTS=1. Keep ACCOUNTS=1 from then on: without it, saved boards
-- are cleared like any other board, two days after they were made.

-- A kept board isn't deleted with the old ones.
alter table sessions add column keep boolean not null default false;

create table accounts (
  id uuid primary key default gen_random_uuid(),
  sign_in_id text not null unique,            -- Supabase Auth's id for the Google account
  name text not null default '' check (length(name) <= 80),
  session_id uuid references sessions(id) on delete set null, -- the saved board
  pet jsonb,                                  -- Pakku: its looks and reminders
  telegram_chat text unique,                  -- the chat that may read and change this board
  link_code text unique,                      -- one use, to connect a Telegram chat
  link_expires timestamptz,
  bot jsonb not null default '{}',            -- what the bot is waiting for, and what it already sent
  created_at timestamptz not null default now()
);

-- No policies on purpose: only the server's service key can read or write.
alter table accounts enable row level security;
grant select, insert, update, delete on accounts to service_role;
revoke all on accounts from anon, authenticated;
