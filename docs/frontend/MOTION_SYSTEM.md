# Motion system

Things move the way they would on a wall: paper has weight, thread has slack, nothing floats for no reason.

## Five kinds

| Kind | For | Time | Example |
|---|---|---|---|
| Feedback | "I felt that" | up to 120ms | A button presses 2px down |
| Navigation | "You went there" | 180 to 320ms | Tab ink slides, pages cross over |
| Explanation | "This is why" | 450 to 900ms | Thread runs from one page to the next |
| Decoration | Atmosphere | Slow and endless, can be turned off | Paper bits in the light |
| Celebration | It's done, or it's you | up to 3.2s, never blocks | Asli kal: aap |

If a movement isn't one of these, it's removed.

## Tokens

| Token | Value |
|---|---|
| `--t-fast` | 120ms |
| `--t-base` | 220ms |
| `--t-slow` | 480ms |
| `--t-scene` | 900ms |
| `--ease-out` | `cubic-bezier(.2,.8,.2,1)` |
| `--ease-in` | `cubic-bezier(.5,0,.9,.4)` |
| `--spring` | Settles with one small overshoot, as `linear()` |
| `--spring-paper` | Heavier, for hanging pages |

## Rules

1. Only `transform`, `opacity`, `clip-path` and `stroke-dashoffset` move. Layout never does.
2. Buttons work the moment you see them. Nothing waits for an animation to end.
3. No section fades up just because you scrolled to it.
4. New things arrive from where they came from: a new page hangs from the thread that led to it.
5. One big thing at a time. During "Asli kal: aap" the drifting paper stops.

## The big moment: Asli kal, aap

| Time | What happens |
|---|---|
| 0 | The room dims. The chain stays lit |
| 200ms | The thread turns red from the top page down |
| 900ms | A blank "kal" page drops onto the end of it |
| 1500ms | It turns over: **ASLI KAL / AAP** |
| 2100ms | The question and the answer box appear. You can type |
| 3400ms | The light comes back. Any key, click or scroll does this sooner |

## Turning it down

- **System setting.** With reduced motion there is no 3D loop, no drift, no scroll-linked movement and no page transitions. Everything is simply in its final place. The voice ring shows level as thickness instead of movement.
- **In the app.** Settings has *Paper bits*, *Snow* or *Still*. *Still* also stops the hero. It's remembered on this device.
- **By itself.** Loops stop when the tab is hidden, when they're off screen, and when a window is open. On weak devices there are fewer bits, and the 3D page draws at a lower resolution. If it can't hold about 30 frames a second it stops, and the plain CSS page takes over.
