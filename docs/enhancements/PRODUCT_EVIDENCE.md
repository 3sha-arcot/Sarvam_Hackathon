# Proof for each Sarvam product

**Live means a real request with a real key, on the date shown.** "Not yet" means we have only tested with made-up answers. Don't claim a product in a post or a form while it says "Not yet".

| Product | What it does here | Where to see it | Code | Live | Organisers agree it counts |
|---|---|---|---|---|---|
| Voice Agents | Talks to the person who promised | Board, "Call" | [connect.ts](../../src/voice/connect.ts) | 25 Dec, before this branch | Ask |
| Saaras | Voice notes, and the exact words | Add a promise | [transcribe.ts](../../src/understand/transcribe.ts) | 25 Dec, before this branch | Ask |
| Prism | What kind of answer was that? | After every call | [prism.ts](../../src/understand/prism.ts) | 25 Dec, before this branch | Ask |
| Sarvam 105B | Pulls out details, and answers searches | After a call, Search | [understand.ts](../../src/understand/understand.ts) | 25 Dec for calls. Search: not yet | Ask |
| Document AI | Photos, PDFs and quotations become promises to check. Translates the page you share | Inbox, "Pass it on" | [document.ts](../../src/understand/document.ts) | Not yet | Ask |
| Mayura, Sarvam Translate | Read a quote, or share your answer, in 11 languages | "Pass it on", task history | [translate.ts](../../src/understand/translate.ts) | Not yet | Ask |
| Token Factory | Finds what was said by meaning | Search | [embed.ts](../../src/understand/embed.ts) | Not yet | Ask |
| Dictate | Speak your answer, then check it | "Speak my answer" | [dictate.ts](../../src/understand/dictate.ts) | Not yet | Ask |
| Bulbul | Reads the day's summary and your answer aloud | "Listen" | [tts.ts](../../src/voice/tts.ts) | Not yet | Ask |
| Content Studio | Dubs a short clip of you showing what to do | "Pass it on" | [dubbing.ts](../../src/voice/dubbing.ts) | Not yet | Ask |
| Managed Agents | Prepares your next steps. It can only read | "Plan my day" | [teammate.ts](../../src/db/teammate.ts) | Not yet, and no agent is deployed | Ask. **It is not Indus Cowork** |
| Indus Cowork | Nothing | | | Not generally available | No |

## Languages

`evals/languages.ts` fills this in, and then a person who speaks the language has to read what it prints.

| Language | Menus | Typed call, sample mode | Live understanding | Voice call | Reads aloud | Dictate | Checked by a speaker |
|---|---|---|---|---|---|---|---|
| Hindi | Yes | Yes | 25 Dec, before this branch | 25 Dec, before this branch | Not yet | Not yet | Not recorded |
| English | Yes | Yes | Not yet | No agent | Not yet | Not yet | No |
| Kannada, Tamil, Telugu, Marathi, Punjabi, Bengali, Gujarati, Malayalam, Odia | Yes | Yes | Not yet | No agent | Not yet | Not yet | No |

So today we can claim **one** Indian language: Hindi.
