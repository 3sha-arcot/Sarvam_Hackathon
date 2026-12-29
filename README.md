<div align="center">

# Kal Pakka

### Everyone says "kal ho jayega". Kal Pakka finds out who is *really* holding things up, and tells you when it's you.

[![Live site](https://img.shields.io/badge/live-kal--pakka.vercel.app-14273d?style=for-the-badge)](https://kal-pakka.vercel.app)
[![Demo video](https://img.shields.io/badge/demo-watch_2:16-c41e2f?style=for-the-badge)](https://drive.google.com/file/d/1CRiBDw7ssirahuRB6sQcN86Llsc5T-16/view)
[![Sarvam products](https://img.shields.io/badge/Sarvam-10_of_11_products-f7b93b?style=for-the-badge)](#2-sarvam-depth)
[![Checks](https://github.com/3sha-arcot/Sarvam_Hackathon/actions/workflows/check.yml/badge.svg)](https://github.com/3sha-arcot/Sarvam_Hackathon/actions/workflows/check.yml)

**[Play the kitchen story](https://kal-pakka.vercel.app/board)** · about a minute · no account<br>
Press **Jump to** → **No, not yet** → **Call the carpenter**. Choose **Type instead** and tap the suggested replies. Follow the electrician to the red **Asli kal: aap** page and answer the switch question.<br>
**[Calls busy? Watch the recorded run](https://kal-pakka.vercel.app/#recorded)** · no microphone or live credits needed<br>
**[Watch the demo](https://drive.google.com/file/d/1CRiBDw7ssirahuRB6sQcN86Llsc5T-16/view)** · 2 minutes, with a real voice call ([copy in this repo](docs/screens/demo.mp4))

<sub>Since filming, we’ve added an inbound phone line. You can call Kal Pakka. The story still runs in the browser, and incoming phone calls don’t update your board.</sub>

Sarvam Year-End Hackathon · **Stop Procrastinating** track

[![An excuse becomes an arrow. The carpenter waits for the electrician, the electrician waits for an answer, and the page turns red: the real delay is you](docs/screens/readme/chain.gif)](https://drive.google.com/file/d/1CRiBDw7ssirahuRB6sQcN86Llsc5T-16/view)

</div>

**The New Year resolution is "this year, I'll get it done".** But your kitchen isn't stuck on your willpower. You blame the carpenter. The carpenter is waiting for the electrician. The electrician is waiting for someone to say where the switches go.

**That someone is you.**

A to-do app would remind you to "follow up on the kitchen" every day for a month. Kal Pakka asks around by voice, treats every excuse as an arrow to the next person, and puts one red page in front of you: **ASLI KAL: AAP** (the real delay: you). Answer one question, and everyone can move.

## The five questions, answered

| The judges ask | Short answer | See for yourself |
|---|---|---|
| **1. Does it work?** | Yes, from start to finish, on the live site, with real Sarvam calls | [Three ways to try it](#1-does-it-work), the first in ten seconds |
| **2. Sarvam depth** | 10 of the 11 products on the list, plus Managed Agents. Take Sarvam out and nothing is left but a calendar | [Every product, its job and its code](#2-sarvam-depth) |
| **3. Usefulness** | It does the chasing, and it finds the one answer that unblocks everyone. 22.2% fewer calls in our simulation | [What it changes](#3-usefulness) |
| **4. Originality** | It points at **you**. Then you can phone yourself, and an AI copy of your own voice picks up and dodges | [Four things we haven't seen elsewhere](#4-originality) |
| **5. Polish** | A puppet theatre in 23 languages, light and dark, checked for accessibility | [A look around](#5-polish) |

**The numbers**

| Result | What it means |
|---|---|
| **0 wrong dates** | On 20 held-back lines: 18 right, and 2 where it asked instead of guessing |
| **82 of 84** | Replies understood by Sarvam Prism. None of the 14 vague ones was taken for a promise |
| **99 of 100** | Fights against AI excuse-makers with nothing past our rules, checked by reading. The three runs before it held 92, 93 and 97, and we fixed what each one found |
| **1,380** | Automated tests, plus 51 journeys in a real browser and 17 checks on a real Postgres |

<sub>We wrote the test lines with an AI, so these show that it works, not how well it does with real people. [How we measured, including what failed](evals/README.md).</sub>

---

## 1. Does it work?

**In ten seconds: does it know "kal" from "shayad kal"?** Open the [Inbox](https://kal-pakka.vercel.app/inbox), then **Try a sample WhatsApp chat** and **Check sample chat**. "Kal tak pakka" gets a date. "Shayad kal" doesn't, because it isn't a promise.

**In about a minute: the whole story.**

1. Open the [board](https://kal-pakka.vercel.app/board) and press **Jump to** the promised day. The kitchen cabinets are due. Press **No, not yet**.
2. Press **Call the carpenter**, then **Start call** or **Type instead**. You play the carpenter. Say *"Haan ji, boliye."* and then *"Wiring hi nahi hui, main kaise lagaun?"* and *"Electrician ke paas."*
3. It works out that the carpenter is stuck, and asks if it may call the electrician. Say yes.
4. Now play the electrician: *"Haan ji, boliye."* and then *"Switch kahan lagane hain, kisi ne bataya hi nahi."* When it asks who that's waiting for, say *"Customer ke paas hi."* If it checks whether that's you, press **Yes, that's me**.
5. **The page turns red. It was you all along.** Answer the question, and the chain moves again.

Not sure what to say? When you type, the app suggests answers you can tap.

Or be difficult: be vague, refuse, answer in English, or say "don't call me again". When it isn't sure, it asks you.

**With a real person.** Press **Or ask by link** on a card and send the message on WhatsApp. They pick a day, type or speak on their own phone, with no account. Nothing is saved until you say that's what they meant.

**From any phone.** Kal Pakka also answers a real Indian phone number, with no internet on your side. You play the carpenter, and it asks about the kitchen cabinets in Hindi. In our first test call, it had found out who the work was stuck with after 25 seconds. Call **[080 6427 8976](tel:+918064278976)**, any time, for up to 2 minutes. Sarvam records the call and your number. It's only a conversation for now, and doesn't change a board.

![The red page: the carpenter and the electrician are both waiting for you](docs/screens/readme/red.webp)

---

## 2. Sarvam depth

**Every AI call in the app goes to Sarvam.** It's how Kal Pakka hears, speaks, reads, translates and judges. Each product has its own job:

| Product | Model or endpoint | Its job here | Code |
|---|---|---|---|
| **Voice Agents** | Voice Agents SDK | Holds the live call with whoever said "kal", in the browser, and answers our phone line | [connect.ts](src/voice/connect.ts), [prompt.ts](agent/prompt.ts) |
| **Sarvam Prism** | `sarvam-prism` | The judge. Firm, vague, stuck, done, refused or "don't call me"? Which day? Stuck with whom? | [prism.ts](src/understand/prism.ts) |
| **Sarvam 105B** | `sarvam-105b`, `sarvam-105b-conversations` | Pulls out who and what, holds typed calls, answers searches, plays the six villains | [understand.ts](src/understand/understand.ts), [text-agent.ts](src/voice/text-agent.ts) |
| **Saaras** | `saaras:v4`, live and batch | Voice notes, spoken replies, and long recordings with speaker labels | [transcribe.ts](src/understand/transcribe.ts), [meeting.ts](src/understand/meeting.ts) |
| **Bulbul** | `bulbul:v4-flash` | Reads answers, summaries and promises aloud in 11 languages | [tts.ts](src/voice/tts.ts) |
| **Document AI** | `/doc-ai/v1/job`, `/translate/document` | Turns photos, PDFs and quotations into promises to check, and translates the page you share | [document.ts](src/understand/document.ts), [translate-document.ts](src/understand/translate-document.ts) |
| **Mayura / Sarvam Translate** | `mayura:v1`, `sarvam-translate:v1` | Carries your answer into their language, then back into yours so you can check it | [translate.ts](src/understand/translate.ts) |
| **Token Factory** | `embeddinggemma-2` | Finds what was said by meaning, not only by matching words | [embed.ts](src/understand/embed.ts) |
| **Dictate** | `/v2/dictate` | Turns your spoken answer into a clean draft | [dictate.ts](src/understand/dictate.ts) |
| **Content Studio** | `/dubbing/jobs` | Dubs a clip of you explaining the job, with subtitles | [dubbing.ts](src/voice/dubbing.ts) |
| **Managed Agents** | Hosted agent, 3 read-only tools | "Plan my day": reads your board and drafts next steps. It has no way to change anything | [teammate.ts](src/understand/teammate.ts), [skill.md](agent/teammate/skill.md) |

Khud Ko Call also uses Sarvam's voice copying, `/voices/clone`, in [mirror.ts](src/voice/mirror.ts). The only product on the list we don't use is Cowork. Managed Agents is a different product, so we count it separately. Every product was tried with a real key, and [the proof is written down](docs/enhancements/PRODUCT_EVIDENCE.md) with dates and limits.

### How they work together

One excuse from a carpenter goes through three of them, and then through plain code:

```mermaid
sequenceDiagram
  autonumber
  participant C as Carpenter
  participant V as Voice Agents
  participant P as Prism
  participant L as Sarvam 105B
  participant K as Plain code
  participant Y as You
  K->>V: Call about the cabinets. Last promise: "Wednesday"
  V->>C: How is the work going?
  C->>V: Wiring hi nahi hui, main kaise lagaun?
  V->>P: The whole conversation
  P->>K: Blocked, by the electrician, and how sure it is
  L->>K: What's missing: "wiring"
  K->>Y: May I call the electrician?
  Y->>K: Yes
  Note over K,Y: The same again with the electrician
  K->>Y: ASLI KAL: AAP. Where do the switches go?
```

**We use the odds, not only the answers.** Prism says how sure it is. Below 75%, Kal Pakka asks you instead of acting. "Don't call me again" is obeyed even when it's unsure. That rule is [one short function](src/core/planner.ts), and you can [play with it on the live site](https://kal-pakka.vercel.app/pipeline) without spending a credit.

**We tested whether Prism earns its place.** On the same 84 replies, Prism got 82 right and typically took 269 ms. 105B alone got 78 and took 415 ms.

---

## 3. Usefulness

- **It does the chasing,** so you stop being the person who calls five people every evening.
- **It calls the right person.** In a simulation of 200 boards, it made 22.2% fewer calls than chasing everyone who is late, and 52.8% fewer to people who couldn't do anything yet.
- **It helps when you're the one stuck.** Press **Abhi nahi** on the red page and it asks what's in the way. Then it gives you two answers to start from, one small question at a time, or a reminder at a time you pick. It draws on [published research](docs/PROCRASTINATION_RESEARCH.md), including the studies that found no effect.
- **It tells you if you can still make it.** Say how many days each step needs, and see the timeline, what's late and what to do first.
- **It speaks their language.** Answer in yours, and pass it on in theirs as text, a page, sound or a dubbed clip. [What works in which language](docs/languages/CAPABILITIES.md).
- **It's kind to the people it calls.** It says it's an AI, never calls more than once a day or three times for a task, and "don't call me again" is permanent.

It isn't only for kitchens. A tailor before a wedding, a group project, an office approval: anything where "kal" travels from person to person.

---

## 4. Originality

Reminder apps assume that **you** are the one procrastinating. Kal Pakka starts from a very Indian truth: "kal" is a chain, and nobody in it knows where it starts.

| | A to-do or reminder app | Kal Pakka |
|---|---|---|
| "Kal ho jayega" | You type in a date and hope | Asks for a real day. If there isn't one, the date stays empty |
| "Wiring baaki hai" | The end of the conversation | The next person to ask |
| When it's late | Reminds you again | Finds who everyone is waiting for |
| When it's your fault | Never says so | Turns the page red and asks you one question |

### Khud Ko Call: phone yourself

[Try it](https://kal-pakka.vercel.app/mirror). You read one permission sentence aloud, Sarvam copies your voice, and **"you" pick up and dodge**: *"Arre yaar, kal batate hain na."* Ask what's really in the way to hear the truth, then get one small step out of yourself, with a time. The copy works only after you read the sentence, only with that clip, and we never save your voice. You can type instead.

### Bahana Dangal: six AI villains against our agent

[Watch a fight](https://kal-pakka.vercel.app/dangal). Bhagwan Bharose, Shaadi Season, Shayad Singh, Blame Master, Gussa Uncle and Hacker Bhai all try to break our agent at once. Then **you write your own villain** in 120 letters. Plain code keeps the score: dates made up, jobs closed without you, calls after "stop". When something gets past us, the page shows it.

![Bahana Dangal: six fights over, no dates made up, no jobs closed without you, no calls after stop](docs/screens/readme/dangal.webp)

### Panchayat: everyone in one room, each in their own language

[Open a room](https://kal-pakka.vercel.app/room). Send each person a link. The carpenter answers in Tamil, you read it in English, and the AI goes down the chain asking who is waiting for what. It ends in a **Pakka Patra**, one page with everyone's date, and nothing reaches your board until you approve it. Alone? AI plays the empty seats, and says so.

![Panchayat: the carpenter answers in Tamil, the host reads English, and the Pakka Patra lists the dates](docs/screens/readme/room.webp)

### Pakku: a calendar that worries, so you don't have to

[Meet Pakku](https://kal-pakka.vercel.app/pet). It gets nervous as a promise comes due, turns red when it's you, answers questions about your board, and [lives on a Mac's desktop](mac/README.md) too.

![Pakku's seven moods, from plenty of time to "it's you"](docs/screens/readme/pakku.webp)

---

## 5. Polish

![The home page: a puppet theatre with a carpenter, an electrician and Pakku. "Kal ho jayega" isn't a date](docs/screens/readme/home.webp)

<div align="center">

![Three phones: the red page, a call with yourself, and a Panchayat in Tamil](docs/screens/readme/phones.webp)

<sub>All from the live site, in the sample story. It's you · phoning yourself · the carpenter's side of a Panchayat, in Tamil</sub>

</div>

| Two promises from one chat. Only one is real | A typed call with the carpenter |
|---|---|
| ![Inbox: "kal tak pakka" gets a date, "shayad kal" stays empty](docs/screens/readme/inbox.webp) | ![A call: the carpenter says the wiring isn't done](docs/screens/readme/call.webp) |

- **One idea to learn:** every promise is a page on a tear-off calendar. Grey means "kal", dark means a real date, and red means it's you.
- **Nothing to set up:** no account and no app to install. You can always type instead of talking.
- **23 languages,** including right-to-left ones, in light and dark, from 320 to 1920 pixels wide. The main pages are checked with axe, an accessibility tool.
- **You stay in charge:** you check every promise before it's saved, and you say yes before anyone new is called.
- **Clear about what's made up:** sample data says "Sample", and when something is used up or off, the app says why.

**Also there:** promises by [Telegram](https://t.me/KalPakka_bot), sign in with Google to keep your board, "what if" comparisons, a weekly report, and hearing a promise in any of 11 languages before you save it. [Every feature, in detail](docs/FEATURES.md).

---

## Architecture

**The AI understands. Code decides.** No model can start a call, set a date, finish a task or get around "don't call me again".

```text
   WHAT COMES IN                    SARVAM UNDERSTANDS                 PLAIN CODE DECIDES
 ┌──────────────────┐         ┌──────────────────────────┐        ┌────────────────────────┐
 │ A voice call     │────────▶│ Voice Agents · the talk  │        │ src/core               │
 │ A voice note     │────────▶│ Saaras       · the words │        │                        │
 │ A photo or PDF   │────────▶│ Document AI  · the lines │──────▶ │ Which day is "kal"?    │
 │ A pasted chat    │────────▶│ Prism        · what kind │ answer │ Who is it stuck with?  │
 │ A reply by link  │────────▶│                of answer │   +    │ May we call them?      │
 │ Telegram         │────────▶│ Sarvam 105B  · who, what │ how    │ Under 75% sure? Ask.   │
 └──────────────────┘         └──────────────────────────┘ sure   │ "Stop"? Stop for good. │
          ▲                                                       └───────────┬────────────┘
          │                                                                   │
          │        ┌──────────────────────────┐                               ▼
          │        │ YOU                      │                   ┌────────────────────────┐
          │        │ approve every new call   │◀─────────────────▶│ Supabase Postgres      │
          │        │ check every promise      │  the board, and   │ One change, all or     │
          │        │ answer the red page      │  ASLI KAL: AAP    │ nothing, with history  │
          │        └────────────┬─────────────┘                   └───────────┬────────────┘
          │                     │                                             │
          │                     ▼                                             ▼
          │        ┌──────────────────────────┐                   ┌────────────────────────┐
          └────────│ PASS IT ON               │                   │ READ ONLY              │
     the next      │ Translate · Bulbul       │                   │ Managed Agents · plan  │
     person        │ Document AI · Dubbing    │                   │ Token Factory · search │
                   └──────────────────────────┘                   └────────────────────────┘
```

| Rule | Where the code keeps it |
|---|---|
| Never guess a date. Unclear means empty | [dates.ts](src/core/dates.ts), [day.ts](src/understand/day.ts) |
| Follow the chain to the real blocker, and spot loops | [planner.ts](src/core/planner.ts) |
| Once a day, three times a task, and "stop" is for good | [planner.ts](src/core/planner.ts), and again in the database for rooms: [004_rooms.sql](supabase/migrations/004_rooms.sql) |
| One shared way to handle Sarvam's timeouts, retries and errors, so a job that may be paid for isn't sent twice | [provider.ts](src/understand/provider.ts) |
| Daily limits per visitor, per connection and for everyone, plus a budget in rupees | [usage.ts](src/db/usage.ts) |
| Words from a chat, a photo or a villain are data, never orders | [quote.ts](src/understand/quote.ts), [villain.ts](src/understand/villain.ts) |

**Built with** Next.js 16, React 19, TypeScript, Tailwind 4, Zod, Supabase Postgres and Vercel. Eight runtime packages in all.

### File structure

```text
.
├── src/
│   ├── core/            The rules, with no AI: dates, planner, chains, rooms, the Dangal's referee
│   ├── understand/      Sarvam reads: Prism, 105B, Saaras, Document AI, Translate, embeddings
│   ├── voice/           Sarvam talks: the live call, typed calls, Bulbul, voice copy, dubbing
│   ├── db/              Postgres or memory, limits, jobs, sign-in, reply links, rooms
│   ├── bot/             The Telegram bot and its reminders
│   ├── contracts/       The types every part agrees on
│   ├── components/      Screens, puppets and Pakku, with translations/ in 22 languages
│   └── app/             Pages, and app/api/ for everything the browser may ask
├── agent/               The one script for voice and typed calls, and the hosted teammate
├── evals/               Test lines, live scripts and saved results, good and bad
├── supabase/            schema.sql and four migrations
├── scripts/             Checks, browser journeys, database tests, translations
├── mac/                 Pakku for the Mac desktop, in Swift
└── docs/                Contracts, decisions, evidence, research and screenshots
```

---

## Run it

You need **Node 24**. No key is needed to look around.

```bash
git clone https://github.com/3sha-arcot/Sarvam_Hackathon.git
cd Sarvam_Hackathon
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. It starts in **sample mode**: no cost, nothing sent to Sarvam, and every made-up result says "Sample".

**For real Sarvam calls,** set `SARVAM_API_KEY` and `SARVAM_FAKE=0` in `.env.local`. Voice calls also need the `SARVAM_VOICE_KEY` group. [.env.example](.env.example) explains every setting.

| Command | What for |
|---|---|
| `npm run check` | Lint, tests, types and build, in about half a minute |
| `npm run test:browser` | 51 journeys in Chrome, in sample mode, with accessibility checks. It costs nothing |
| `npm run test:db` | The real SQL, on a throwaway Postgres. Needs Postgres on your computer |
| `npm run db:load`, then `DB_EXTRAS=1` | A new Supabase database |
| `npm run db:migrate`, then `DB_EXTRAS=1` | An existing one. It only adds. `PANCHAYAT=1` then opens the rooms |
| `npm run teammate:setup` | Makes the hosted teammate, once. It needs `SARVAM_AGENT_KEY` |

## Check our claims

| Claim | Proof |
|---|---|
| Sarvam products really run | [PRODUCT_EVIDENCE.md](docs/enhancements/PRODUCT_EVIDENCE.md), and [saved results](evals/results/products.json) |
| Prism beats 105B alone, 82 to 78 | [alone.ts](evals/alone.ts), [alone.json](evals/results/alone.json) |
| 99 of 100 fights held | [dangal.ts](evals/dangal.ts), and [every word of the run](evals/results/dangal.json) |
| 22.2% fewer calls | [blockers.ts](evals/blockers.ts). It's free to run, with no key |
| A model can't set a date or start a call | [changes.ts](src/core/changes.ts), [planner.ts](src/core/planner.ts) and their tests |
| Your voice isn't saved | [mirror.ts](src/voice/mirror.ts) |

## What isn't done yet

We'd rather tell you than have you find out:

- Kal Pakka doesn't phone people yet. You can ring it, but its own calls happen in the browser, where you play the other person. A link does reach the real person, but you send it yourself.
- We haven't tested it with enough real people.
- Voice calls are in Hindi and Hinglish. Sarvam translated the screens, and no native speaker has checked them yet.
- Voice, photos, dubbing and the rest share small daily limits, for all visitors together. When one runs out, the app says so and tells you what still works.
- Search finds the right words in its first three results for 25 of 30 questions. We want 90%.
- A new way of dodging can still get past the rules in the Dangal. They only cover Hindi, in Roman or Devanagari letters.
- A model can still misread something. That is why you check each promise, and why an unclear day stays empty.

Every open item is in [STATUS.md](docs/enhancements/STATUS.md).

## Your data

- You can delete your board at once in Settings. If you haven't signed in, it goes after two days anyway, when the next visitor starts. If you have, it stays until you delete it or your account. [Privacy](https://kal-pakka.vercel.app/privacy).
- Files, sound and words go to Sarvam only when you ask. We can delete our copy, but not what Sarvam keeps. Hidden details in a photo, such as where it was taken, are removed first. A PDF keeps its own, so please don't add private papers.
- Every call says it's an AI and that it's recorded. "Don't call me again" covers all of that person's work.

## Five days, 110 pull requests

| Day | What landed |
|---|---|
| **25 Dec** | First voice call, dates and chains, the board, and "Asli kal: aap", live on Vercel |
| **26 Dec** | The rest of the Sarvam products, 23 languages, Pakku, Google sign-in, Telegram and reply links |
| **27 Dec** | Help when you're stuck, recovery timelines, Ask Pakku, and the pipeline explained on the site |
| **28 Dec** | Khud Ko Call, Bahana Dangal, 400 test fights, and the puppet theatre |
| **29 Dec** | Panchayat goes live, a phone line, a new demo video, and fixes from live testing |

The work went through pull requests with [automatic checks](.github/workflows/check.yml). Four people, each with their own AI agent, worked by [shared rules](AGENTS.md). Start with [PLAN.md](PLAN.md) if you want to join in.

## Team Commitment_Issues

| Name | GitHub | LinkedIn |
|---|---|---|
| **Jashandeep Singh Bedi** | [@Jdsb06](https://github.com/Jdsb06) | [jdsb06](https://www.linkedin.com/in/jdsb06/) |
| **Soham Banerjee** | [@oki-dokii](https://github.com/oki-dokii) | [soham-banerjee-tech](https://www.linkedin.com/in/soham-banerjee-tech/) |
| **Pulkit Pandey** | [@COolAlien35](https://github.com/COolAlien35) | [pulkit-pandey-b13076319](https://www.linkedin.com/in/pulkit-pandey-b13076319/) |
| **Thrissha Arcot** | [@3sha-arcot](https://github.com/3sha-arcot) | [thrisshaarcot](https://www.linkedin.com/in/thrisshaarcot/) |

<div align="center">
<br>

**"Kal ho jayega" isn't a date. [Find out who it's really waiting for.](https://kal-pakka.vercel.app)**

</div>
