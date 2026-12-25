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
| `evals/chains.ts` | Who is the work really stuck with? Each situation has a known culprit |

They use real credits, even with `SARVAM_FAKE=1`, but very little. Leave a minute between runs, because Sarvam allows 60 chat requests a minute.

`days.ts` and `chains.ts` have 12 examples to tune on and 20 to report. Add `report` at the end to score the 20. **Never change a prompt because of something you saw in those 20**, or the score stops meaning anything.

## Results so far (Dec 25)

| Check | Result |
|---|---|
| Dates, 20 to report | 18 right, 2 with no date so the app asks, **0 wrong dates** |
| Stuck with whom, 20 to report | 19 right. 13 of those were sure enough to act on, and 7 would ask the user. **Never wrong and sure** |
| Whole conversations | 9 of 9, but we tuned on these |

Scored twice: the second time after a live call showed a wording problem, not because of anything in the 20. Only "stuck with whom" moved, from 12 sure to 13. The examples were written by Claude, so treat them as a check that it works and not as proof. Real replies will be messier.
