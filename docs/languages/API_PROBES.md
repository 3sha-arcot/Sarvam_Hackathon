# Provider verification

26 December 2026. A live formal sarvam-translate:v1 probe from Urdu to English returned HTTP 200 and preserved Wednesday at 10:43:48 UTC. Each of the 22 English-to-Indian-language probes returned HTTP 200 and nonempty text. These 23 requests used synthetic text only. Billing units were unavailable. This first batch used text only. Request IDs remain local.

UTC time, target, HTTP status and nonempty result

```
2026-12-26T10:44:13.570Z hi-IN 200 true
2026-12-26T10:44:14.237Z bn-IN 200 true
2026-12-26T10:44:14.780Z gu-IN 200 true
2026-12-26T10:44:15.344Z kn-IN 200 true
2026-12-26T10:44:15.909Z ml-IN 200 true
2026-12-26T10:44:16.852Z mr-IN 200 true
2026-12-26T10:44:17.415Z od-IN 200 true
2026-12-26T10:44:17.970Z pa-IN 200 true
2026-12-26T10:44:18.525Z ta-IN 200 true
2026-12-26T10:44:19.150Z te-IN 200 true
2026-12-26T10:44:19.727Z as-IN 200 true
2026-12-26T10:44:20.374Z ur-IN 200 true
2026-12-26T10:44:20.905Z ne-IN 200 true
2026-12-26T10:44:21.515Z kok-IN 200 true
2026-12-26T10:44:22.141Z ks-IN 200 true
2026-12-26T10:44:22.826Z sd-IN 200 true
2026-12-26T10:44:23.363Z sa-IN 200 true
2026-12-26T10:44:24.043Z sat-IN 200 true
2026-12-26T10:44:26.307Z mni-IN 200 true
2026-12-26T10:44:26.858Z brx-IN 200 true
2026-12-26T10:44:27.404Z mai-IN 200 true
2026-12-26T10:44:28.030Z doi-IN 200 true
```

The provider request tests stub fetch for saaras:v4 in transcribe mode, mayura:v1 and sarvam-translate:v1. They cover Odia, unknown, invalid returns, a dropped pivot and service failures. The static code table comes from [Sarvam’s endpoint matrix](https://docs.sarvam.ai/api/getting-started/supported-languages). Document AI uses BCP-47 and needs its own Odia probe. Text language ID has no verified per-language list. A configured versioned agent is required for each additional live voice locale.

Before further live testing, verify entitlements, price, daily limits and an explicit credit allocation. Use one authorized account, synthetic text and consented audio only. Keep credentials in server environment settings. Stop on billing or authorization errors. Record locale, model, timestamp, result, actual units and sanitized request ID without transcript or audio. Do not attribute prior product-agent probes to this rollout.


## Synthetic voice and interface follow-up

On 26 December 2026, the production speak and transcribe adapters ran against Bulbul v4 Flash and Saaras v4. One short synthetic promise per language, no retries. An HTTP 200 from each endpoint, nonempty transcript, matching detected language and Wednesday recognized by dayWords were required. No audio was retained. This does not test an interactive agent, a human voice, the upload route or pronunciation.

| Locale | Synthesis UTC | Transcription UTC | Weekday and language |
|---|---|---|---|
| hi-IN | 10:49:07.178 | 10:49:07.515 | pass |
| en-IN | 10:49:08.026 | 10:49:08.223 | pass |
| kn-IN | 10:49:08.723 | 10:49:09.245 | pass |
| ta-IN | 10:49:09.914 | 10:49:10.167 | pass |
| te-IN | 10:49:10.640 | 10:49:10.881 | pass |
| mr-IN | 10:49:11.249 | 10:49:11.485 | pass |
| pa-IN | 10:49:11.867 | 10:49:12.069 | pass |
| bn-IN | 10:49:12.535 | 10:49:12.710 | pass |
| gu-IN | 10:49:13.081 | 10:49:13.239 | pass |
| ml-IN | 10:49:13.633 | 10:49:13.864 | pass |
| od-IN | 10:49:14.218 | 10:49:14.487 | pass |

The UI batch sent the same 967 characters of public English interface copy once for each of 22 targets. No user data was sent. Drafts include manual corrections for Hindi and Arabic-script Sindhi. The existing date label replaces a literal translation suggesting a one-day deadline. English descriptions remain visible for the eight call decisions. Native review is pending.

Using the repository usage table, 22 translation blocks, 11 short speech clips and 11 transcriptions add up to an estimated INR 82.39 before tax using whole blocks. This is a planning estimate. No provider balance, invoice or credit conversion was available.
