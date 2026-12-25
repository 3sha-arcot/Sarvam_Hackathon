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

Put your `SARVAM_API_KEY` in `.env.local`, then:

```bash
node --conditions=react-server --env-file=.env.local evals/prism.ts
```

It uses real credits, even with `SARVAM_FAKE=1`: 12 short Prism requests and 12 short `sarvam-105b` requests.

`evals/understand.ts` runs the same way. It sends the seven whole conversations in `conversations.ts` through the real `understand`, and prints what it got wrong. Claude wrote those too.
