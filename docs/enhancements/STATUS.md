# Where the expansion stands

**26 December 2026.** Everything here is merged. The new features have been on in the live site since that evening: the database has the new tables, and `DB_EXTRAS=1` is set in Vercel. Each one was tried there once, with real Sarvam calls.

**Tried with a real key:** Document AI, translation, embeddings, Dictate, Bulbul, dubbing sound and video, Voice Agents, Saaras, Prism, 105B and the hosted teammate on Managed Agents.

| State | Cards | Means |
|---|---|---|
| `VERIFIED_LIVE` | 55 | Works with real Sarvam calls |
| `VERIFIED` | 75 | Done and checked, and it needs nothing live |
| `TESTED_FAKE` | 2 | Built and tested with made-up answers from Sarvam. Its live test is still to do |
| `PARTLY` | 39 | Some of it is done. The note says what is missing |
| `BLOCKED` | 16 | Can't go on without a key, an account, a person or the team |
| `NOT_APPLICABLE` | 4 | We chose not to |
| `NOT_STARTED` | 0 | Not begun |

Only `VERIFIED` and `VERIFIED_LIVE` cards are ticked in the [master plan](../KAL_PAKKA_SARVAM_MASTER_PLAN.md).

## To carry on

1. Ask on Discord whether an agent on Managed Agents counts as Cowork. Until they say yes, don't tick Cowork.
2. Have someone who speaks each language read what `evals/languages.ts` prints.
3. Make one voice call with a person and a phone, and let five people try the app.

## Every card

| Card | State | Note |
|---|---|---|
| G00 | `VERIFIED` | Done |
| G01 | `PARTLY` | One agent worked on all four lanes, in one branch with a commit per lane. The team has to agree to that |
| G02 | `PARTLY` | One agent worked on all four lanes, in one branch with a commit per lane. The team has to agree to that |
| G03 | `VERIFIED` | `npm ci` and `npm run check` pass from a clean clone. Live smoke test: no key |
| G04 | `PARTLY` | Baseline is `acdb194`. No screenshots of it were kept |
| G05 | `VERIFIED` | Done |
| G06 | `VERIFIED_LIVE` | Every product was tried, Managed Agents on 26 December |
| G07 | `VERIFIED` | Done |
| G08 | `VERIFIED` | Tests fail if sample mode touches the network. Every sample is labelled on screen |
| G09 | `VERIFIED` | Done |
| G10 | `VERIFIED` | `changes.ts` still decides everything, and the Phase 4 tests pass |
| G11 | `VERIFIED` | Done |
| G12 | `VERIFIED` | Done |
| G13 | `VERIFIED` | Done |
| G14 | `PARTLY` | The teammate still needs a real run |
| P01 | `BLOCKED` | Needs the team's accounts |
| P02 | `BLOCKED` | Needs the team's accounts |
| P03 | `PARTLY` | All seven work live, but the seventh is Managed Agents. Nobody has confirmed that it counts as Cowork |
| P04 | `VERIFIED` | Settings, "What works here today" |
| ARC01 | `VERIFIED` | [CONTRACTS.md](../CONTRACTS.md), section 7 |
| ARC02 | `VERIFIED` | [CONTRACTS.md](../CONTRACTS.md), section 7 |
| ARC03 | `VERIFIED` | Tested on a real Postgres and in memory |
| INF01 | `VERIFIED` | Tests: `adapters.test.ts`, `jobs.test.ts`, `scenarios.test.ts` |
| INF02 | `VERIFIED` | Tests: `adapters.test.ts`, `jobs.test.ts`, `scenarios.test.ts` |
| INF03 | `VERIFIED` | Tests: `adapters.test.ts`, `jobs.test.ts`, `scenarios.test.ts` |
| INF04 | `VERIFIED` | Tests: `adapters.test.ts`, `jobs.test.ts`, `scenarios.test.ts` |
| INF05 | `VERIFIED` | Tests: `adapters.test.ts`, `jobs.test.ts`, `scenarios.test.ts` |
| INF06 | `VERIFIED` | Tests: `adapters.test.ts`, `jobs.test.ts`, `scenarios.test.ts` |
| INF07 | `VERIFIED` | Tests: `adapters.test.ts`, `jobs.test.ts`, `scenarios.test.ts` |
| DB01 | `VERIFIED` | Tested on a real Postgres and in memory |
| DB02 | `VERIFIED` | Tested on a real Postgres and in memory |
| DB03 | `VERIFIED` | Tested on a real Postgres and in memory |
| DB04 | `VERIFIED` | Files sit in Postgres, scoped to the board, with no public link. A photo's hidden details are removed. A PDF keeps its own |
| DB05 | `PARTLY` | Deletes everything on our side. We can't delete what Sarvam keeps |
| DB06 | `VERIFIED` | Tested on a real Postgres and in memory |
| ARC04 | `VERIFIED` | [CONTRACTS.md](../CONTRACTS.md), section 7 |
| DOC01 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC02 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC03 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC04 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC05 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC06 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC07 | `VERIFIED` | Tick several clear promises and save them together. Unclear ones are still one at a time |
| DOC08 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC09 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC10 | `PARTLY` | Photo, PDF quotation, translated page, and a note in a handwriting font, all live. No real handwriting, and the cost isn't measured |
| LANG01 | `VERIFIED_LIVE` | All 11 answered. No native speaker has read it |
| LANG02 | `VERIFIED_LIVE` | All 11 answered. No native speaker has read it |
| LANG03 | `VERIFIED_LIVE` | All 11 answered. No native speaker has read it |
| LANG04 | `VERIFIED_LIVE` | All 11 answered. No native speaker has read it |
| LANG05 | `VERIFIED_LIVE` | All 11 answered. No native speaker has read it |
| LANG06 | `VERIFIED_LIVE` | All 11 answered. No native speaker has read it |
| LANG07 | `VERIFIED_LIVE` | All 11 answered. No native speaker has read it |
| LANG08 | `TESTED_FAKE` | Tests: `written-days.test.ts`, `both.test.ts`, `call-words.test.ts`. No native speaker has read any of it |
| LANG09 | `PARTLY` | 26 Dec: every check passed in 11 languages with a computer voice. No native speaker |
| LANG10 | `VERIFIED` | Same words are paid for once per board |
| MEM01 | `VERIFIED_LIVE` | Measured in evals/README.md |
| MEM02 | `VERIFIED_LIVE` | Measured in evals/README.md |
| MEM03 | `VERIFIED_LIVE` | Measured in evals/README.md |
| MEM04 | `VERIFIED_LIVE` | Measured in evals/README.md |
| MEM05 | `VERIFIED_LIVE` | Measured in evals/README.md |
| MEM06 | `VERIFIED_LIVE` | 26 Dec, in the app: a moved day was pointed out next to the old words |
| MEM07 | `NOT_APPLICABLE` | On purpose: see DECISIONS.md, last row |
| MEM08 | `VERIFIED_LIVE` | 26 Dec: found by meaning, then nothing after the board was deleted |
| MEM09 | `VERIFIED_LIVE` | 25 of 30 in the first three. The aim was 90% |
| DICT01 | `VERIFIED_LIVE` | 26 Dec: a person's recording through the real button and recorder, up to a saved answer |
| DICT02 | `VERIFIED_LIVE` | 26 Dec: a person's recording through the real button and recorder, up to a saved answer |
| DICT03 | `VERIFIED_LIVE` | 26 Dec: a person's recording through the real button and recorder, up to a saved answer |
| DICT04 | `VERIFIED_LIVE` | 26 Dec: a person's recording through the real button and recorder, up to a saved answer |
| DICT05 | `VERIFIED_LIVE` | 26 Dec: a person's recording through the real button and recorder, up to a saved answer. You can play it back, and an unsent answer stays in the tab |
| DICT06 | `VERIFIED_LIVE` | The same answer became a page, sound and a dubbed video |
| DICT07 | `VERIFIED_LIVE` | 26 Dec: a person's recording through the real button and recorder, up to a saved answer. Silence, long clips, a blocked microphone and stale tasks are tested in sample mode |
| TTS01 | `VERIFIED_LIVE` | Real sound in 11 languages. Nobody has listened to all of it |
| TTS02 | `VERIFIED` | Plain code writes it. Tests: `impact.test.ts` |
| TTS03 | `VERIFIED_LIVE` | Real sound in 11 languages. Nobody has listened to all of it |
| TTS04 | `VERIFIED_LIVE` | Real sound in 11 languages. Nobody has listened to all of it |
| TTS05 | `NOT_APPLICABLE` | Boards last two days, so a daily schedule would promise something we can't keep |
| TTS06 | `PARTLY` | Playable in 11 languages. Nobody has compared it with the text |
| MED01 | `VERIFIED_LIVE` | You see the clip before it's sent, and can choose another. No trimming here |
| MED02 | `VERIFIED_LIVE` | A sound clip, Hindi to Kannada |
| MED03 | `VERIFIED_LIVE` | 26 Dec: a 10-second video. A drawn kitchen with a person's voice |
| MED04 | `VERIFIED_LIVE` | 26 Dec: a 10-second video, in the app, in 41 seconds |
| MED05 | `VERIFIED` | Three things to tick before the link to save appears |
| MED06 | `PARTLY` | Video, sound and subtitles work live. The cost isn't measured, and nobody who speaks Kannada has checked it |
| MED07 | `PARTLY` | We never save a copy of a voice. Khud Ko Call copies only your own, only for that call, only after you read a permission sentence aloud |
| COW01 | `PARTLY` | The usual Sarvam key works, and the Voice Agents key doesn't. Still to ask: does it count as Cowork, and what does a run cost? |
| COW02 | `PARTLY` | Made, saved as a version and deployed on Managed Agents. Not made in Cowork itself |
| COW03 | `VERIFIED_LIVE` | 26 Dec: the deployed agent read three test boards and changed nothing. Its three functions run on our server |
| COW04 | `VERIFIED_LIVE` | 26 Dec: the deployed agent read three test boards and changed nothing. It has no function that can |
| COW05 | `VERIFIED_LIVE` | 26 Dec: the deployed agent read three test boards and changed nothing. 12 to 17 seconds each |
| COW06 | `VERIFIED_LIVE` | The deployed instructions are in `agent/teammate/skill.md` |
| COW07 | `PARTLY` | `npm run teammate:setup -- schedule` is written, not run, because it costs credits every day |
| COW08 | `VERIFIED_LIVE` | 26 Dec, in the app: a plan, a reload, and a draft we kept. No task changed |
| COW09 | `PARTLY` | Real runs on Managed Agents, and orders hidden in a quote were ignored. The cost isn't known, and Cowork isn't confirmed |
| COW10 | `PARTLY` | Conversations are deleted after each run, and there is no schedule. Remove the agent after the hackathon |
| VOICE01 | `VERIFIED` | SDK still pinned at 0.0.42 |
| VOICE02 | `PARTLY` | The setting exists. No agent in another language has been made |
| VOICE03 | `TESTED_FAKE` | Fixed lines for each language, and typed calls work |
| VOICE04 | `VERIFIED` | Phase 4 behaviour, still tested |
| VOICE05 | `VERIFIED_LIVE` | 26 Dec: we cut a real call, finished it by typing, and got the right date |
| VOICE06 | `VERIFIED_LIVE` | 26 Dec: 5.3 seconds cut from a real call, by the app's own code run alone. The recording took about 100 seconds to appear, and until then the app says so |
| LLM01 | `VERIFIED` | Phase 4 tests pass |
| LLM02 | `VERIFIED` | Tests: `adapters.test.ts`, `jobs.test.ts` |
| LLM03 | `VERIFIED_LIVE` | Orders in a photo, a chat, two replies and the hosted teammate's own evidence changed nothing |
| LLM04 | `NOT_APPLICABLE` | Optional. A picture can't prove work is finished, and nothing here needs it |
| LLM05 | `VERIFIED_LIVE` | 84 replies: Prism 82, 105B alone 78. All written by Claude |
| IMP01 | `VERIFIED` | Tests: `impact.test.ts`. Numbers: `evals/blockers.ts` |
| IMP02 | `VERIFIED` | Tests: `impact.test.ts`. Numbers: `evals/blockers.ts` |
| IMP03 | `VERIFIED` | Tests: `impact.test.ts`. Numbers: `evals/blockers.ts` |
| IMP04 | `VERIFIED` | Tests: `impact.test.ts`. Numbers: `evals/blockers.ts` |
| IMP05 | `VERIFIED` | Tests: `impact.test.ts`. Numbers: `evals/blockers.ts` |
| RISK01 | `VERIFIED` | Tests: `impact.test.ts`. Table in DECISIONS.md |
| RISK02 | `VERIFIED` | Tests: `impact.test.ts`. Table in DECISIONS.md |
| RISK03 | `VERIFIED` | A tag with the reason, and a filter |
| RISK04 | `VERIFIED` | Tests: `impact.test.ts`. Table in DECISIONS.md |
| EVID01 | `VERIFIED` | Tests: `extras.test.ts`, and `npm run test:db` for all or nothing |
| EVID02 | `VERIFIED` | Tests: `extras.test.ts`, and `npm run test:db` for all or nothing |
| EVID03 | `VERIFIED` | Tests: `extras.test.ts`, and `npm run test:db` for all or nothing |
| EVID04 | `VERIFIED` | You can add a photo. No AI checks it, and it finishes nothing |
| EVID05 | `VERIFIED` | Tests: `extras.test.ts`, and `npm run test:db` for all or nothing |
| EX01 | `VERIFIED` | Tried in a browser and tested |
| EX02 | `VERIFIED` | Tried in a browser and tested |
| EX03 | `VERIFIED` | Tests: `extras.test.ts` |
| EX04 | `VERIFIED` | Tests: `extras.test.ts` |
| EX05 | `VERIFIED` | Tried in a browser and tested |
| EX06 | `PARTLY` | 26 Dec: a 37-second recording was read live, with times. It gave two similar computer voices one label. No Dictate notes |
| UX01 | `VERIFIED` | Tried in a browser at 360 and 390 wide, light and dark. One page each at 768 and 1440 |
| UX02 | `VERIFIED` | Tried in a browser at 360 and 390 wide, light and dark. One page each at 768 and 1440 |
| UX03 | `VERIFIED` | Tried in a browser at 360 and 390 wide, light and dark. One page each at 768 and 1440 |
| UX04 | `PARTLY` | axe finds nothing at three sizes, light and dark on a phone, and a call can be opened by keyboard. No screen reader yet. Only menus and buttons are translated |
| UX05 | `VERIFIED` | Tried in a browser at 360 and 390 wide, light and dark. One page each at 768 and 1440 |
| UX06 | `VERIFIED` | `npm run test:browser`: 12 journeys in sample mode |
| COST01 | `BLOCKED` | Needs the team's accounts |
| COST02 | `VERIFIED` | Tests: `extras.test.ts`, `jobs.test.ts`, `npm run test:db` |
| COST03 | `VERIFIED` | Tests: `extras.test.ts`, `jobs.test.ts`, `npm run test:db` |
| COST04 | `VERIFIED` | Tests: `extras.test.ts`, `jobs.test.ts`, `npm run test:db` |
| COST05 | `BLOCKED` | Needs the team's accounts |
| COST06 | `PARTLY` | Races and lost answers are tested. Real costs were never compared |
| SEC01 | `VERIFIED` | See RELEASE_REPORT.md |
| SEC02 | `VERIFIED` | See RELEASE_REPORT.md |
| SEC03 | `PARTLY` | Tested with made-up attacks, not by an outsider |
| SEC04 | `PARTLY` | We haven't checked how long Sarvam keeps files |
| SEC05 | `VERIFIED` | See RELEASE_REPORT.md |
| SEC06 | `VERIFIED` | See RELEASE_REPORT.md |
| EVAL01 | `PARTLY` | Results record the commit, date, live or not, and models. Not which account |
| EVAL02 | `PARTLY` | Small sets, all written by Claude |
| EVAL03 | `PARTLY` | Small sets, all written by Claude |
| EVAL04 | `PARTLY` | JSON, each case, times, a confusion matrix and calibration. Not the credits used |
| EVAL05 | `PARTLY` | Filled in from real runs. Native speakers are missing |
| EVAL06 | `PARTLY` | 29 of 29 live, with no wrong date. Badly heard and untranslated words aren't covered |
| EVAL07 | `PARTLY` | 84 replies with a confusion matrix and times. No cost |
| EVAL08 | `VERIFIED_LIVE` | evals/README.md |
| EVAL09 | `VERIFIED` | Tests: `impact.test.ts`. Numbers: `evals/blockers.ts` |
| EVAL10 | `BLOCKED` | Needs people |
| EVAL11 | `VERIFIED` | README and evals/README.md |
| EVAL12 | `VERIFIED_LIVE` | Sample mode in a browser, one real spoken answer, two real calls, and two visitors on the live site |
| TEAM01 | `BLOCKED` | Needs the team |
| TEAM02 | `BLOCKED` | Needs the team |
| TEAM03 | `BLOCKED` | Needs the team |
| TEAM04 | `BLOCKED` | Needs the team |
| MILE01 | `VERIFIED` | Original story and game replayed in sample mode |
| MILE02 | `VERIFIED` | Merged in PR #36 |
| MILE03 | `VERIFIED_LIVE` | Photo, quotation and translated page |
| MILE04 | `PARTLY` | Works. Native speakers are missing |
| MILE05 | `VERIFIED_LIVE` | Misses the 90% aim |
| MILE06 | `VERIFIED_LIVE` | 26 Dec: a person's recording through the real button and recorder, up to a saved answer |
| MILE07 | `VERIFIED_LIVE` | Summary and answer, in Hindi and Kannada |
| MILE08 | `VERIFIED_LIVE` | 26 Dec: a 10-second video from Hindi to Kannada |
| MILE09 | `PARTLY` | Managed Agents works live in the app. Whether it counts as Cowork is still to ask |
| MILE10 | `VERIFIED_LIVE` | A real voice call, with a computer voice as the contractor |
| MILE11 | `VERIFIED` | In sample mode, in a browser and in tests |
| MILE12 | `PARTLY` | No native speakers |
| MILE13 | `PARTLY` | Our tests pass. The live part is missing |
| MILE14 | `BLOCKED` | Needs a key |
| MILE15 | `BLOCKED` | Needs a key |
| PROOF01 | `PARTLY` | Rules read on 26 December. Discord not checked |
| PROOF02 | `VERIFIED` | README |
| PROOF03 | `PARTLY` | Every product ran on the live site on 26 Dec. No screenshots of those runs were kept |
| PROOF04 | `BLOCKED` | Needs the team |
| SHIP01 | `VERIFIED` | Clean clone of `01e639d`: `npm ci`, then `npm run check`, exit 0 |
| SHIP02 | `PARTLY` | 26 Dec: every product tried once on the live site. The Phase 5 results and the user test are missing |
| SHIP03 | `PARTLY` | 26 Dec: applied to the live database, after a rehearsal on a local copy with old data. All 64 boards were still there. No backup was made |
| SHIP04 | `PARTLY` | 26 Dec: settings are in Vercel, and the new features gave real results, not samples. Region and runtime limits weren't checked |
| SHIP05 | `PARTLY` | 26 Dec: a new visitor, an empty board, the typed story and the pages, at phone size in Chromium and Safari's engine. Quotas and expiry weren't tried there |
| SHIP06 | `BLOCKED` | Needs the team |
| SHIP07 | `VERIFIED` | All in this folder and the README |
| SHIP08 | `VERIFIED` | Reviewed. What we found is in RELEASE_REPORT.md |
| SHIP09 | `BLOCKED` | Needs the team |
| SHIP10 | `BLOCKED` | Needs the team |
| SHIP11 | `PARTLY` | Report written. No release tag |
| SHIP12 | `BLOCKED` | Needs the team |
