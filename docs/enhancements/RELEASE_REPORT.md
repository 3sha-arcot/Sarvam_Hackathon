# Kal Pakka Expansion Release Report

**26 December 2026. Not ready to release.** The code is finished enough to try with a real key. No new Sarvam product has been called for real, and nothing here is merged or deployed.

- **Baseline SHA / release SHA:** `acdb194` / no release. The checks below ran on `01e639d`, and again after the documents were added
- **Lanes, branches and merged PRs:** all four lanes on `a/E1-sarvam-expansion`, with commits labelled by lane. No PR, nothing pushed
- **Actual products verified live:** 0 of the 7 new ones. The first 4 (Voice Agents, Saaras, Prism, 105B) worked on 25 December and haven't been called since these changes
- **Organizer-accepted product categories:** none confirmed. Managed Agents may not count as Cowork
- **Actual tested languages:** Hindi and Hinglish live, on 25 December. The other 10 in sample mode only
- **Features and where to find them:** [PRODUCT_EVIDENCE.md](PRODUCT_EVIDENCE.md)
- **Database and settings:** one new migration, `001_expansion.sql`, which only adds. New settings: `DB_EXTRAS`, `SARVAM_OFF`, `DAILY_RUPEES`, `SARVAM_AGENT_KEY`, `SARVAM_TEAMMATE_ID`, `SARVAM_AGENT_LOCALES`

## Checks

| Check | Result |
|---|---|
| Clean clone, `npm ci`, then `npm run check` | Exit 0. Lint, tests, types and build pass |
| `npm test` | 498 passed, 0 failed, 37 files |
| `npm run test:db`, on a real Postgres 18 | All passed: new database, Phase 4 upgrade, all or nothing, races, limits, deletion, no public access |
| `npm audit --omit=dev` | 0 known problems |
| The key names in the browser's files | None found |
| By hand in a browser, sample mode | Story to "Asli kal: aap", the game, the inbox, passing it on, search, your own board, a typed Kannada call |
| Live calls to Sarvam | **Not run.** No key on this computer |
| The live site | **Not touched** |

- **Held-out results:** [evals/README.md](../../evals/README.md). Search by words found 20 of 30 in the first three. The aim was 90%, so it misses. Meaning isn't measured
- **People:** nobody has tried the new parts yet
- **Spent:** ₹0

## Security review

We read every new route and fixed what we found:

| Problem | Fix |
|---|---|
| A redirect could have carried our Sarvam key to another server | Requests with a key never follow one |
| Another website could swap your board's cookie for a new one | Starting a board now needs our own site |
| Opening the game deleted your own board without asking | It refuses, unless you said yes to deleting it |
| Deleting a board gave its voice minutes back | They stay counted |
| The check for made-up numbers missed "2" if "2026" was there | It compares whole numbers |

Also tested: orders hidden in a page's text, another visitor's IDs, two tabs at once, files that aren't what they claim, scripts in names, and every Sarvam service being down. All of it with made-up answers, so how the real models handle hidden orders is still open.

## Known limits

- The inbox takes one line at a time. You can't accept several together.
- There is no Dictate for long recordings, no trimming of clips and no daily schedule.
- Photos keep hidden details such as place.
- Nothing was tried with a screen reader.
- Every open card is in [STATUS.md](STATUS.md).

## Submission

- **Deployment and demo:** the live site still runs Phase 4. No video
- **State:** not submitted. A person has to do it

## Going back, and cleaning up

- Unset `DB_EXTRAS` and Phase 4 is back. The new tables can stay. `SARVAM_OFF=all` turns the new features off at once.
- After the hackathon: `npm run teammate:setup -- remove ID` for the schedule and then the agent, and delete the keys in Sarvam's dashboard.

## Next, and who

| What | Who |
|---|---|
| Put a key in `.env.local`, run `evals/products.ts`, fix what it finds | Anyone with a key |
| Run the language, search and Prism checks. Have speakers read the output | Lane C, and speakers |
| Agree on this scope, and on one branch across four lanes | Everyone |
| Run the migration, set the new settings, and try a preview link | Lane A |
| Deploy the teammate, and ask on Discord whether it counts | Lane B |
| New video, then submit | Lane D |
