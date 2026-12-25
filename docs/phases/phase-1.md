# Phase 1: Parts on fake data

**Fri Dec 25, 3 PM to Sat Dec 26, 2 PM.** Goal: each lane's part works alone. Use fakes for everyone else's.

**Gate**
- [ ] Every lane's fake or real function is merged with the signature in `docs/CONTRACTS.md`
- [ ] Each part can be shown working by itself

### A1: Dates, planner and data
- Add `dates.ts` and `planner.ts` from the contracts, with tests for: kal and parso in both tenses, weekdays, "do din mein", "28 tarikh", month and year ends, chains, loops and stopped tasks.
- Build `getSession`, `getState`, `applyReply` and `reserveCall`. Test every row of the table in contracts section 4.
- Build `/api/session`, `/api/state`, `/api/today` and `/api/tasks/...`.
- **Merge the session and state routes first.** Lane D is waiting for them.

**Done when:** the kitchen story runs from start to finish in a test, using made-up `Understanding` values.

### B1: Call panel and script
- Improve the script in `agent/prompt.ts`, then paste it into the dashboard as `agent/README.md` explains.
- Build `CallPanel`: a start button, listening and speaking states, a live transcript, and an end button.
- Handle a blocked microphone and a dropped call by offering the text version.
- Build the text version on `sarvam-105b-conversations` with **the same prompt and variables**.
- End calls after 2 minutes.

**Done when:** you can finish the same conversation by voice and by typing, and get a clean list of `Turn`s each time.

<details><summary>The first outline of the script (`agent/prompt.ts` has the real one)</summary>

```
You are an AI assistant calling on behalf of {customer_name}.
Today is {today}. Task: {task}. Earlier promises: {promise_history}.
Call type: {call_type} (first, reminder or follow_up).
{customer_name} has already answered: {customer_answer}

OPENING (always):
"Namaste, main {customer_name} ji ka AI assistant hoon. Yeh call record
ho rahi hai. Kya ek minute baat ho sakti hai?"
If they say no, or object to recording: thank them and end the call.

IF customer_answer is not empty: tell them the answer first.
IF first: ask when it will be ready.
IF reminder: warmly remind them of tomorrow's date. Ask if they need
   anything from {customer_name}.
IF follow_up: mention their last promise once, then ask how it's going.

GET ONE SPECIFIC DAY AND TIME.
- Vague answer: ask once for the day, once for the time. Then accept it.
- "Kal" or "parso": say the weekday back to check.
- Work can't move: ask "Yeh kiske paas ruka hai?" and find the one thing
  needed. Don't push for a date they can't control.

BEFORE ENDING:
- Repeat the agreed day and time.
- On the first call, ask: "Kya main ek din pehle yaad dila doon?"

NEVER threaten, blame, exaggerate, or discuss payment.
If they ask you not to call again: apologise, confirm, and end.
If asked whether you are a robot: say yes.
Keep each turn under 15 words. Match their language and politeness.
```

Have a fluent speaker read it aloud, and rewrite any line that sounds like a bank's call centre.
</details>

### C1: Speech and meaning
- Build `transcribe`. Split audio over 30 seconds at pauses, then add each piece's start time back to its word times.
- Build `understand`. Prism gives the reply type, who it's stuck with, the day, the reminder and the quote. 105B writes the reason, blocker and question. (The plan was for 105B to give the day, but its answer changed between runs.)
- Judge only the contact's **final** answer. Take the quote from the contact's turns, and reject it if it isn't there word for word.
- Build `draftTask` and `/api/intake`.
- Start the 120 test replies: 20 of each type, written by at least three people.

**Done when:** six typed conversations, one of each reply type, return the right `Understanding`.

<details><summary>The Prism questions</summary>

```json
{
  "model": "sarvam-prism",
  "state": {
    "task": "Kitchen cabinets",
    "last_promise": "Ready by Wednesday",
    "contact_words": "Bhaiya wiring hi nahi hui, main kaise lagaun?"
  },
  "questions": {
    "reply_type": {
      "type": "choice",
      "instructions": "What kind of answer did the contact finally give?",
      "criteria": {
        "firm": "Gives a specific day or time when it will be ready",
        "vague": "Says it will happen but gives no specific day or time",
        "blocked": "Says the work cannot move until something else happens",
        "done": "Says the work is already finished",
        "refused": "Says they will not do the work",
        "opt_out": "Asks not to be called again"
      }
    },
    "stuck_with": {
      "type": "choice",
      "instructions": "Who must act next for this work to move?",
      "criteria": {
        "contact": "The person speaking",
        "another_worker": "Another worker or tradesperson",
        "supplier": "A supplier, delivery or missing material",
        "customer": "The customer, who must decide, pay, share or provide something",
        "unclear": "They did not say"
      }
    }
  }
}
```
</details>

### D1: Board and chain
- Build the home page, the task board and the chain, using a fixed `AppState` in `src/components/fixtures.ts`.
- Show one clear next step per task, taken from `plan`. For example, "Waiting for the electrician" or "Did this get done?"
- Build "Add a promise": hold to speak, type, or upload. Then show "Is this right?" with an editable date.
- Build for a phone first.

**Done when:** every `Action` has a designed state, and the fixture shows the whole kitchen chain.
