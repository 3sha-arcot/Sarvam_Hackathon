# Kal Pakka

An AI agent that chases everyone who said "kal ho jayega", finds out who is *really* holding things up, and tells you when it's you.

![Three phone screens in sample mode: a promise that is due, a photo turned into promises to check, and the moment it's you](docs/screens/expansion.png)

Built for the Sarvam Year-End Hackathon, Stop Procrastinating track. **Work in progress.**

**Try it: https://kal-pakka.vercel.app** (sample data. You play the carpenter: talk to the agent in Hindi or Hinglish, or type. Once the day's voice minutes run out, you can still type)

## What it does

1. **Someone promises.** Type it, say it, paste a chat, or add a photo or a PDF. You check every promise before it's saved.
2. **The day comes.** You say if it's done. If not, the agent asks them, in a call you play out in the browser. No real phone rings.
3. **"Electrician ka kaam baaki hai."** It asks if you want to go to the electrician, and stops calling the carpenter, who can't do anything yet.
4. **Asli kal: aap.** The electrician is waiting for you. Type your answer or speak it.
5. **Pass it on** as text, a page, sound or a dubbed clip, in 11 languages. You share it yourself. We never send anything.

**The AI understands. Code decides.** No model can start a call, set a date, finish a task or get around "don't call me again".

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

## What really works today

| | |
|---|---|
| **Tried with real Sarvam calls** | Voice Agents, Saaras, Prism, 105B, Document AI, translation, search by meaning, Dictate, Bulbul, dubbing sound and video, long recordings and clips from a call |
| **Built, tested only with made-up answers** | The hosted teammate |
| **Languages** | Hindi in voice calls. 10 more in typed calls and everything else, but no native speaker has checked them |
| **On the live site** | Only the first four. The rest is not deployed yet |

The proof for each product is in [PRODUCT_EVIDENCE.md](docs/enhancements/PRODUCT_EVIDENCE.md), and every open item is in [STATUS.md](docs/enhancements/STATUS.md).

**Results so far:** on 20 held-back lines, 18 dates were right, 2 were left empty so the app asks, and none were wrong. In a simulation of 200 made-up boards, finding the blocker first took 22.2% fewer calls than calling everyone who is late. Search found the right words in the first three for 25 of 30 held-back questions. We wrote all of that test data with an AI, so it shows that things work and not how well they do with real people. [How we measured](evals/README.md).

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
| `npm run teammate:setup` | Makes the hosted teammate, once |

## Your data, and the limits

- Anyone can try it without an account. You can delete your board at once in Settings. If you don't, it goes after two days, when the next visitor starts.
- Files, sound and words go to Sarvam to be read, and only when you ask. We can delete our copy, but not what Sarvam keeps. Photos keep their hidden details, such as where they were taken. Please don't add private papers.
- Every call says it's an AI and that it's recorded. "Don't call me again" is permanent and covers all of that person's work.
- At most 3 calls a task and 1 a day. Money and minutes have daily limits, and starting again doesn't reset them.
- Native speakers haven't checked the words in the other languages.
- A model can still misread something. That is why you check each promise, and why an unclear day stays empty.

## Work on it

Start with [PLAN.md](PLAN.md), then [AGENTS.md](AGENTS.md).

## Team

Jashandeep Singh Bedi, Soham Banerjee, Pulkit Pandey and Thrissha Arcot
