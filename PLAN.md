# Kal Pakka: team build plan

**Track:** Stop Procrastinating ("Build an agent that gets everyday tasks done for you")
**One line:** An AI agent that chases everyone who said "kal ho jayega", finds out who is *really* holding things up, and tells you when it's you.

> **The deadline is midnight at the end of Tuesday, Dec 29.** The [official FAQ](https://www.sarvam.ai/year-end-hackathon/faq) says Dec 29 is the last full day to build. There is no Dec 30 work day. We aim to submit by **6 PM on Dec 29**.

## Start here

1. Find your lane in the table below.
2. Open the current phase in [`docs/phases/`](docs/phases/) and find your card.
3. Tell your agent: *"I'm lane B. Read AGENTS.md and do card B1."*

| File | What it's for |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Rules for every agent, including who owns which files |
| [`docs/CONTRACTS.md`](docs/CONTRACTS.md) | Shared types, functions, API routes and database |
| [`docs/SARVAM.md`](docs/SARVAM.md) | Checked facts about Sarvam's APIs, and what's still unknown |
| [`docs/phases/`](docs/phases/) | One file per phase, with one card per lane |

## How we split the work

Phases alone would leave three people waiting for one. So we use **phases for timing** and **lanes for ownership**. In each phase, all four lanes work at once in separate folders. They agree on the contracts first and use fakes until the real parts arrive.

| Lane | Owns | Person (swap freely today) |
|---|---|---|
| **A: Brain and data** | Dates, planner, chains, database, project setup | Soham |
| **B: Voice** | Sarvam voice agent, live calls, recordings, text chat | Jashandeep |
| **C: Understanding** | Speech to text, reply types, test data, accuracy | Pulkit |
| **D: Screens** | Board, chain, "it's you" moment, game, video | Thrissha |

Settle swaps before Phase 0 ends. After that, keep your lane.

## The phases

| # | Phase | Ends | Gate: we move on when |
|---|---|---|---|
| 0 | [Foundations](docs/phases/phase-0.md) | Fri Dec 25, 3 PM | The live link works, one browser call has happened, and contracts are merged |
| 1 | [Parts on fake data](docs/phases/phase-1.md) | Sat Dec 26, 2 PM | Each lane's part works alone |
| 2 | [One complete promise](docs/phases/phase-2.md) | Sat Dec 26, 10 PM | A spoken promise becomes the right date in 8 of 10 tries |
| 3 | [Chain and memory](docs/phases/phase-3.md) | Sun Dec 27, 7 PM | The kitchen story runs 3 times in a row without a fix |
| 4 | [The game](docs/phases/phase-4.md) | Mon Dec 28, 4 PM | 4 of 5 new people finish without help |
| 5 | [Proof and freeze](docs/phases/phase-5.md) | Mon Dec 28, 11 PM | Real results are in the README, and features are **frozen** |
| 6 | [Ship](docs/phases/phase-6.md) | Tue Dec 29, 6 PM | We have a submission confirmation |

**If a gate fails,** everyone helps fix it before starting the next phase. If we're more than 4 hours late, cut from the list below.

### Daily rhythm
- **11 AM, 10 minutes:** what's merged, what's blocked, any contract change.
- **10 PM, 15 minutes:** run the live link together and check the gate.
- Merge at least once a day per person. Unmerged work doesn't exist.

## What we cut first

Cut from the top:

1. Morning update, proof clips, live date check (all optional in Phase 5)
2. Voice note upload
3. The game's callback on the promised day
4. The reminder offer

**Never cut:** memory across calls, the chain, the "it's you" moment, or the text version.

**Not building:** real phone calls, payments, finding vendors, public ratings, a mobile app, accounts, a second language, or chasing loans, rent, wages or family.

## The demo story: "Kitchen kab banega?"

Every visitor gets their own copy, labelled as sample data. It starts on Mon Dec 28.

| Step | What happens | What the judge sees |
|---|---|---|
| 1 | You add a voice note: "Cabinet budhvaar tak pakka" | A task due Wed Dec 30 |
| 2 | Jump to Wednesday and say it isn't done | A call to the carpenter starts |
| 3 | Carpenter: "Wiring hi nahi hui" | The chain grows to the electrician |
| 4 | You approve. Electrician: "Switch kahan lagane hain, bataya hi nahi" | The chain grows again |
| 5 | The last box flips over | **"Asli kal: aap"** |
| 6 | You say: "Fridge ke paas, do switch" | The chain clears |
| 7 | Jump to Thursday | It calls the electrician with your answer. The carpenter still waits |

Step 7 needs its own jump. We call each person at most once a day, so the electrician can't be called again on Wednesday.

**Changed on Dec 26, if the team agrees:** the branch `a/E1-sarvam-expansion` adds more languages and seven more Sarvam products. The product rules in [AGENTS.md](AGENTS.md) stay the same. See [where it stands](docs/enhancements/STATUS.md).

## Points (10% of the final score)

From the [official page](https://www.sarvam.ai/year-end-hackathon#points), read on Dec 25. There is no maximum, and it replaces an older version with smaller numbers.

| Item | Points | How we get it |
|---|---|---|
| Progress | 10 Started, 30 Building, 50 Shipped | Started on Dec 25, Building on Dec 26, Shipped on Dec 29 |
| Sarvam products | 10 each for the first 3, then 5 each | Voice Agents, Saaras and Prism, then 105B. Bulbul too, if we build the morning update |
| Build streak | 5 a day, and 15 more for **all five days** | Commit every day, Dec 25 to 29. Missing one loses 20 points |
| Project score | up to 50 | Their review, below |
| Live link | 10 | Vercel |
| Demo video | 10 | Phase 6 |
| README with setup steps | 5 | Phases 5 and 6 |
| Indian languages | 2 for each one that works | Hindi. A second language isn't planned |
| Social posts | 4 each, up to 5 a day | Two planned, tagging @SarvamAI and @SarvamForDevs with #SarvamYearEndHackathon. More honest progress posts would add up |
| Product feedback | 10, once | Fill in Sarvam's feedback form |

**The project score is 0 to 10 for each of these:** does the main feature work from start to finish, is Sarvam at the heart of it, does it solve a real problem, is the idea fresh, and is it easy to use with a clear README and demo.

- **Everyone** registers on Luma and uses the same team name in every update.
- Reviews take about 3 hours, and none happen from 12 to 8 AM. Send the last update and post by **6 PM on Dec 29**.
- The final submission and team form are separate. Both will be announced on Discord, so lane D checks it twice a day from Dec 27.

## Credits

The hackathon gives each participant 1,000 credits. Sarvam's voice pricing page values a credit at ₹1. Calls cost ₹3.50 a minute before GST, **and each call rounds up to a full minute**.

| Budget for the account that hosts the voice agent (1,100 credits) | Minutes | Credits |
|---|---|---|
| Our test calls | 90 | 315 |
| Public and judge calls, capped in code | 150 | 525 |
| Spare, including possible 18% GST | | 260 |

- Each person uses their own key for other development work.
- Test with typed chat first. Use voice only when testing voice.
- When the cap is reached, visitors get the text version.

## Main risks

| Risk | Plan |
|---|---|
| Browser calls fail | The text version, plus a recorded story on the home page |
| Browser calls aren't recorded | Use the live transcript, which the SDK provides |
| The chain is wrong | Always ask "Is this right?" before contacting anyone |
| Four agents clash | Folder ownership, small PRs, and contracts that only lane A merges |
| Too many features | Freeze on Dec 28 at 11 PM, with no exceptions |
