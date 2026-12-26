# Language coverage

All 22 Indian languages and English passed synthetic typed intake, one Wednesday date and cross-language opt-out. See [coverage.json](coverage.json) for the per-language results. Full live workflows verified here: 0/22. Native speaking verified here: 0/22. English is supplemental. The merge SHA is unset for this pre-merge snapshot.

Speech intake and formal translation have documented routes for all rows. See [live probes](API_PROBES.md) for formal translation and synthetic voice. Speech synthesis followed by transcription preserved Wednesday for 10 Indian languages and English. The syntheticSpeechRoundTrip field requires documented TTS. speechIntake tracks the full upload workflow separately. Native agent eligibility requires separate configuration and testing. Unsupported native voice uses text. The routing source is src/core/languages.ts.

Language | Locale | Understanding | Agent eligibility | TTS
---|---|---|---|---
Hindi | hi | native | native | native
English | en | native | native | native
Kannada | kn | native | native | native
Tamil | ta | native | native | native
Telugu | te | native | native | native
Marathi | mr | native | native | native
Punjabi | pa | native | native | native
Bengali | bn | native | native | native
Gujarati | gu | native | native | native
Malayalam | ml | native | native | native
Odia | or | native | native | native
Assamese | as | translation_bridge | native | text_fallback
Urdu | ur | translation_bridge | text_fallback | text_fallback
Nepali | ne | translation_bridge | text_fallback | text_fallback
Konkani | kok | translation_bridge | text_fallback | text_fallback
Kashmiri | ks | translation_bridge | text_fallback | text_fallback
Sindhi | sd | translation_bridge | text_fallback | text_fallback
Sanskrit | sa | translation_bridge | text_fallback | text_fallback
Santali | sat | translation_bridge | text_fallback | text_fallback
Manipuri | mni | translation_bridge | text_fallback | text_fallback
Bodo | brx | translation_bridge | text_fallback | text_fallback
Maithili | mai | translation_bridge | text_fallback | text_fallback
Dogri | doi | translation_bridge | text_fallback | text_fallback
