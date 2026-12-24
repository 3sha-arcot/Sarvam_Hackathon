# Phase 4: The game

**Sun Dec 27, 7 PM to Mon Dec 28, 4 PM.** Goal: the Bahana Challenge, and an app that strangers can use safely.

**Gate**
- [ ] **4 of 5 new people** finish without asking us anything

### The Bahana Challenge
The player is the shopkeeper. The agent wants a date, and the player tries to dodge.

1. Pick a role: tailor, carpenter or AC mechanic.
2. Talk or type for up to 45 seconds.
3. See a card: *You escaped* or *Pinned down*, with a title such as *Kapda Nahi Aaya Champion*.
4. Optional: jump to the promised day. The agent calls back and repeats what you said.

### A4: Limits
- Support `kind: "game"`: one task, based on the role.
- Add limits per visitor and per IP address, and the daily voice cap. Past the cap, return `mode: "text"`.
- Decide *escaped* or *pinned down* in plain code: pinned down means a firm reply with a real date.
- Delete sessions older than two days.

**Done when:** a test proves the cap switches new calls to text.

### B4: Game calls
- Set up the game call: same agent, 45-second limit, playful but still polite.
- Test on Android Chrome, iPhone Safari and a laptop.
- Make sure a visitor can't start calls outside our limits by calling the routes directly.

**Done when:** ten games in a row end cleanly.

### C4: Consent and test data
- Build `/api/bahana`. Save words only after a clear yes, as text and never as audio.
- Pick the result title from the excuse type.
- Settle labels where the two people disagreed, and note how many there were.
- Split the replies: 40 for tuning and 80 for reporting. **Don't tune on the 80.**

**Done when:** the 120 labelled replies are merged.

### D4: Game screens
- Build role choice, the timed call and the result card, with a share button and image.
- Put the consent question after the result, not before. Leave it unticked.
- Watch 5 people use the app **without helping them**. Write down where they get stuck, and fix the top three problems.

**Done when:** the gate passes.
