# Where the expansion stands

**26 December 2026**, branch `a/E1-sarvam-expansion`, started from `acdb194`. Not merged and not deployed.

**No new Sarvam product has been called with a real key yet.** Everything that depends on that says so.

| State | Cards | Means |
|---|---|---|
| `VERIFIED` | 68 | Done and checked, and it needs nothing live |
| `TESTED_FAKE` | 41 | Built and tested with made-up answers from Sarvam. Its live test is still to do |
| `PARTLY` | 34 | Some of it is done. The note says what is missing |
| `BLOCKED` | 44 | Can't go on without a key, an account, a person or the team |
| `NOT_APPLICABLE` | 3 | We chose not to |
| `NOT_STARTED` | 1 | Not begun |

Only `VERIFIED` cards are ticked in the [master plan](../KAL_PAKKA_SARVAM_MASTER_PLAN.md).

## To carry on

1. Put `SARVAM_API_KEY` in `.env.local`, then run `evals/products.ts`. It costs about ₹5 and shows which products answer.
2. Fix what it finds, and correct [API_VERIFICATION.md](API_VERIFICATION.md).
3. Run `evals/languages.ts`, `evals/memory.ts report live` and `evals/alone.ts`. Fill in [PRODUCT_EVIDENCE.md](PRODUCT_EVIDENCE.md).
4. Add `SARVAM_AGENT_KEY`, then run `npm run teammate:setup` once.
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
| G06 | `BLOCKED` | Everything comes from the official docs, but no real request has been made |
| G07 | `VERIFIED` | Done |
| G08 | `VERIFIED` | Tests fail if sample mode touches the network. Every sample is labelled on screen |
| G09 | `VERIFIED` | Done |
| G10 | `VERIFIED` | `changes.ts` still decides everything, and the Phase 4 tests pass |
| G11 | `VERIFIED` | Done |
| G12 | `VERIFIED` | Done |
| G13 | `VERIFIED` | Done |
| G14 | `BLOCKED` | Everything comes from the official docs, but no real request has been made |
| P01 | `BLOCKED` | Needs the team's accounts |
| P02 | `BLOCKED` | Needs the team's accounts |
| P03 | `TESTED_FAKE` | All seven are built and reachable from the main screens. None is proven live |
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
| DOC01 | `TESTED_FAKE` | Tests: `extras.test.ts`, `adapters.test.ts`. Needs a key for the live part |
| DOC02 | `TESTED_FAKE` | Tests: `extras.test.ts`, `adapters.test.ts`. Needs a key for the live part |
| DOC03 | `TESTED_FAKE` | Tests: `extras.test.ts`, `adapters.test.ts`. Needs a key for the live part |
| DOC04 | `TESTED_FAKE` | Tests: `extras.test.ts`, `adapters.test.ts`. Needs a key for the live part |
| DOC05 | `TESTED_FAKE` | Tests: `extras.test.ts`, `adapters.test.ts`. Needs a key for the live part |
| DOC06 | `TESTED_FAKE` | Tests: `extras.test.ts`, `adapters.test.ts`. Needs a key for the live part |
| DOC07 | `PARTLY` | You accept one line at a time. There is no "accept these" |
| DOC08 | `TESTED_FAKE` | Tests: `extras.test.ts`, `adapters.test.ts`. Needs a key for the live part |
| DOC09 | `TESTED_FAKE` | Tests: `extras.test.ts`, `adapters.test.ts`. Needs a key for the live part |
| DOC10 | `BLOCKED` | Needs a key |
| LANG01 | `TESTED_FAKE` | Tests: `written-days.test.ts`, `both.test.ts`, `call-words.test.ts`. No native speaker has read any of it |
| LANG02 | `TESTED_FAKE` | Tests: `written-days.test.ts`, `both.test.ts`, `call-words.test.ts`. No native speaker has read any of it |
| LANG03 | `TESTED_FAKE` | Tests: `written-days.test.ts`, `both.test.ts`, `call-words.test.ts`. No native speaker has read any of it |
| LANG04 | `TESTED_FAKE` | Tests: `written-days.test.ts`, `both.test.ts`, `call-words.test.ts`. No native speaker has read any of it |
| LANG05 | `TESTED_FAKE` | Tests: `written-days.test.ts`, `both.test.ts`, `call-words.test.ts`. No native speaker has read any of it |
| LANG06 | `TESTED_FAKE` | Tests: `written-days.test.ts`, `both.test.ts`, `call-words.test.ts`. No native speaker has read any of it |
| LANG07 | `TESTED_FAKE` | Tests: `written-days.test.ts`, `both.test.ts`, `call-words.test.ts`. No native speaker has read any of it |
| LANG08 | `TESTED_FAKE` | Tests: `written-days.test.ts`, `both.test.ts`, `call-words.test.ts`. No native speaker has read any of it |
| LANG09 | `BLOCKED` | Needs a key |
| LANG10 | `VERIFIED` | Same words are paid for once per board |
| MEM01 | `TESTED_FAKE` | Only word matching is measured. Meaning needs a key |
| MEM02 | `TESTED_FAKE` | Only word matching is measured. Meaning needs a key |
| MEM03 | `TESTED_FAKE` | Only word matching is measured. Meaning needs a key |
| MEM04 | `TESTED_FAKE` | Only word matching is measured. Meaning needs a key |
| MEM05 | `TESTED_FAKE` | Only word matching is measured. Meaning needs a key |
| MEM06 | `TESTED_FAKE` | Only word matching is measured. Meaning needs a key |
| MEM07 | `NOT_APPLICABLE` | On purpose: see DECISIONS.md, last row |
| MEM08 | `TESTED_FAKE` | Only word matching is measured. Meaning needs a key |
| MEM09 | `BLOCKED` | Needs a key |
| DICT01 | `TESTED_FAKE` | Tests: `extras.test.ts`, `scenarios.test.ts` |
| DICT02 | `TESTED_FAKE` | Tests: `extras.test.ts`, `scenarios.test.ts` |
| DICT03 | `TESTED_FAKE` | Tests: `extras.test.ts`, `scenarios.test.ts` |
| DICT04 | `TESTED_FAKE` | Tests: `extras.test.ts`, `scenarios.test.ts` |
| DICT05 | `PARTLY` | No playback of your own recording before you approve |
| DICT06 | `TESTED_FAKE` | Tests: `extras.test.ts`, `scenarios.test.ts` |
| DICT07 | `PARTLY` | Silence, long clips, failures and stale tasks are tested. A real voice is not |
| TTS01 | `TESTED_FAKE` | Tests: `extras.test.ts`, `adapters.test.ts` |
| TTS02 | `VERIFIED` | Plain code writes it. Tests: `impact.test.ts` |
| TTS03 | `TESTED_FAKE` | Tests: `extras.test.ts`, `adapters.test.ts` |
| TTS04 | `TESTED_FAKE` | Tests: `extras.test.ts`, `adapters.test.ts` |
| TTS05 | `NOT_APPLICABLE` | Boards last two days, so a daily schedule would promise something we can't keep |
| TTS06 | `BLOCKED` | Needs a key |
| MED01 | `PARTLY` | A phone can record or choose a clip. You can't trim one here |
| MED02 | `TESTED_FAKE` | Tests: `adapters.test.ts`, `jobs.test.ts` |
| MED03 | `TESTED_FAKE` | Tests: `adapters.test.ts`, `jobs.test.ts` |
| MED04 | `TESTED_FAKE` | Tests: `adapters.test.ts`, `jobs.test.ts` |
| MED05 | `PARTLY` | The screen asks you to watch it before sharing. There is no line by line checklist |
| MED06 | `BLOCKED` | Needs a key |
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
| VOICE05 | `PARTLY` | Tested without a real voice call |
| VOICE06 | `PARTLY` | Tested without a real voice call |
| LLM01 | `VERIFIED` | Phase 4 tests pass |
| LLM02 | `VERIFIED` | Tests: `adapters.test.ts`, `jobs.test.ts` |
| LLM03 | `PARTLY` | Tested with made-up answers. Whether the real models hold is not tested |
| LLM04 | `NOT_STARTED` | Optional. Nothing here needs it yet |
| LLM05 | `BLOCKED` | Script ready: `evals/alone.ts`. It has 12 replies, and the plan wants 80 |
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
| EVAL05 | `BLOCKED` | Script ready: `evals/languages.ts`. Needs a key and native speakers |
| EVAL06 | `BLOCKED` | Script ready: `evals/languages.ts`. Needs a key and native speakers |
| EVAL07 | `BLOCKED` | Script ready: `evals/alone.ts`. It has 12 replies, and the plan wants 80 |
| EVAL08 | `PARTLY` | Words are measured. Meaning needs a key |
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
| MILE03 | `BLOCKED` | Needs a key |
| MILE04 | `BLOCKED` | Needs a key |
| MILE05 | `BLOCKED` | Needs a key |
| MILE06 | `BLOCKED` | Needs a key |
| MILE07 | `BLOCKED` | Needs a key |
| MILE08 | `BLOCKED` | Needs a key |
| MILE09 | `BLOCKED` | Needs a key |
| MILE10 | `BLOCKED` | Needs a key |
| MILE11 | `VERIFIED` | In sample mode, in a browser and in tests |
| MILE12 | `BLOCKED` | Needs a key |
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
