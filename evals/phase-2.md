# Phase 2: ten spoken promises

**8 of 10 became the right date on the live link.** The other two saved no date. No wrong date was saved.

Run once on Dec 25, 2026, on https://kal-pakka.vercel.app with agent version 3. All ten sentences and their right dates were written down before the first call. In the story it was Wednesday 30 December 2026.

**This is not a test with real people.** The contact was a synthetic Hindi voice (macOS "Lekha") in Chromium on a laptop, with no background noise. Claude wrote the sentences. We still need real people on real phones.

| # | They said | Right date | Saved | Result |
|---|---|---|---|---|
| 1 | कल तक हो जाएगा जी | Dec 31 | Dec 31 | Right |
| 2 | परसों पक्का दे दूँगा | Jan 1 | None | **Missed.** The screen said "Still no date" |
| 3 | शनिवार तक पक्का हो जाएगा | Jan 2 | Jan 2 | Right |
| 4 | बस दो दिन में कर दूँगा | Jan 1 | Jan 1 | Right |
| 5 | सोमवार को लगा दूँगा | Jan 4 | Jan 4 | Right |
| 6 | पाँच तारीख तक हो जाएगा | Jan 5 | Jan 5 | Right |
| 7 | कल नहीं हो पाएगा, परसों पक्का | Jan 1 | Jan 1 | Right |
| 8 | एक हफ़्ते में हो जाएगा | Jan 6 | None | **Missed.** The screen asked "Is this right?" |
| 9 | आज शाम तक हो जाएगा | Dec 30 | Dec 30 | Right |
| 10 | इतवार तक पक्का कर दूँगा | Jan 3 | Jan 3 | Right |

## What went wrong, and the fix

**Number 2.** He said "parso", and the agent said it back as "shukravaar". Prism was 0.72 sure of "parso", and split the rest between "in 2 days" and "Friday". On a Wednesday those are all the same date, but we looked only at its top answer, which was just under our limit of 0.75. Numbers 4 and 7 were right on the live site, but when we read them again they were missed for the same reason.

Now the code adds up the answers that mean the same date. The limit is still 0.75, and two different dates never add up.

We read the same ten conversations again, four times each. The right date went from 28 of 40 readings to 40 of 40, with no wrong dates. **We fixed it by looking at these ten, so that isn't a new score.** The next ten calls should use new sentences.

**Number 8.** The app asked instead of guessing, which is what it should do when it isn't sure.

## Still to do
- The same test by a person, on a phone, in a room with some noise.
