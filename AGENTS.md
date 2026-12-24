# Rules for every AI agent (and human) in this repo

Kal Pakka is an AI agent that chases people who said "kal ho jayega", finds who is really holding things up, and tells you when it's you. Four people build it in parallel, each with their own agent. These rules stop the agents from breaking each other's work.

## Before you write code
1. Ask which **lane** (A, B, C or D) you are working for if you weren't told.
2. Read `PLAN.md`, `docs/CONTRACTS.md`, and the current file in `docs/phases/`. Read `docs/SARVAM.md` before calling any Sarvam API.
3. Do **one card** at a time (for example `B1`). Do not start cards from a later phase.

## Which files you may change

| Lane | Owns |
|---|---|
| **A: Brain and data** | `src/core/`, `src/db/`, `supabase/`, `src/app/api/{session,state,today,tasks}/`, and the shared files below |
| **B: Voice** | `src/voice/`, `agent/`, `src/app/api/{sarvam,calls,tools}/` |
| **C: Understanding** | `src/understand/`, `evals/`, `src/app/api/{intake,bahana,update}/` |
| **D: Screens** | `src/app/` pages and layouts, `src/components/`, `public/` |

**Shared files** are `src/contracts/`, `docs/CONTRACTS.md`, `package.json`, the lockfile, root config, `.env.example` and `.github/`. Only lane A merges changes to them. Anyone else opens a tiny PR containing just that change and tells the team.

- Need something from another lane? Use its contract and its fake. Never edit its files.
- If a contract is wrong, stop and say so. Do not work around it.

## Git
- Never push to `main`. Branch as `<lane>/<card>-<words>`, for example `b/B1-call-panel`.
- One card is one PR. Keep it small and merge the same day.
- Before a PR: rebase on `main`, then run `npm run check` (types, lint, tests, build).
- Commit real work every day, from your own GitHub account.

## Product rules that code must enforce
- **The AI understands. Code decides.** No model output may directly start a call, set a date or ignore an opt-out.
- Never guess a date. If it's unclear, return `null` and ask.
- "Today" is always passed in as a value. Never call `new Date()` in `src/core/`. Real dates use `Asia/Kolkata`, because Vercel runs in UTC.
- At most 3 contacts per task and 1 a day. An opt-out is permanent and covers all of that contact's tasks.
- Contacting a new person always needs the user's approval on screen.
- Every voice feature has a text version that uses the same logic.

## Secrets and privacy
- This repo is **public**. Never commit keys, `.env` files, recordings, or real names and phone numbers.
- Sarvam keys are used only on the server. Nothing secret starts with `NEXT_PUBLIC_`.
- Never name the Beta Testers preview model or link its docs, in code, commits, docs or posts. Sarvam asked for this.

## Honesty
- Report test results as they are. Never invent or round up a number.
- Label sample data and the time jump clearly in the interface.
- If you didn't run something, say so.
