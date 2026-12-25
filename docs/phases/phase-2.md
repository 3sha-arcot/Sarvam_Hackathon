# Phase 2: One complete promise

**Sat Dec 26, 2 PM to 10 PM.** Goal: swap fakes for real parts and make one promise work from start to finish on the live link.

**Gate**
- [x] A spoken promise becomes the right date in **8 of 10 tries** on the live link. Write down all ten. (Passed on Dec 25 with a synthetic voice: [log](../../evals/phase-2.md))
- [x] The same path works by typing

**Work in this order:** A2 and C2 merge first, then B2, then D2. Then test together.

### A2: Real state everywhere
- Connect every task route to the database, and deploy.
- Enforce the rules on the server: 3 contacts, 1 a day, opt-outs, and only calls the planner asked for.
- Help other lanes connect. This is your main job today.

**Done when:** two browsers get separate data, and a call the planner didn't ask for is refused.

### B2: Calls connected
- Build `/api/calls`, `/say`, `/finish` and `/confirm`.
- `finish` runs `understand`, then `applyReply`, and returns a `CallResult`.
- Each signed URL works only for one reserved, recent call.
- If recordings work, transcribe the **left channel** for exact words. If not, use the live transcript.

**Done when:** a real call changes the task's date.

### C2: Real understanding
- Turn the fakes off in the live app.
- Test the path by voice on a phone, in a room with some noise.
- Fix the most common mistake from the ten tries.

**Done when:** you've logged the ten tries in `evals/phase-2.md`, including the failures.

### D2: Real screens
- Replace the fixture with `/api/state`.
- Put `CallPanel` in, and show the result: their exact words, the date and what happens next.
- Build the "Is this right?" screen for `check_with_you`.
- Handle loading, errors and an empty board.

**Done when:** someone outside the team can add a promise without help.

### End of phase
- [ ] Send an update on the hackathon site with the live link. This is the "Building" stage
