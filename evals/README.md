# Tests of understanding

`replies.jsonl` holds one labelled Hinglish reply per line. We want 120: 20 of each kind, written by at least three people.

| Field | Meaning |
|---|---|
| `words` | What the contact said. No real names or numbers |
| `reply` | `firm`, `vague`, `blocked`, `done`, `refused` or `opt_out` |
| `stuck_with` | Who must act next. Only for `blocked`, otherwise `null` |
| `day` | The day they mentioned, as a `DayMention` |
| `by` | Who wrote it: your initials |

**So far there are 12, all written by Claude.** They're only good enough to check that the API works. Replies written by a model are easier for a model to read than what real people say, so don't report a score on them as proof of anything.

## Running it

Put your `SARVAM_API_KEY` in `.env.local`, then run any of these with `node --conditions=react-server --env-file=.env.local`:

| Script | What it checks |
|---|---|
| `evals/prism.ts` | Card C0: 12 single replies, and whether `sarvam-105b` returns valid JSON |
| `evals/understand.ts` | Nine whole conversations through the real `understand` |
| `evals/days.ts` | Do we get the right date? A wrong date is much worse than none, because with none we ask |
| `evals/chains.ts` | Who is the work really stuck with? Checks the reply type and the culprit together |
| `evals/drafts.ts` | When you add a promise, does the form invent work or people nobody mentioned? |

They use real credits, even with `SARVAM_FAKE=1`, but very little. Leave a minute between runs, because Sarvam allows 60 chat requests a minute.

`days.ts` and `chains.ts` have 12 examples to tune on and 20 to report, and `drafts.ts` has 30 and 18. Add `report` at the end to score the held-back ones. **Never change a prompt because of something you saw in those**, or the score stops meaning anything.

## Results so far (Dec 25)

| Check | Result |
|---|---|
| **Ten spoken promises on the live site** | 8 right, 2 with no date, **0 wrong dates**. A synthetic voice, not real people. See [phase-2.md](phase-2.md) |
| **The kitchen story by voice on the live site** | 3 of 3 runs, 9 calls. The same synthetic voice. See [phase-3.md](phase-3.md) |
| Dates, 20 to report | 18 right, 2 with no date so the app asks, **0 wrong dates** |
| Stuck with whom, 20 to report | Historical culprit-only score of 19 right, with 13 right and sure. The current check also scores the reply type and has yet to be run live |
| Whole conversations | 9 of 9 in five of six runs, and 8 of 9 in the other. We tuned on these |
| Drafts, 18 to report | 18 right. The 30 we tuned on: 28 right |
| WhatsApp-style voice notes | 4 synthetic Hindi clips in Opus, each as `.ogg` and `.opus`: all 8 gave the right date, or none when none was said. A 31-second one also worked in the browser. No real WhatsApp note yet |

**Drafts:** before the fix, 4 of the first 14 were right. When a message named no work, the form always made some up, usually "Kitchen cabinets" from our own prompt. The first 14 held-back ones were scored three times while we changed how the person is filled in, and got 14 (with an easier check on the person), 11 and 14. In the run that got 11, the model left out names that were there, so now we ask only for what Prism finds. Then a voice note put "Madam" down as the worker, so we fixed that and added four new ones to each set.

**Dates and chains** were scored twice: the second time after a live call showed a wording problem, not because of anything in the 20. Only "stuck with whom" moved, from 12 sure to 13. Dates were scored once more after we started adding up answers that mean the same date, and didn't change. The examples were written by Claude, so treat them as a check that it works and not as proof. Real replies will be messier.
