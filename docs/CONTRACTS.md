# Contracts between lanes

This is what lets four people build at once. Any change needs a small PR and a message to the team.

- [1. Types](#1-types)
- [2. Functions each lane provides](#2-functions-each-lane-provides)
- [3. API routes](#3-api-routes)
- [4. What each reply does](#4-what-each-reply-does)
- [5. Core code](#5-core-code)
- [6. Database](#6-database)
- [7. Settings](#7-settings)

## 1. Types

Dates are always `YYYY-MM-DD` strings in Indian time.

The types live in [`src/contracts/types.ts`](../src/contracts/types.ts). That file is the source of truth.

## 2. Functions each lane provides

Each lane merges a **fake** with the right signature in Phase 0 or early in Phase 1, then replaces it. When `SARVAM_FAKE=1`, every Sarvam call uses the fake, so nobody spends credits by accident.

Without Supabase settings, `npm run dev` and the tests keep data in memory. The live site refuses to run without them.

| Lane | File | Function |
|---|---|---|
| A | `src/core/dates.ts` | `resolveDate(day: DayMention, anchor: string): string \| null` |
| A | `src/core/planner.ts` | `rootBlocker`, `planToday`, `handleReply` |
| A | `src/db/session.ts` | `getSession(req): Promise<{ id: string; today: string; kind: "story" \| "game" }>` |
| A | `src/db/state.ts` | `getState(sessionId): Promise<AppState>` |
| A | `src/db/apply.ts` | `applyReply(sessionId, taskId, u: Understanding): Promise<{ outcome; proposal; state }>` |
| A | `src/db/limits.ts` | `reserveCall(sessionId, taskId, ip): Promise<CallStart>`. Checks the plan, limits and cap, then counts the call |
| A | `src/db/calls.ts` | What the call routes need: `getCall`, `getOpenCall`, `saveTurns`, `claimVoice`, `finishCall`, `confirmCall`. See [section 3](#3-api-routes) |
| B | `src/voice/CallPanel.tsx` | `<CallPanel taskId suggestions?={string[][]} onResult={(r: CallResult) => void} />`. Covers voice and text. `suggestions` are ways the call can go, line by line. On a voice call you see the first lines, and in a typed one you tap them |
| C | `src/understand/transcribe.ts` | `transcribe(audio: Blob): Promise<{ text: string; words: { text; start; end }[] }>` |
| C | `src/understand/understand.ts` | `understand(input: { task: string; lastPromise: string \| null; turns: Turn[]; today?: string }): Promise<Understanding>`. `today` is the day of the call in the story, so "parso" and "shukravaar" can count as the same date |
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
| `POST /api/tasks/[id]/unblock` | | `AppState`. You decide that this task goes ahead: in a loop, or when we can't call the person it waits for | A |
| `POST /api/intake` | form: `text` or `audio`, plus `saidOn` | `TaskDraft` | C |
| `POST /api/bahana` | `{ words, label, consent: true }` | `{ ok: true }` | C |
| `POST /api/calls` | `{ taskId, typed? }` | `CallStart`. `typed: true` books a typed call, which uses no voice minutes | B |
| `GET /api/sarvam/[...path]` | | Sarvam's signed URL, for one reserved call only | B |
| `POST /api/calls/[id]/say` | `{ text, turns?: Turn[] }` | `{ reply, ended }`, for the text version | B |
| `POST /api/calls/[id]/finish` | `{ interactionId?, turns: Turn[] }` | `CallResult` | B |
| `POST /api/calls/[id]/confirm` | `Understanding`, corrected by the user | `CallResult` | B |

**Inside the call routes** (all from `src/db/calls.ts`, and each one refuses another visitor's call):

| Route | Use |
|---|---|
| `/api/sarvam/[...path]` | `claimVoice(sessionId, callId)` just before `requestSignedUrl()`. It works once per booked voice call, within 10 minutes. After that, a call nobody started stops counting towards `DAILY_CALL_MINUTES` |
| `/say` | `getOpenCall` gives the call, with its `turns` and `variables`. Save all the lines with `saveTurns(call, turns)` |
| `/finish` | `getCall` first. If it has a `result`, don't call `understand` again. Then `finishCall(sessionId, callId, { turns, interactionId, understanding })` |
| `/confirm` | `confirmCall(sessionId, callId, understanding)`. It sets `p` and `stuckP` to 1, because a person checked it |

`finishCall` and `confirmCall` return the whole `CallResult`. They call `applyReply` for you, set the real voice minutes, and give the first result again if they're called twice. The saved `turns` start empty, so `/say` adds the greeting (`openingLine`) itself. After a voice call drops, `/say` starts from the browser's `turns` instead, because only the browser heard them. Once lines are saved, it ignores `turns`.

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
- When a task is done, every task that waited for it gets that in `answer`, such as "Wiring ka kaam ho gaya hai". So the next call starts with the news.
- `/unblock` works only at a dead end. In a loop, the task you choose stops waiting, and the others still wait for it. If the task it waits for is `stopped`, you're saying that work is finished. It also writes the reason into `answer`. Anywhere else it returns a 409.
- If the reply is `blocked` and `stuckP` is below 0.75, use `check_with_you`. For other replies `stuckP` isn't used, because nothing is stuck.
- A day that has already gone isn't a promise. "Kal de diya tha" never sets `due`.
- `done: true` never turns a broken promise into a kept one.
- One person gets one call a day, even with two tasks. The other task shows `wait`.
- If someone blames a person who is already in the chain, the link points at that person's task. That's how a loop is found.
- Someone who opted out can still be named as the blocker. Their new task starts as `stopped`, so it comes back to the user. Adding a new promise for them is refused.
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

Every row belongs to a visitor's session, so judges never see each other's data. The browser never talks to Supabase. Only the server does, with the service key.

The database is in Ireland, so `vercel.json` runs the app there too (`dub1`). If one moves, move the other.

The tables live in [`supabase/schema.sql`](../supabase/schema.sql). That file is the source of truth.

## 7. Inbox, memory, handover and teammate

The types are in [`src/contracts/extras.ts`](../src/contracts/extras.ts). None of them can change a task alone: the screen sends your decision to a route, and `src/core/changes.ts` decides what it does.

| Route | What it does |
|---|---|
| `GET, POST /api/workspace` | Languages, and which features are live, sample or off |
| `POST /api/intake/document`, `/many` | Takes a file or a pasted chat, and finds promises in it |
| `GET /api/intake/inbox`, `POST /api/intake/candidates/{id}` | What was found. Accept needs the version you saw, so an old tab can't save over a new one |
| `GET, DELETE /api/intake/sources/{id}` | Your own file. Deleting it also deletes what you didn't accept |
| `POST /api/intake/options` | `{ taskId }`, your own open question → `{ options, sample }`: two short answers to start from, or none when only you can know. Saves nothing |
| `POST /api/intake/parts` | `{ taskId }` → `{ parts, sample }`: a long question as two or three parts in the asker's own words, or none. Saves nothing |
| `GET /api/state/waits` | `{ wait: { days, answers } \| null }`: how long people usually wait for your answers. Null before the second answer |
| `POST /api/intake/dictate` | A draft of your spoken answer. Only `/api/tasks/{id}/answer` saves an answer |
| `GET /api/jobs`, `GET, DELETE /api/jobs/{id}` | Long work. Asking moves it on. Wait `waitMs` before you ask again |
| `POST /api/language`, `/api/memory` | Translate, detect or spell out some words. Search this board |
| `/api/media/briefing`, `/speak`, `/dub`, `/audio/{id}`, `/files/{job}/{type}` | The day's summary, your answer aloud, a dubbed clip, and the files |
| `POST /api/intake/translate-document` | Your approved answer as a translated page |
| `GET, POST /api/teammate`, `POST /api/teammate/drafts/{id}` | The hosted teammate's plan, and what you do with its drafts |
| `GET /api/tasks/{id}/history`, `/calendar`, `GET /api/export` | A task's history, a calendar file, and a summary to keep |
| `POST /api/tasks/{id}/photo` | Keeps a photo of the work in its history. No AI looks at it, and it finishes nothing |
| `POST /api/calls/{id}/clip`, `POST /api/feedback` | The seconds of a call behind a quote, or 409 while the recording isn't ready. A line we read wrongly |

- A missing or changed record gives 409 or 404. Someone else's always gives 404, so nobody learns that it exists.
- These need the new tables. Without `DB_EXTRAS=1` they answer 503, and everything from Phase 4 still works.
- **Your own board** has `kind: "own"` and follows the real calendar. Starting another board deletes it, so that needs `replace: true`.

## 8. Settings

`.env.example` lists the names only. Real values go in `.env.local` and Vercel.

| Name | Used for |
|---|---|
| `SARVAM_API_KEY` | Saaras, Prism and 105B. Each person uses their own |
| `SARVAM_VOICE_KEY`, `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID`, `SARVAM_APP_ID`, `SARVAM_APP_VERSION` | The shared voice agent. The browser gets the last four, but never the key |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Database, server only |
| `SARVAM_FAKE` | `1` uses fakes and spends nothing |
| `DB_EXTRAS` | `1` once the new tables are there. Not needed without Supabase |
| `SARVAM_OFF` | Turns features off at once, such as `dub,teammate`. `all` leaves only Phase 4 |
| `DAILY_RUPEES` | The most to spend in a day on everything but voice calls, for all visitors. Default 100 |
| `SARVAM_AGENT_KEY`, `SARVAM_TEAMMATE_ID` | The hosted teammate. `npm run teammate:setup` prints the ID |
| `SARVAM_AGENT_LOCALES` | Voice agents in other languages, as `kn-IN=app-id@3,ta-IN=app-id@1` |
| `DAILY_CALL_MINUTES` | Voice cap for all visitors |
| `DAILY_SESSION_MINUTES` | Voice minutes per visitor session, default 6 |
| `DAILY_IP_MINUTES` | Voice minutes across sessions at one IP, default 20. People in one office share an address |

Voice budgets reset at midnight in India. Each booking reserves two minutes against all three limits. If any limit would be exceeded, the call uses text. Restarting gives a fresh session but the IP limit still applies. Deleting a board doesn't give its minutes back. Starting a session removes sessions older than 48 hours and their dependent records.

For a game, send `kind: "game"` and a required `role`. The single task starts on today's date in India. Use `gameResult` in `src/core/planner.ts` with the final call outcome, after any correction.

## Accounts

Sign-in is optional and off unless `ACCOUNTS=1`. An account keeps one board (a session marked `keep`, so it isn't cleared after two days) and one pet. Visitors without an account are unchanged.

| Route | What it does |
|---|---|
| `GET /api/auth/google`, `GET /api/auth/callback` | Google sign-in through Supabase Auth, with PKCE. The callback sets the account and board cookies |
| `POST /api/auth/signout` | Forgets you on this device |
| `GET /api/account` | `{ enabled, user: { id, name, telegram, pet } \| null }` |
| `DELETE /api/account` | Deletes the account, its board and pet, and the sign-in record |
| `PUT /api/account/pet` | `{ base, pet }`. Refused with the newer copy if it changed since `base` |

## Telegram bot

For signed-in owners only. Off unless `ACCOUNTS=1`, `TELEGRAM_BOT_TOKEN` and `TELEGRAM_WEBHOOK_SECRET` are set. It writes only to the owner's own private chat. A promise is saved, and a task finished, only after a second tap.

| Route | What it does |
|---|---|
| `POST /api/account/telegram` | `{ url }`: a link to the bot with a code that works once, for ten minutes. The chat then asks you to confirm |
| `DELETE /api/account/telegram` | Disconnects the chat |
| `POST /api/telegram` | Telegram's webhook, checked by `X-Telegram-Bot-Api-Secret-Token` |
| `POST /api/telegram/tick` | Sends what's due, checked by `Authorization: Bearer CRON_SECRET`. Called every minute by `supabase/cron_telegram.sql` |

`GET /api/account` adds `bot: true` when the bot is set up.

## Reply links

The owner sends a link to the person they're waiting for, who answers without an account. Off unless `REPLY_LINKS=1` (needs `DB_EXTRAS=1` and migration 003). Making a link is that day's contact, so the planner's limits apply. An answer changes nothing until the owner confirms it. An opt-out is applied at once.

| Route | What it does |
|---|---|
| `GET /api/replies` | The owner's `{ enabled, waiting: [{ task, result, need }], needs: [{ callId, task, needs, note }], sent: [taskId] }`. `needs` are days you accepted where they may still wait for something (`you`, `other` or `goods`). Confirm a waiting answer with `POST /api/calls/{callId}/confirm` |
| `POST /api/replies` | `{ taskId, proposed? }` → `{ url, message, language, next }`. `next` is only the title of the work that waits for this. Or `{ settled: callId }` once you've dealt with what they need → the same as `GET` |
| `GET /api/reply/{token}` | For the person answering: `{ state, task, question, language, sample, today?, offer? }`, and nothing else from the board |
| `POST /api/reply/{token}` | `{ text }` or `{ date, needs?, note? }` once, or `{ stop: true }`. A note never adds a task or contacts anyone, and asking to stop is obeyed there too |
| `POST /api/reply/{token}/listen` | A short WAV and `consent=yes` → the words, to read before sending |

The token is the board and call IDs with an expiry, encrypted. It works for two days.
