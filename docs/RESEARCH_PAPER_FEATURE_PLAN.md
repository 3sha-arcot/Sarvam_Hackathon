# Research paper → feature plan

Which paper gives us which feature, what the feature is, and how to build it.

Written on 27 December 2026 against `origin/main` at `34daf51`. **All 18 are now built.** The steps below are the plan as it was written, and [what came out differently](#what-came-out-differently) lists the changes. The longer evidence, and what each study can't tell us, is in [PROCRASTINATION_RESEARCH.md](PROCRASTINATION_RESEARCH.md).

- [All 18 features in one table](#all-18-features-in-one-table)
- [What to build, and when](#what-to-build-and-when)
- [Part 1: when it's you](#part-1-when-its-you)
- [Part 2: when it's them](#part-2-when-its-them)
- [Part 3: keeping the whole job moving](#part-3-keeping-the-whole-job-moving)
- [What came out differently](#what-came-out-differently)
- [Rules for every card](#rules-for-every-card)
- [Ideas we checked and dropped](#ideas-we-checked-and-dropped)
- [Papers added in this plan](#papers-added-in-this-plan)

## All 18 features in one table

R1 to R8 are the first eight ideas, with the same numbers. **R9 to R18 are new.** S is mostly screen code. M also needs a route, a model call or saved data.

| Card | Feature | Paper | What the paper found | Size | Lanes |
|---|---|---|---|---|---|
| **R1** | Kya rok raha hai? | [Steel 2007](https://doi.org/10.1037/0033-2909.133.1.65), [Rozental 2018](https://doi.org/10.3389/fpsyg.2018.01588) | People delay for different reasons. Treatment helps a little on average | S | D |
| **R2** | Do raaste | [CatAlyst 2023](https://doi.org/10.1145/3544548.3581133) | A rough AI draft got 12 people back to work faster than encouragement | M | C, D |
| **R3** | Mera pakka time | [Sheeran 2024](https://doi.org/10.1080/10463283.2024.2334563), [Milkman 2011](https://doi.org/10.1073/pnas.1103170108) | If-then plans help. A date *and time* helped, a date alone didn't clearly | M | D, A, B |
| **R4** | Pakku stops nagging | [Damgaard 2018](https://doi.org/10.1016/j.jpubeco.2017.11.005) | Reminders also drive people away | S | D, B |
| **R5** | Koi baat nahi | [Eckert 2016](https://doi.org/10.1016/j.lindif.2016.10.001), [Wohl 2010](https://doi.org/10.1016/j.paid.2010.01.029) | Handling bad feelings better reduced procrastination | S | D |
| **R6** | Purana saal, purane kal | [Dai 2014](https://doi.org/10.1287/mnsc.2014.1901) | People start new things after a new week, month or year | S | A, D |
| **R7** | Bas do minute | [Ghibellini 2025](https://doi.org/10.1057/s41599-025-05000-w) | People tend to go back to what they started | S | D |
| **R8** | Aapka kal | [Harkin 2016](https://doi.org/10.1037/bul0000025) | Checking progress helps you reach a goal | M | A, D |
| **R9** | Khud ka pakka | [Martin 2012](https://doi.org/10.1258/jrsm.2011.110250) | Patients who wrote down their own appointment missed 18% fewer | S | D |
| **R10** | Kahin atkega toh nahi? | [Kwaśnicka 2013](https://doi.org/10.1080/17437199.2013.766832), [Wang 2021](https://doi.org/10.3389/fpsyg.2021.565202) | Planning for obstacles can help, above all with support | M | A, D |
| **R11** | Aapke baad kaun | [Hallsworth 2015](https://doi.org/10.1371/journal.pone.0137306) | Naming the exact cost of a miss cut missed appointments from 11.1% to 8.4% | S | A, D |
| **R12** | Aaj ya parso? | [Zhu 2018](https://doi.org/10.1093/jcr/ucy008), [Blouin-Hudon 2016](https://doi.org/10.1111/apps.12088) | We chase what feels urgent, not what pays most | S | D |
| **R13** | Kal ka asli hisaab | [Buehler 1994](https://doi.org/10.1037/0022-3514.67.3.366) | People guess too early, unless they use their own past | M | A, D |
| **R14** | Aaram se | [Giurge & Bohns 2021](https://doi.org/10.1016/j.obhdp.2021.08.002) | People think a reply is wanted sooner than it is. One short note helps | S | A, D |
| **R15** | Ek ek karke | [Rai 2023](https://doi.org/10.1037/apl0001040), [Bhattacharjee 2024](https://doi.org/10.1145/3613904.3642081) | Smaller goals raised volunteer hours by 8% | M | C, D |
| **R16** | Kya kaam aaya? | [Lee 2025 (Moa)](https://doi.org/10.2196/53133) | A chatbot with reflection improved time management in a pilot | S | D |
| **R17** | Shukriya | [Kumar & Epley 2018](https://doi.org/10.1177/0956797618772506) | Thanks makes people happier than the sender expects | S | D |
| **R18** | Kitna ho gaya | [Nunes & Drèze 2006](https://doi.org/10.1086/500480) | People finish more often when they can see a start has been made | S | A, D |

**The new idea in R9 to R18:** the first eight features only help *you*. But the carpenter puts things off too. Reply links now reach the real person, so we can help **them** keep their promise as well.

## What to build, and when

**Freeze: Dec 28, 11 PM.** The Phase 4 and 5 gates come first.

| When | Cards | Why these |
|---|---|---|
| **1. Before the freeze** | R1, R2, R5 | One story for the demo: it's you, you hesitate, and it helps you answer |
| **2. Only if those are merged and the gates pass** | R4, R6, R11 | Small. R6 is only useful around New Year |
| **3. After the hackathon** | R10, R3, R9, then the rest | R10 is the strongest: it finds the blocker *before* the promised day |

Who can work at the same time without touching the same files:

| Lane | Person | First | Then |
|---|---|---|---|
| **C** | Pulkit | R2: the function, route, sample answers and test set | R15 |
| **D** | Thrissha | R1 and R5, then the R2 buttons | R6, R9 |
| **A** | Soham | Merge the R2 contract line | R11, R10 |
| **B** | Jashandeep | Finish the Phase 5 voice checks | The Telegram half of R4 and R3 |

Many cards change the red page (`You` in `src/components/Board.tsx`). So R1 first moves its new parts into **`src/components/Stuck.tsx`**, and later cards add to that file. One person at a time.

---

## Part 1: when it's you

### R1. Kya rok raha hai?

**From:** Steel 2007 and Rozental 2018. Bhattacharjee 2024 warns that many questions become another way to delay, so we ask one.

**What it is:** a quiet **Abhi nahi** button on the red page. One tap says why, and each reason leads to a different kind of help.

| You tap | You get |
|---|---|
| Decide nahi ho raha | R2 |
| Sawaal samajh nahi aaya | Their exact words from the call |
| Kuch dekhna ya poochhna padega | R7. Until that's built, a line that says what to check |
| Abhi time nahi hai | R3. Until that's built, Pakku's normal reminder form |
| Bas mann nahi hai | R5 |

**Build it:**
1. Add `src/components/Stuck.tsx` with the button and five choices. Show it in `You`, under *Send my answer*.
2. For "their exact words", call `GET /api/tasks/{id}/history` for the task that is waiting for this one (`blockedBy === task.id`). Show the newest line with a `quote` and `actor: "them"`. Hide this choice if there isn't one.
3. Keep the choice in the component. No model, no route, no database.

**Test:** add the five taps to the kitchen story walk in `scripts/browser.mjs`. Check it by keyboard and at phone width.

**Done when:** every tap leads somewhere, and closing it changes nothing on the board.

### R2. Do raaste

**From:** CatAlyst 2023. The draft doesn't have to be good. It has to be easier to fix than an empty box.

**What it is:** two short draft answers, plus **Kuch aur**. Tapping one fills the text box. You edit and send it yourself.

> *Switch kahan lagane hain?* → **Fridge ke paas** · **Counter ke upar** · **Kuch aur**

**Build it:**
1. **C:** `src/understand/options.ts`, using `askJson`. It gets only the question and title, marked as data. It returns `{ kind: "choice" | "fact", options: string[] }`.
2. **C:** plain code then throws away a draft that has a digit, price or link, is over 80 letters, or repeats another. If `kind` is `fact` or fewer than two are left, return none.
3. **C:** `src/app/api/intake/options/route.ts`. Copy the checks from `src/app/api/intake/dictate/route.ts`: it must be your task, open, and waiting for you. Run it inside `paid(who, "read", 1, …)`.
4. **C:** with `SARVAM_FAKE=1`, return two fixed drafts with `sample: true`.
5. **D:** the buttons in `Stuck.tsx`, with "This is a draft. Check it."
6. **A:** add the route to `docs/CONTRACTS.md`.

**If it fails:** say "Sujhaav abhi nahi mil rahe. Aap likh sakte hain." The text box always works.

**Test:** unit tests for step 2, including a question that tries to give orders. Then `evals/options.ts` with 20 made-up questions: 10 that are a choice, and 10 that need a fact only you know, such as a measurement.

**Done when:** no draft states an invented fact, and the real count is written down, such as "17 of 20".

### R3. Mera pakka time

**From:** Sheeran 2024 and Milkman 2011. The pet as an unusual cue comes from [Rogers 2016](https://doi.org/10.1177/0956797616643071).

**What it is:** we ask others for a real day, so now the app asks you. You pick a moment and a time: *"Khaane ke baad, raat 9 baje, main switch ka jawab doonga."* Pakku says it back once and reminds you in those words.

You can also pair it with something nice: **"Chai ke saath."** In a trial with 6,792 people, audiobooks plus the advice to save them for workouts raised weekly workouts by 10 to 12%. The advice added only a little beyond the audiobook ([Kirgios 2020](https://doi.org/10.1016/j.obhdp.2020.09.003)).

**Build it:**
1. **D:** add `taskId?: string` to `Reminder` in `src/components/pet/mood.ts`.
2. **A:** add the same to `PetCopy` in `src/core/pet-copy.ts`, and to the check in `src/app/api/account/pet/route.ts`. Without that, the check silently drops it.
3. **D:** in `Stuck.tsx`, four moments (*khaane ke baad, chai ke saath, kaam ke baad, sone se pehle*) and a time. `readWhen` reads typed times. No time means we ask, never guess.
4. **D:** in `Pet.tsx`, the reminder opens `/board#task-{taskId}`. If that task is no longer open, remove the reminder quietly.
5. **B:** in `src/bot/reminders.ts`, a reminder with a `taskId` gets an **Answer it** button that sends `answer:{taskId}`. `src/bot/handle.ts` already handles it.

**Watch out:** reminders use the real clock and the sample story doesn't, so the sample says so. A line for the person waiting ("Jawab raat 9 baje tak") is only there to copy.

**Done when:** it takes three taps, Telegram and the site both open the right question, and answering early cancels it.

### R4. Pakku stops nagging

**From:** Damgaard 2018, and [Karlan 2016](https://doi.org/10.1287/mnsc.2015.2296), where extra late reminders added nothing measurable.

**What it is:** after two snoozes there is no third. Pakku asks *Kya rok raha hai?* or offers **Rehne do**.

**Build it:**
1. **D:** add `snoozes?: number` to `Reminder`, to `PetCopy` and to the route's check. `snooze()` in `Pet.tsx` adds one.
2. **D:** at two, replace the snooze button. A reminder tied to a task opens R1. Any other offers **Ho gaya** and **Rehne do**.
3. **B:** do the same for the `later:` button in `src/bot/reminders.ts` and `src/bot/handle.ts`.

**Done when:** a test in `src/components/pet/pet.test.ts` and one in `src/bot/bot.test.ts` show that a third snooze is never offered.

### R5. Koi baat nahi

**From:** Eckert 2016 (a trial) and Wohl 2010 (a link, not proof of a cause).

**What it is:** a kind line and one small step, instead of guilt: *"Koi baat nahi. Ek jawab, aur kaam phir chal padega."*

**Build it:**
1. Add a `stuck` moment to the three voices in `src/components/pet/lines.ts`, and use the same words in `Stuck.tsx`.
2. After "Bas mann nahi hai", show the line and then R2.
3. Read every `late` line again. The default voice must never blame. *Strict mummy* stays a joke you choose.

**Not this:** no advice about feelings, and no model writes these lines.

**Done when:** a test checks that every voice has the new moment, and each line ends with something to do.

### R6. Purana saal, purane kal

**From:** Dai 2014. It watched what people did, so it doesn't prove that a card works.

**What it is:** from Dec 29 to Jan 3, one card with the answers you still owe. The one that frees the most work comes first.

**Build it:**
1. **A:** `src/core/new-year.ts` with `yearEnd(state)`. It returns `null` outside those days or when you owe nothing. Otherwise it returns the count and the order from `impacts()`. Use `state.today`, never `new Date()`.
2. **D:** the card in `TodayPanel.tsx`. Closing it is remembered in the browser.

**Done when:** tests cover Dec 28, Dec 29, Jan 3, Jan 4 and an empty list.

### R7. Bas do minute

**From:** Ghibellini 2025. **Nobody tested a two-minute timer**, so this one is our guess.

**What it is:** for an answer that needs a look first. *"Bas do minute. Sirf naap lo."* Then **Ho gaya**, **Thoda aur** or **Baad mein**.

**Build it:** save a Pakku reminder that is due in two minutes, with the `taskId` from R3. *Ho gaya* opens the text box, *Thoda aur* adds two minutes, and *Baad mein* opens R3. Lane D.

**Done when:** it survives a change of page, and stopping early costs nothing.

### R12. Aaj ya parso?

**From:** Zhu 2018 (urgency beats importance) and Blouin-Hudon 2016 (picturing your future self). Using them here is **our own step**. Neither tested a line like this.

**What it is:** the price of waiting, at the moment you choose: *"Aaj jawab: kitchen 5 January. Do din baad: 7 January. (Aapke andaaze se)"*

**Build it:**
1. `GET /api/scenarios` gives your saved plans. Find one whose `pathTo(state.tasks, goal)` includes this task.
2. `forecast()` in `src/core/recovery.ts` already returns `finish` and `delayed`, which is two days later. Show both.
3. No saved plan, or `forecast` gives `null`? Show nothing. Never invent a date.

Lane D only.

**Done when:** the dates match the What if panel for the same plan.

### R15. Ek ek karke

**From:** Rai 2023 and Bhattacharjee 2024, whose experts suggested showing the next step in detail and the rest later.

**What it is:** *"Switch kahan, kitne, aur kaunsa colour?"* becomes three small questions, one at a time. It also stops the electrician having to ask again because you only answered half.

**Build it:**
1. **C:** `src/understand/parts.ts` splits a question into at most three parts. Plain code keeps a part only if its exact words are in the question. If any part fails, show one box as now. (Don't use `exactQuote` for this: when nothing matches, it returns another line instead of refusing.)
2. **D:** show one part at a time with "1 of 3". Skipping is allowed.
3. Code joins the answers in order, within the 300 letters the answer route accepts. You see the whole text before you send it.

**Test:** 15 made-up questions, five of them with only one part. Splitting a single question counts as a mistake.

**Done when:** no part contains words that weren't asked.

### R16. Kya kaam aaya?

**From:** Lee 2025. Moa had people watch themselves, pick a strategy and look back. Its effect on procrastination itself was mixed.

**What it is:** after you tapped **Abhi nahi** and answered later, one question: *"Kis se kaam bana?"* Next time, the help that works for you comes first.

**Build it:** count what helped, in `src/components/pet/store.ts`. After three answers, sort the choices in R1 by it. It stays in this browser and isn't added to `SHARED`. Settings gets a reset. Lane D.

**Done when:** the order changes only after three answers, and nothing is sent to the server.

---

## Part 2: when it's them

These use the page a person opens from your link (`src/components/ReplyPage.tsx`). They don't change the voice agent's script. That would need a new version and a new round of test calls.

### R9. Khud ka pakka

**From:** Martin 2012. At a UK nurse clinic, patients who wrote the date on their own card missed 18% fewer appointments than in the six months before. There was no random control group. In the same project, asking people to write down a *reference number* was followed by **more** missed appointments. So it has to be the date.

**What it is:** when you suggest a date, today they can agree with one tap. Instead, they choose the day themselves and send a sentence in their own name:

> *Main* **[ day ]** *tak kaam kar dunga.*

**Build it:**
1. In `ReplyPage.tsx`, show your suggested date as words. Leave the date field empty.
2. The button repeats their choice: *"Haan, main budhvaar, 30 December tak kar dunga."*
3. It still sends `{ date }`, so the server and your final check stay the same.

**Watch out:** this adds a step. If fewer people reply, put the one-tap button back.

**Done when:** no date is chosen for them, and the reply walks in `scripts/browser.mjs` pass.

### R10. Kahin atkega toh nahi?

**From:** Kwaśnicka 2013 and Wang 2021. Planning for obstacles helps in some studies. Wang found a small to medium effect (g = 0.336) and says the real one may be smaller.

**What it is:** today we learn that the wiring isn't done *after* the promised day. This asks right after they give a date: **"Kisi cheez ka intezaar toh nahi?"**

*Nahi, sab theek hai* · *Customer se jawab chahiye* · *Doosra kaam pehle hoga* · *Saamaan aana baaki hai*

**In our own demo story, this could bring up the missing wiring on day one**, if the carpenter says so.

**Build it:**
1. **D:** the four choices under the date, plus an optional line: "Kya chahiye?" Skipping is fine.
2. **A:** `POST /api/reply/[token]` accepts `needs` (one of four words) and `note` (up to 200 letters). Save them in the `reply` record's `data` in `src/db/items.ts`, which needs no migration.
3. **A:** `listReplies` passes them on. Add both fields to `src/core/reply-types.ts`.
4. **D:** `Answered` in `Replies.tsx` shows: *"They gave a day, but may need something from you."* You can press **Add it to my board**.
5. The button is only for the two middle choices, and uses the existing `POST /api/tasks/link` after you've checked it. If it's you, their note becomes your question. If it's another worker, you must fill in who, because the route needs a name. For missing material, just show the note.
6. Confirm their date first, then add the blocker. The date stays, and `riskOf` already warns when something is due soon and still blocked.

**Watch out:** their note is data. It never creates a task by itself, and never contacts anyone.

**Done when:** a walk shows the blocker reaching the board before the promised day, and only after your yes.

### R11. Aapke baad kaun

**From:** Hallsworth 2015, two trials with about 20,000 people. Naming the exact cost worked. Saying the same thing in general terms worked less well (9.9% missed, against 8.2%).

**What it is:** one true line in the message with your link: *"Iske baad kitchen cabinets ka kaam shuru hoga."*

**Build it:**
1. **A:** in `src/db/replies.ts`, find open tasks with `blockedBy === taskId`. Return the line separately, using the **task title only**, never a person's name.
2. **D:** in `LinkDialog`, a tick box that is **off** at first. You see the full message before you share it.
3. Only Hindi and English for now, until someone who speaks the other languages has checked it.

**Watch out:** the page itself promises that nothing else from your board reaches them. This line is the one exception, and you choose it each time. No line if nobody is waiting. Never "you're holding everyone up".

**Done when:** tests show that it's off by default, contains no names, and is missing when nobody waits.

### R14. Aaram se

**From:** Giurge & Bohns 2021, eight studies with 4,004 people. It was about work emails outside office hours, not workers' messages.

**What it is:** say how soon you need a *reply*: **Aaj** · **Kal tak** · **Jab time mile**. The message adds, for example: *"Jawab kal tak de dein, koi jaldi nahi."*

**Build it:** an optional choice in `LinkDialog`, passed to `makeLink`, which adds a fixed line. Links work for two days, so never offer longer. Lanes A and D.

**Done when:** no choice means today's message, unchanged.

### R17. Shukriya

**From:** Kumar & Epley 2018, three experiments with gratitude letters. It shows that people *like* being thanked. It doesn't show that they will be on time next time.

**What it is:** when someone finishes on time, offer a thank-you to share: *"Shukriya! Cabinets time par lag gaye."* So far, we only write to people when something is late.

**Build it:** after **Ho gaya** on a task that was done by its promised day, show the text with the same WhatsApp and copy buttons as `LinkDialog`. Fixed words and no model. You send it. Never offer it for someone who asked not to be contacted. Lane D.

**Done when:** it doesn't appear for late work, for your own tasks or after an opt-out.

---

## Part 3: keeping the whole job moving

### R8. Aapka kal

**From:** Harkin 2016, 138 studies, mostly about health.

**What it is:** a line in My Kal report: *"Log aapke jawab ka 2 din intezaar karte hain."*

**Build it:**
1. **A:** `src/core/waited.ts` works out the middle value (median) of the days between two lines in a "you" task's history: `task_added` and `answer_approved`. Both already store `storyDay`.
2. **A:** `src/app/api/state/waits/route.ts` reads those events for this board only.
3. **D:** show it in `Recovery.tsx` once there are two answers. Only you see it.

**Done when:** tests cover no answers, one, two and a same-day answer.

### R13. Kal ka asli hisaab

**From:** Buehler 1994. People's guesses were too early, until they were told to connect them to their own past. People also guess too *late* for others, so this must show real numbers and not a feeling.

**What it is:** in Recovery: *"Aapke pichhle 4 kaam aam taur par 3 din khiske. 3 din jod dein?"*

**Build it:**
1. **A:** `src/core/slip.ts`. For each finished task with a date, count the days from its first promised day to its last one. Return the median and how many tasks it is based on, or `null` below three.
2. **D:** a button in `Recovery.tsx` adds those days to the last step of the estimate. It changes the estimate only, never a promise.

**Watch out:** count the whole board, **never one person**. We don't score people.

**Done when:** tests cover fewer than three tasks, no delay, and dates that moved earlier.

### R18. Kitna ho gaya

**From:** Nunes & Drèze 2006. They gave people a head start that wasn't real. **We won't do that.** We only count real steps.

**What it is:** *"4 mein se 2 ho gaye"* above the chain, so a stuck job doesn't look like it never started.

**Build it:** `pathTo` leaves out finished steps, so add `progressOf(tasks, id)` to `src/core/recovery.ts`. It follows `blockedBy`, counts finished and all steps, and stops at a loop. Show it in `Board.tsx` for chains of two or more. Lanes A and D.

**Done when:** tests cover a loop, one task and a finished chain.

---

## What came out differently

- **R2:** asked whether a question needed a fact, the model said yes every time. It now says `choice` or `fact`, and code also refuses numbers, days, prices and links.
- **R4:** the Telegram bot has no "Kya rok raha hai?", so there the last step is **Answer it** or **Rehne do**.
- **R6:** the card needs two answers you owe. With one, the red page already says it.
- **R10:** "material hasn't come" is shown to you but has no button to add it, because there is no person to link.
- **R11 and R14:** the extra lines are only offered in Hindi and English. Nobody has checked them in other languages.
- **R15:** it starts when you press **Ek ek karke jawab do**, and not by itself, because it uses a Sarvam request. A lone first word is never a part.
- **R16:** it asks about the help you opened, and only that.
- **R18:** it says nothing until one step is finished.

## Rules for every card

These come from [AGENTS.md](../AGENTS.md):

- The AI suggests and **code decides**. No model starts a call, sets a date or sends anything.
- An unclear date stays `null`. "Today" is passed in.
- One contact a day, three for each task. An opt-out is permanent and wins over everything here.
- Everything works by typing. Sample results say "Sample".
- One card is one PR, on a branch such as `c/R2-do-raaste`. Run `npm run check`, and `npm run test:browser` if a screen changed.
- Shared files (`src/contracts/`, `docs/CONTRACTS.md`) go through lane A.

**How we'll know if it helps:** with five people, count how many answer at the red page, how many tap **Abhi nahi**, and how many of those still answer. Report it as "3 of 5". Without a comparison group, never say that a feature *causes* anything.

**What we can say in public:** "based on published research". Not "proven".

## Ideas we checked and dropped

| Idea | Why not |
|---|---|
| **"Imagine it already failed" finds 30% more problems** (the premortem) | Often credited to [Mitchell 1989](https://doi.org/10.1002/bdm.3960020103). Its own abstract says that looking back from the future had **little influence**. R10 asks a plain question instead |
| **Working alongside someone** ("body doubling"), with Pakku sitting with you | Popular, but the evidence is small and mixed. [One 2025 study](https://arxiv.org/abs/2509.12153) of 18 adults with ADHD found that it helped in a virtual reality task. The same paper lists three studies that found no clear effect. None of them was about procrastination |
| **Self-set deadlines** | The famous study was [retracted](https://doi.org/10.1177/09567976261488042) in September 2026 |
| **Pay a penalty** | [Bai 2021](https://doi.org/10.1162/rest_a_00938): in rural India people paid, still didn't go, and lost money |
| **Audio of your future self** | Blouin-Hudon 2016 used recordings twice a week for four weeks. That's too much to ask for one answer, so R12 takes only the idea |
| **Fake progress, streaks, public shame** | They mislead or add guilt |

## Papers added in this plan

The other papers are listed in [PROCRASTINATION_RESEARCH.md](PROCRASTINATION_RESEARCH.md#the-papers). None of the papers below is marked as retracted in OpenAlex, checked on 27 December 2026.

| Paper | Kind of study | Read |
|---|---|---|
| [Martin et al. 2012](https://doi.org/10.1258/jrsm.2011.110250), *Journal of the Royal Society of Medicine* | Before and after, UK clinics, no random control group | Parts of the full text |
| [Hallsworth et al. 2015](https://doi.org/10.1371/journal.pone.0137306), *PLOS ONE* | Two randomised trials, 10,111 and 9,848 people | Abstract |
| [Kwaśnicka et al. 2013](https://doi.org/10.1080/17437199.2013.766832), *Health Psychology Review* | Review of 11 papers, results vary | Abstract |
| [Wang et al. 2021](https://doi.org/10.3389/fpsyg.2021.565202), *Frontiers in Psychology* | Meta-analysis, 21 studies, some publication bias | Abstract |
| [Buehler et al. 1994](https://doi.org/10.1037/0022-3514.67.3.366), *Journal of Personality and Social Psychology* | Five studies | Abstract |
| [Giurge & Bohns 2021](https://doi.org/10.1016/j.obhdp.2021.08.002), *Organizational Behavior and Human Decision Processes* | Eight experiments, 4,004 people | Abstract |
| [Kumar & Epley 2018](https://doi.org/10.1177/0956797618772506), *Psychological Science* | Three experiments | Abstract |
| [Nunes & Drèze 2006](https://doi.org/10.1086/500480), *Journal of Consumer Research* | Experiments. We found no independent repeat | Abstract |
| [Blouin-Hudon & Pychyl 2016](https://doi.org/10.1111/apps.12088), *Applied Psychology* | Randomised, 193 students | Abstract |
| [Kirgios et al. 2020](https://doi.org/10.1016/j.obhdp.2020.09.003), *Organizational Behavior and Human Decision Processes* | Field experiment, 6,792 people | Abstract |
| [Mitchell et al. 1989](https://doi.org/10.1002/bdm.3960020103), *Journal of Behavioral Decision Making* | Two experiments | Abstract |
