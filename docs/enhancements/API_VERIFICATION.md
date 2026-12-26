# Which Sarvam APIs we use

Read in Sarvam's docs and **tried with a real key on 26 December 2026**, except where the table says no.

| Product | Request | Our code | Tested |
|---|---|---|---|
| Document AI, reading | `POST /doc-ai/v1/job/parse`, then `/status` and `/results` | [document.ts](../../src/understand/document.ts) | Really, 26 Dec |
| Document AI, quotations | `POST /doc-ai/v1/job/extract` | [document.ts](../../src/understand/document.ts) | Really, 26 Dec |
| Document translation | `POST /translate/document/jobs`, upload, `/start`, `/live-status`, `/export` | [translate-document.ts](../../src/understand/translate-document.ts) | Really, 26 Dec |
| Mayura, Sarvam Translate | `POST /translate`: `mayura:v1` up to 1,000 letters, then `sarvam-translate:v1` | [translate.ts](../../src/understand/translate.ts) | Really, 26 Dec |
| Transliteration, language ID | `POST /transliterate`, `POST /text-lid` | [translate.ts](../../src/understand/translate.ts) | Really, 26 Dec |
| Token Factory | `POST /v2/embeddings`, `embeddinggemma-2`, 768 numbers | [embed.ts](../../src/understand/embed.ts) | Really, 26 Dec |
| Dictate | `POST /v2/dictate`, `dictate-v1` | [dictate.ts](../../src/understand/dictate.ts) | Really, 26 Dec |
| Bulbul | `POST /text-to-speech`, `bulbul:v4-flash`, MP3 | [tts.ts](../../src/voice/tts.ts) | Really, 26 Dec |
| Content Studio | `POST /dubbing/jobs`, upload, `/start`, `/live-status`, `/export-status` | [dubbing.ts](../../src/voice/dubbing.ts) | Really, 26 Dec, with sound and with a 10-second video |
| Saaras, long recordings | Batch jobs with speaker labels | [meeting.ts](../../src/understand/meeting.ts) | Really, 26 Dec, with 37 seconds. Two similar computer voices got one label |
| Managed Agents | `https://chat.sarvamclaw.sarvam.ai`, `/v1/conversations`, `/v1/responses` | [teammate.ts](../../src/understand/teammate.ts) | Really, 26 Dec |
| Voice Agents, Saaras, Prism, 105B | As in [SARVAM.md](../SARVAM.md) | Phase 4 | Really, 26 Dec |

## What the real calls taught us

- **Hinglish in Roman letters gets mistranslated.** Mayura turned "Sink ke paas mat lagana" (don't put it near the sink) into "don't stand near the sink". Written in Devanagari first, `sarvam-translate:v1` got it right. So anything you pass on takes that path, and the screen shows it turned back into your language.
- **Document translation finds "no translatable text"** in Roman Hindi, and leaves English headings alone on a Hindi page. We write the page in its own letters. It takes pages and PDFs, not images.
- **Embeddings score everything high.** Questions about nothing on the board reached 0.67, and right answers started at 0.70. The limit is 0.68.
- **They can't judge short names.** "Bike repair" and "Car repair" look the same, so Prism decides whether two tasks are the same work.
- **Dubbing gives back what it got.** A sound clip comes back as WAV and subtitles, never a video, even if you ask for one.

## Easy to get wrong

- **A call's recording** took about 100 seconds to appear. Until then it's a 404, so the app says it isn't ready.
- **Prism reads what you show it.** Asked for the day in a heading, it gave the day of the line below. We now show it only the one line.
- **Odia** is `od-IN` for speech, Bulbul and translation, but `or-IN` for Dictate, dubbing and Document AI. `forDocs` in `languages.ts` changes it.
- **Managed Agents** takes `Authorization: Bearer` and `X-Panja-Origin: managed_agents`, not the usual key header. The usual `SARVAM_API_KEY` value works. It sometimes writes more than the 300 letters we allow, so we cut long notes.
- **Dubbing** copies voices when there is more than one speaker, whatever we ask for. So we always say there is one.
- **Upload addresses** belong to another company. Our key never goes there. Azure also needs `x-ms-blob-type: BlockBlob`.
- **Redirects:** a request with our key never follows one. If Sarvam ever redirects, the log shows a 307.
- **Download addresses** expire, so we ask again each time.

## Prices we count with

These are in [usage.ts](../../src/db/usage.ts), without GST. Each amount is set aside **before** the request. The price of a Managed Agents run isn't published, so ₹5 is our guess.
