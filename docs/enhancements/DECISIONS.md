# Decisions in the expansion

Made on 26 December 2026 while building the [master plan](../KAL_PAKKA_SARVAM_MASTER_PLAN.md). The team can still change any of them.

| Decision | Why |
|---|---|
| One `items` table, not the eleven the plan suggests | Every small record needs the same four things: its board, a key that stops doubles, a version that stops old copies winning, and deletion with the board. One table does each once, and `commit_changes` saves all of it together with the task |
| `DB_EXTRAS=1` turns the new tables on | The code can be merged and deployed before the database changes. To go back, unset it. Phase 4 keeps working either way |
| Long jobs move on when the browser asks | Vercel stops long requests, and a scheduler would need a paid plan. Each step takes a 90-second lease, so two tabs can't both do it. A job gives up after 25 minutes |
| A job that may already have been paid for isn't sent again | Only reading a document takes our own job ID as a safe repeat key. For the others we say we can't tell, and stop |
| Vectors are made from the board when you search | Something you removed can never be found again. A board has at most 300 entries, so comparing them all is exact and quick, and needs no `pgvector` |
| What you pass on is translated more literally, and turned back for you to check | A wrong instruction gets the wrong thing built, and you can't read their language to notice |
| In sample mode, search only matches words | We never make up a vector. The screen says so |
| Plain code writes the daily summary, not a model | It can't get a number or a name wrong |
| Files stay under 4 MB | Vercel refuses requests over 4.5 MB |
| Dubbed and translated files are never stored | We ask Sarvam for a new address each time and pass the file through, so the browser never sees an address that anyone could open |
| Dubbing always uses a ready-made voice | Nobody's voice is copied. If Sarvam says it would copy one, we stop before the clip is sent |
| An estimate, a request or an unclear line never gets a date | Only a firm promise with one clear day does, and you still approve it |
| A call in another language is read twice | Once as it was said and once in Hindi. If the two don't agree, we ask you. "Don't call me" in either one counts |
| Voice only in languages listed in `SARVAM_AGENT_LOCALES` | Each needs its own tested agent. Every other language gets a typed call, and the screen says why |
| The teammate is an agent on Sarvam **Managed Agents** | Indus Cowork isn't generally available. We never call one the other |
| The teammate has three functions, and all of them only read | It can't call, message, set a date or finish a task, because no function for that exists. Our planner checks every suggestion again |
| A follow-up call still gets only the last promise and your approved answer | Those values pass through the visitor's browser, so nothing else from memory goes there |

## Risk levels

The highest one that fits wins. Plain rules decide, so there is no score.

| Level | When |
|---|---|
| Overdue | The promised day has passed |
| High | Due today or tomorrow while it waits for someone. Or people wait for each other. Or it waits for you. Or we've called three times |
| Attention | No date, a date that moved, a missed promise, or it waits for something |
| None | Anything else |

A risk level never starts a call.
