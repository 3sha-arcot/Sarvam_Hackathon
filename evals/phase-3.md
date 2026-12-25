# Phase 3: the kitchen story by voice

**3 of 3 runs passed on the live link, with no fix in between.** Every call was by voice: 9 calls, on Dec 25, 2026, on https://kal-pakka.vercel.app with agent version 3. Each run took about 1 minute 45 seconds. The runs started a few seconds apart and overlapped, so this also shows three visitors calling at once.

**This is not a test with real people.** The contact was a synthetic Hindi voice (macOS "Lekha") in Chromium on a laptop, saying the lines the app suggests. The answer in step 6 was typed.

| What we checked | Runs that passed |
|---|---|
| The carpenter hears his earlier promise, "Cabinet budhvaar tak pakka" | 3 of 3 |
| He blames the wiring, and the chain grows to the electrician | 3 of 3 |
| The electrician blames the customer, and the last page says "Asli kal: aap" | 3 of 3 |
| On Thursday, the electrician hears the answer: "Fridge ke paas, do switch" | 3 of 3 |
| He says "parso", the wiring is due Saturday 2 January, and the carpenter still waits | 3 of 3 |

It also passed on the live site with every call typed, once in Chrome and once in Safari's engine.

## Still to do
- A person playing it by voice, on a phone.
- D3's own test: does a friend laugh or say "oh!" at the flip, without any explanation?
