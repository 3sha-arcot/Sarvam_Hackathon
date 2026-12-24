# Phase 0: Foundations

**Fri Dec 25, until 3 PM.** Goal: remove the unknowns and give everyone a shared base.

**Gate**
- [ ] A page is live on Vercel
- [ ] Someone has spoken to the agent in a browser
- [ ] Contracts are merged as code, and all four people have run the project
- [ ] Prism gets at least 9 of 12 sample replies right

If the browser call fails, everyone helps lane B. Nothing matters more today.

**Everyone, first 15 minutes:** register on Luma, join Discord, accept the GitHub invite, agree on lanes and one team name, and log in to Indus so your credits arrive.

### A0: Project base
**Do this first. The others can't merge code until it's in.**
- Create a Next.js + TypeScript + Tailwind project. The folder isn't empty, so generate it elsewhere and copy it in. **Don't overwrite `AGENTS.md`, `CLAUDE.md` or `.gitignore`.**
- Add Zod, Vitest, `@supabase/supabase-js` and `@sarvam/voice-agents-sdk@0.0.42` now, to avoid lockfile conflicts later.
- Add `src/contracts/types.ts`, `.env.example`, and `npm run check`.
- Add a GitHub Action that runs `npm run check` on every PR.
- Create the Supabase project and load the schema with `npm run db:load`. *(Done. It's in Ireland for now, so moving it to Mumbai would make it faster.)*
- Connect Vercel. The repo belongs to `3sha-arcot`, so that account must approve the connection and protect `main`.

**Done when:** a fresh clone passes `npm run check` and the live link opens.

### B0: First browser call
Start in Sarvam's dashboard, so you don't have to wait for A0.
- Build the agent in Jashandeep's workspace using `agent/prompt.md`, which you write from the script in card B1. **Commit a version in the dashboard.**
- Once A0 is in, add `/api/sarvam/[...path]`. Forward only the exact path in `docs/SARVAM.md` for our own org, workspace and app. Allow only the `interaction_type` and `version` query values.
- Hold one conversation from a bare test page, then try to download its recording.
- Check whether the call used hackathon credits.
- Post any open question on Discord.

**Done when:** a call works on the live link, and the three lane B unknowns in `docs/SARVAM.md` are answered there.

### C0: Can Prism tell the replies apart?
- Write `evals/replies.jsonl` with 12 Hinglish replies, two of each type. Include polite dodges like "haan haan, ho jayega".
- Write `evals/prism.ts` using the questions in card C1. Print each answer, its probability and the total right.
- Test whether `sarvam-105b` returns valid JSON for `DayMention`.

**Done when:** the score is known and written in the PR, even if it's bad.

### D0: Screens on paper
- Sketch five screens for a phone: home, board, call, "Asli kal: aap", and game result.
- Write every word that appears on them, in simple Hinglish and English.
- Choose colours, one font and the look of the chain.
- Send the poll below to 30 or more people.

> In the last 3 months, has a tailor, repair person, carpenter or shop missed a date they promised? How many times did you follow up? Has anyone ever been waiting on **you** without you realising?

**Done when:** the team has seen the sketches and agreed on them.

### End of phase
- [ ] Everyone has committed something real, because today counts for the streak
- [ ] Send the first update on the hackathon site: public repo, Sarvam API called
