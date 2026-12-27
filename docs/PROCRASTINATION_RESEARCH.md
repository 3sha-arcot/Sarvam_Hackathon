# What research says about procrastination, and what we should build

Written on 27 December 2026, against `origin/main` at `ff4d5e2`. These were proposals. They have since been built: see [RESEARCH_PAPER_FEATURE_PLAN.md](RESEARCH_PAPER_FEATURE_PLAN.md).

**Features freeze on Dec 28 at 11 PM**, so the ideas are small and reuse code we already have.

**How to build each one, plus ten more features:** [RESEARCH_PAPER_FEATURE_PLAN.md](RESEARCH_PAPER_FEATURE_PLAN.md).

- [The short version](#the-short-version)
- [The gap in our app](#the-gap-in-our-app)
- [Features to build](#features-to-build)
- [What we already do that research supports](#what-we-already-do-that-research-supports)
- [What we should not build or say](#what-we-should-not-build-or-say)
- [The papers](#the-papers)
- [Demo, test and README words](#demo-test-and-readme-words)

## The short version

Our track is **Stop Procrastinating**. Today Kal Pakka is very good at finding out *who* is procrastinating. When the answer is **"Asli kal: aap"**, it gives you one empty text box. If you think "I'll answer kal", nothing helps you.

**The proposal: when it's you, help you do it now.** Build these in order, and stop wherever time runs out.

| # | Feature | In one line | Size | Main evidence |
|---|---|---|---|---|
| 1 | **Kya rok raha hai?** | "Not now" asks one question: what's in the way? | S | Steel 2007, Rozental 2018 |
| 2 | **Do raaste** | The empty box becomes two draft answers you can edit | M | CatAlyst 2023 |
| 3 | **Mera pakka time** | "After dinner, at 9, I'll answer." Pakku holds you to it | M | Sheeran 2024, Milkman 2011 |
| 4 | **Pakku stops nagging** | After two snoozes it asks what's wrong, and doesn't ring again | S | Damgaard 2018, Karlan 2016 |
| 5 | **Koi baat nahi** | A late answer gets a kind line, never guilt | S | Eckert 2016, Wohl 2010 |
| 6 | **Purana saal, purane kal** | A New Year card with the decisions you still owe | S | Dai 2014 |
| 7 | **Bas do minute** | Start with two minutes, for decisions that need some work first | S | Ghibellini 2025 |
| 8 | **Aapka kal** | How long people waited for *you*, in My Kal report | M | Harkin 2016 |

S is mostly screen code. M also needs a route, a model call or saved data.

**If we build only two, build 1 and 2.** They fit in the demo right after the red page.

> **Warning for the video, README and judges' questions:** don't cite the famous "deadlines beat procrastination" study by Ariely and Wertenbroch (2002). It was [**retracted on 2 September 2026**](https://doi.org/10.1177/09567976261488042). Many articles and AI tools still repeat it.

## The gap in our app

We read the current code to see what happens after the page turns red.

| Moment | What the app does now | What is missing |
|---|---|---|
| The page turns red | Shows the question, a text box and a mic ([Board.tsx](../src/components/Board.tsx), `You`) | Help if you can't decide, or don't understand the question |
| You leave without answering | Keeps your unsent text in that tab | It never asks why, or when you'll do it |
| Later | Pakku mentions it once ([Pet.tsx](../src/components/pet/Pet.tsx)). Telegram adds it to the morning message, if you connected it | A time that *you* chose |
| You snooze a reminder | "10 min aur", as often as you like | Noticing that snoozing isn't working |
| Much later | My Kal report counts "Decisions waiting for you" | How long others have waited for you |

Four things predict procrastination strongly, in a review of 691 correlations ([Steel 2007](https://doi.org/10.1037/0033-2909.133.1.65)). Each one points at a feature:

| What predicts it | How it sounds at our red page | Feature |
|---|---|---|
| The task is unpleasant | "I'll look bad. I'm already late" | 5 |
| The reward is far away | "The kitchen is weeks away anyway" | 3, 6 |
| You doubt you can do it | "I don't know where switches should go" | 1, 2, 7 |
| You're impulsive or distracted | "Haan haan, later" | 3, 4 |

## Features to build

Every feature keeps the rules in [AGENTS.md](../AGENTS.md): the AI suggests, **code decides**, and nothing is sent until you press the button. Each one also works by typing.

### 1. Kya rok raha hai?

**What you see:** next to *Send my answer* there is a quiet button, **Abhi nahi**. It asks one question, with one tap to answer:

| You tap | What happens |
|---|---|
| **Decide nahi ho raha** | Opens *Do raaste* (2) |
| **Sawaal samajh nahi aaya** | Shows their exact words from the call, from the task's history |
| **Kuch dekhna ya poochhna padega** | Opens *Bas do minute* (7) |
| **Abhi time nahi hai** | Opens *Mera pakka time* (3) |
| **Bas mann nahi hai** | A kind line (5), then the smallest next step |

**Why:** people put things off for different reasons, so one reminder can't fit all of them. Treatments for procrastination help a little on average (g = 0.34), and those using CBT helped more (g = 0.55, from only three studies) ([Rozental 2018](https://doi.org/10.3389/fpsyg.2018.01588)). In interviews, students and experts worried that many questions become a new way to procrastinate, so we ask **one** ([Bhattacharjee 2024](https://doi.org/10.1145/3613904.3642081)).

**How:** plain code maps each tap to a screen. No model, and no database change. Lane D.

**Done when:** all five taps lead somewhere useful, and closing it changes nothing on the board.

### 2. Do raaste

**What you see:** for "Switch kahan lagane hain?", two drafts appear:

- *Fridge ke paas, do switch*
- *Counter ke upar, do switch*

There is also **Kuch aur**. Tapping one puts it in the text box, where you change it and press send yourself.

**Why:** in a small study (12 people), an AI showed distracted workers a rough continuation of their own work. They got back to it faster than with encouraging messages, even though the draft wasn't good enough to use as it was ([CatAlyst 2023](https://doi.org/10.1145/3544548.3581133)). An empty box is the hard part. Something to correct is easier.

**Be careful:** don't say "fewer choices stops procrastination". That older finding did badly in 40 replications ([Evangelidis 2022](https://doi.org/10.1287/mnsc.2022.4484)).

**How:**
- Lane C: a function in `src/understand/` using `askJson`, like the one in `src/app/api/recovery/route.ts`. It gets the question and task title only. Put the route under `src/app/api/intake/`, which lane C already owns.
- Drafts must not invent prices, dates, sizes or anything anyone said. If the question needs a fact only you know, it returns nothing and the screen says so.
- It runs inside `paid(who, "read", 1, …)`, which we estimate at 5 paise.
- `SARVAM_FAKE=1` returns drafts marked "Sample".
- Lane D: the buttons, with the same "This is a draft" note that spoken answers have.

**Done when:** 20 made-up questions give sensible drafts or none, no draft contains an invented fact, and we report the real count.

### 3. Mera pakka time

**What you see:** you ask others for a real day. Now the app asks you: **"Aap kab batayenge?"** You pick a moment and a time:

> *Jab* **khana kha loon**, raat 9 baje, *tab* **switch ka jawab doonga.**

Pakku reads it back once, then reminds you in **your own words**. If you like, copy a line for the person waiting: "Jawab aaj raat 9 baje tak."

**Why:**
- Plans in the form "if X, then I'll do Y" helped across 642 tests (d from 0.27 to 0.66). They worked better in the if-then form, when rehearsed, and for people who really wanted the goal ([Sheeran 2024](https://doi.org/10.1080/10463283.2024.2334563)).
- **The time matters.** In a company's flu shot drive, writing down a date *and time* raised vaccinations by 4.2 points, from 33.1%. A date alone made no clear difference ([Milkman 2011](https://doi.org/10.1073/pnas.1103170108)).
- A distinctive cue works better than an ordinary one ([Rogers 2016](https://doi.org/10.1177/0956797616643071)). A nervous paper pet is fairly distinctive.
- Students said they'd procrastinate less when others depended on them, and even less after actively committing to finish on time. These were imagined situations, not real work ([Koppenborg 2022](https://doi.org/10.1007/s11218-021-09682-3)).

**The evidence against it:** plans did nothing for repeated gym visits ([Carrera 2018](https://doi.org/10.1016/j.jhealeco.2018.09.002)), or for students' procrastination over three weeks ([Gustavson 2017](https://doi.org/10.1016/j.lindif.2017.01.010)). So use it for **one answer**, not for building habits.

**How:** it's a Pakku reminder, so most of it exists. `readWhen` in `src/components/pet/when.ts` already reads "raat 9 baje", and Telegram already rings for signed-in people. Add an optional `taskId` to the reminder so it opens the right question. That also changes the check in `src/app/api/account/pet/route.ts`. Lanes D and A.

- If there's no clear time, ask. Never guess.
- The line for the other person is only copied. The app never sends it, because our agent must not promise things for you.
- Reminders use the real clock, not the story's. The sample board has to say so.

**Done when:** you can set it in three taps, the reminder opens the question, and answering early removes it.

### 4. Pakku stops nagging

**What you see:** you snooze the same thing twice. Pakku doesn't offer a third "10 min aur". It asks *Kya rok raha hai?* (1), with **Rehne do** to drop the reminder.

**Why:** a charity's reminders raised donations, and also made more people unsubscribe ([Damgaard 2018](https://doi.org/10.1016/j.jpubeco.2017.11.005)). With savings customers at three banks, reminders helped, but extra late ones added nothing the researchers could find ([Karlan 2016](https://doi.org/10.1287/mnsc.2015.2296)).

**How:** count snoozes on the reminder. `popsFor` in `mood.ts` already limits how often Pakku speaks. Lane D, and lane B for the Telegram buttons.

**Done when:** a test shows that the third snooze is never offered.

### 5. Koi baat nahi

**What you see:** if you come back late, the red page doesn't count your days of shame. It says: *"Koi baat nahi. Ek jawab, aur kaam phir chal padega."*

**Why:** procrastination is partly a way to escape a bad feeling ([Sirois 2013](https://doi.org/10.1111/spc3.12011)). Training people to handle unpleasant feelings reduced procrastination in a randomised trial ([Eckert 2016](https://doi.org/10.1016/j.lindif.2016.10.001)). Students who forgave themselves for putting off one exam put off the next one less. That study only shows a link, not a cause ([Wohl 2010](https://doi.org/10.1016/j.paid.2010.01.029)).

**How:** a few lines in `src/components/pet/lines.ts` and the board. Plain words, written by us and never by a model. Keep *Strict mummy* as a joke you choose, never the default. Lane D.

**Done when:** no default line blames you, and every one ends with something you can do.

### 6. Purana saal, purane kal

**What you see:** from Dec 29 to Jan 3 the board shows one card: *"3 jawab, aur 2026 ke kal khatam."* Under it are the decisions you still owe, with the one that frees the most people first. You can close it for good.

**Why:** gym visits, searches for "diet" and new commitments all go up after a new week, month or year ([Dai 2014](https://doi.org/10.1287/mnsc.2014.1901)). That study watched what people did, so it doesn't prove that a card like ours works. It also fits a *Year-End* Hackathon.

**How:** `impacts()` in `src/core/impact.ts` already sorts the list. Use the board's own `today`, never `new Date()`. Hide the card when you owe nothing. Lane D.

**Done when:** it shows only on those days, with a real count.

### 7. Bas do minute

**What you see:** some answers need a look first, such as measuring a wall. Pakku offers: *"Bas do minute. Sirf dekh lo."* A two-minute timer runs. Then: **Ho gaya**, **Thoda aur** or **Baad mein**.

**Why:** people tend to go back to a task they have started ([Ghibellini 2025](https://doi.org/10.1057/s41599-025-05000-w)). Splitting a big goal into smaller ones raised volunteer hours by 8% among 9,108 people ([Rai 2023](https://doi.org/10.1037/apl0001040)). **Neither study tested a two-minute timer**, so this is our guess.

**How:** a Pakku reminder that is due in two minutes. Lane D.

**Done when:** the timer survives a page change, and stopping early has no penalty.

### 8. Aapka kal

**What you see:** one new line in My Kal report: *"Log aapke jawab ka 2 din intezaar karte hain."* Tap it to see which answers.

**Why:** checking your progress helps you reach a goal (d = 0.40, 138 studies, 19,951 people), and more so when it's written down. Most of those studies were about health ([Harkin 2016](https://doi.org/10.1037/bul0000025)).

**How:** the history has the day a blocker was linked (`blocker_linked`) and the day you answered (`answer_approved`). Plain code subtracts them. Show it only to the owner, and only after two answers. There is no score. Lane A, then D.

**Done when:** tests cover no answers, one answer and a same-day answer.

## What we already do that research supports

We can say these today, without building anything.

| In the app now | What it matches |
|---|---|
| "The electrician and the carpenter are both waiting for you" | Depending on each other goes with less procrastination (Koppenborg 2022) |
| It puts the answer that frees the most work first | People drift to what is *urgent* over what is *important* ([Zhu 2018](https://doi.org/10.1093/jcr/ucy008)) |
| One call a day, three for each task, and Pakku goes quiet | Reminders have hidden costs (Damgaard 2018) |
| My Kal report, and torn paper when you finish early | Tracking progress helps (Harkin 2016) |

## What we should not build or say

| Tempting idea | Why not |
|---|---|
| "Research shows that deadlines beat procrastination" | The study behind it is **retracted**. A new version [found almost no effect](https://doi.org/10.1177/09567976261460772) |
| Pay a penalty if you're late | In rural India, people paid for commitment contracts, still didn't go to the doctor, and lost money ([Bai 2021](https://doi.org/10.1162/rest_a_00938)). Payments are also outside our scope |
| An AI therapist for procrastination | In a trial with 62 students, 43.1% reported unwanted effects, whether they chatted with ChatGPT-4 or a human ([Hennemann 2026](https://doi.org/10.1177/20552076261450336)). Experts in Bhattacharjee 2024 also advised against it |
| "Unfinished tasks stick in your memory" (Zeigarnik) | A 2025 review found no such memory advantage. Only the pull to *resume* held up (Ghibellini 2025) |
| Broken streaks, public shame, rating people | Guilt feeds the problem, and we already rule out public ratings |
| More reminders | See feature 4 |

## The papers

"Read" says how much of each paper we checked. **Nobody has read all of these in full**, so open a paper before quoting more than what is here.

| Paper | Kind of study | Read |
|---|---|---|
| [Steel 2007](https://doi.org/10.1037/0033-2909.133.1.65), *Psychological Bulletin* | Meta-analysis, 691 correlations | Abstract |
| [Sirois & Pychyl 2013](https://doi.org/10.1111/spc3.12011), *Social and Personality Psychology Compass* | Review and theory | Abstract |
| [Rozental et al. 2018](https://doi.org/10.3389/fpsyg.2018.01588), *Frontiers in Psychology* | Meta-analysis, 12 trials, 718 people | Abstract |
| [Eckert et al. 2016](https://doi.org/10.1016/j.lindif.2016.10.001), *Learning and Individual Differences* | Three studies, one a randomised trial | Abstract |
| [Wohl et al. 2010](https://doi.org/10.1016/j.paid.2010.01.029), *Personality and Individual Differences* | Followed students, no experiment | [Summary by the British Psychological Society](https://bps.org.uk/research-digest/cure-procrastination-forgive-yourself) |
| [Sheeran et al. 2024](https://doi.org/10.1080/10463283.2024.2334563), *European Review of Social Psychology* | Meta-analysis, 642 tests | Abstract |
| [Milkman et al. 2011](https://doi.org/10.1073/pnas.1103170108), *PNAS* | Field experiment | Abstract |
| [Carrera et al. 2018](https://doi.org/10.1016/j.jhealeco.2018.09.002), *Journal of Health Economics* | Field experiment, 877 people, **no effect** | Abstract |
| [Gustavson & Miyake 2017](https://doi.org/10.1016/j.lindif.2017.01.010), *Learning and Individual Differences* | Experiment, 177 people, **no effect** | Abstract |
| [Rogers & Milkman 2016](https://doi.org/10.1177/0956797616643071), *Psychological Science* | Lab and field experiments | Abstract |
| [Koppenborg & Klingsieck 2022](https://doi.org/10.1007/s11218-021-09682-3), *Social Psychology of Education* | Imagined situations, 320 and 193 students | Abstract |
| [Damgaard & Gravert 2018](https://doi.org/10.1016/j.jpubeco.2017.11.005), *Journal of Public Economics* | Two field experiments | Abstract |
| [Karlan et al. 2016](https://doi.org/10.1287/mnsc.2015.2296), *Management Science* | Field experiments at three banks | Abstract |
| [Harkin et al. 2016](https://doi.org/10.1037/bul0000025), *Psychological Bulletin* | Meta-analysis, 138 studies | Abstract |
| [Dai et al. 2014](https://doi.org/10.1287/mnsc.2014.1901), *Management Science* | Three studies of existing data | Abstract |
| [Rai et al. 2023](https://doi.org/10.1037/apl0001040), *Journal of Applied Psychology* | Field experiment, 9,108 people | Abstract |
| [Ghibellini & Meier 2025](https://doi.org/10.1057/s41599-025-05000-w), *Humanities and Social Sciences Communications* | Meta-analysis | Abstract |
| [Zhu et al. 2018](https://doi.org/10.1093/jcr/ucy008), *Journal of Consumer Research* | Five experiments | Abstract |
| [Evangelidis et al. 2022](https://doi.org/10.1287/mnsc.2022.4484), *Management Science* | 40 replications, 26,703 people | Abstract |
| [Bai et al. 2021](https://doi.org/10.1162/rest_a_00938), *Review of Economics and Statistics* | Field experiment in rural India, **no effect** | Abstract |
| [Arakawa et al. 2023 (CatAlyst)](https://doi.org/10.1145/3544548.3581133), *CHI* | AI tool, 12 people | Abstract and parts of the full text |
| [Bhattacharjee et al. 2024](https://doi.org/10.1145/3613904.3642081), *CHI* | Interviews, 15 students and 6 experts | Abstract and parts of the full text |
| [Lee et al. 2025 (Moa)](https://doi.org/10.2196/53133), *JMIR mHealth and uHealth* | Pilot trial, 85 students | Abstract |
| [Hennemann et al. 2026](https://doi.org/10.1177/20552076261450336), *Digital Health* | Pilot trial, 62 students | Abstract |
| [Hyndman & Bisin 2026](https://doi.org/10.1177/09567976261460772), *Psychological Science* | Replication, **no effect** | Abstract |
| ~~Ariely & Wertenbroch 2002~~, *Psychological Science* | **Retracted** | [Publisher's record](https://doi.org/10.1111/1467-9280.00441), and [the analysis that questioned its data](https://datacolada.org/138) |

**The closest thing to our app** is Moa, a chatbot inside a to-do app. In its 30-day pilot, time management and stress improved only in the group with the chatbot. Effects on procrastination itself were mixed, and depended on how much people used the app.

**Limits of all this:** most of the people studied were students or lived in Western countries. We found **no study of people chasing a carpenter or a tailor in India**. The features are *based on* research. They are not *proven* by it.

## Demo, test and README words

**In the demo,** right after "Asli kal: aap":

1. Tap **Abhi nahi**. "Even now, I want to say kal."
2. Tap **Decide nahi ho raha**.
3. Two drafts appear. Tap one, change a word and send it.
4. The chain clears.

**A small test, with the five people from Phase 4:**
- At the red page, ask them to do whatever they'd really do. Don't help.
- Write down how many answered at once, how many tapped **Abhi nahi**, and how many of *those* still answered.
- Report counts, such as "3 of 5". Without a comparison group, we can't say that the feature caused it.

**For the README, once 1 and 2 are live:**

> Most apps remind you. Kal Pakka finds out who is really saying "kal". When it's you, it asks what's in the way and helps you answer now. The design draws on published research, including the studies that found no effect.

**To decide as a team, before anyone starts:**
- Which cards go in before the freeze? We suggest 1 and 2, then 4 and 5. Add 3 only if those are merged by the afternoon.
- Phase 4 and 5 gates come first. If they aren't passed, build only feature 1.
