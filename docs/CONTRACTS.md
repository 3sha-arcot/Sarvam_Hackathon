# Contracts between lanes

This is what lets four people build at once. Lane A turns it into code in Phase 0. After that, any change needs a small PR and a message to the team.

- [1. Types](#1-types)
- [2. Functions each lane provides](#2-functions-each-lane-provides)
- [3. API routes](#3-api-routes)
- [4. What each reply does](#4-what-each-reply-does)
- [5. Core code](#5-core-code)
- [6. Database](#6-database)
- [7. Settings](#7-settings)

## 1. Types

Goes in `src/contracts/types.ts`. Dates are always `YYYY-MM-DD` strings in Indian time.

```ts
export type Tense = "past" | "future" | "unclear";
export type Reply = "firm" | "vague" | "blocked" | "done" | "refused" | "opt_out";
export type StuckWith = "contact" | "another_worker" | "supplier" | "customer" | "unclear";
export type Role = "tailor" | "carpenter" | "ac_mechanic";
export type CallType = "first" | "reminder" | "follow_up";

export type Action =
  | "nothing" | "wait" | "wait_for_blocker" | "ask_you_for_input"
  | "ask_you_if_done" | "remind_them" | "call_them" | "hand_back";

export type Outcome =
  | "save_new_date" | "ask_who_is_blocking" | "confirm_with_you"
  | "tell_you" | "try_again_later" | "never_call_again" | "check_with_you";

export interface Task {
  id: string;
  title: string;
  owner: "contact" | "you";
  contactId: string | null;
  contactName: string | null;
  status: "open" | "done" | "stopped";
  due: string | null;        // null means there is no live promise
  calls: number;             // reminders count too
  lastCall: string | null;
  nudgeOk: boolean;          // they agreed to a reminder
  blockedBy: string | null;  // id of another task
  question: string | null;   // for "you" tasks: the one thing they need from you
  answer: string | null;     // what you said, passed into the next call
}

export interface PromiseMade {
  id: string;
  taskId: string;
  words: string;
  saidOn: string;
  due: string | null;
  kept: boolean | null;
}

export interface Turn { who: "agent" | "contact"; text: string }

/** How a day was described. At most one of the first three is set. */
export interface DayMention {
  word: string | null;       // aaj, kal, parso, or a weekday from WEEKDAYS
  inDays: number | null;     // "do din mein" is 2
  dayOfMonth: number | null; // "28 tarikh" is 28
  tense: Tense;
}

/** What lane C returns after reading a conversation. It never contains a date. */
export interface Understanding {
  reply: Reply;
  p: number;                 // Prism's probability for `reply`
  stuckWith: StuckWith;
  stuckP: number;
  day: DayMention;
  reason: string | null;
  blockerTitle: string | null;   // "Wiring"
  blockerContact: string | null; // "Electrician"
  question: string | null;       // when stuck with the customer
  nudgeOk: boolean | null;       // null means it wasn't discussed
  quote: string;                 // their exact words
}

/** Shown to the user for "Is this right?" before anything is saved. */
export interface TaskDraft {
  title: string;
  contactName: string | null;
  words: string;
  saidOn: string;
  day: DayMention;
  due: string | null;        // filled in by resolveDate, never by a model
}

export interface LinkProposal {
  forTaskId: string;
  title: string;
  owner: "contact" | "you";
  contactName: string | null;
  question: string | null;
}

export interface AppState {
  today: string;
  kind: "story" | "game";
  tasks: Task[];
  promises: PromiseMade[];
  plan: Record<string, Action>;      // by task id
  root: Record<string, { kind: "root" | "loop" | "stuck"; id: string }>;
}

export interface CallStart {
  callId: string;
  mode: "voice" | "text";            // "text" when the cap is reached
  type: CallType;
  variables: Record<string, string>; // agent_variables
}

export interface CallResult {
  understanding: Understanding;
  outcome: Outcome;
  proposal: LinkProposal | null;     // needs the user's approval
  state: AppState;
}
```

## 2. Functions each lane provides

Each lane merges a **fake** with the right signature in Phase 0 or early in Phase 1, then replaces it. When `SARVAM_FAKE=1`, every Sarvam call uses the fake, so nobody spends credits by accident.

| Lane | File | Function |
|---|---|---|
| A | `src/core/dates.ts` | `resolveDate(day: DayMention, anchor: string): string \| null` |
| A | `src/core/planner.ts` | `rootBlocker`, `planToday`, `handleReply` |
| A | `src/db/session.ts` | `getSession(req): Promise<{ id: string; today: string; kind: "story" \| "game" }>` |
| A | `src/db/state.ts` | `getState(sessionId): Promise<AppState>` |
| A | `src/db/apply.ts` | `applyReply(sessionId, taskId, u: Understanding): Promise<{ outcome; proposal; state }>` |
| A | `src/db/limits.ts` | `reserveCall(sessionId, taskId, ip): Promise<CallStart>`. Checks the plan, limits and cap, then counts the call |
| B | `src/voice/CallPanel.tsx` | `<CallPanel taskId onResult={(r: CallResult) => void} />`. Covers voice and text |
| C | `src/understand/transcribe.ts` | `transcribe(audio: Blob): Promise<{ text: string; words: { text; start; end }[] }>` |
| C | `src/understand/understand.ts` | `understand(input: { task: string; lastPromise: string \| null; turns: Turn[] }): Promise<Understanding>` |
| C | `src/understand/draft.ts` | `draftTask(text: string, saidOn: string): Promise<TaskDraft>` |

## 3. API routes

Every route finds the visitor from an httpOnly session cookie. All errors look like `{ "error": "a sentence a person can read" }`.

| Route | Body | Returns | Lane |
|---|---|---|---|
| `POST /api/session` | `{ kind: "story" \| "game", role?: Role }` | `AppState`, with sample data loaded | A |
| `GET /api/state` | | `AppState` | A |
| `POST /api/today` | `{ date }` | `AppState`. Forward only | A |
| `POST /api/tasks` | `TaskDraft` | `AppState` | A |
| `POST /api/tasks/link` | `LinkProposal` | `AppState`. This is the user's approval | A |
| `POST /api/tasks/[id]/done` | `{ done: boolean }` | `AppState`. `false` means the promise was broken | A |
| `POST /api/tasks/[id]/answer` | `{ text }` | `AppState`. Your answer clears a "you" task | A |
| `POST /api/intake` | form: `text` or `audio`, plus `saidOn` | `TaskDraft` | C |
| `POST /api/bahana` | `{ words, label, consent: true }` | `{ ok: true }` | C |
| `POST /api/calls` | `{ taskId }` | `CallStart` | B |
| `GET /api/sarvam/[...path]` | | Sarvam's signed URL, for one reserved call only | B |
| `POST /api/calls/[id]/say` | `{ text }` | `{ reply, ended }`, for the text version | B |
| `POST /api/calls/[id]/finish` | `{ interactionId?, turns: Turn[] }` | `CallResult` | B |
| `POST /api/calls/[id]/confirm` | `Understanding`, corrected by the user | `CallResult` | B |

**Call type:** `reminder` when the plan says `remind_them`. Otherwise `follow_up` if there's an earlier promise or call, and `first` if there isn't.

**Agent variables:** `customer_name`, `task`, `call_type`, `promise_history`, `customer_answer`, `today`. All are strings, and empty ones are `""`.

## 4. What each reply does

`applyReply` in lane A does all of this. It is plain code.

| Outcome | What changes |
|---|---|
| `save_new_date` | Add a promise and set `due` |
| `ask_who_is_blocking`, stuck with a worker | Set `due` to null and return a `proposal`. Nothing is linked until the user approves |
| `ask_who_is_blocking`, stuck with the customer | The same, with `owner: "you"` and the `question` |
| `ask_who_is_blocking`, waiting on a supplier | If a day was given, set `due` to it. Otherwise, try again later |
| `ask_who_is_blocking`, unclear or stuck with the contact | Treat as `try_again_later` |
| `confirm_with_you` | Change nothing. The screen asks if it's really done |
| `tell_you` | Set the task to `stopped` |
| `try_again_later` | Set `due` to null. The planner calls again on another day |
| `never_call_again` | Set `do_not_call` on the contact and **stop all of their open tasks** |
| `check_with_you` | Change nothing. The screen shows "Is this right?", then calls `/confirm` |

Also:
- `done: true` marks the latest promise kept and the task done. `done: false` marks it broken and sets `due` to null.
- An answer sets the "you" task to done and copies the text to `answer` on every task it was blocking.
- If `stuckP` is below 0.75, use `check_with_you`.
- `/confirm` sets `p` and `stuckP` to 1, because a person checked it.

## 5. Core code

Copy into `src/core/`. `planner.ts` is the original planner, unchanged. `dates.ts` adds "do din mein" and "28 tarikh".

```ts
// src/core/dates.ts
import type { DayMention } from "../contracts/types.ts";

export const WEEKDAYS = ["ravivaar", "somvaar", "mangalvaar", "budhvaar",
  "guruvaar", "shukravaar", "shanivaar"];

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** `anchor` is the day the words were SAID. Returns null when the agent must ask. */
export function resolveDate(day: DayMention, anchor: string): string | null {
  const given = [day.word, day.inDays, day.dayOfMonth].filter((x) => x !== null);
  if (given.length !== 1) return null; // nothing said, or two different answers

  if (day.inDays !== null) {
    const ok = Number.isInteger(day.inDays) && day.inDays >= 0 && day.inDays <= 60;
    return ok && day.tense === "future" ? addDays(anchor, day.inDays) : null;
  }
  if (day.dayOfMonth !== null) {
    if (day.tense !== "future") return null;
    for (let n = 0; n <= 31; n++) { // the next time this date comes round
      const iso = addDays(anchor, n);
      if (Number(iso.slice(8)) === day.dayOfMonth) return iso;
    }
    return null;
  }

  const w = day.word!.toLowerCase().trim();
  if (w === "aaj") return anchor;
  if (w === "kal" || w === "parso") {
    if (day.tense === "unclear") return null; // never guess
    const n = w === "kal" ? 1 : 2;
    return addDays(anchor, day.tense === "future" ? n : -n);
  }
  const target = WEEKDAYS.indexOf(w);
  if (target >= 0 && day.tense === "future") {
    const today = new Date(anchor + "T00:00:00Z").getUTCDay();
    return addDays(anchor, (target - today + 7) % 7 || 7);
  }
  return null;
}
```

```ts
// src/core/planner.ts
import type { Action, Outcome, Reply, Task } from "../contracts/types.ts";
import { addDays } from "./dates.ts";

export const MAX_CALLS = 3;

/** Follows the chain to the task that is really holding things up. */
export function rootBlocker(tasks: Map<string, Task>, id: string):
  { kind: "root" | "loop" | "stuck"; id: string } {
  const seen = new Set<string>();
  let current = id;
  while (true) {
    if (seen.has(current)) return { kind: "loop", id: current };
    seen.add(current);
    const task = tasks.get(current)!;
    if (task.status === "stopped") return { kind: "stuck", id: current };
    const next = task.blockedBy ? tasks.get(task.blockedBy) : undefined;
    if (!next || next.status === "done") return { kind: "root", id: current };
    current = next.id;
  }
}

/** What to do about one task today. */
export function planToday(tasks: Map<string, Task>, id: string, today: string): Action {
  const task = tasks.get(id)!;
  if (task.status !== "open") return "nothing";
  const root = rootBlocker(tasks, id);
  if (root.kind !== "root") return "hand_back";
  if (root.id !== id) return "wait_for_blocker";
  if (task.owner === "you") {
    return task.due === null || task.due <= today ? "ask_you_for_input" : "wait";
  }
  if (task.due !== null && task.due <= today) return "ask_you_if_done";
  if (task.lastCall === today) return "wait"; // one call a day at most
  if (task.due === null) return task.calls < MAX_CALLS ? "call_them" : "hand_back";
  if (task.nudgeOk && task.due === addDays(today, 1) && task.calls < MAX_CALLS) {
    return "remind_them";
  }
  return "wait";
}

/** What a reply means. `p` is Prism's probability for that reply type. */
export function handleReply(reply: Reply, p: number, date: string | null): Outcome {
  if (reply === "opt_out") return "never_call_again"; // obeyed even if unsure
  if (p < 0.75) return "check_with_you";
  if (reply === "firm") return date ? "save_new_date" : "try_again_later";
  if (reply === "blocked") return "ask_who_is_blocking";
  if (reply === "done") return "confirm_with_you";
  if (reply === "refused") return "tell_you";
  return "try_again_later";
}
```

## 6. Database

Goes in `supabase/schema.sql`. Every row belongs to a visitor's session, so judges never see each other's data. The browser never talks to Supabase. Only the server does, with the service key.

```sql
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
  understanding jsonb,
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
```

## 7. Settings

`.env.example` lists the names only. Real values go in `.env.local` and Vercel.

| Name | Used for |
|---|---|
| `SARVAM_API_KEY` | Saaras, Prism and 105B. Each person uses their own |
| `SARVAM_VOICE_KEY`, `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID`, `SARVAM_APP_ID`, `SARVAM_APP_VERSION` | The shared voice agent. The browser gets the last four, but never the key |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Database, server only |
| `SARVAM_FAKE` | `1` uses fakes and spends nothing |
| `DAILY_CALL_MINUTES` | Voice cap for all visitors |
