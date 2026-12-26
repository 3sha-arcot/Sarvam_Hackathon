# Which Sarvam APIs we use

Read in Sarvam's docs on **26 December 2026**. **None of the new ones have been called with a real key yet**, because this computer has none. Run `evals/products.ts` first, and correct this page if something behaves differently.

| Product | Request | Our code | Tested |
|---|---|---|---|
| Document AI, reading | `POST /doc-ai/v1/job/parse`, then `/status` and `/results` | [document.ts](../../src/understand/document.ts) | Made-up answers |
| Document AI, quotations | `POST /doc-ai/v1/job/extract` | [document.ts](../../src/understand/document.ts) | Made-up answers |
| Document translation | `POST /translate/document/jobs`, upload, `/start`, `/live-status`, `/export` | [translate-document.ts](../../src/understand/translate-document.ts) | Made-up answers |
| Mayura, Sarvam Translate | `POST /translate`: `mayura:v1` up to 1,000 letters, then `sarvam-translate:v1` | [translate.ts](../../src/understand/translate.ts) | Made-up answers |
| Transliteration, language ID | `POST /transliterate`, `POST /text-lid` | [translate.ts](../../src/understand/translate.ts) | Made-up answers |
| Token Factory | `POST /v2/embeddings`, `embeddinggemma-2`, 768 numbers | [embed.ts](../../src/understand/embed.ts) | Made-up answers |
| Dictate | `POST /v2/dictate`, `dictate-v1` | [dictate.ts](../../src/understand/dictate.ts) | Made-up answers |
| Bulbul | `POST /text-to-speech`, `bulbul:v4-flash`, MP3 | [tts.ts](../../src/voice/tts.ts) | Made-up answers |
| Content Studio | `POST /dubbing/jobs`, upload, `/start`, `/live-status`, `/export-status` | [dubbing.ts](../../src/voice/dubbing.ts) | Made-up answers |
| Saaras, long recordings | Batch jobs with speaker labels | [meeting.ts](../../src/understand/meeting.ts) | Made-up answers |
| Managed Agents | `https://chat.sarvamclaw.sarvam.ai`, `/v1/conversations`, `/v1/responses` | [teammate.ts](../../src/understand/teammate.ts) | Made-up answers |
| Voice Agents, Saaras, Prism, 105B | As in [SARVAM.md](../SARVAM.md) | Phase 4 | Real calls on 25 December, before this branch. Not again since |

## Easy to get wrong

- **Odia** is `od-IN` for speech, Bulbul and translation, but `or-IN` for Dictate, dubbing and Document AI. `forDocs` in `languages.ts` changes it.
- **Managed Agents** takes `Authorization: Bearer` and `X-Panja-Origin: managed_agents`, not the usual key header.
- **Dubbing** copies voices when there is more than one speaker, whatever we ask for. So we always say there is one.
- **Upload addresses** belong to another company. Our key never goes there. Azure also needs `x-ms-blob-type: BlockBlob`.
- **Redirects:** a request with our key never follows one. If Sarvam ever redirects, the log shows a 307.
- **Download addresses** expire, so we ask again each time.

## Prices we count with

These are in [usage.ts](../../src/db/usage.ts), without GST. Each amount is set aside **before** the request. The price of a Managed Agents run isn't published, so ₹5 is our guess.
