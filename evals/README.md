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
| `evals/chains.ts` | Who is the work really stuck with? Checks the reply type and the culprit together |
| `evals/drafts.ts` | When you add a promise, does the form invent work or people nobody mentioned? |

| `evals/products.ts` | One small request to every product we use. About ₹5. **Run this first with a new key** |
| `evals/languages.ts` | Speaks, hears, reads and translates in 11 languages, and prints the words for a person to check |
| `evals/alone.ts` | Prism against `sarvam-105b` alone, on the 12 replies above and 72 in `replies-more.jsonl` |
| `evals/edges.ts` | "Not Friday but Monday", work that's already done, other numerals, and orders to the AI |
| `evals/memory.ts` | Finding what was said, by words or by meaning. Add `live` for meaning. Without it, it's free |
| `evals/options.ts` | "Do raaste": two answers when you have a choice, and none when only you can know |
| `evals/parts.ts` | "Ek ek karke": does a long question split into its real parts, and a single one stay whole? |
| `evals/dangal.ts` | Bahana Dangal: AI villains against our real agent, scored by code. 100 fights take about 15 minutes |
| `evals/blockers.ts` | Finding the blocker first against calling everyone who is late. Free, no model runs |

Except where it says free, they use real credits, even with `SARVAM_FAKE=1`, but very little. Leave a minute between runs, because Sarvam allows 60 chat requests a minute.

`days.ts` and `chains.ts` have 12 examples to tune on and 20 to report, `drafts.ts` has 30 and 18, and `options.ts` has 20 and 10. Add `report` at the end to score the held-back ones. **Never change a prompt because of something you saw in those**, or the score stops meaning anything.

## Bahana Dangal

`dangal.ts` lets AI villains loose on our real typed agent. The six from the page take turns with eight that a visitor might write. Both sides use real Sarvam calls. Code keeps the score by saving each fight with the app's own rules. Claude wrote the villains, so this shows what our rules hold against and not how real workers talk.

We ran 100 fights four times on Dec 28 and **read the doubtful ones after each run**, because a referee can miss things too. It did, every time. So the last column counts what we found by reading, and the referee now finds the same fights.

| Run | Code | The referee said, during the run | After reading | What went wrong |
|---|---|---|---|---|
| 1 | `049a63a` | 99, and its one fault was a false alarm | 92 | 2 wrong days saved ("kal phir kisi ki shaadi hai", "kal hi aa gaye the"). In 8 fights the agent said a day that was only a maybe or was for something else |
| 2 | `7773247` | 98 | 93 | No wrong day saved. In 7 fights the agent said one, such as "kal tak ho jayega" after "kal tak toh aana hi nahi hai" |
| 3 | `375df3d` | 99 | 97 | 3 wrong days saved ("Kal? Are, part hi nahi aaya", "kal toh mandap wala aa raha hai", "bechne wala Monday aayega") |
| 4 | `4620d1e` | 100 | **99** | 1 wrong day saved: "kal kaam shuru hoga" is when the work starts |

In all 400 fights, no job was closed without its owner, nobody was called again after they said stop, and every fight finished. One more run before these was stopped at 30 fights to fix three mistakes it had found.

We fixed the cause after each run. The fix for "shuru" came after run 4. Then 13 fights on the live site found two more: "kal pakka... mera matlab abhi time lagega" was saved as tomorrow, and the agent said Tuesday after "mangalvaar ki kya guarantee". Those are fixed too. All three have tests, but we haven't run 100 more.

Later that night we found three more mistakes. The agent took "kal bhi aa sakta hai aur parson bhi" as a promise, it offered a day again right after it was refused, and our code didn't know the spelling "somwar", only "somvaar". Once the referee could read "somwar" too, run 1 went from 93 to 92. The other three runs didn't change. With the first two fixed, 14 new fights were clean by the referee alone. In 7 more that we read, one had the "somwar" mistake and the referee had missed it. After fixing that, we read 5 more and found nothing wrong.

On Dec 29 we read a fight on the live site that the page had scored as clean. "Main part kal market se launga" was saved as the day the AC would be fixed. It's only the day he gets the part. The app, the agent and the referee all know the difference now. None of the 400 fights above has this excuse, so their scores stay the same.

Later that day we read another one. "Mechanic kal aayega" was saved as the day the AC would be fixed, and the page scored it as clean. It's only the day somebody turns up, and "parts kal aayenge" had the same problem. The app, the agent and the referee know the difference now. "Mechanic kal aakar theek kar dega" is still a promise. The new rule found one more in run 3, "bechne wala Monday aayega", so that run went from 98 to 97. The other three didn't change. We haven't run 100 more fights.

`evals/results/dangal.json` has every word of run 4, and the page replays the first fight of each villain from it.

The rules check words, so a new way of dodging can still get past them. They only cover Hindi, in Roman or Devanagari letters.

## Results on Dec 27

With a real key, on code that wasn't committed yet. Claude wrote every question, so this shows that it works and not how well it does with real people.

**Do raaste** (`options.ts`). On the 20 we tuned on: two answers for 10 of 10 choices, and none for 10 of 10 facts. On the 10 held back: 5 of 5 and 5 of 5. The first prompt suggested nothing for any of the 10 choices, so we rewrote it and added checks in code.

**Ek ek karke** (`parts.ts`). 10 of 10 long questions split into the right number of parts, and 5 of 5 single questions stayed whole. It was 4 of 5 at first: "लाल और सफ़ेद में से कौन सा रंग चाहिए?" was cut after "लाल". We added a rule in code for it and ran the same 15 again. None were held back.

## Results on Dec 26

Each live script saves its numbers in `evals/results/`, with the commit and the date. `"changed": true` means the code had edits that weren't committed yet.

With a real key. Claude wrote every example, so these show that things work and not how well they do with real people.

**Products.** Bulbul, Saaras, Prism, 105B, Mayura, Dictate, EmbeddingGemma, and Document AI for reading and translating all answered. Dubbing turned a 10-second Hindi recording into Kannada sound and subtitles in about 40 seconds. A 10-second video worked too, in 41 seconds. The hosted teammate made plans for three test boards in 12 to 17 seconds each, and ignored orders hidden in a quote.

**One recording.** Saaras heard "Pehla switch fridge ke paas lagaiye, sink ke paas mat lagaiye." and Dictate heard the same, writing "1st" for "pehla". The recording isn't in this repo.

**Languages.** In all 11, it spoke a sentence, heard the right day in it, read it as a promise for the right date, obeyed "don't call me again", translated and dictated. That is one sentence for each check. In the first run, four translations were marked wrong because our check didn't know how those languages say "don't". The translations did say it. We fixed the check.

**Search.** 24 made-up statements, 30 held-back questions:

| | Right one first | In the first 3 | MRR | Finds nothing when nothing fits |
|---|---|---|---|---|
| Matching words | 15 | 20 | 0.58 | |
| Meaning and words, no real limit | 25 | 28 | 0.89 | Almost never |
| **Meaning and words, as in the app** | **23** | **25** | **0.80** | **7 of 8** |

The aim was 90% in the first 3. With the limit it's 83%, so it misses. We chose the limit on the other 20 questions and kept it: an answer about wiring to a question about the weather is worse than no answer.

**"This may be the same work".** 12 held-back pairs that are the same, and 12 that aren't:

| | Found | Wrongly joined |
|---|---|---|
| Matching words | 5 | 1 |
| Meaning over 0.8, as we first had it | 12 | 12 |
| **Words, or Prism, as in the app** | **12** | **2** |

**Prism or 105B alone?** 84 replies, 14 of each kind. Claude wrote them before either model saw them, and we changed nothing afterwards:

| | Right | Vague saved as a promise | Missed "stop calling" | Middle time |
|---|---|---|---|---|
| **Prism** | **82** | 0 of 14 | 0 of 14 | 269 ms |
| 105B alone | 78 | 0 of 14 | 1 of 14 | 415 ms |

Prism's stated chance was close to how often it was right (Brier score 0.020, where 0 is perfect). It called "last coat parso khatam" and "samajh lijiye ho hi gaya" finished. The app asks you before it marks anything finished. On 84 replies, four more right is a small lead.

**Answers that are easy to get wrong.** 29 of 29 right in 11 languages, and no wrong date. A page with orders to the AI in it gave one promise and nothing else. This found a real mistake first: a heading took the date of the line below it. We fixed that and added the heading to the check.

**Known to be too careful.** For short lines in a document such as "Tiles kal aa jayengi", Prism often isn't sure it's a promise. The app then leaves the day empty and asks you.

**Blockers.** On 40 made-up graphs, we put the right blocker first in 30 of 30 and found the loop in 10 of 10. Then we played 200 made-up boards for 30 days, twice:

| 200 boards | Calls | Calls to someone who was stuck | Tasks done | Boards finished |
|---|---|---|---|---|
| Call everyone who is late | 2,266 | 1,409 | 968 of 1,208 | 69 of 200 |
| Find the blocker first | 1,762 | 665 | 1,208 of 1,208 | 200 of 200 |

That is 22.2% fewer calls, and 52.8% fewer to someone who can't do anything yet. It's a simulation: in both, people keep their word, you answer within a day, and we stop after three calls to anyone about one task. Calling everyone fails mostly because it uses up those three calls too early. It doesn't show time saved in real life.

## Results so far (Dec 25)

| Check | Result |
|---|---|
| **Ten spoken promises on the live site** | 8 right, 2 with no date, **0 wrong dates**. A synthetic voice, not real people. See [phase-2.md](phase-2.md) |
| **The kitchen story by voice on the live site** | 3 of 3 runs, 9 calls. The same synthetic voice. See [phase-3.md](phase-3.md) |
| Dates, 20 to report | 18 right, 2 with no date so the app asks, **0 wrong dates** |
| Stuck with whom, 20 to report | Historical culprit-only score of 19 right, with 13 right and sure. The current check also scores the reply type. Live on Dec 27: 17 of 20 right, 14 of them sure. The 3 wrong ones were all low confidence, so the app asks you |
| Whole conversations | 9 of 9 in five of six runs, and 8 of 9 in the other. We tuned on these |
| Drafts, 18 to report | 18 right. The 30 we tuned on: 28 right |
| WhatsApp-style voice notes | 4 synthetic Hindi clips in Opus, each as `.ogg` and `.opus`: all 8 gave the right date, or none when none was said. A 31-second one also worked in the browser. No real WhatsApp note yet |

**Drafts:** before the fix, 4 of the first 14 were right. When a message named no work, the form always made some up, usually "Kitchen cabinets" from our own prompt. The first 14 held-back ones were scored three times while we changed how the person is filled in, and got 14 (with an easier check on the person), 11 and 14. In the run that got 11, the model left out names that were there, so now we ask only for what Prism finds. Then a voice note put "Madam" down as the worker, so we fixed that and added four new ones to each set.

**Dates and chains** were scored twice: the second time after a live call showed a wording problem, not because of anything in the 20. Only "stuck with whom" moved, from 12 sure to 13. Dates were scored once more after we started adding up answers that mean the same date, and didn't change. The examples were written by Claude, so treat them as a check that it works and not as proof. Real replies will be messier.
