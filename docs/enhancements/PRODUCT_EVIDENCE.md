# Proof for each Sarvam product

**Live means a real request with a real key, on the date shown.** "Not yet" means we have only tested with made-up answers. Don't claim a product in a post or a form while it says "Not yet".

**On the live site:** the new features were switched on there on 26 December, and every product in the table except Indus Cowork was tried there that evening, once each and with real Sarvam calls. The voices were computer voices. Dubbing was a 4-second sound clip, not a video. The long recording was 8 seconds. The passing on was into Kannada only.

**The newer features, on the live site on 27 December,** again with real calls: the kitchen story typed from start to finish (5 of 5), a reply link answered by picking a day and by typing, the sample chat in the Inbox, a promise and Pakku's answer read aloud, ten typed questions to Pakku in Hindi, Hinglish, Tamil and English (10 of 10 understood) and one in a computer voice, the two draft answers, and a long question in parts. "Suggest a recovery plan" failed 3 times out of 3. We fixed it that night, and it then gave a plan 4 times out of 4.

**Panchayat, on the live site on 29 December,** with real calls: the sample kitchen played alone to the end, and a room with an English host and a carpenter in Tamil. Each saw the other's words translated, and the board changed only after the host approved. A Tamil computer voice was heard correctly as a spoken reply. Opting out closed the room. We didn't try a real microphone or more than one guest.

**Voice Agents by phone, on 29 December:** two calls from a team member's mobile to our rented number. In the first (25 seconds), the caller said the wiring wasn't done, the agent asked who it was stuck with, heard "electrician" and ended the call. In the second (16 seconds), it said "kal tak" back without adding a weekday. We haven't tried other callers, languages or noisy places.

| Product | What it does here | Where to see it | Code | Live | Organisers agree it counts |
|---|---|---|---|---|---|
| Voice Agents | Talks to the person who promised | Board, "Call" | [connect.ts](../../src/voice/connect.ts) | 26 Dec, a whole call with a computer voice as the contractor | Ask |
| Saaras | Voice notes, and the exact words | Add a promise | [transcribe.ts](../../src/understand/transcribe.ts) | 26 Dec, our own test voice | Ask |
| Prism | What kind of answer was that? | After every call | [prism.ts](../../src/understand/prism.ts) | 26 Dec | Ask |
| Sarvam 105B | Pulls out details, and answers searches | After a call, Search | [understand.ts](../../src/understand/understand.ts) | 26 Dec | Ask |
| Document AI | Photos, PDFs and quotations become promises to check. Translates the page you share | Inbox, "Pass it on" | [document.ts](../../src/understand/document.ts) | 26 Dec: read a photo and a quotation, and translated a page | Ask |
| Mayura, Sarvam Translate | Read a quote, or share your answer, in 11 languages | "Pass it on", task history | [translate.ts](../../src/understand/translate.ts) | 26 Dec | Ask |
| Token Factory | Finds what was said by meaning | Search | [embed.ts](../../src/understand/embed.ts) | 26 Dec | Ask |
| Dictate | Speak your answer, then check it | "Speak my answer" | [dictate.ts](../../src/understand/dictate.ts) | 26 Dec, a person's recording through the real button. All 11 languages with a computer voice | Ask |
| Bulbul | Reads the day's summary and your answer aloud | "Listen" | [tts.ts](../../src/voice/tts.ts) | 26 Dec, all 11 languages | Ask |
| Content Studio | Dubs a short clip of you explaining what to do | "Pass it on" | [dubbing.ts](../../src/voice/dubbing.ts) | 26 Dec: 10 seconds of Hindi into Kannada, as sound and as video | Ask |
| Managed Agents | Prepares your next steps. It can only read | "Plan my day" | [teammate.ts](../../src/db/teammate.ts) | 26 Dec: read three boards and changed nothing | Ask. **It is not Indus Cowork** |
| Indus Cowork | Nothing | | | Not generally available | No |

## Languages

`evals/languages.ts` fills this in, and then a person who speaks the language has to read what it prints.

Checked on 26 December. The voice in these checks is Bulbul, so real people will be harder to hear. "Reads a reply" means a promise with a day, and "don't call me again".

| Language | Menus | Hears | Reads a reply | Translates | Reads aloud | Dictate | Voice call | Checked by a speaker |
|---|---|---|---|---|---|---|---|---|
| Hindi | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Not recorded |
| English, Kannada, Tamil, Telugu, Marathi, Punjabi, Bengali, Gujarati, Malayalam, Odia | Yes | Yes | Yes | Yes | Yes | Yes | No agent, so typed | **No** |

Each language has one sentence for each check, so this shows that it works and not how often. Have a speaker read the words that `evals/languages.ts` prints before you claim a language.
