# Phase 3: Chain and memory

**Sun Dec 27, until 7 PM.** Goal: the kitchen story, from the first voice note to "Asli kal: aap".

**Gate**
- [x] The full kitchen story in `PLAN.md` runs **3 times in a row** on the live link, without a fix. (Passed on Dec 25 with a synthetic voice: [log](../../evals/phase-3.md))
- [x] It also runs once by typing only

### A3: Chains and the story
- Make `/api/tasks/link` and `/answer` work with real replies.
- Load the sample story for every new visitor, starting on Mon Dec 28.
- Handle a loop: if the carpenter and electrician blame each other, tell the user plainly.
- Make "start again" reset one visitor's story only.

**Done when:** the full story passes as an automated test against a test session, including the Thursday jump.

### B3: Memory
- Pass `promise_history` and `customer_answer` into every call.
- The follow-up call mentions the last promise once, politely.
- The next call to the electrician gives your answer: "Fridge ke paas, do switch."
- Test the reminder offer at the end of a first call.

**Done when:** in 5 of 5 follow-up calls, the agent gets the earlier promise right.

### C3: Finding the culprit
- Improve `stuck_with`, `blockerTitle`, `blockerContact` and `question` for real conversations.
- Write 20 short situations with a known culprit in `evals/chains.jsonl`, and run them.
- Add voice note upload. "Kal" counts from **the day the note was sent**, so ask for that day.
- Finish the 120 replies. Two people label them separately without looking at each other's.

**Done when:** the chain score is written down, and an uploaded WhatsApp note gives the right date.

### D3: The moment
- Animate the chain as it grows. Then flip the last box to **"Asli kal: aap"**. This is the best second of the whole demo, so give it the most care.
- Build the approval step: "Shall I ask the electrician?"
- Build the time jump, clearly labelled as one.
- Offer suggested replies in the text version, so a judge can finish the story without inventing lines.
- Record a clip and publish **post 1**.

**Done when:** a friend laughs or says "oh!" at the flip without any explanation.

### Post 1
> I built an AI to chase a carpenter.
> The carpenter blamed the electrician.
> The electrician blamed me.
> He was right.
> Building Kal Pakka with @SarvamAI @SarvamForDevs #SarvamYearEndHackathon

Say it's a demo story if it is one. Then add the link through "Add a social post" on the hackathon site.
