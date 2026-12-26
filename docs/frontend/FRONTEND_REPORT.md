# Frontend redesign: report and handoff

26 December 2026, lane D, branch `d/F1-frontend-redesign`. Everything here was run on this computer in sample mode, so it used no Sarvam credits. Scores are our own judgement.

## What changed

| Before | Now |
|---|---|
| Two flat rectangles on the home page | A calendar you tear, page by page, until it says **aap** |
| Three columns of text | The kitchen story, one step at a time, in the same pages and thread as the real board |
| The chain was a dashed line | A thread between pages, red only when it leads to you, and a map with zoom and arrow keys |
| "Asli kal: aap" appeared | The room goes dark, the thread leads down, the page turns over |
| A call was a button in a box | A ring of thread that moves with the real sound level |
| Plain browser audio, upload and language boxes | Our own player with real progress, drop zone with a preview, a small language menu |
| No theme, motion or keyboard choices | Day, night or system. Paper, snow or still. `⌘K` or `Ctrl K` anywhere |
| The default icon, no picture when shared | Our own icon and a share picture taken from the real page |

No new packages. No API, rule, limit, score or consent text changed.

Pictures, before on the left: [home](shots/home-1440.webp), [home on a phone](shots/home-390.webp), [waiting for you](shots/today-1440.webp), [a call](shots/call-390.webp), [inbox](shots/inbox-1440.webp).

## Checks

| Check | Result |
|---|---|
| `npm run check` (lint, unit tests, types, build) | Pass. 756 unit tests, 0 lint errors, 2 old warnings in a test file |
| `npm run test:browser` | 21 of 21 journeys pass. 13 were there before and 8 are new |
| axe (WCAG 2.0 and 2.1, A and AA) on every page, light at 360, 768 and 1440px and dark at 360px, plus the jump list, the map, handover and inbox | 0 problems |
| Wider than the screen, 6 pages at 320, 375, 390, 430, 768, 1024, 1440 and 1920px | Never |
| Tearing by hand: a small pull falls back, a real pull tears | Works |
| The calendar stops by itself at "aap" | Works |
| Home page without JavaScript | Text, story and links work |

## Speed

Production build on this computer. The middle of three runs. "Slowed phone" is Chrome with a 4x slower processor, 1.6 Mbit/s and 150 ms delay. The graphics card was not slowed, so a cheap phone will draw the calendar more slowly. If it can't keep up, the page lowers the resolution, then falls back to the plain calendar.

| Page | Largest paint | Shift | Slowest press | Download |
|---|---|---|---|---|
| Home, slowed phone | 1.03 s | 0.001 | 88 ms | 645 KB |
| Game, slowed phone | 0.91 s | 0.044 | 120 ms | 413 KB |
| Inbox, slowed phone | 0.92 s | 0.000 | 120 ms | 414 KB |
| Home, desktop | 0.12 s | 0.000 | 80 ms | 645 KB |

Tearing a page ran at 60 or 61 frames a second in all six home runs. Targets were 2.5 s, 0.1 and 200 ms.

## Languages

| | |
|---|---|
| Menus in all 23 languages | Fit the board at 360px, tested by the browser suite |
| Looked at by eye | English, Hindi, Tamil, Malayalam and Urdu, at 1440 and 360px |
| Right to left | Urdu, Kashmiri and Sindhi mirror the page. Calendar pages stay left to right, because their words are Roman |
| New lines on the home page | English and Hindi only. Other languages show English, marked as English for screen readers |
| Hindi wording | Written by an AI. **A Hindi speaker should read it before it ships** |
| Fonts | An English visit gets no Indian script, except 9 KB of the Arabic font for a symbol or two |

## Not tested, and known gaps

- **Safari and Firefox were never opened.** Xcode isn't installed, so there was no iPhone simulator. The calendar and the narrow type are the things to look at first.
- **No real voice call.** The ring was tested with pretend sound levels only.
- **No real phone, and no screen reader** was used. axe finds only some problems.
- **Lighthouse wasn't run**, because it isn't installed here. The speeds above come from the browser's own measurements.
- The board wasn't measured in the production build. It needs the real database there, and sample mode won't start without it.
- In one early run, the recording step of the kitchen story timed out. It passed in every run after that, so it may be a slow start and not a fault. Worth watching.
- The three short films are on this computer only, not in the repo.

## Scorecard

| Out of 10 | | | |
|---|---|---|---|
| First impression | 9 | Phone layout | 9 |
| Originality | 9 | Night theme | 9 |
| Says what it is | 9 | Speed | 9 |
| Type | 9 | Accessibility, as far as tested | 8 |
| Colour | 9 | Keyboard | 8 |
| Layout | 8 | Languages | 8 |
| 3D and particles | 9 | Honest labels | 9 |
| Story on scroll | 8 | Empty and error states | 8 |
| The chain and the reveal | 9 | The game | 8 |
| Voice screens, **not seen live** | 7 | Browser coverage, **Chrome only** | 5 |

The last row is under 8. Neither can be raised from here: one needs a live call, the other needs Safari and Firefox.

## Merging

1. Lane B reviews one commit, "Show the voice as a loop of thread driven by real sound". It touches three screens in `src/voice/`, and `connect.ts` to pass on sound levels. It can be dropped alone, and the ring then stays still.
2. Someone opens the site in Safari and on a cheap Android phone, and makes one real voice call.
3. A Hindi speaker reads the new lines in `src/components/copy.ts`.
4. Then rebase on `main`, run `npm run check` and `npm run test:browser`, and merge as one PR.

To undo it, revert the merge. Nothing in the database or the API depends on it.
