# Kal Pakka

### Everyone says "kal ho jayega". Kal Pakka finds out who is *really* holding things up, and tells you when it's you.

**[Try it now](https://kal-pakka.vercel.app)**, no account needed (sign in only to keep your board) · **[Watch the 2-minute demo, with a real voice call](docs/screens/demo.mp4)** · Sarvam Year-End Hackathon, Stop Procrastinating track

**Try chat extraction** in [Inbox](https://kal-pakka.vercel.app/inbox). Choose **Try a sample WhatsApp chat** → **Check sample chat**. See why yesterday’s “kal” is due today and “shayad kal” stays open. [Design notes](docs/REPO_RESEARCH.md)

**Listen before saving** in Add a promise or Inbox. Pick one of 11 voices and press **Read this promise**. Sarvam Bulbul reads the current name and work as entered, with a localized date or a notice that no date is confirmed. Editing a field clears the preview. Sample mode plays a beep.

**[Ask Pakku about the whole board](https://kal-pakka.vercel.app/board#ask-pakku)** with an open task. Try “Mere saare kaam mein sabse bada blocker kaun hai?” or choose a shortcut. Expand **Related tasks** to see the work behind the answer. Pakku counts direct and indirect dependencies by contact and shows ties. Stopped or circular chains stay separate.

[![The big reveal: the carpenter and the electrician are both waiting for you](docs/screens/demo.png)](docs/screens/demo.mp4)

Your kitchen is late. You blame the carpenter. The carpenter is waiting for the electrician. The electrician is waiting for someone to say where the switches go.

**That someone is you.**

A to-do app would have reminded you to "follow up on the kitchen" every day for a month. Kal Pakka asks around, follows the chain from person to person, and puts one red page in front of you: **ASLI KAL: AAP**. Answer one question, and everyone can move.

| | |
|---|---|
| **10 of 11** | Sarvam products on the hackathon list, each tried with real calls, plus Managed Agents |
| **0 wrong dates** | On 20 held-back lines: 18 right, and 2 where it asked instead of guessing |
| **82 of 84** | Replies understood by Sarvam Prism. None of the 14 vague ones was taken for a promise |
| **22.2% fewer calls** | Than chasing everyone who is late, in a simulation of 200 boards |

<sub>We wrote this test data with an AI, so it shows that things work, not how they do with real people. [How we measured](evals/README.md).</sub>

## Does it work?

**Yes, from start to finish, on the live site.** Try the main story in about a minute:

1. Open the [board](https://kal-pakka.vercel.app/board) and press **Jump to** the promised day. The kitchen cabinets are due. Press **No, not yet**.
2. Press **Call the carpenter**, then **Start call** or **Type instead**. You play the carpenter. Say *"Haan ji, boliye."* and then *"Electrician ka kaam baaki hai. Uski wiring ke baad hi cabinet lagega."*
3. It works out that the carpenter is stuck, and asks if it may call the electrician. Say yes.
4. Now play the electrician: *"Haan ji, boliye."* and then *"Customer ne bataya hi nahi ki switch kahan lagane hain, unke bina kaam ruka hua hai."*
5. **The page turns red. It was you all along.** Answer the question, and the chain moves again.

Not sure what to say? Tap one of the answers it offers. Or be difficult: be vague, refuse, answer in English, or say "don't call me again". It handles those too, and asks you when it isn't sure.

Behind it are more than 890 automated tests, over 20 walkthroughs in a real browser, and checks on a real database.

## Sarvam at the heart of it

Take Sarvam out, and Kal Pakka can't hear, speak, read, translate or tell a promise from an excuse. Each product has its own job:

| Product | Its job here |
|---|---|
| **Voice Agents** | Holds the call with whoever said "kal" |
| **Saaras** | Writes down voice notes, spoken promises and long recordings, with speaker labels |
| **Sarvam Prism** | The judge. Firm, vague, stuck, done, refused or "don't call me"? Which day? Stuck with whom? |
| **Sarvam 105B** | Pulls out the details, chats in typed calls and answers searches |
| **Document AI** | Turns photos, PDFs and quotations into promises to check, and translates the page you share |
| **Token Factory** | EmbeddingGemma finds what was said by meaning, not only by matching words |
| **Dictate** | Turns your spoken answer into a clean draft |
| **Mayura / Sarvam Translate** | Carries your answer into their language, then back into yours so you can check it |
| **Bulbul** | Reads out your answer and the day's summary |
| **Content Studio** | Dubs a clip of you explaining the job, with subtitles |
| **Managed Agents** | "Plan my day": a hosted agent that reads your board and drafts next steps. It has no way to change anything |

**All of them are on the live site**, and we tried each one there on 26 December. The proof for each one is in [PRODUCT_EVIDENCE.md](docs/enhancements/PRODUCT_EVIDENCE.md).

**We use the odds, not only the answers.** Prism says how sure it is. Below 75%, Kal Pakka asks you instead of acting. "Don't call me again" is obeyed even when it's unsure. On the same 84 replies, Prism got 82 right and Sarvam 105B alone got 78.

```mermaid
flowchart LR
  IN["Voice, chat, photo, PDF"] --> U["Understand<br/>Saaras, Document AI, Prism, 105B"]
  U --> Y{"You check it"}
  Y --> C["Plain code decides<br/>dates, who is stuck, who may be called"]
  C --> CALL["Call or typed chat<br/>Voice Agents, 105B"]
  CALL --> U
  C --> OUT["Pass it on<br/>Translate, Bulbul, dubbing"]
  C -->|read only| T["Teammate<br/>Managed Agents"]
  T -->|drafts| Y
  C --> S["Search<br/>Token Factory"]
```

**The AI understands. Code decides.** No model can start a call, set a date, finish a task or get around "don't call me again".

## Why it's useful

The New Year resolution is "this year I'll get it done". But the kitchen, the blouse and the wedding cards aren't stuck on your willpower. They're stuck on other people, and sometimes those people are stuck on you.

- **It does the chasing,** so you stop being the person who calls five people every evening.
- **It calls the right person.** In our simulation, calls to people who couldn't do anything yet fell by 52.8%.
- **It speaks their language.** Answer in yours, and pass it on in theirs as text, a page, sound or a dubbed clip. [What works in which language](docs/languages/CAPABILITIES.md).
- **It's kind to the people it calls.** It says it's an AI, never calls more than once a day or three times for a task, and "don't call me again" is permanent.

## Beyond the board

- **Ask Pakku.** On a board with an open task, select the job and open Ask Pakku. Try “Kab tak ready hoga?” or “What first?” Type or record a question, review the transcript and send it. Sarvam classifies the question using the previous topic. The browser answers in English from the selected task and its dependencies. Quick questions work without inference. Listen to Pakku generates audio on request in your Listening language. Closing the panel clears the chat, while the audio stays on your board.
- **Delay warnings.** Pakku highlights the most urgent step in the chain. Two missed promises or three distinct promised dates raise a watch flag to high risk. These are rules, not calibrated probabilities.
- **What if?** After entering durations, compare the baseline with postponing the start, shortening one step, or both. The sliders only change the comparison.
- **Can I still meet my deadline?** Choose an open task and a target date. Enter the time each unfinished step needs, including any waiting. The timeline shows the unfinished steps in order. Use plus or minus to shift one step and everything after it. A diamond marks a same-day decision and the dashed line marks the target. Compare starting today with starting two days later. Choose **Suggest a recovery plan** for a practical step and the reason behind it. In live mode Sarvam 105B sees the task titles, owner roles, durations and time margin for up to 30 steps. The calculator checks any time savings independently. Changing the estimate clears the suggestion. Nothing is sent to your contacts or rescheduled.
- **Resolve a blocker today.** For a project with at least two unfinished steps, the calculator compares your estimate with finishing the first prerequisite today. Move the resolution date slider to try a later day. Expand **Compare step finish dates** to see which dates shift. For example, cutting a three-day decision to zero moves a 5 January finish to 2 January, still one day past a 1 January target. The preview keeps all later durations fixed and resets when you change the estimate.
- **Saved scenarios.** Save up to ten named estimates on your board, including target, durations and what-if settings. Restore recalculates from the current board day and shows the original estimate for comparison. Saved plans expire with their board.
- **Weekly exports.** Open My Kal report for a seven-day CSV or a shareable PNG. Both summarize promises by the date they were made and use their current outcome. Names, task titles and quotes stay out of both files.
- **My Kal report.** Check kept, missed and unverified promises separately, see which tasks changed dates and count the decisions waiting for you.
- **Ask by link.** Optionally suggest a date within 60 days. They can accept, offer another date or explain. Only your confirmation saves a date. Send a private link or let the person scan the QR code on your screen. Leave the board open to see new replies. They answer on their own phone, by typing or speaking, with no account. Nothing changes until you check what they meant.
- **Telegram.** Sign in, connect [@KalPakka_bot](https://t.me/KalPakka_bot), and add a promise by sending a message. It asks before saving anything.
- **Sign in with Google, if you want to.** Your board and Pakku are then saved, and follow you to another device.

## What's new about it

Reminder apps assume that **you** are the one procrastinating. Kal Pakka starts from a very Indian truth: "kal" is a chain, and nobody in it knows where it starts.

- **It follows the excuse.** "Wiring baaki hai" isn't a dead end. It's the next person to ask.
- **It can point at you.** Most assistants tell you what others owe you. This one tells you what you owe them.
- **It knows a promise from a "ho jayega",** and it sees when two people are each waiting for the other.
- **It's fun.** Dodge the agent in [Bahana Challenge](https://kal-pakka.vercel.app/game), or meet [Pakku](https://kal-pakka.vercel.app/pet), a calendar pet that gets nervous as a promise comes due. It also [lives on a Mac's desktop](mac/README.md).

## Easy to use

- **One idea to learn:** every promise is a page on a tear-off calendar. Grey means "kal", dark means a real date, and red means it's you.
- **Nothing to set up:** no account and no app to install, on a phone or a computer. You can always type instead of talking.
- **You stay in charge:** you check every promise before it's saved, and you say yes before anyone new is called.
- **Clear about what's made up:** sample data says "Sample", and when something is used up or off, the app says why.

![Three phone screens in sample mode: a promise that is due, a photo turned into promises to check, and the moment it's you](docs/screens/expansion.png)

## What isn't done yet

We'd rather tell you than have you find out:

- Calls happen in the browser, and you play the other person. No real phone rings. A reply link reaches the real person, but you send it yourself.
- We haven't tested it with enough real people.
- Voice calls are in Hindi and Hinglish. No native speaker has checked the other languages yet, and some screens are only in English.
- Voice, photos, dubbing and the rest share small daily limits, for all visitors together. When one runs out, the app says so and tells you what still works. It comes back the next day.
- Search finds the right words in its first three results for 25 of 30 questions. We want 90%.
- A model can still misread something. That is why you check each promise, and why an unclear day stays empty.

Every open item is in [STATUS.md](docs/enhancements/STATUS.md).

## Run it

You need Node 24.

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev
```

It starts in sample mode: no keys, no cost, nothing sent to Sarvam, and every made-up result says "Sample". Set `SARVAM_FAKE=0` and add a key for the real thing.

Open http://localhost:3000. Before a pull request, run `npm run check`.

| Command | What for |
|---|---|
| `npm run check` | Lint, tests, types and build |
| `npm run test:browser` | Walks through the app in Chrome, in sample mode, with accessibility checks. It costs nothing |
| `npm run test:db` | The real SQL, on a throwaway Postgres. Needs Postgres on your computer |
| `npm run db:load`, then `DB_EXTRAS=1` | A new database |
| `npm run db:migrate`, then `DB_EXTRAS=1` | A Phase 4 database. It only adds tables. To go back, unset `DB_EXTRAS` |
| `npm run teammate:setup` | Makes the hosted teammate, once. It needs `SARVAM_AGENT_KEY`, which can be the same key as `SARVAM_API_KEY` |

## Your data

- You can delete your board at once in Settings. If you haven't signed in, it goes after two days anyway, when the next visitor starts. If you have, it stays until you delete it or your account. [Privacy](https://kal-pakka.vercel.app/privacy).
- Files, sound and words go to Sarvam only when you ask. We can delete our copy, but not what Sarvam keeps. Hidden details in a photo, such as where it was taken, are removed first. A PDF keeps its own, so please don't add private papers.
- Every call says it's an AI and that it's recorded. "Don't call me again" covers all of that person's work.

## Work on it

Start with [PLAN.md](PLAN.md), then [AGENTS.md](AGENTS.md).

## Team

Jashandeep Singh Bedi, Soham Banerjee, Pulkit Pandey and Thrissha Arcot
