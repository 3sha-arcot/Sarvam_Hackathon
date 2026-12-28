# Frontend status

**28 Dec:** the puppet theatre look replaced the calendar hero, the flying paper is gone, and every sentence now follows the chosen language. The design is in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). What follows is the record of the first redesign.

Branch `d/F1-frontend-redesign`, on top of `main` at `016138e`. Nothing is pushed. The full account is in [FRONTEND_REPORT.md](FRONTEND_REPORT.md).

| Date | What | Evidence |
|---|---|---|
| 26 Dec | Baseline: lint, tests, types and build pass | `npm run check` |
| 26 Dec | 92 screenshots before any change | A few are in [shots](shots/) |
| 26 Dec | Research, direction and plan written | This folder |
| 26 Dec | App screens, map, jump list, players, game rebuilt | Walkthroughs at 1440, 768 and 390px |
| 26 Dec | Home page, calendar, story, share image and icons | Screenshots at 320 to 1920px, both themes |
| 26 Dec | Three passes, below | Fresh screenshots each time |

## The three passes

**1. Structure.** The story's picture was tiny on a wide screen, so pages and headings grew. Bits of paper sat behind words like dirt, so they now fade before they reach any. The falling page was too grey and the string's shadow was grainy.

**2. Craft.** Calendar pages went dark at night, because the build tool fixes theme colours at the root. The calendar without motion spilled over its board. Latin words in Urdu fell into a serif font, and "kab?" read "?kab". With less motion, half the story was empty on a desktop.

**3. Movement and weight.** The home page weighed 3.6 MB and now weighs 645 KB. Filming the reveal showed the red thread turning grey under a resting mouse. A first fix for the header moved the phone's tabs, which filming also caught. A browser test now covers it.
