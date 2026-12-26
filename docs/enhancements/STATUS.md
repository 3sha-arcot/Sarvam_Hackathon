# Where the expansion stands

**26 December 2026**, branch `a/E1-sarvam-expansion`, started from `acdb194`. Not merged and not deployed.

**Tried with a real key:** Document AI, translation, embeddings, Dictate, Bulbul, dubbing a sound clip, Voice Agents, Saaras, Prism and 105B. **Not yet:** dubbing a video, and the hosted teammate.

| State | Cards | Means |
|---|---|---|
| `VERIFIED_LIVE` | 30 | Works with real Sarvam calls |
| `VERIFIED` | 68 | Done and checked, and it needs nothing live |
| `TESTED_FAKE` | 9 | Built and tested with made-up answers from Sarvam. Its live test is still to do |
| `PARTLY` | 55 | Some of it is done. The note says what is missing |
| `BLOCKED` | 25 | Can't go on without a key, an account, a person or the team |
| `NOT_APPLICABLE` | 3 | We chose not to |
| `NOT_STARTED` | 1 | Not begun |

Only `VERIFIED` and `VERIFIED_LIVE` cards are ticked in the [master plan](../KAL_PAKKA_SARVAM_MASTER_PLAN.md).

## To carry on

1. Try dubbing a video: `evals/products.ts clip.mp4`, with a short clip that may be shared. About ₹40 a minute.
2. Add `SARVAM_AGENT_KEY`, then run `npm run teammate:setup` once, and `evals/products.ts` again.
3. Have someone who speaks each language read what `evals/languages.ts` prints.
4. Make one voice call with a person and a phone.
5. Run `npm run db:migrate`, set `DB_EXTRAS=1`, and try it on a preview link before the live one.

## Every card

| Card | State | Note |
|---|---|---|
| G00 | `VERIFIED` | Done |
| G01 | `PARTLY` | One agent worked on all four lanes, in one branch with a commit per lane. The team has to agree to that |
| G02 | `PARTLY` | One agent worked on all four lanes, in one branch with a commit per lane. The team has to agree to that |
| G03 | `VERIFIED` | `npm ci` and `npm run check` pass from a clean clone. Live smoke test: no key |
| G04 | `PARTLY` | Baseline is `acdb194`. No screenshots of it were kept |
| G05 | `VERIFIED` | Done |
| G06 | `PARTLY` | Every product but Managed Agents was probed |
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
| P03 | `PARTLY` | Six of seven are proven live |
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
| DB04 | `PARTLY` | Files sit in Postgres, scoped to the board. Photos keep their hidden details, such as place |
| DB05 | `PARTLY` | Deletes everything on our side. We can't delete what Sarvam keeps |
| DB06 | `VERIFIED` | Tested on a real Postgres and in memory |
| ARC04 | `VERIFIED` | [CONTRACTS.md](../CONTRACTS.md), section 7 |
| DOC01 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC02 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC03 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC04 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC05 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC06 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC07 | `PARTLY` | You accept one line at a time. There is no "accept these" |
| DOC08 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC09 | `VERIFIED_LIVE` | Read a real photo and a quotation |
| DOC10 | `PARTLY` | No handwritten sample yet |
| LANG01 | `VERIFIED_LIVE` | All 11 answered. No native speaker has read it |
| LANG02 | `VERIFIED_LIVE` | All 11 answered. No native speaker has read it |
| LANG03 | `VERIFIED_LIVE` | All 11 answered. No native speaker has read it |
| LANG04 | `VERIFIED_LIVE` | All 11 answered. No native speaker has read it |
| LANG05 | `VERIFIED_LIVE` | All 11 answered. No native speaker has read it |
| LANG06 | `VERIFIED_LIVE` | All 11 answered. No native speaker has read it |
| LANG07 | `VERIFIED_LIVE` | All 11 answered. No native speaker has read it |
| LANG08 | `TESTED_FAKE` | Tests: `written-days.test.ts`, `both.test.ts`, `call-words.test.ts`. No native speaker has read any of it |
| LANG09 | `PARTLY` | A typed Kannada call works. No native speaker, no real voice |
| LANG10 | `VERIFIED` | Same words are paid for once per board |
| MEM01 | `VERIFIED_LIVE` | Measured in evals/README.md |
| MEM02 | `VERIFIED_LIVE` | Measured in evals/README.md |
| MEM03 | `VERIFIED_LIVE` | Measured in evals/README.md |
| MEM04 | `VERIFIED_LIVE` | Measured in evals/README.md |
| MEM05 | `VERIFIED_LIVE` | Measured in evals/README.md |
| MEM06 | `TESTED_FAKE` | Only word matching is measured. Meaning needs a key |
| MEM07 | `NOT_APPLICABLE` | On purpose: see DECISIONS.md, last row |
| MEM08 | `TESTED_FAKE` | Only word matching is measured. Meaning needs a key |
| MEM09 | `VERIFIED_LIVE` | 25 of 30 in the first three. The aim was 90% |
| DICT01 | `PARTLY` | Works on a computer voice and one recording. The button itself needs a try with a real microphone |
| DICT02 | `PARTLY` | Works on a computer voice and one recording. The button itself needs a try with a real microphone |
| DICT03 | `PARTLY` | Works on a computer voice and one recording. The button itself needs a try with a real microphone |
| DICT04 | `PARTLY` | Works on a computer voice and one recording. The button itself needs a try with a real microphone |
| DICT05 | `PARTLY` | No playback of your own recording before you approve |
| DICT06 | `PARTLY` | Works on a computer voice and one recording. The button itself needs a try with a real microphone |
| DICT07 | `PARTLY` | Silence, long clips, failures and stale tasks are tested. A real voice is not |
| TTS01 | `VERIFIED_LIVE` | Real sound in 11 languages. Nobody has listened to all of it |
| TTS02 | `VERIFIED` | Plain code writes it. Tests: `impact.test.ts` |
| TTS03 | `VERIFIED_LIVE` | Real sound in 11 languages. Nobody has listened to all of it |
| TTS04 | `VERIFIED_LIVE` | Real sound in 11 languages. Nobody has listened to all of it |
| TTS05 | `NOT_APPLICABLE` | Boards last two days, so a daily schedule would promise something we can't keep |
| TTS06 | `PARTLY` | Playable in 11 languages. Nobody has compared it with the text |
| MED01 | `PARTLY` | Takes video or sound. You can't trim one here |
| MED02 | `VERIFIED_LIVE` | A sound clip, Hindi to Kannada |
| MED03 | `PARTLY` | Ready-made voice and subtitles work. No real video tried |
| MED04 | `PARTLY` | Works in the app with sound. No real video tried |
| MED05 | `PARTLY` | The screen asks you to watch it before sharing. There is no line by line checklist |
| MED06 | `PARTLY` | One 10-second sound clip. No video, and the cost isn't measured |
| MED07 | `NOT_APPLICABLE` | We never copy a voice |
| COW01 | `BLOCKED` | Needs a key |
| COW02 | `BLOCKED` | Needs a key |
| COW03 | `TESTED_FAKE` | Tests: `jobs.test.ts`. An attempt to change something is refused |
| COW04 | `TESTED_FAKE` | Tests: `jobs.test.ts`. An attempt to change something is refused |
| COW05 | `TESTED_FAKE` | Tests: `jobs.test.ts`. An attempt to change something is refused |
| COW06 | `TESTED_FAKE` | Tests: `jobs.test.ts`. An attempt to change something is refused |
| COW07 | `PARTLY` | `npm run teammate:setup -- schedule` is written. It has never run |
| COW08 | `TESTED_FAKE` | Tests: `jobs.test.ts`. An attempt to change something is refused |
| COW09 | `BLOCKED` | Needs a key |
| COW10 | `PARTLY` | `npm run teammate:setup -- schedule` is written. It has never run |
| VOICE01 | `VERIFIED` | SDK still pinned at 0.0.42 |
| VOICE02 | `PARTLY` | The setting exists. No agent in another language has been made |
| VOICE03 | `TESTED_FAKE` | Fixed lines for each language, and typed calls work |
| VOICE04 | `VERIFIED` | Phase 4 behaviour, still tested |
| VOICE05 | `PARTLY` | A real call worked. A dropped one is only tested with made-up answers |
| VOICE06 | `PARTLY` | Not tried on a real recording |
| LLM01 | `VERIFIED` | Phase 4 tests pass |
| LLM02 | `VERIFIED` | Tests: `adapters.test.ts`, `jobs.test.ts` |
| LLM03 | `PARTLY` | One real try with hidden orders changed nothing |
| LLM04 | `NOT_STARTED` | Optional. Nothing here needs it yet |
| LLM05 | `PARTLY` | 12 easy replies, and both got all of them. The plan wants 80 |
| IMP01 | `VERIFIED` | Tests: `impact.test.ts`. Numbers: `evals/blockers.ts` |
| IMP02 | `VERIFIED` | Tests: `impact.test.ts`. Numbers: `evals/blockers.ts` |
| IMP03 | `VERIFIED` | Tests: `impact.test.ts`. Numbers: `evals/blockers.ts` |
| IMP04 | `VERIFIED` | Tests: `impact.test.ts`. Numbers: `evals/blockers.ts` |
| IMP05 | `VERIFIED` | Tests: `impact.test.ts`. Numbers: `evals/blockers.ts` |
| RISK01 | `VERIFIED` | Tests: `impact.test.ts`. Table in DECISIONS.md |
| RISK02 | `VERIFIED` | Tests: `impact.test.ts`. Table in DECISIONS.md |
| RISK03 | `PARTLY` | Shown in a task's details with reasons. There is no filter |
| RISK04 | `VERIFIED` | Tests: `impact.test.ts`. Table in DECISIONS.md |
| EVID01 | `VERIFIED` | Tests: `extras.test.ts`, and `npm run test:db` for all or nothing |
| EVID02 | `VERIFIED` | Tests: `extras.test.ts`, and `npm run test:db` for all or nothing |
| EVID03 | `VERIFIED` | Tests: `extras.test.ts`, and `npm run test:db` for all or nothing |
| EVID04 | `PARTLY` | Only you can finish a task. You can't add a photo as proof |
| EVID05 | `VERIFIED` | Tests: `extras.test.ts`, and `npm run test:db` for all or nothing |
| EX01 | `VERIFIED` | Tried in a browser and tested |
| EX02 | `VERIFIED` | Tried in a browser and tested |
| EX03 | `VERIFIED` | Tests: `extras.test.ts` |
| EX04 | `VERIFIED` | Tests: `extras.test.ts` |
| EX05 | `VERIFIED` | Tried in a browser and tested |
| EX06 | `PARTLY` | Reads long recordings with speaker labels. No Dictate notes |
| UX01 | `VERIFIED` | Tried in a browser at 360 and 390 wide, light and dark. One page each at 768 and 1440 |
| UX02 | `VERIFIED` | Tried in a browser at 360 and 390 wide, light and dark. One page each at 768 and 1440 |
| UX03 | `VERIFIED` | Tried in a browser at 360 and 390 wide, light and dark. One page each at 768 and 1440 |
| UX04 | `PARTLY` | Not tried with a screen reader. Only menus and buttons are translated |
| UX05 | `VERIFIED` | Tried in a browser at 360 and 390 wide, light and dark. One page each at 768 and 1440 |
| UX06 | `PARTLY` | Walked through by hand and by script. No browser tests are in the repo |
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
| EVAL01 | `PARTLY` | Live scripts don't record the commit yet |
| EVAL02 | `PARTLY` | Small sets, all written by Claude |
| EVAL03 | `PARTLY` | Small sets, all written by Claude |
| EVAL04 | `PARTLY` | Scripts print Markdown tables. There is no JSON or calibration |
| EVAL05 | `PARTLY` | Filled in from real runs. Native speakers are missing |
| EVAL06 | `PARTLY` | One sentence for each check |
| EVAL07 | `PARTLY` | 12 easy replies, and both got all of them. The plan wants 80 |
| EVAL08 | `VERIFIED_LIVE` | evals/README.md |
| EVAL09 | `VERIFIED` | Tests: `impact.test.ts`. Numbers: `evals/blockers.ts` |
| EVAL10 | `BLOCKED` | Needs people |
| EVAL11 | `VERIFIED` | README and evals/README.md |
| EVAL12 | `PARTLY` | S1 to S6 run in sample mode. Nothing was run on the live site |
| TEAM01 | `BLOCKED` | Needs the team |
| TEAM02 | `BLOCKED` | Needs the team |
| TEAM03 | `BLOCKED` | Needs the team |
| TEAM04 | `BLOCKED` | Needs the team |
| MILE01 | `VERIFIED` | Original story and game replayed in sample mode |
| MILE02 | `PARTLY` | Built and tested, not merged |
| MILE03 | `VERIFIED_LIVE` | Photo, quotation and translated page |
| MILE04 | `PARTLY` | Works. Native speakers are missing |
| MILE05 | `VERIFIED_LIVE` | Misses the 90% aim |
| MILE06 | `PARTLY` | Only a computer voice |
| MILE07 | `VERIFIED_LIVE` | Summary and answer, in Hindi and Kannada |
| MILE08 | `PARTLY` | Works with sound. No video yet |
| MILE09 | `BLOCKED` | Needs a key |
| MILE10 | `VERIFIED_LIVE` | A real voice call, with a computer voice as the contractor |
| MILE11 | `VERIFIED` | In sample mode, in a browser and in tests |
| MILE12 | `PARTLY` | No native speakers |
| MILE13 | `PARTLY` | Our tests pass. The live part is missing |
| MILE14 | `BLOCKED` | Needs a key |
| MILE15 | `BLOCKED` | Needs a key |
| PROOF01 | `PARTLY` | Rules read on 26 December. Discord not checked |
| PROOF02 | `VERIFIED` | README |
| PROOF03 | `BLOCKED` | Needs live runs |
| PROOF04 | `BLOCKED` | Needs the team |
| SHIP01 | `VERIFIED` | Clean clone of `01e639d`: `npm ci`, then `npm run check`, exit 0 |
| SHIP02 | `BLOCKED` | Needs live runs |
| SHIP03 | `BLOCKED` | Needs the team |
| SHIP04 | `BLOCKED` | Needs the team |
| SHIP05 | `BLOCKED` | Needs the team |
| SHIP06 | `BLOCKED` | Needs the team |
| SHIP07 | `VERIFIED` | All in this folder and the README |
| SHIP08 | `VERIFIED` | Reviewed. What we found is in RELEASE_REPORT.md |
| SHIP09 | `BLOCKED` | Needs the team |
| SHIP10 | `BLOCKED` | Needs the team |
| SHIP11 | `PARTLY` | Report written. No release tag |
| SHIP12 | `BLOCKED` | Needs the team |
