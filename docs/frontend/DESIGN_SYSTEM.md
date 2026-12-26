# Design system: Deewar

*Deewar* means wall. Every home has the same three things: a painted wall, a tear-off calendar on a nail, and a bit of thread. That's the whole system.

## Three materials

| Material | Is | Never |
|---|---|---|
| **Wall** | The background. Painted, with a darker band along the bottom, and window light across it | Never a card |
| **Paper** | Anything you read, write or decide on. It has an edge, a thickness and a shadow | Never glass, never a glow |
| **Thread** | "Waiting for". It sags when nothing is moving and pulls tight when something is | Never decoration between unrelated things |

## Colour

Rule one from [SCREENS.md](../SCREENS.md) stays: **red means it's you, and nothing else.** The game's stamp is the one exception. New rule: **the thread is turmeric, and turns red only when it leads to you.**

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--wall` | `#c5ddd4` | `#0f1d1f` | Background |
| `--dado` | `#2f6b63` | `#0a1416` | The painted band: footer, big moments |
| `--paper` | `#fffdf8` | `#1b2d2e` | Pages, sheets, fields |
| `--paper-2` | `#eef3ec` | `#233839` | A page behind a page, wells |
| `--ink` | `#14273d` | `#e9f2ed` | Words, main buttons |
| `--soft` | `#43586a` | `#a6bbb5` | Smaller notes |
| `--line` | ink at 16% | ink at 18% | Rules and edges |
| `--blank` | `#56706a` | `#45625d` | The strip on a page with no date |
| `--thread` | `#d9920a` | `#f0b13c` | Thread, live states, focus on dark |
| `--thread-ink` | `#7f5200` | `#f0b13c` | Turmeric as text |
| `--red` | `#c4202f` | `#e0505a` | It's you |
| `--done` | `#1f6f4a` | `#6cc79a` | Finished, always with a tick or a word |

Status is never colour alone. Every state also has a word on its page.

## Type

**Anek** for everything. Latin and Devanagari load with the page. Bangla, Gujarati, Gurmukhi, Kannada, Malayalam, Odia, Tamil and Telugu are the same family and download only when their letters appear. Noto Sans Ol Chiki, Noto Sans Meetei Mayek and Noto Naskh Arabic do the same.

| Role | Size | Weight, width |
|---|---|---|
| Poster | `clamp(3.4rem, 9.2vw, 8.4rem)` | 800, 75% |
| Title | `clamp(2rem, 4vw, 3.5rem)` | 800, 80% |
| Heading | 1.5rem | 800, 85% |
| Name | 1.25rem | 700, 100% |
| Body | 1.0625rem on 1.5 | 400 |
| Note | 0.875rem | 400 |

Letter spacing is only ever tightened for Latin. Text is never split into letters for an effect, so conjuncts and vowel signs stay whole. Arabic scripts get 1.8 line height and other Indic scripts get at least 1.4.

## Space, corners, depth

- **Space:** 4, 8, 12, 16, 24, 32, 48, 72, 112.
- **Corners:** paper is nearly square: 4px for a page, 6px for a sheet. Controls are 10px. Pills only for small states.
- **Depth:** `--lift-1` pinned flat, `--lift-2` hanging, `--lift-3` in your hand. Light always comes from the top left, so every shadow falls down and to the right.

## Parts

| Part | Notes |
|---|---|
| Leaf | A calendar page. Holes at the top, a strip, one word. Says the same as the text beside it, so screen readers skip it |
| Button | Ink block that presses down 2px. `button-line` is outlined. `button-quiet` is text. All at least 44px tall |
| Field | Paper, 1.5px edge, thick ink outline on focus |
| Sheet | A native `<dialog>`. Slides up from the bottom on a phone, hangs from the top on a desktop |
| Tab bar | Top on a desktop. Bottom on a phone, clear of the home bar |
| Icons | 24px, 1.75 stroke, round ends, drawn for this app in `icons.tsx`. No emoji |
| Tag | Small word in a pill: Sample, Live, Off |
| Empty | One page, one sentence, one thing to do |
| Problem | What happened, then what you can do. Never a code |
| Waiting | The real step if we know it. Never a made-up percentage |

## Pakku, the calendar pet

One page of the same calendar, with a face. It lives on the board on wide screens, on `/pet`, and in the Mac app in `mac/`. The code is in `src/components/pet/`.

- **The strip is the countdown, and the thread is its ear.** Its mood comes from the time left, worked out in `mood.ts`, never by a model.
- **The red rule holds.** Its strip turns red only when someone is waiting for *your* answer. When it's late it cries, in the usual colours.
- It speaks at most four times about a reminder and twice about a promise, then stays quiet.
- By itself it only talks. It never calls anyone or changes the board, and before it closes a promise it asks.
- Left alone for 3 minutes (20 seconds at night) it makes a bed and sleeps in it, or in a jhoola if it hangs on its nail. It stays up while something is close or late, or while someone waits for your answer. **Z** sends it to bed at once, and then it sleeps until it has something to say.
- With less motion, or "Nothing moves", it keeps its faces and loses its movement.
- What it says is in `lines.ts`, in three voices. Labels are in `copy.ts` like everything else.

## Words

Same voice as the app already has: short, plain and a little dry. Key moments stay in Hinglish. New lines live in `src/components/copy.ts`, in English and Hindi. For other languages it falls back to English, marked `lang="en"`, so a screen reader reads it properly and the language lane can see what's missing.
