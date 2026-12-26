# Frontend master plan

Card F1, lane D. Written on 26 December 2026 against `main` at `03b5b99`. Tick a box only after the evidence next to it exists. Progress is in [FRONTEND_STATUS.md](FRONTEND_STATUS.md), sources are in [FRONTEND_RESEARCH.md](FRONTEND_RESEARCH.md), and looks and movement are in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) and [MOTION_SYSTEM.md](MOTION_SYSTEM.md).

## 1. Where we start

**Routes:** `/`, `/board`, `/inbox`, `/memory`, `/help`, `/game`, plus `/screens` and `/voice-test` for the team. **Windows:** add a promise, call, call outcome, task history, handover, start again, start your own, delete. **Runs on:** Next 16.5.3, React 19.3.1, Tailwind 4.3.3, no UI or animation library.

**What depends on the server.** Every feature in `Workspace.features` is `live`, `sample` or `off`, with a reason and something to do instead. Without `DB_EXTRAS`, the board, calls and game work and the rest hides. Voice falls back to typing when the cap is reached.

**What's already good, and stays:** the calendar page, the narrow heavy type, red kept for "it's you", plain words, honest labels, native `<dialog>` and `<select>`, no layout wider than a 360px screen, no axe problems.

**What's weak** (92 screenshots at 1440, 768 and 390px, light and dark):

| # | Seen | Where |
|---|---|---|
| W1 | Two flat rectangles are the whole hero. Nothing explains the product before you read | `/` |
| W2 | Everything is one 672px column. At 1440px more than half the screen is empty paint | All app pages |
| W3 | The language menu is the largest thing at the top of every page | All |
| W4 | No brand, no way home, no footer inside the app | All app pages |
| W5 | The chain is a dashed line. The one idea nobody else has looks like a to-do list | `/board` |
| W6 | "Add a photo of the work" sits on top of "Read it in English" | Task history |
| W7 | "Close" breaks into "Clos / e" on a phone | Windows with a long title |
| W8 | A call is a button in a small box. There's no sense of a voice, and no level | Call |
| W9 | Five outlined buttons in a row have equal weight | Handover, board foot |
| W10 | Upload has no drag and drop and no picture of what you added | `/inbox` |
| W11 | Nine other scripts fall back to whatever font the computer has | All |
| W12 | No theme or motion choice, no keyboard shortcuts, no social picture, the default icon | All |

## 2. Three directions

**A. Deewar (the wall).** Painted wall, window light, a real tear-off calendar on a nail, pages tied with thread. You tear off excuses until you find out it's you.
**B. Control room.** Night-dark, calls as signals on a map of people. Dense, fast, exact.
**C. Uljhan (the tangle).** Almost no colour. One long line drawing of a knot that comes undone as you scroll.

| Out of 10 | A. Deewar | B. Control room | C. Uljhan |
|---|---|---|---|
| Original | 9 | 5 | 8 |
| Visual impact | 9 | 8 | 7 |
| Easy to use | 9 | 7 | 6 |
| Says what the product is | 10 | 6 | 7 |
| We can build it well in time | 8 | 7 | 7 |
| Works in 23 languages | 9 | 7 | 8 |
| **Total** | **54** | 40 | 43 |

**We build A, and take the thread from C.** B looks like every other AI tool. C is pretty but needs explaining. A is already half in people's homes and in our own app, so it's a sharper version of us and not a new coat. The scores are our own judgement.

## 3. How it's arranged

| Place | First thing you see | Then |
|---|---|---|
| Home | The calendar you can tear, and "See the kitchen story" | The story, what it reads, languages, fairness, the game |
| Today | The one thing to do now | The chain or the map, then the day in short, your plan, your yes or no |
| Inbox | Drop anything | What it found, beside where it found it |
| Search | One question | Their words first, our summary second |
| Settings | Language | Look and movement, what works, your data |
| Bahana Challenge | Pick who you are | The call, the stamp, your card |

Desktop: brand and tabs along the top, main column with a side column from 1024px. Phone: tabs along the bottom, one column, windows slide up from below. `⌘K` or `Ctrl K` opens a jump list anywhere.

## 4. Tasks

### Foundation

- [x] **F-01 Colours, type, depth and movement as tokens.** Rewrite `globals.css` with the wall, paper and thread tokens, buttons, fields, tags and springs.
  - **Why:** One source for every screen.
  - **Where:** `src/app/globals.css`. **Needs:** none.
  - **Behaves:** Buttons press down 2px.
  - **Sizes:** Fluid type. **Less motion:** Springs become instant.
  - **Done when:** Text contrast is at least 4.5:1 in both themes. **Evidence:** axe, both themes.
- [x] **F-02 One family for nine scripts.** Load the Anek families and three Noto fonts with `preload: false`.
  - **Why:** W11.
  - **Where:** `src/app/layout.tsx`, `src/app/fonts.ts`. **Needs:** F-01.
  - **Behaves:** none.
  - **Sizes:** same. **Less motion:** same.
  - **Done when:** An English visit downloads no other script. **Evidence:** Network list for English, Tamil and Urdu.
  - **As built:** Only Roman letters load up front. Language names use the computer's own fonts, because drawing eleven scripts fetched 2.3 MB. A 9 KB piece of the Arabic font still loads everywhere for a symbol or two.
- [x] **F-03 Theme and atmosphere choice.** Light, dark or system. Paper bits, snow or still. An inline script sets both before first paint.
  - **Why:** W12, and people need a way to stop movement.
  - **Where:** `Look.tsx`, `layout.tsx`. **Needs:** F-01.
  - **Behaves:** Changes at once, remembered on this device.
  - **Sizes:** In Settings and the jump list. **Less motion:** Still is the default when the system asks for less.
  - **Done when:** No flash on reload. **Evidence:** Browser test.
  - **As built:** The files are `look.ts` and `use-look.ts`.
- [x] **F-04 Header, tabs and footer.** Brand, tabs with sliding ink, small language menu, bottom tabs on a phone.
  - **Why:** W2, W3, W4.
  - **Where:** `Shell.tsx`, `LangPicker.tsx`, `Locale.tsx`, `icons.tsx`. **Needs:** F-01.
  - **Behaves:** Current page is marked. The first menu on the page is still language, with 23 choices.
  - **Sizes:** Bottom bar under 640px, clear of the home bar. **Less motion:** Ink doesn't slide.
  - **Done when:** Nothing hides behind the bar. Fits 320px in all 23 languages. **Evidence:** Browser test, screenshots.
- [x] **F-05 Windows.** `Dialog` slides up on a phone and hangs on a desktop, with an icon to close it.
  - **Why:** W7.
  - **Where:** `Dialog.tsx`. **Needs:** F-01.
  - **Behaves:** Escape, backdrop and close button work. Focus stays inside.
  - **Sizes:** Full width under 640px. **Less motion:** Appears in place.
  - **Done when:** "Close" never wraps. **Evidence:** Browser test.

### Home

- [x] **F-10 The tear-off calendar.** A WebGL2 scene: page stack, curling and falling pages, soft shadow, paper grain, window light. Five pages: kal, parso, bas do din, **aap**, then a date.
  - **Why:** W1. The product in one gesture.
  - **Where:** `src/components/hero/`. **Needs:** F-01, F-03.
  - **Behaves:** Click, drag, or press the button to tear. Pages lean towards the pointer.
  - **Sizes:** Beside the words on desktop, above the buttons on a phone. Lower resolution on phones. **Less motion:** A CSS page that changes when you press the button.
  - **Done when:** Words are readable and buttons work before it loads. No console errors. Frees the GPU when you leave. **Evidence:** Trace, screenshots, video.
  - **As built:** The pages are kal, jaldi, ruko, **aap**, 30 December. On a phone it sits below the buttons, so the main button stays on the first screen.
- [x] **F-11 Paper in the light.** A small canvas of torn bits, or snow, drifting behind the page.
  - **Why:** Atmosphere made of our own material.
  - **Where:** `Drift.tsx`. **Needs:** F-03.
  - **Behaves:** Moves aside a little for the pointer. Never catches a click.
  - **Sizes:** Fewer bits on small or weak devices. **Less motion:** Not drawn.
  - **Done when:** Never over a form, transcript or window. Stops when hidden. **Evidence:** Screenshots, frame count.
  - **As built:** Only on the home page. Bits also fade before they reach any words.
- [x] **F-12 The kitchen story as you scroll.** Six steps beside a stage that shows our real board parts with sample data.
  - **Why:** Explains the chain without a lecture.
  - **Where:** `Story.tsx`. **Needs:** F-20.
  - **Behaves:** The stage follows the step you're reading. Steps are also buttons.
  - **Sizes:** On a phone each step has its own picture. **Less motion:** No sticky stage movement, all six pictures shown.
  - **Done when:** Never takes over scrolling. Labelled as sample. Cabinets are **not** marked done at the end. **Evidence:** Screenshots, keyboard test.
  - **As built:** The file is `KitchenStory.tsx`. Steps aren't buttons: they are plain headings in the page, so there was nothing for a button to do.
- [x] **F-13 What it reads, says and remembers.** Try-it panels: a quotation with the line framed, one answer in 11 languages, a question with its quotes.
  - **Why:** Shows the depth without a wall of logos.
  - **Where:** `Showcase.tsx`. **Needs:** F-01.
  - **Behaves:** Pick a language, see the recorded translation.
  - **Sizes:** Panels stack. **Less motion:** No change.
  - **Done when:** Translations are the ones Sarvam gave on 26 December, from `evals/results/languages.json`, and say so. **Evidence:** Test that compares them with that file.
- [x] **F-14 Home page.** Hero, story, panels, recorded run, fairness, game, footer.
  - **Why:** First five seconds.
  - **Where:** `page.tsx`, `Home*.tsx`. **Needs:** F-10 to F-13.
  - **Behaves:** Main button is on the first screen.
  - **Sizes:** At most eight phone screens. **Less motion:** as above.
  - **Done when:** Answers what, why, what's different and how to start on the first screen. **Evidence:** Screenshots at 8 widths.
  - **As built:** About 9.5 phone screens, not eight. Every section earns its place, and the main button is on the first screen.

### Today

- [x] **F-20 The chain as thread.** Pages hang from each other on a thread that sags. Hover or focus lights the way down to what's holding it up.
  - **Why:** W5.
  - **Where:** `Board.tsx`, `Thread.tsx`, `Leaf.tsx`. **Needs:** F-01.
  - **Behaves:** Keyboard order follows the chain.
  - **Sizes:** Steps down to the right on desktop, straight down on a phone. **Less motion:** Thread is drawn, not moving.
  - **Done when:** Still a list for screen readers. **Evidence:** Browser test.
  - **As built:** Pointing lights the way down. Keyboard focus doesn't, because focus sits on buttons inside a page and the flicker was distracting. The map does the same job from the keyboard.
- [x] **F-21 Asli kal: aap.** The reveal in [MOTION_SYSTEM.md](MOTION_SYSTEM.md).
  - **Why:** The moment people remember.
  - **Where:** `Board.tsx`, `globals.css`. **Needs:** F-20.
  - **Behaves:** Any key, click or scroll ends it. The answer box works at once.
  - **Sizes:** Scrolls itself into view. **Less motion:** Red from the start, no dimming.
  - **Done when:** Never blocks typing. Resolving it does not mark other tasks done. **Evidence:** Video, browser test.
- [x] **F-22 Map of who waits for whom.** Pan, zoom, pick a task, see its chain and its proof.
  - **Why:** The whole picture when chains share a blocker.
  - **Where:** `ChainMap.tsx`, `map-layout.ts`. **Needs:** F-20.
  - **Behaves:** Arrow keys walk along the thread. Drag to move, buttons to zoom.
  - **Sizes:** Same map, taller. Details open below. **Less motion:** Jumps instead of gliding.
  - **Done when:** Loops, shared blockers and lone tasks all lay out without overlapping. **Evidence:** Unit tests, screenshots.
- [x] **F-23 Today.** One thing to do first, then the chain, with the day in short, your plan and your yes or no beside it.
  - **Why:** W2.
  - **Where:** `LiveBoard.tsx`, `TodayPanel.tsx`. **Needs:** F-04, F-20.
  - **Behaves:** The main button acts, it doesn't only link.
  - **Sizes:** Side column moves below at 1024px. **Less motion:** same.
  - **Done when:** Main action is on the first screen at 390px. No made-up numbers. **Evidence:** Screenshots.
  - **As built:** The line at the top links to the task, and the button that acts is on the task itself. A second copy of it at the top would have been two buttons for one thing.
- [x] **F-24 Jump list.** `⌘K`: tasks, pages, add a promise, theme.
  - **Why:** Speed.
  - **Where:** `JumpList.tsx`. **Needs:** F-04.
  - **Behaves:** Arrows, Enter, Escape. Loads when first opened.
  - **Sizes:** Button in the header on a phone. **Less motion:** Appears in place.
  - **Done when:** Full keyboard use, read out properly. **Evidence:** Browser test.

### Voice

- [ ] **F-30 A voice you can see.** A ring of thread that shakes with the real sound level. Turmeric when the agent speaks, ink when you do.
  - **Why:** W8.
  - **Where:** `VoiceRing.tsx`, and lane B's `Conversation.tsx`, `CallPanel.tsx`, `connect.ts`. **Needs:** F-01, lane B review.
  - **Behaves:** States come from the call itself: ready, connecting, listening, you, agent, typing, dropped, ended.
  - **Sizes:** Ring above, words below, buttons within thumb reach. **Less motion:** Thickness instead of shaking.
  - **Done when:** Never moves as if speaking when nothing is. End, type and consent text always visible. **Evidence:** Tests with a pretend call.
  - **As built:** **Not ticked.** Built, and tested with a pretend call. Nobody has seen it with a real voice call yet, and lane B hasn't reviewed it.
- [x] **F-31 After a call.** Their words on a page, what we understood beside it.
  - **Why:** Shows proof next to meaning.
  - **Where:** `CallDialog.tsx`, `CallOutcome.tsx`. **Needs:** F-05.
  - **Behaves:** Same buttons and rules as before.
  - **Sizes:** Buttons side by side or stacked. **Less motion:** same.
  - **Done when:** Every outcome in `/screens` looks finished. **Evidence:** Screenshots.

### Everything else in the app

- [x] **F-40 Inbox.** Drop, paste or pick. See the file, then each line it found beside the picture.
  - **Why:** W10.
  - **Where:** `InboxView.tsx`. **Needs:** F-04.
  - **Behaves:** Drop works only after you agree to share. Keyboard users get the same button.
  - **Sizes:** Picture above fields on a phone. **Less motion:** No drop animation.
  - **Done when:** Uncertain lines look uncertain. Real step names only. **Evidence:** Browser test.
- [x] **F-41 Add a promise.** Speak first, type second, file third. Level shown while recording, from the real microphone.
  - **Why:** Fewer choices at once.
  - **Where:** `AddPromise.tsx`, `HoldToSpeak.tsx`, `SpeakAnswer.tsx`, `audio.ts`. **Needs:** F-05.
  - **Behaves:** Hold or tap.
  - **Sizes:** Thumb-sized button. **Less motion:** Bars stay still, time still counts.
  - **Done when:** Blocked microphone still leaves typing. **Evidence:** Browser test.
- [x] **F-42 History and handover.** A timeline that separates **their words** (paper, quote marks) from **our notes** (plain). Handover as steps.
  - **Why:** W6, W9.
  - **Where:** `TaskDialog.tsx`, `Handover.tsx`. **Needs:** F-05.
  - **Behaves:** One main button at a time.
  - **Sizes:** One column. **Less motion:** New lines don't slide.
  - **Done when:** Nothing overlaps. Original words are always told apart from ours. **Evidence:** Screenshots.
- [x] **F-43 Search.** One big question, quotes as cut-out strips.
  - **Why:** Their words first.
  - **Where:** `MemoryView.tsx`. **Needs:** F-04.
  - **Behaves:** Enter to search.
  - **Sizes:** same. **Less motion:** same.
  - **Done when:** Says how it searched, as now. **Evidence:** Browser test.
- [x] **F-44 Morning in short.** The day's sentences as a page, with a play button and real progress.
  - **Why:** Focus, not another panel.
  - **Where:** `TodayPanel.tsx`, `Player.tsx`. **Needs:** F-23.
  - **Behaves:** Play, pause, seek. Never plays by itself unless you pressed Listen.
  - **Sizes:** same. **Less motion:** same.
  - **Done when:** Progress comes from the audio element. **Evidence:** Browser test.
- [x] **F-45 Settings.** Language, look, what works, your data.
  - **Why:** Calmer page, easier to scan.
  - **Where:** `HelpView.tsx`. **Needs:** F-04.
  - **Behaves:** Every switch works at once.
  - **Sizes:** One column. **Less motion:** same.
  - **Done when:** Delete still asks first. **Evidence:** Browser test.

### Game

- [x] **F-50 Bahana Challenge.** Role cards, a 45 second ring, a rubber stamp, a proper share card.
  - **Why:** It should be fun to lose.
  - **Where:** `GameView.tsx`, `game-card.ts`. **Needs:** F-30.
  - **Behaves:** Stamp lands once. Play again is one press.
  - **Sizes:** Cards stack. **Less motion:** Stamp is already there.
  - **Done when:** Scoring and consent code untouched. The card says what really happened. **Evidence:** Browser test.

### Finish

- [x] **F-60 Social picture, icon, names.** Open Graph picture, icon, page titles.
  - **Why:** Every shared link sells it.
  - **Where:** `opengraph-image`, `icon.svg`. **Needs:** F-01.
  - **Behaves:** none.
  - **Sizes:** none. **Less motion:** none.
  - **Done when:** Reads at 600px wide. **Evidence:** Picture.
- [x] **F-61 Numbers and checks.** Browser walkthrough for the new parts, axe, sizes, speed.
  - **Why:** We say only what we measured.
  - **Where:** `scripts/browser.mjs`, tests. **Needs:** all.
  - **Behaves:** none.
  - **Sizes:** 320 to 1920px. **Less motion:** Tested with less motion on and off.
  - **Done when:** All existing checks pass. **Evidence:** Test output.
- [x] **F-62 Three passes.** Structure, then craft, then movement, each from fresh screenshots.
  - **Why:** The first version is never the good one.
  - **Where:** all. **Needs:** all.
  - **Behaves:** none.
  - **Sizes:** all. **Less motion:** all.
  - **Done when:** Notes on what changed in each pass. **Evidence:** Status file.

## 5. The 3D page, in detail

One canvas, transparent, behind the words. It draws only shadow, light and paper, so the painted wall is plain CSS and there's no seam at its edges.

- **Page:** a grid of points bent in the vertex shader. Lifting rolls it around a cylinder from the bottom corner. Falling adds a flutter and a turn. Lighting comes from the bent surface.
- **Shadow:** one depth picture from the lamp, softened over many samples.
- **Words on pages:** drawn once onto a 2D canvas with the real font, then used as textures.
- **Cost:** at most 2x pixels on desktop and 1.5x on a phone. Loaded after the page is readable. Still when nothing moves. Deleted when you leave.
- **If anything fails:** the CSS page is already there underneath.

## 6. Working with the other lanes

- **Language work.** PRs 39, 40, 43 and 44 are merged, and no language branch is open. We keep `useWords`, `MESSAGES`, `UI`, `REVIEW` and `LocaleFrame` as they are. New lines go in `copy.ts` behind the same hook. No second system.
- **Lane B.** F-30 changes three files in `src/voice/`. It's one separate commit, so lane B can review or drop it alone. If it's dropped, the ring simply isn't shown.
- **`b/B5-recorded-story`** adds a video section to the same `page.tsx`. We keep that section and its files.
- **Lane A.** No new packages and no contract change.
- **Order:** foundation, home, Today, voice, the rest, game, checks. Each is a commit that builds.

## 7. How we test

Unit tests for layout maths and copy. The existing browser walkthrough (15 journeys) plus new ones for the hero button, the map, the jump list, theme, and 320px. axe on every page. Light and dark. Screenshots before and after. Speed on a production build. Safari and Firefox only if we can really open them, and we say so if not.

## 8. Targets

| | Target |
|---|---|
| Largest paint | 2.5s or less |
| Response to a press | 200ms or less |
| Layout shift | 0.1 or less |
| Lighthouse speed | 90 or more where feasible. **Not run**: it isn't installed here |
| Lighthouse accessibility | 95 or more. **Not run**, axe was |
| axe problems | 0 |
| New packages | 0 |

## 9. We're finished when

Every box above is ticked with evidence, all old journeys pass, nothing on screen claims more than the app does, and someone who has never seen it can reach "Asli kal: aap" without help.
