# Frontend research

Looked at on 26 December 2026, in a real browser at 1280 × 800: first screen, one long scroll, and what the page runs (canvas, video, fonts, sticky elements). "Seen" is what was on screen. "For us" is what we decided. We copy principles, never assets, code or a look.

## Reference products

| Site | Seen | The principle | For us |
|---|---|---|---|
| [Claude](https://claude.com/product/overview) | Small paper-like tiles drift into a shape behind the headline. 5 canvases, 18 videos. Warm off-white | Ambient motion made from the product's own material | Our "snow" is torn calendar paper |
| [Linear](https://linear.app) | 44px headline, no canvas, no video. The real product is the picture | Restraint. The interface is the hero | Show our real board, not a mock-up of one |
| [Raycast](https://www.raycast.com) | One lit object on black. Keys shown beside actions | Speed you can see | ⌘K, and hints next to what they do |
| [Vercel](https://vercel.com) | One black triangle, one canvas. The logo wears a Santa hat this week | A single shape can carry a page. Seasonal, but small | One object. Seasonal snow is a choice, never the default |
| [ElevenLabs](https://elevenlabs.io) | A row of coloured spheres, one per voice. Play sits in the centre | Give a voice a body | Ours is a ring of thread, not another sphere |
| [Notion](https://www.notion.com) | 80px headline, one short page, 6 sticky parts | Say it once, large | One sentence per section |
| [Todoist](https://todoist.com) | "The task system you'll actually stick with", demo right under it | Name the feeling, then prove it | "Kal ho jayega" isn't a date, then tear one off |
| [Motion](https://www.usemotion.com) | 22 videos, 17,000px tall, 88px type | What too much looks like | Keep the page under 8 screens |
| [Granola](https://www.granola.ai) | Serif at 77px, 6 canvases | Character comes from type | Anek at its narrowest and heaviest is ours |
| [Arc](https://arc.net) | A farewell page | A voice people miss | Write like a person |
| [Framer](https://www.framer.com) | Black, one long demo | Motion follows the pointer | Pages lean towards you |
| [Awwwards](https://www.awwwards.com) | Site of the Day on 26 Dec: a wooden tub on a bare wall in leaf-shadow light | A real object, a real wall, real light | This is the direction we chose, from our own calendar |
| [Godly](https://godly.website) | 54 looping videos in a grid | Work speaks | Nothing to add |
| [Mobbin](https://mobbin.com) | Real screens, searchable | Patterns people already know | Tabs at the bottom on a phone |
| [React Bits](https://reactbits.dev), [Aceternity](https://ui.aceternity.com), [Magic UI](https://magicui.design), [21st.dev](https://21st.dev) | Beams, glows, particle fields, tilted cards | These are what many AI-built pages now share | We use none of their components |
| [Family](https://family.co) | Characters spill in from both edges, 9 short videos | Play belongs at the edges | The Bahana Challenge can play. The board can't |

`claude.ai` itself needs a sign-in, so we looked at its public product page. We didn't see its seasonal effect live, so we don't claim to match it.

## Techniques

| Question | Finding | Decision |
|---|---|---|
| Page and shared-element transitions | Next 16.5 with React 19.3 has `<ViewTransition>` with nothing to install. `node_modules/next/dist/docs/app/guides/view-transitions.md` | Use it. No animation library |
| Scroll-driven CSS | Chrome and Edge 115+, Safari 26, and Firefox 159 this month ([InfoQ](https://infoq.com/news/2026/12/firefox-159-scroll-animations), [WebKit](https://webkit.org/blog/17101/a-guide-to-scroll-driven-animations-with-just-css/)). Older browsers don't have it | Only for extras. The story uses IntersectionObserver, so it works everywhere |
| 3D library | three.js still shakes poorly because its shaders come along ([forum](https://discourse.threejs.org/t/tree-shaking-three-js/1349?page=3)). R3F adds more on top. Both change `package.json`, which lane A owns | Write the one scene we need in WebGL2 |
| Springs | CSS `linear()` can hold a sampled spring | Two spring curves as tokens |
| Theme without a flash | An inline script before first paint. `preventing-flash-before-hydration.md` | Use it for theme and ambience |
| Fonts for 23 languages | Google has Anek for Devanagari, Bangla, Gujarati, Gurmukhi, Kannada, Malayalam, Odia, Tamil and Telugu, all with the same width axis. Noto covers Ol Chiki, Meetei Mayek and Arabic | One family across nine scripts. `preload: false`, so a font only downloads when its letters appear |
| Language menu | `appearance: base-select` styles a real `<select>` in Chromium. Others keep the system menu | A real select keeps the keyboard, screen readers and phones working |
| Restraint | Juror round-ups say winners spend motion on one or two moments ([hontran.dev](https://www.hontran.dev/blog/best-award-winning-websites-2026)). Many such lists are agency blogs, so we read them with care | Two big moments: tearing a page, and "Asli kal: aap" |

## Libraries we looked at

| | For | Against | Verdict |
|---|---|---|---|
| Motion for React | Layout animation, gestures | Shared `package.json`. View Transitions, WAAPI and CSS cover what we need | No |
| GSAP | Timelines | Same | No |
| three.js with R3F | Shadows and cameras for free | Size, and most of it unused for one sheet of paper | No |
| React Flow | Pan and zoom | We have at most a few dozen nodes, and each waits for one other | No |
| WebGL2, Canvas 2D, SVG, CSS | Nothing to install, small, ours | We write and test it | **Yes** |
