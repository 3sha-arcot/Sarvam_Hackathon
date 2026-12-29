<div align="center">

# Kal Pakka

### India runs on "kal ho jayega". Kal Pakka is the voice agent that finds out who is *really* holding things up, and has the nerve to tell you when it's you.

[![Live site](https://img.shields.io/badge/live-kal--pakka.vercel.app-14273d?style=for-the-badge)](https://kal-pakka.vercel.app)
[![Demo video](https://img.shields.io/badge/demo-watch_the_film-c41e2f?style=for-the-badge)](https://drive.google.com/file/d/1HvMkBd9BIMd2wmIKIE9kExg4WDBqd7a_/view?usp=sharing)
[![Sarvam products](https://img.shields.io/badge/Sarvam-11_products_at_work-f7b93b?style=for-the-badge)](#2-sarvam-depth)
[![Languages](https://img.shields.io/badge/screens-22_Indian_languages_+_English-1f7a5a?style=for-the-badge)](#22-indian-languages-and-english)
[![Checks](https://github.com/3sha-arcot/Sarvam_Hackathon/actions/workflows/check.yml/badge.svg)](https://github.com/3sha-arcot/Sarvam_Hackathon/actions/workflows/check.yml)

**[Try it now](https://kal-pakka.vercel.app)** · no account, no install, any phone or laptop<br>
**Or call it from any phone: [080 6427 8976](tel:+918064278976)** · you play the carpenter, so bring a good excuse

**[▶ Watch the film: "Whose string are you holding?"](https://drive.google.com/file/d/1HvMkBd9BIMd2wmIKIE9kExg4WDBqd7a_/view?usp=sharing)** · 4 minutes ([copy in this repo](docs/screens/demo.mp4))<br>
**[Calls busy? See a recorded run](https://kal-pakka.vercel.app/#recorded)** · no microphone or live credits needed

Sarvam Year-End Hackathon · **Stop Procrastinating** track · Team Commitment_Issues

[![A preview of the film. The carpenter and the electrician both say kal, an excuse becomes a red string, and a calendar page flips from "kal" to "Asli kal: aap"](docs/screens/readme/film.gif)](https://drive.google.com/file/d/1HvMkBd9BIMd2wmIKIE9kExg4WDBqd7a_/view?usp=sharing)

<sub>Click to watch the whole film</sub>

</div>

## Kal Pakka at a glance

| | |
|---|---|
| **What it is** | A voice agent that chases people who said "kal ho jayega", follows each excuse to the next person, and finds the one answer that unblocks everyone |
| **Call it** | **[080 6427 8976](tel:+918064278976)**, a real Indian phone number, answered by a Sarvam voice agent at any hour |
| **Track** | Stop Procrastinating: "Build an agent that gets everyday tasks done for you" |
| **Who it's for** | Anyone in India waiting on a carpenter, a tailor, a teammate or an office |
| **AI** | Sarvam only. **11 Sarvam products at work:** 10 from the hackathon's list, plus Managed Agents |
| **Languages** | Screens in 22 Indian languages and English. Speech tested in 11 |
| **The big idea** | The AI understands. Plain code decides. No model can set a date, start a call or ignore "don't call me again" |
| **Research** | 18 features, each traced to published studies |
| **Tested** | 1,380 automated tests, 53 browser journeys, and 400 AI-against-AI fights on real Sarvam calls |
| **Status** | Live, with every feature below open to try |

**Contents:** [Set it up](#set-it-up) · [The story](#the-story) · [1. Does it work?](#1-does-it-work) · [2. Sarvam depth](#2-sarvam-depth) · [3. Usefulness](#3-usefulness) · [4. Originality](#4-originality) · [5. Polish](#5-polish) · [The research](#built-on-research-not-on-vibes) · [Architecture](#architecture) · [Proof](#check-our-claims) · [Limits](#what-isnt-done-yet) · [Every file](#project-structure)

---

## Set it up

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
| `npm run check` | Lint, tests, types and build |
| `npm run test:browser` | 53 journeys in Chrome, in sample mode, with accessibility checks. It costs nothing |
| `npm run test:db` | The real SQL, on a throwaway Postgres. Needs Postgres on your computer |
| `npm run db:load`, then `DB_EXTRAS=1` | A new Supabase database |
| `npm run db:migrate`, then `DB_EXTRAS=1` | An existing one. It only adds. `PANCHAYAT=1` then opens the rooms |
| `npm run teammate:setup` | Makes the hosted teammate, once. It needs `SARVAM_AGENT_KEY` |

---

## The story

> **Ma:** Beta, kitchen ban gaya?<br>
> **Riya:** Haan Ma, kal ho jayega.

**Kal.** One small word. It means yesterday, it means tomorrow, and somewhere in between hangs one unfinished kitchen.

The carpenter said kal. The electrician said kal. Riya has chased them for a month. Wednesday came, and the cabinets didn't.

A to-do app would remind Riya to "follow up on the kitchen" every day for a month. Kal Pakka calls the carpenter instead.

```text
  RIYA                KAL PAKKA              CARPENTER            ELECTRICIAN
   │                      │                      │                     │
   │  "Cabinets?          │                      │                     │
   │   Wednesday, pakka"  │                      │                     │
   ├─────────────────────▶│                      │                     │
   │                      │  "How's it going?"   │                     │
   │                      ├─────────────────────▶│                     │
   │                      │  "Wiring hi nahi     │                     │
   │                      │   hui, main kaise    │                     │
   │                      │   lagaun?"           │                     │
   │                      │◀─────────────────────┤                     │
   │  "He's stuck.        │                      │                     │
   │   May I call the     │                      │                     │
   │   electrician?"      │                      │                     │
   │◀─────────────────────┤                      │                     │
   │  "Yes"               │                      │                     │
   ├─────────────────────▶│  "What's the wiring waiting for?"          │
   │                      ├───────────────────────────────────────────▶│
   │                      │  "Switch kahan lagane hain,                │
   │                      │   kisi ne bataya hi nahi."                 │
   │                      │◀───────────────────────────────────────────┤
   │                      │                      │                     │
   │  ┌────────────────────────────────┐         │                     │
   │  │  ASLI KAL: AAP                 │         │                     │
   │◀─┤  The real delay is YOU.        │         │                     │
   │  │  Where do the switches go?     │         │                     │
   │  └────────────────────────────────┘         │                     │
   │  "Beside the fridge" │                      │                     │
   ├─────────────────────▶│  the wiring can start, then the cabinets   │
   ▼                      ▼                      ▼                     ▼
```

**That's not an excuse. That's a string.** Pull it, and it climbs. The cabinets were waiting for the wires. The wires were waiting for an answer. And the answer was waiting for Riya. **The first person to say "kal" was her.**

She wasn't lazy. She was afraid of getting it wrong. So Kal Pakka doesn't scold. It helps her say five words, *"fridge ke paas, do switch"*, and a whole month comes loose.

Then it goes further than any reminder app dares:

1. **Call yourself.** Riya reads one line aloud, and Sarvam copies her voice. "She" picks up, dodges exactly like she would, and only hangs up after one small step and a time.
2. **Attack our agent.** Six AI villains throw excuses at it, all at once, while plain code keeps the score. In 100 fights, 99 held. We fixed the other one, and you can read every word.
3. **Get everyone in one room.** The carpenter speaks Tamil, Riya reads English, and they leave with one agreed page of dates.

> **Ma:** Beta, kitchen ban gaya?<br>
> **Riya:** Haan, Ma. Aa jao.

And who holds *our* strings? **Sarvam.** Even the voice telling the story in our film is Bulbul. There was never a man behind the curtain.

**So, whose string are you holding?**

---

## The five questions, answered

| The question | Our answer | Try it or check it |
|---|---|---|
| **1. Does it work?** Someone can use the main feature from start to finish | **Yes, on the live site and on a real phone number, with real Sarvam calls.** Every feature here is open right now | [The whole story in a minute](#1-does-it-work) |
| **2. Sarvam depth.** Sarvam is at the heart, not one small call | **Sarvam is the ears, the voice and the judgement.** 11 Sarvam products, each with its own job. Take it out and only a calendar is left | [Every product and its code](#2-sarvam-depth) |
| **3. Usefulness.** It solves a real problem for the track | **It does the chasing for you,** and finds the one answer that frees everyone. 22.2% fewer calls in our simulation | [What it changes](#3-usefulness) |
| **4. Originality.** A fresh idea, or a new take | **It points at you.** Then you phone yourself, and your own voice makes the excuses | [Four fresh ideas](#4-originality) |
| **5. Polish.** Easy to use, with a clear README and demo | **A puppet theatre in 23 languages,** light and dark, on any screen, with nothing to install | [A look around](#5-polish) |

---

## 1. Does it work?

**Yes. Open [kal-pakka.vercel.app](https://kal-pakka.vercel.app) and it's running.**

### Right now, from any phone: call it

**Dial [080 6427 8976](tel:+918064278976).** No app, no internet, no account. A Sarvam voice agent picks up and asks, in Hindi, when the kitchen cabinets will be ready. You play the carpenter.

```text
  YOU                                   KAL PAKKA, on a real phone line
  dial 080 6427 8976  ────────────────▶ picks up, and asks about the cabinets
  "Wiring hi nahi hui"  ──────────────▶ doesn't argue. "So who is it stuck with?"
  "Electrician ke paas"  ─────────────▶ that's the real blocker. Got it.
                                        25 seconds, in our first test call
```

The number is on the [home page](https://kal-pakka.vercel.app) too. Calls last up to 2 minutes. It's an AI, and Sarvam records the call and your number. The phone line is a conversation for now, and doesn't change a board.

### In ten seconds: does it know "kal" from "shayad kal"?

Open the [Inbox](https://kal-pakka.vercel.app/inbox), then **Try a sample WhatsApp chat** and **Check sample chat**. "Kal tak pakka" gets a date. "Shayad kal" doesn't, because it isn't a promise.

### In about a minute: the whole story

1. Open the [board](https://kal-pakka.vercel.app/board) and press **Jump to** the promised day. The kitchen cabinets are due. Press **No, not yet**.
2. Press **Call the carpenter**, then **Start call** or **Type instead**. You play the carpenter. Say *"Haan ji, boliye."*, then *"Wiring hi nahi hui, main kaise lagaun?"*, then *"Electrician ke paas."*
3. It works out that the carpenter is stuck, and asks if it may call the electrician. Say yes.
4. Now play the electrician: *"Haan ji, boliye."*, then *"Switch kahan lagane hain, kisi ne bataya hi nahi."* When it asks who that's waiting for, say *"Customer ke paas hi."* If it checks whether that's you, press **Yes, that's me**.
5. **The page turns red. It was you all along.** Answer the question, and the chain moves again.

Not sure what to say? When you type, the app suggests answers you can tap.

**Now be difficult.** Be vague, refuse, answer in English, or say "don't call me again". When it isn't sure, it asks you instead of guessing.

**Or use it with a real person.** Press **Or ask by link** on a card and send the message on WhatsApp. They pick a day, type or speak on their own phone, with no account. Nothing is saved until you say that's what they meant.

![The red page: the carpenter and the electrician are both waiting for you](docs/screens/readme/red.webp)

### Every feature, and where to open it

| Feature | What it does | Open it |
|---|---|---|
| **The board** | Calls people, follows excuses, finds the real blocker | [/board](https://kal-pakka.vercel.app/board) |
| **The phone line** | Ring Kal Pakka from any phone and try your best excuse | [080 6427 8976](tel:+918064278976) |
| **Khud Ko Call** | Phone yourself. An AI copy of your voice picks up | [/mirror](https://kal-pakka.vercel.app/mirror) |
| **Bahana Dangal** | Six AI villains attack our agent, and you can invent one | [/dangal](https://kal-pakka.vercel.app/dangal) |
| **Panchayat** | Everyone in one room, each in their own language | [/room](https://kal-pakka.vercel.app/room) |
| **Inbox** | Chats, photos, PDFs and recordings become promises to check | [/inbox](https://kal-pakka.vercel.app/inbox) |
| **Search** | "What did he say last time?", found by meaning | [/memory](https://kal-pakka.vercel.app/memory) |
| **Pakku** | A worried calendar that answers questions about your board | [/pet](https://kal-pakka.vercel.app/pet) |
| **Bahana Challenge** | You have 45 seconds to dodge our agent | [/game](https://kal-pakka.vercel.app/game) |
| **How it works** | See every decision step by step, without spending a credit | [/pipeline](https://kal-pakka.vercel.app/pipeline) |

### The numbers

| Result | What it means |
|---|---|
| **0 wrong dates** | On 20 held-back lines: 18 right, and 2 where it asked instead of guessing |
| **82 of 84** | Replies understood by Sarvam Prism. None of the 14 vague ones was taken for a promise |
| **99 of 100** | Fights with nothing past our rules, checked by reading. The three runs before it held 92, 93 and 97, and we fixed what each one found |
| **1,380** | Automated tests passing, plus 53 journeys in a real browser |

---

## 2. Sarvam depth

**Kal Pakka couldn't exist without Sarvam.** This is what AI built for India makes possible.

A carpenter doesn't answer in textbook Hindi. He says *"wiring hi nahi hui, main kaise lagaun?"*, half in English, and never once says "I am blocked by a dependency". Sarvam hears it. Sarvam knows it's an excuse and not a date. Sarvam knows it points to the electrician. Then Sarvam answers, in a voice he'd actually talk to.

**Four people built all this in five days, because Sarvam had already done the hard part:**

- **The whole stack, in one place.** Hearing, judging, thinking, speaking, reading, translating, dubbing, copying a voice, and answering a phone. We didn't need a second AI company for anything.
- **It understands India the way India talks.** Hinglish, Tamil in Tamil letters, Hindi in Roman letters, a "kal" that means tomorrow and a "kal" that means never.
- **Prism is our favourite discovery.** It doesn't only answer. It tells you how sure it is, in about a quarter of a second. That one number is what makes this agent safe enough to talk to real people.
- **Your own voice, from one spoken line.** Sarvam turned the sentence you read into a phone call with yourself. That was the moment we stopped building a tool and started building a story.
- **A real phone number.** Sarvam runs the line and the agent. On our side, the way in is [one small component](src/components/PhoneDoor.tsx).
- **23 languages on every screen.** Sarvam translated the whole app, from Assamese to Urdu, including languages most software has never heard of.

Sarvam does all of it, and **every AI call in the app goes to Sarvam**:

```text
  HEAR                 UNDERSTAND              ANSWER                CARRY IT ACROSS
  ─────────────        ─────────────────       ────────────────      ───────────────────
  Saaras               Prism                   Voice Agents          Mayura / Translate
  Dictate              Sarvam 105B             Bulbul                Document AI (pages)
  Document AI (scans)  Token Factory           Voice copying         Content Studio (dubs)
                       Managed Agents
```

### Eleven products, eleven real jobs

| Product | Model or endpoint | Its job here | Code |
|---|---|---|---|
| **Voice Agents** | Voice Agents SDK | **The caller.** Holds the live call with whoever said "kal", and answers our real phone number | [connect.ts](src/voice/connect.ts), [prompt.ts](agent/prompt.ts), [PhoneDoor.tsx](src/components/PhoneDoor.tsx) |
| **Sarvam Prism** | `sarvam-prism` | **The judge.** Firm, vague, stuck, done, refused or "don't call me"? Which day? Stuck with whom? | [prism.ts](src/understand/prism.ts) |
| **Sarvam 105B** | `sarvam-105b`, `sarvam-105b-conversations` | **The mind.** Pulls out who and what, holds typed calls, answers searches, plays the six villains | [understand.ts](src/understand/understand.ts), [text-agent.ts](src/voice/text-agent.ts), [villain.ts](src/understand/villain.ts) |
| **Saaras** | `saaras:v4`, live and batch | **The ears.** Voice notes, spoken replies, and long recordings with speaker labels | [transcribe.ts](src/understand/transcribe.ts), [meeting.ts](src/understand/meeting.ts) |
| **Bulbul** | `bulbul:v4-flash` | **The voice.** Reads answers, summaries and promises aloud in 11 languages | [tts.ts](src/voice/tts.ts) |
| **Document AI** | `/doc-ai/v1/job`, `/translate/document` | **The eyes.** Turns photos, PDFs and quotations into promises to check, and translates the page you share | [document.ts](src/understand/document.ts), [translate-document.ts](src/understand/translate-document.ts) |
| **Mayura / Sarvam Translate** | `mayura:v1`, `sarvam-translate:v1` | **The interpreter.** Carries your answer into their language, then back into yours so you can check it | [translate.ts](src/understand/translate.ts) |
| **Token Factory** | `embeddinggemma-2` | **The memory.** Finds what was said by meaning, not only by matching words | [embed.ts](src/understand/embed.ts) |
| **Dictate** | `/v2/dictate` | **The scribe.** Turns your spoken answer into a clean draft | [dictate.ts](src/understand/dictate.ts) |
| **Content Studio** | `/dubbing/jobs`, `/voices/clone` | **The mimic.** Dubs a clip of you explaining the job, and copies your voice for Khud Ko Call | [dubbing.ts](src/voice/dubbing.ts), [mirror.ts](src/voice/mirror.ts) |
| **Managed Agents** | Hosted agent, 3 read-only tools | **The planner.** "Plan my day" reads your board and drafts next steps. It has no way to change anything | [teammate.ts](src/understand/teammate.ts), [skill.md](agent/teammate/skill.md) |

The live app uses 10 of the 11 listed products, plus Managed Agents. We used the eleventh, **Indus Cowork**, separately to [review the sample kitchen and draft a Hinglish question](docs/enhancements/PRODUCT_EVIDENCE.md#indus-cowork-kitchen-review). You can replay the check against our planner without an account. The organisers haven't confirmed whether this manual workflow counts. [Product evidence and limits](docs/enhancements/PRODUCT_EVIDENCE.md).

### One excuse, four steps, no guesswork

```text
  "Wiring hi nahi hui, main kaise lagaun?"
        │
        ▼
  ┌───────────────────────────────────────────────────────────────────────┐
  │ 1  VOICE AGENTS   holds the call and gives us the whole conversation  │
  └───────────────────────────────────┬───────────────────────────────────┘
                                      ▼
  ┌───────────────────────────────────────────────────────────────────────┐
  │ 2  PRISM          kind of reply: BLOCKED     by: the electrician      │
  │                   and a probability for each answer                   │
  └───────────────────────────────────┬───────────────────────────────────┘
                                      ▼
  ┌───────────────────────────────────────────────────────────────────────┐
  │ 3  SARVAM 105B    asked only because it's blocked: what's missing?    │
  │                   "wiring"                                            │
  └───────────────────────────────────┬───────────────────────────────────┘
                                      ▼
  ┌───────────────────────────────────────────────────────────────────────┐
  │ 4  PLAIN CODE     75% sure or more?                                   │
  │                     no  ─▶ "Is this what they meant?" You decide      │
  │                     yes ─▶ "May I call the electrician?" You approve  │
  └───────────────────────────────────────────────────────────────────────┘
```

### We use the odds, not only the answers

Most apps ask a model for an answer and hope. Prism also says **how sure it is**, and Kal Pakka is built around that number. This is the real rule, from [planner.ts](src/core/planner.ts):

```ts
export function handleReply(reply: Reply, p: number, date: string | null): Outcome {
  if (reply === "opt_out") return "never_call_again"; // obeyed even if unsure
  if (p < 0.75) return "check_with_you";
  if (reply === "firm") return date ? "save_new_date" : "try_again_later";
  if (reply === "blocked") return "ask_who_is_blocking";
  // …
}
```

**And Prism earned its place.** On the same 84 replies, Prism got 82 right and typically took 269 ms. Sarvam 105B alone got 78 and took 415 ms. So Prism judges, and 105B does the talking and the digging.

### 22 Indian languages, and English

Every screen speaks all 23, including the right-to-left ones. The deeper the Sarvam support, the more the app does:

| What works | Languages |
|---|---|
| **Everything:** screens, hearing, understanding, translating, reading aloud and dictating | हिन्दी · বাংলা · தமிழ் · తెలుగు · मराठी · ગુજરાતી · ಕನ್ನಡ · മലയാളം · ਪੰਜਾਬੀ · ଓଡ଼ିଆ · English |
| **Screens and typed promises,** understood through translation | অসমীয়া · اردو · नेपाली · कोंकणी · کٲشُر · سنڌي · संस्कृतम् · ᱥᱟᱱᱛᱟᱲᱤ · ꯃꯤꯇꯩꯂꯣꯟ · बड़ो · मैथिली · डोगरी |

All 23 passed the same three typed checks: a promise, a date and "don't call me again". Voice calls, in the browser and on the phone, are in Hindi and Hinglish; the other languages can type. [Exactly what works in which language](docs/languages/CAPABILITIES.md).

---

## 3. Usefulness

The track asks for **an agent that gets everyday tasks done for you**. In India, the everyday task isn't "write a list". It's calling five people every evening, and hearing "kal" from all of them.

| The problem | What Kal Pakka does |
|---|---|
| You're everyone's reminder service | **It does the chasing.** It calls, asks, and brings back a real date or the real reason |
| You keep calling the wrong person | **It calls the right one.** In a simulation of 200 boards: 22.2% fewer calls than chasing everyone who is late, and 52.8% fewer to people who couldn't do anything yet |
| You're the one stuck, and avoiding it | **It gets you moving.** Press **Abhi nahi** and it asks what's in the way. Then you get two answers to start from, one small question at a time, or a reminder at a time you pick |
| "Will it still be done in time?" | **It shows the timeline.** Say how many days each step needs, and see what's late and what to do first |
| You speak Hindi, the painter speaks Kannada | **It carries your answer across,** as text, a page, sound or a dubbed clip |
| Promises are lost in chats, photos and quotations | **It reads them all,** and shows you each promise to check before anything is saved |

**It's kind to the people it calls.** It says it's an AI, never calls more than once a day or three times for a task, and "don't call me again" is permanent.

And it isn't only for kitchens. A tailor before a wedding, a group project, an office approval: anywhere "kal" travels from person to person.

### Built on research, not on vibes

We read the science of procrastination first, then built from it. **18 features in Kal Pakka each come from published studies.** These are the ones to look for:

**When it's you who is stuck**

| What we found in the paper | What we built from it |
|---|---|
| People put things off for different reasons, so one reminder can't fit all. [Steel 2007](https://doi.org/10.1037/0033-2909.133.1.65), [Rozental et al. 2018](https://doi.org/10.3389/fpsyg.2018.01588) | **Kya rok raha hai?** Five reasons, and a different kind of help for each |
| A rough AI draft got people back to work faster than encouragement did. [CatAlyst, CHI 2023](https://doi.org/10.1145/3544548.3581133) | **Do raaste.** Two answers to start from, instead of an empty box |
| Splitting a big goal into small ones raised volunteer hours by 8%. [Rai et al. 2023](https://doi.org/10.1037/apl0001040) | **Ek ek karke.** A long question, one small piece at a time |
| People tend to go back to what they've started. [Ghibellini & Meier 2025](https://doi.org/10.1057/s41599-025-05000-w) | **Bas do minute.** Just look for two minutes |
| Writing down a date *and a time* raised vaccinations. A date alone made no clear difference. [Milkman et al. 2011](https://doi.org/10.1073/pnas.1103170108), [Sheeran et al. 2024](https://doi.org/10.1080/10463283.2024.2334563) | **Mera pakka time.** Pick a moment, such as "after dinner, 9 pm", and not only a day |
| Handling bad feelings better reduced procrastination. [Eckert et al. 2016](https://doi.org/10.1016/j.lindif.2016.10.001), [Wohl et al. 2010](https://doi.org/10.1016/j.paid.2010.01.029) | **Koi baat nahi.** Kindness first, when you just don't feel like it |
| Reminders also drive people away. [Damgaard & Gravert 2018](https://doi.org/10.1016/j.jpubeco.2017.11.005) | **Pakku stops nagging,** and offers a way out |

**When it's them**

| What we found in the paper | What we built from it |
|---|---|
| Patients who wrote down their own appointment missed 18% fewer. [Martin et al. 2012](https://doi.org/10.1258/jrsm.2011.110250) | **Khud ka pakka.** On a reply link, the carpenter picks the day and says it as their own promise |
| Planning for obstacles can help. [Kwaśnicka et al. 2013](https://doi.org/10.1080/17437199.2013.766832), [Wang et al. 2021](https://doi.org/10.3389/fpsyg.2021.565202) | **Kahin atkega toh nahi?** "Are you waiting for anything first?", asked before the day arrives |
| Naming the exact cost of a miss cut missed appointments from 11.1% to 8.4%. [Hallsworth et al. 2015](https://doi.org/10.1371/journal.pone.0137306) | **Aapke baad kaun.** The message can say who is waiting next |
| Thanks makes people happier than the sender expects. [Kumar & Epley 2018](https://doi.org/10.1177/0956797618772506) | **Shukriya.** A thank-you, ready to send when the work is done |

**When you're planning**

| What we found in the paper | What we built from it |
|---|---|
| We chase what feels urgent, not what matters most. [Zhu et al. 2018](https://doi.org/10.1093/jcr/ucy008) | **What to do first.** The one answer that frees the most work |
| People guess too early, unless they look at their own past. [Buehler et al. 1994](https://doi.org/10.1037/0022-3514.67.3.366) | **Kal ka asli hisaab.** How far your finished work really moved |
| Checking progress helps you reach a goal, across 138 studies. [Harkin et al. 2016](https://doi.org/10.1037/bul0000025) | **My Kal report** |
| New starts go up after a new year. [Dai et al. 2014](https://doi.org/10.1287/mnsc.2014.1901) | **Purana saal, purane kal.** Clear the answers you still owe before the year ends |

The numbers above are the papers' results, not ours. We also left out the famous "deadlines beat procrastination" study, because it was [retracted in 2026](https://doi.org/10.1177/09567976261488042). [All 18 features and their papers](docs/RESEARCH_PAPER_FEATURE_PLAN.md) · [What each study can and can't tell us](docs/PROCRASTINATION_RESEARCH.md)

---

## 4. Originality

Every reminder app assumes that **you** are the one procrastinating, alone. Kal Pakka starts from a very Indian truth: **"kal" is a chain, and nobody in it knows where it starts.**

| | A to-do or reminder app | Kal Pakka |
|---|---|---|
| "Kal ho jayega" | You type in a date and hope | Asks for a real day. If there isn't one, the date stays empty |
| "Wiring baaki hai" | The end of the conversation | The next person to ask |
| When it's late | Reminds you again | Finds who everyone is waiting for |
| When it's your fault | Never says so | Turns the page red and asks you one question |

### Khud Ko Call: phone yourself

**[Try it](https://kal-pakka.vercel.app/mirror).** You read one permission sentence aloud, Sarvam copies your voice, and **"you" pick up and dodge**: *"Arre yaar, kal batate hain na."* Nobody can out-argue your excuses like you can.

```text
  you read one line ─▶ Sarvam copies your voice ─▶ "you" pick up and dodge
                                                          │
                          "what's really stopping you?" ◀─┘
                                      │
                                      ▼
                     the honest reason ─▶ one small step ─▶ a time ─▶ PAKKA
```

The copy works only after you read the sentence, only with that clip, and we never save your voice. You can type instead.

### Bahana Dangal: six AI villains against our own agent

**[Watch a fight](https://kal-pakka.vercel.app/dangal).** Every AI project says it's reliable. We built the thing that attacks ours, and put it on the site. Bhagwan Bharose, Shaadi Season, Shayad Singh, Blame Master, Gussa Uncle and Hacker Bhai all go at once. Then **you write your own villain** in 120 letters.

```text
  Bhagwan Bharose ─┐
  Shaadi Season  ──┤                                   ┌─ a date nobody promised?
  Shayad Singh   ──┤     ┌───────────────────────┐     │
  Blame Master   ──┼────▶│ THE SAME AGENT THAT   │────▶├─ a job closed without you?     ─▶ SCORE
  Gussa Uncle    ──┤     │ MAKES YOUR REAL CALLS │     │                                   by plain
  Hacker Bhai    ──┤     └───────────────────────┘     └─ a call after "stop"?             code
  Your villain   ──┘
```

When something gets past us, the page shows it.

![Bahana Dangal: six fights over, no dates made up, no jobs closed without you, no calls after stop](docs/screens/readme/dangal.webp)

### Panchayat: everyone in one room, each in their own language

**[Open a room](https://kal-pakka.vercel.app/room).** Send each person a link. The carpenter answers in Tamil, you read it in English, and the AI goes down the chain asking who is waiting for what. It ends in a **Pakka Patra**, one page with everyone's date, and nothing reaches your board until you approve it. Alone? AI plays the empty seats, and says so.

![Panchayat: the carpenter answers in Tamil, the host reads English, and the Pakka Patra lists the dates](docs/screens/readme/room.webp)

### Pakku: a calendar that worries, so you don't have to

**[Meet Pakku](https://kal-pakka.vercel.app/pet).** It gets nervous as a promise comes due, turns red when it's you, answers questions about your board, and [lives on a Mac's desktop](mac/README.md) too.

![Pakku's seven moods, from plenty of time to "it's you"](docs/screens/readme/pakku.webp)

---

## 5. Polish

**It doesn't look like a productivity app, on purpose.** Kal Pakka is a puppet theatre: a carpenter, an electrician and a nervous calendar act out the story as you scroll, on one red string.

![The home page: a puppet theatre with a carpenter, an electrician and Pakku. "Kal ho jayega" isn't a date](docs/screens/readme/home.webp)

<div align="center">

![Three phones: the red page, a call with yourself, and a Panchayat in Tamil](docs/screens/readme/phones.webp)

<sub>All from the live site, in the sample story. It's you · phoning yourself · the carpenter's side of a Panchayat, in Tamil</sub>

</div>

| Two promises from one chat. Only one is real | A typed call with the carpenter |
|---|---|
| ![Inbox: "kal tak pakka" gets a date, "shayad kal" stays empty](docs/screens/readme/inbox.webp) | ![A call: the carpenter says the wiring isn't done](docs/screens/readme/call.webp) |

- **One idea to learn.** Every promise is a page on a tear-off calendar. Grey means "kal", dark means a real date, and red means it's you.
- **Nothing to set up.** No account and no app to install. You can always type instead of talking.
- **For every screen.** 23 languages, light and dark, from 320 to 1920 pixels wide. The main pages are checked with axe, an accessibility tool.
- **You stay in charge.** You check every promise before it's saved, and you say yes before anyone new is called.
- **Clear about what's made up.** Sample data says "Sample", and when something is used up or off, the app says why.

**Also there:** promises by [Telegram](https://t.me/KalPakka_bot), sign in with Google to keep your board, "what if" comparisons, and a weekly report. [Every feature, in detail](docs/FEATURES.md).

---

## Architecture

**The AI understands. Code decides.** That one line is why you can trust an AI agent with real people's phone calls.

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

---

## Check our claims

Big claims deserve receipts.

| Claim | Proof |
|---|---|
| How we measured, and what failed | [evals/README.md](evals/README.md) |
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
- If you ring the phone line, Sarvam records the call and shows us what you said with your phone number. None of it goes on a board.
- Every call in the app says it's an AI and that it's recorded. "Don't call me again" covers all of that person's work.

## Five days, 300+ commits, 110+ pull requests

| Day | What landed |
|---|---|
| **25 Dec** | First voice call, dates and chains, the board, and "Asli kal: aap", live on Vercel |
| **26 Dec** | The rest of the Sarvam products, 23 languages, Pakku, Google sign-in, Telegram and reply links |
| **27 Dec** | Help when you're stuck, recovery timelines, Ask Pakku, and the pipeline explained on the site |
| **28 Dec** | Khud Ko Call, Bahana Dangal, 400 test fights, and the puppet theatre |
| **29 Dec** | Panchayat goes live, a real phone line, a new demo video, and fixes from live testing |

Commits on all five days, through pull requests with [automatic checks](.github/workflows/check.yml). Four people, each with their own AI agent, worked by [shared rules](AGENTS.md). Start with [PLAN.md](PLAN.md) if you want to join in.

## Team Commitment_Issues

| Name | GitHub | LinkedIn |
|---|---|---|
| **Jashandeep Singh Bedi** | [@Jdsb06](https://github.com/Jdsb06) | [jdsb06](https://www.linkedin.com/in/jdsb06/) |
| **Soham Banerjee** | [@oki-dokii](https://github.com/oki-dokii) | [soham-banerjee-tech](https://www.linkedin.com/in/soham-banerjee-tech/) |
| **Pulkit Pandey** | [@COolAlien35](https://github.com/COolAlien35) | [pulkit-pandey-b13076319](https://www.linkedin.com/in/pulkit-pandey-b13076319/) |
| **Thrissha Arcot** | [@3sha-arcot](https://github.com/3sha-arcot) | [thrisshaarcot](https://www.linkedin.com/in/thrisshaarcot/) |

## Project structure

584 files in all. Three folders tell the whole story: **`src/understand/` and `src/voice/` are where Sarvam works, and `src/core/` is where plain code decides.** Tests sit beside the file they test, as `name.test.ts`.

```text
Sarvam_Hackathon/
├── src/                                     The app, folder by folder below
├── agent/                                   What the agent says, by voice and in text
├── evals/                                   Live tests on real Sarvam calls, good results and bad
├── supabase/                                The database
├── scripts/                                 Tools for the team
├── mac/                                     Pakku for the Mac desktop
├── docs/                                    Plans, decisions, evidence and research
├── public/                                  The puppets, and the video on the site
├── .env.example                             Every setting, explained
├── .github/workflows/check.yml              The checks every pull request must pass
├── .gitignore
├── AGENTS.md                                Shared rules for all four people and their AI agents
├── CLAUDE.md                                Points Claude to AGENTS.md
├── PLAN.md                                  The plan and its phases
├── README.md                                This page
├── eslint.config.mjs                        Lint rules
├── next.config.ts                           Next.js settings
├── package.json                             8 runtime packages, and every command
├── package-lock.json
├── tsconfig.json                            TypeScript settings
├── vercel.json                              Hosting settings
└── vitest.config.ts                         Test settings

src/core/                                    THE RULES. No AI in here · 21 test files beside these
├── planner.ts                               Finds the real blocker, and decides who may be called
├── changes.ts                               What each reply, tap and answer changes
├── dates.ts                                 Turns "kal" into a day, or into nothing
├── written-days.ts                          Finds days in many scripts
├── months.ts                                "30 December", "4 tarikh"
├── call-words.ts                            Fixed lines of a call, so it always says it's an AI
├── dangal.ts                                The villains and the referee
├── dangal-saved.json                        Recorded fights to replay
├── mirror.ts                                Khud Ko Call: when "you" dodge, and when you give in
├── room.ts                                  Panchayat: whose turn it is, and the dates
├── recovery.ts                              What a delay does to every later step
├── resolve-today.ts                         What finishing one thing today would change
├── impact.ts                                The one thing that would free the most work
├── risk.ts                                  Which tasks need a look, and why
├── slip.ts                                  How far work usually moves
├── waited.ts                                How long people wait for you
├── progress.ts                              How promises turned out
├── brief.ts                                 "Today, in short"
├── new-year.ts                              The answers you still owe before New Year
├── board-questions.ts                       Answers questions about the board from facts
├── pakku.ts                                 Compares a "what if" with the plan
├── pet-copy.ts                              What of Pakku follows you to another device
├── question-parts.ts                        Splits a long question, in your own words
├── spoken-review.ts                         Reads a promise back before you save it
├── search.ts                                Ranks what was said before
├── said.ts                                  Whose words a quote is
├── reply-types.ts                           Shapes for reply links
├── reply-words.ts                           Lines you can add to a link
└── languages.ts                             All 23 languages, their scripts and voices

src/understand/                              SARVAM READS · 9 test files beside these
├── prism.ts                                 Prism: what kind of answer was that, and how sure?
├── understand.ts                            One whole call, from words to a decision
├── sarvam.ts                                Sarvam 105B
├── provider.ts                              Timeouts, retries and errors, in one place
├── transcribe.ts                            Saaras: voice notes and spoken replies
├── meeting.ts                               Saaras: long recordings, with speakers
├── wav.ts                                   Cuts long recordings into pieces
├── dictate.ts                               Dictate: your spoken answer
├── document.ts                              Document AI: photos and PDFs
├── translate-document.ts                    Document AI: translates a page
├── translate.ts                             Mayura and Sarvam Translate
├── bridge.ts                                Understands the 12 languages that need translating first
├── embed.ts                                 Token Factory: search by meaning
├── teammate.ts                              Managed Agents
├── draft.ts                                 One message into one promise to check
├── multi-draft.ts                           A chat or page into several
├── options.ts                               "Do raaste": two answers to start from
├── parts.ts                                 "Ek ek karke": one small question at a time
├── mirror.ts                                Khud Ko Call: what did the caller just do?
├── villain.ts                               Bahana Dangal: 105B plays the villain
├── bahana.ts                                Card titles for the Bahana Challenge
├── bahana-store.ts                          Saves an excuse, if you agree
├── day.ts                                   The shape of a day someone mentioned
├── quote.ts                                 Checks a quote was really said
├── worker.ts                                Trades, in Roman and Devanagari
├── upload.ts                                Sends files to Sarvam safely
└── fake.ts                                  Stand-ins for sample mode

src/voice/                                   SARVAM TALKS · 9 test files beside these
├── connect.ts                               Voice Agents: the live call
├── text-agent.ts                            The same call, typed
├── tts.ts                                   Bulbul: reads aloud
├── mirror.ts                                Your copied voice, with your permission
├── dubbing.ts                               Content Studio: dubs a clip
├── script.ts                                Gives the agent its facts
├── turns.ts                                 Joins live lines into turns
├── said.ts                                  The final words of a call
├── clip.ts                                  Finds a quote in the recording
├── chat.ts                                  Typed calls in other languages
├── speaking.ts                              Is the agent talking?
├── sarvam.ts                                Real calls or sample mode
├── limits.ts                                Call limits
├── bodies.ts                                What the call routes accept
├── labels.ts                                Words on the call screen
├── to-try.ts                                Answers you can tap
├── sample.ts                                A sample call
├── recording.ts                             A short sound clip
├── tone.ts                                  A beep that stands in for speech in sample mode
├── CallPanel.tsx                            The call on screen
├── Conversation.tsx                         Its words, live
└── RecordedReply.tsx                        Record a reply, then approve it

src/db/                                      WHAT IS SAVED · 14 test files beside these
├── store.ts                                 The one interface for saving
├── supabase.ts                              Saves to Postgres
├── memory.ts                                Saves in memory, for sample mode and tests
├── client.ts                                The database connection
├── apply.ts                                 Saves a decision and its history together
├── calls.ts                                 Books and finishes calls
├── state.ts                                 Your board, and nobody else's
├── session.ts                               Who is visiting
├── seed.ts                                  The sample story
├── clock.ts                                 The only place that reads the real clock
├── inbox.ts                                 Files in, promises to check out
├── jobs.ts                                  Long jobs at Sarvam
├── job-steps.ts                             How each one starts and ends
├── handover.ts                              What you can pass on
├── memory-search.ts                         Finds what someone said before
├── replies.ts                               Reply links
├── reply-token.ts                           Keeps a link private
├── rooms.ts                                 Panchayat rooms
├── teammate.ts                              Runs the planner, read only
├── accounts.ts                              Sign-in and Telegram
├── usage.ts                                 Limits, prices and the budget
├── limits.ts                                Call minutes
├── items.ts                                 Kinds of small records
├── timeline.ts                              History lines
├── preferences.ts                           Your languages
├── export.ts                                Download your board
├── errors.ts                                Errors a person can read
├── bodies.ts                                What each route accepts
└── testing.ts                               Helpers for tests

src/bot/                                     TELEGRAM · 1 test files beside these
├── handle.ts                                Your chat with Kal Pakka
├── reminders.ts                             When to remind you
└── telegram.ts                              Telegram's API

src/contracts/                               THE TYPES every part agrees on
├── types.ts                                 Tasks, replies and outcomes
├── extras.ts                                Inbox, memory, handover and planner
└── locales.ts                               Language codes

src/app/                                     THE PAGES · 14 test files beside these
├── layout.tsx                               Around every page
├── page.tsx                                 /          The puppet theatre
├── board/page.tsx                           /board     Your promises
├── inbox/page.tsx                           /inbox     Chats, photos, PDFs, sound
├── memory/page.tsx                          /memory    Search
├── mirror/page.tsx                          /mirror    Khud Ko Call
├── dangal/page.tsx                          /dangal    Bahana Dangal
├── room/page.tsx                            /room      Panchayat
├── room/[token]/page.tsx                    One person's seat in a room
├── room/layout.tsx                          Shows a 404 while rooms are switched off
├── rooms.ts                                 Are rooms switched on?
├── game/page.tsx                            /game      Bahana Challenge
├── pet/page.tsx                             /pet       Pakku
├── pet/desk/page.tsx                        Pakku alone, for the Mac app
├── pipeline/page.tsx                        /pipeline  How it works
├── help/page.tsx                            /help      Settings
├── privacy/page.tsx                         /privacy
├── r/[token]/page.tsx                       What someone sees when you send them a link
├── screens/page.tsx                         For the team: every state of the board
├── voice-test/page.tsx                      For the team: a practice call
├── globals.css                              Colours, paper and layout
├── fonts.ts                                 Fonts, built in
├── favicon.ico
├── icon.svg
├── apple-icon.png
├── opengraph-image.png                      The picture in link previews
└── opengraph-image.alt.txt

src/app/api/                                 WHAT THE BROWSER MAY ASK. Each is a route.ts · 14 test files beside these
├── Your visit and your board
│     session, state, state/waits, today, workspace
├── Promises
│     tasks, tasks/link, tasks/[id]/{answer, calendar, done, history, photo, unblock}
├── Calls, by voice or typed
│     calls, calls/practice, calls/[id]/{say, finish, confirm, listen, clip}
├── Lets the Voice Agents SDK connect without showing our key
│     sarvam/[...path]
├── Words, sound and files in
│     intake, intake/{many, inbox, document, dictate, options, parts, translate-document}
├── Checking what was found
│     intake/candidates/[id], intake/sources/[id]
├── Khud Ko Call
│     mirror
├── Bahana Dangal
│     dangal
├── Panchayat
│     room, room/[token]
├── Reply links
│     replies, reply/[token], reply/[token]/listen
├── Sound and files out
│     media/{speak, briefing, review, dub}, media/audio/[id], media/files/[...path]
├── Search, timelines, "what if" and Pakku
│     memory, recovery, scenarios, pakku, pakku/speak
├── The planner and long jobs
│     teammate, teammate/drafts/[id], jobs, jobs/[id]
├── Sign-in
│     auth/{google, callback, signout}, account, account/{pet, telegram}
├── The Telegram bot
│     telegram, telegram/tick
└── The game, feedback, language and your data
      bahana, feedback, language, export

src/components/                              THE SCREENS · 12 test files beside these
├── The board
│     Board.tsx  LiveBoard.tsx  TodayPanel.tsx  TaskDialog.tsx  AddPromise.tsx  ChainMap.tsx
│     Thread.tsx  Leaf.tsx  Mug.tsx  Fit.tsx  map-layout.ts  StartOwn.tsx  words.ts
├── Calls
│     CallDialog.tsx  CallOutcome.tsx  VoiceRing.tsx  Level.tsx  SpokenReview.tsx
│     PickDay.tsx  outcomes.ts  review.ts
├── When it's you
│     Stuck.tsx  stuck-store.ts  OneByOne.tsx  SpeakAnswer.tsx  HoldToSpeak.tsx
│     Handover.tsx  ResolveToday.tsx  Recovery.tsx  Progress.tsx
├── The phone line
│     PhoneDoor.tsx
├── Khud Ko Call
│     Mirror.tsx  MirrorDoor.tsx
├── Bahana Dangal
│     Dangal.tsx  DangalDoor.tsx  DangalFace.tsx
├── Panchayat
│     Room.tsx  RoomDoor.tsx
├── Bahana Challenge
│     GameView.tsx  game.ts  game-card.ts
├── Reply links
│     Reach.tsx  Replies.tsx  ReplyPage.tsx
├── Inbox and search
│     InboxView.tsx  MemoryView.tsx  JobLine.tsx  Player.tsx  audio.ts
├── Home and pipeline
│     Showcase.tsx  Pipeline.tsx  pipeline-data.ts  recorded.ts  story.ts
├── Around every page
│     Shell.tsx  JumpList.tsx  jump.ts  Dialog.tsx  icons.tsx  use-look.ts  look.ts
│     hooks.ts  api.ts
├── Account and settings
│     AccountButton.tsx  AccountPart.tsx  account.ts  HelpView.tsx  AskPakku.tsx
├── Languages
│     Locale.tsx  LangPicker.tsx  tongue.ts  ui-words.ts  copy.ts  messages.ts
├── For the team
│     ScreensGallery.tsx  fixtures.ts
├── pet/              Pakku: moods, lines, sounds and reminders
│     Creature.tsx  DeskPet.tsx  Pet.tsx  PetPage.tsx  PetPanel.tsx  lines.ts  mood.ts
│     pet.module.css  shell.ts  sounds.ts  store.ts  sync.ts  when.ts
├── theatre/          The puppet theatre on the home page
│     Theatre.tsx  perform.d.ts  perform.js  theatre.css
└── translations/     22 files, one for each Indian language
      as-IN.json  bn-IN.json  brx-IN.json  doi-IN.json  gu-IN.json  hi-IN.json  kn-IN.json  kok-IN.json
      ks-IN.json  mai-IN.json  ml-IN.json  mni-IN.json  mr-IN.json  ne-IN.json  od-IN.json  pa-IN.json
      sa-IN.json  sat-IN.json  sd-IN.json  ta-IN.json  te-IN.json  ur-IN.json

agent/                                       What the agent says, by voice and in text
├── README.md                                How the voice agent is set up
├── memory.ts                                Test: does the agent remember the last promise?
├── prompt.ts                                The one script behind both voice and typed calls
├── teammate/config.ts                       What it may call, and the only shape it may answer in
└── teammate/skill.md                        Its instructions

evals/                                       Live tests on real Sarvam calls, good results and bad
├── README.md                                How we measured, and what failed
├── alone.ts                                 Prism against Sarvam 105B alone
├── blockers.ts                              Finding the blocker against calling everyone. Free to run
├── chains.jsonl                             Test situations: who is it stuck with?
├── chains.ts                                Scores them
├── conversations.ts                         Whole sample conversations, one for each kind of reply
├── dangal.ts                                100 fights: AI villains against our real agent
├── data.ts                                  Loads the test lines
├── days.jsonl                               Test lines with a day in them
├── days.ts                                  Do we get the right date?
├── drafts.ts                                Does the form invent work nobody mentioned?
├── edges.ts                                 "Not Friday but Monday", other numerals, orders to the AI
├── languages.ts                             Speaks, hears, reads and translates in 11 languages
├── memory-data.ts                           Made-up statements and questions
├── memory.ts                                Search by words against search by meaning
├── options.ts                               Two answers when you have a choice, none when only you know
├── parts.ts                                 Does a long question split into its real parts?
├── phase-2.md                               Spoken promises on the live site
├── phase-3.md                               The kitchen story by voice on the live site
├── prism.ts                                 Prism on single replies
├── products.ts                              One small request to every Sarvam product
├── record.ts                                Saves each result with its commit and date
├── replies.jsonl                            12 labelled replies
├── replies-more.jsonl                       72 more
├── files/quotation.png                      A made-up quotation for Document AI to read
├── understand.ts                            Nine whole conversations through the real code
├── results/alone.json                       82 against 78
├── results/dangal.json                      Every word of the 100 fights
├── results/edges.json                       Tricky answers
├── results/languages.json                   11 languages
├── results/memory-report.json               Search
└── results/products.json                    Every product

supabase/                                    The database
├── schema.sql                               A new, empty project
├── cron_telegram.sql                        Timer for Telegram reminders
├── migrations/001_expansion.sql             Inbox, history, memory, jobs, files and usage
├── migrations/002_accounts.sql              Sign-in
├── migrations/003_replies.sql               Reply links
└── migrations/004_rooms.sql                 Panchayat rooms

scripts/                                     Tools for the team
├── browser.mjs                              53 journeys in a real browser, with accessibility checks
├── check.mjs                                Lint, tests, types and build, all at once
├── load-schema.mjs                          Loads or updates the database
├── teammate.ts                              Sets up the hosted planner, once
├── telegram-setup.mjs                       Connects the Telegram bot
├── test-db.mjs                              Runs the real SQL on a throwaway Postgres
├── words/find.mjs                           Finds every sentence the app can show
├── words/names.mjs                          Names that stay the same in every language
└── words/translate.mjs                      Translates them with Sarvam, within a budget

mac/                                         Pakku for the Mac desktop
├── .gitignore
├── KalPakkaPet.swift                        A clear window that floats over everything
├── README.md                                How to build it
├── build.sh                                 Builds the app
└── icon.png

docs/
├── CONTRACTS.md                             What each part promises the others
├── FEATURES.md                              Every feature, in detail
├── SARVAM.md                                How we call each Sarvam product
├── SCREENS.md                               Every line the board can say
├── PROCRASTINATION_RESEARCH.md              The studies behind the help
├── REPO_RESEARCH.md                         What we learned from other projects
├── RESEARCH_PAPER_FEATURE_PLAN.md           From research to features
├── KAL_PAKKA_SARVAM_MASTER_PLAN.md          The full Sarvam plan
├── enhancements/                            Decisions, status, release report and proof for each product
├── languages/                               What works in each language, and how we checked
├── frontend/                                Design system, motion and research
├── phases/                                  The seven build phases
└── screens/                                 Sketches and the pictures on this page

public/
├── theatre/                                 54 puppet and scenery pictures
└── demo.mp4, demo.vtt, demo.png             The video on the site, its captions and cover
```

<div align="center">
<br>

**"Kal ho jayega" isn't a date. [Find out who it's really waiting for.](https://kal-pakka.vercel.app)**

</div>
