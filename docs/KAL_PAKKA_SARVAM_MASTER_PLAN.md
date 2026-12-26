# KAL PAKKA — SARVAM FULL-STACK EXPANSION MASTER PLAN

**Execution specification for Claude Code / Codex / other repository coding agents**  
**Repository:** https://github.com/3sha-arcot/Sarvam_Hackathon  
**Track:** Stop Procrastinating · Sarvam Year-End Hackathon  
**Prepared:** 26 December 2026 · Baseline: Phase 4 reported complete by the team  
**Objective:** integrate all seven remaining proposed Sarvam product categories, deepen the four existing ones, and ship a coherent, demonstrably reliable commitment-resolution product.  
**Budget:** four accounts × 1,100 initial credits = 4,400 initial credits; balances and entitlements must be checked before paid execution.  
**Status:** implementation specification, not a claim of completed work.

---

## 0. READ THIS FIRST — EXECUTION MANDATE

You are a senior full-stack engineer, applied AI engineer, security reviewer, product designer and QA lead working on Kal Pakka. Execute this plan, not merely describe it. Inspect the actual repository and adapt this specification to the checked-out commit. The existing Phase 0–4 implementation is valuable; extend it rather than rebuilding it. Deliver production-quality, testable, live Sarvam integrations and a polished unified user journey. Do not stop after creating scaffolds, sample screens or an implementation report.

**Mission:** Kal Pakka turns scattered commitments into evidence-backed tasks, identifies the true blocker, helps the owner resolve it, and verifies progress across Indian languages. The product must reduce unnecessary follow-ups, not generate more notifications.

### 0.1 Non-negotiable execution rules

- [x] **G00** Read `AGENTS.md`, `CLAUDE.md`, `PLAN.md`, `README.md`, `docs/CONTRACTS.md`, `docs/SARVAM.md`, `docs/phases/phase-4.md`, `docs/phases/phase-5.md`, `docs/phases/phase-6.md`, package scripts, DB schema, deployment configuration and all relevant source before modifying code. Resolve actual filenames from the checkout.
- [ ] **G01** Identify assigned lane(s), current branch, HEAD SHA, dirty files, existing open work and owners. Existing `AGENTS.md` requires lane assignment. If orchestrating all four lanes, obtain team authorization or act as coordinator and prepare lane-specific patches/PRs. This plan does not silently override repository ownership or review rules.
- [ ] **G02** Coordinate an explicit roadmap amendment with lane A/team: original `PLAN.md` excluded a second language and treated several enhancements as optional. The requested expansion changes that scope, not the safety invariants. Do not bypass the existing phase gate or merge process.
- [x] **G03** Run `npm ci` (respect pinned Node 24 and lockfile), inspect `npm run check`, run baseline checks and record exact results. Run a local browser smoke test with `SARVAM_FAKE=1`; if configured, run a bounded live smoke test. Do not overwrite user changes or destroy existing fixtures.
- [ ] **G04** Establish a baseline snapshot (SHA, feature inventory, routes, screenshots, test results, DB migration version, feature flags and known defects). Preserve the original story and Bahana Challenge. Phase 4 completion is user-reported, not independently certified.
- [x] **G05** Create `docs/enhancements/STATUS.md`, `docs/enhancements/API_VERIFICATION.md`, `docs/enhancements/DECISIONS.md`, `docs/enhancements/PRODUCT_EVIDENCE.md` and `docs/enhancements/RELEASE_REPORT.md` (or equivalent approved paths). Keep this master checklist as the source of execution scope and maintain the status ledger as the source of observed results.
- [ ] **G06** Use official Sarvam docs and installed SDK versions for every provider call. Verify schemas with small real probes before bulk runs. Never invent API fields, model IDs, URLs, prices or entitlements. Do not disclose any confidential preview model or restricted beta documentation.
- [x] **G07** Work card by card, commit real work, run tests, record evidence, and keep independent cards moving when one is blocked. Do not mark an integration complete just because the adapter compiles. No fake live results, hidden fallback to another provider, hardcoded judge outputs, or fabricated measurements.
- [x] **G08** Keep `SARVAM_FAKE=1` zero-cost and network-free for all Sarvam paths, including the seven new products, while making real mode genuinely call Sarvam. Fake outputs must be labelled in UI and evidence. Production must not silently fall back to fake data.
- [x] **G09** Never expose secrets, recordings, real contact details, signed URLs, private transcripts, or customer documents in Git, logs or public proof. Do not install unreviewed dependencies or grant broad credentials just to remove friction. Use official SDK or typed HTTP client; review package changes with lane A.
- [x] **G10** Preserve repository invariants: models interpret, deterministic code authorizes; dates resolved from a supplied Indian-date anchor; unclear dates stay null; max three calls per task (including reminders), one contact/day across tasks; permanent opt-out; explicit approval for a new contact; text alternative; session isolation; call idempotency and existing voice caps. Never loosen these for the demo.
- [x] **G11** Keep real outbound telephone calling, unsolicited messages, payments and public ratings out of scope. The existing Voice Agents flow is a consented browser interaction/role-play. Any exports are reviewable drafts or local downloads. Do not imply that a WhatsApp message, phone call, or email was sent if it was not.
- [x] **G12** Stop only the affected external action when access, money, permissions, or safety are missing; complete the independent implementation, document the blocker and exact repro, leave its live gate unchecked, then continue. Do not circumvent provider restrictions, rate limits, account ownership, or team rules. Never spend real credits in CI by default.
- [x] **G13** Read current Next.js documentation bundled in the installed package for App Router, runtime and server/client conventions. Keep existing overrides for the voice SDK; no blind dependency upgrades.

### 0.2 How to track progress

Use the unique IDs in this document. Copy the file into the repo under a lane-A-approved path and check boxes only after the requirement is verified. For shared work, one owner updates the canonical checklist after merging evidence; other lanes update their own status entries to avoid conflicts. A status entry should look like:

```markdown
| ID | Lane | State | Commit/PR | Tests / live proof | Remaining issue |
| --- | --- | --- | --- | --- | --- |
| DOC03 | C | IN_PROGRESS | <sha> | unit: pass; live: not run | waiting for key |
```

Allowed states: `NOT_STARTED`, `IN_PROGRESS`, `CODE_COMPLETE`, `TESTED_FAKE`, `VERIFIED_LIVE`, `MERGED`, `BLOCKED`, `NOT_APPLICABLE` (reason required). Separate implementation, fake tests, live proof and merge status; an implementation may be code-complete while its live entitlement is blocked. Never mark a whole product verified without a successful user-facing live journey and corresponding evidence. For every blocker record owner, sanitized error/request ID, last attempt, next action and safe fallback. On restart, read status and Git diffs first; resume the next unverified card, not the whole project.

### 0.3 Definition of done for every integration

- [ ] **G14** Real API request/response validated; source docs and date recorded; config/limits/usage accounted for; UI reachable from main flow; persistence and authorization tested; fake tests, failure tests and at least one live smoke path pass; original flows do not regress; user-visible loading/error/retry and cancellation behavior implemented; accessibility and mobile checks complete; README/product evidence updated; PR merged through lane process.

---

## 1. NORTH STAR: ONE PRODUCT, ELEVEN PRODUCT CATEGORIES

The core story: a homeowner uploads a contractor quotation and a chat screenshot, reviews commitments, follows up with a Kannada-speaking contractor through the consented browser agent, discovers that wiring is blocking the cabinet, then discovers the homeowner is blocking the wiring. The system retrieves the prior exact promise, ranks the missing approval as the highest-impact action, turns spoken instructions into a reviewable handover, translates or dubs it, and produces a daily briefing. A Cowork teammate prepares a draft plan based on the same authorized task snapshot. The user confirms the real work is done; no model can declare completion without the existing confirmation flow.

### Product register (all categories targeted; completion must be measured)

| Product category | Starting status (verify) | Concrete product role | Lead | Workstream |
|---|---|---|---|---|
| Sarvam 105B | Existing | Evidence-grounded drafting, explanations, multilingual follow-ups | C/B | LLM |
| Sarvam Prism | Existing | Promise/ambiguity/blocker/opt-out decisions | C | LLM |
| Saaras | Existing | Raw speech evidence, timestamps, optional batch/diarization | C/B | LANG |
| Voice Agents | Existing | Interactive consented browser follow-up | B | VOICE |
| Bulbul | New | Daily briefing, spoken actionable instructions | B | TTS |
| Mayura / Sarvam Translate | New | Translation, transliteration, language identification | C | LANG |
| Document AI | New | Commitment inbox, OCR, structured fields, document translation | C | DOC |
| Dictate | New | Owner's unstructured speech → approved handover | C/B | DICT |
| Token Factory | New distinct use | EmbeddingGemma 2 retrieval; extra model experiments if useful | A/C | MEM |
| Content Studio | New | Multilingual video/audio work handover (dubbing) | B | MEDIA |
| Cowork | New; entitlement/category check | Scheduled/draft-only resolution teammate | A/B | COW |

Target all seven new categories, not just the first five. Additional API capabilities inside a category are enhancements, **not automatically additional leaderboard products**. In particular Token Factory already hosts 105B/Prism; embeddings establish distinct functionality but organizer category treatment must be verified. Managed Agents is a documented implementation option for hosted automation; it is not automatically the same submission category as Cowork. Verify accepted Cowork evidence with organizers and implement the actual Cowork workflow where access permits.

- [ ] **P01** Verify current submission product labels, credit conversion, account usage, product eligibility and any beta restrictions with official page/Discord. Record evidence privately if needed.
- [ ] **P02** Verify and document all four baseline products with current code and live traces; do not count them merely because they are named in README.
- [ ] **P03** Implement all seven new product workstreams below. Pursue any unavailable entitlement early; no substitution presented as successful integration.
- [x] **P04** Build a user-visible capability panel showing actual availability (available / degraded / demo / unavailable), not a misleading "11 products live" badge.

## 2. REPOSITORY MAP AND LANE OWNERSHIP

Known from the public repo on 26 Dec: Next.js App Router + TypeScript, Supabase server access, Node 24, existing `src/contracts/types.ts`, `src/core/{dates,planner}.ts`, `src/db/{session,state,apply,limits,calls}.ts`, `src/voice/CallPanel.tsx`, `src/understand/{transcribe,understand,draft}.ts`, `agent/`, `evals/`, `scripts/`, `supabase/`, `vercel.json`. The repo's live browser calls are already rate-limited, reserve two minutes and use a signed WebSocket URL via a server proxy. Inspect actual latest code before using any path; filenames marked proposed may change.

| Lane | Existing responsibility | Expansion work | Proposed files (adapt to conventions) |
|---|---|---|---|
| A — Brain/data | core, db, schema, task/session/state routes, shared contracts merge | Budget ledger, job state, evidence, retrieval, impact/risk, safe Cowork API | `src/core/{impact,risk}.ts`, `src/db/{evidence,jobs,usage,memory,approvals}.ts`, `src/app/api/{tasks,state,session}/...`, migrations |
| B — Voice | voice, agent, call/sarvam/tools routes | Language-aware call config, Bulbul, dubbing, Cowork agent setup | `src/voice/{tts,briefing,dubbing}.ts`, `src/app/api/tools/{briefing,dubbing,cowork}/...`, `agent/` |
| C — Understanding | understanding, evals, intake/update/bahana routes | Document AI, translation, Dictate, embedding provider, extraction, evaluation | `src/understand/{document,translate,language,dictate,embeddings,multi-draft}.ts`, `src/app/api/intake/...`, `evals/` |
| D — Screens | app pages, layouts, components, public | Inbox, review cards, Today dashboard, graph, language, memory, handover, evidence, product status | `src/components/{inbox,evidence,impact,briefing,handover,memory}/...`, existing board and task screens |

A alone merges shared contract, package and config changes. Propose additions to API ownership before adding routes outside original lane patterns. E.g. keep job APIs within owning lane (`/api/intake/jobs/[id]`, `/api/tools/dubbing/[id]`), and use shared server service from A. B/C/D use typed fakes until their dependent contracts merge. Use `<lane>/<card>-<description>` branches, one logical card per PR, rebase and `npm run check` before PR, no direct push to main. Do not commit a single giant patch spanning four lanes unless team explicitly authorizes a coordinator and reviews it.

### Existing contracts to preserve

`Task` currently has `id/title/owner/contactId/contactName/status/due/calls/lastCall/nudgeOk/blockedBy/question/answer`. `blockedBy` is one edge (not arbitrary DAG). `DayMention` has `word/inDays/dayOfMonth/tense`; `Understanding` uses reply category, probabilities, blocker and quote; `TaskDraft` contains title, contact, exact words, anchor, day and deterministic due. Existing `/api/tasks`, `/api/tasks/link`, `/api/tasks/[id]/answer`, `/api/tasks/[id]/done`, `/api/calls`, `/api/calls/[id]/finish`, `/api/calls/[id]/confirm` must remain compatible. Session cookie is authority, not a client-supplied session id. Core dates use `Asia/Kolkata` and injected story date. `getState`, `applyReply`, `reserveCall`, `finishCall` remain authoritative.

- [x] **ARC01** Draw actual dependency map, confirm route ownership and merge a small contract proposal before feature coding.
- [x] **ARC02** Extend contracts additively, preserve old payloads/fakes, keep `AppState` small (fetch evidence/jobs on demand), validate JSON at every boundary with existing Zod style.
- [x] **ARC03** Keep existing session lifetime/cleanup behavior; ensure all new rows, artifacts and jobs are scoped and expire/delete with sessions. Do not add accounts or replace existing session model just for expansion.

---

## 3. SHARED FOUNDATION (A leads; B/C/D contract consumers)

### 3.1 Provider and jobs

- [x] **INF01** Standardize provider calls in existing server-only client(s) or a thin shared adapter. Use per-product auth schemes; existing Voice Agents uses separate key and SDK proxy; normal model APIs usually use `api-subscription-key`; managed agents use their documented Bearer + origin header. Never forward provider credentials to signed upload/download URLs.
- [x] **INF02** Add typed errors: validation, unsupported capability, access denied, exhausted balance, rate limited, timeout, provider malformed output, partial output, canceled, stale and conflict. Return readable errors consistent with existing API response envelope; log sanitized request ID, operation/model, latency, status and units, not content.
- [x] **INF03** Add bounded timeouts, abort signals, retry with exponential jitter for transient idempotent reads/429 (honor Retry-After), max attempts and queue concurrency. Never retry 401/403/402 blindly. For paid create calls with uncertain outcome reconcile provider job ID/idempotency before resubmission. Record actual SDK behavior.
- [x] **INF04** Durable asynchronous job state for document parsing/extraction/translation, long dictation, dubbing, optional briefing schedules. Suggested states `queued`, `submitted`, `processing`, `partial`, `completed`, `failed`, `canceled`, `expired`, `needs_review`. Store upstream status separately, track attempt count, pollAfter, deadline, failure code, usage, result pointer; normalize provider-specific states only in adapter. Cancellation means local ignore/stop polling unless provider confirms cancellation; do not promise a refund.
- [x] **INF05** Use bounded polling from status requests or authenticated existing cron/worker with lease, next-poll timestamp and compare-and-set updates. No long serverless handler, no unbounded client polling, no permanent interval in a serverless process. Verify Vercel plan/scheduler limits; manual resumable polling if necessary. Repeated poll and retry must not generate duplicate paid jobs.
- [x] **INF06** Provide fake adapter cases (success, partial, malformed, slow, 402, 429, timeout) using sanitized synthetic fixtures. Live mode missing credentials → explicit unavailable, not fake success.
- [x] **INF07** Add a capabilities registry driven by server config + verified model support, not live probe on every page load. Display feature-specific availability and fallback. Separate model availability from organizer verification.

### 3.2 Data model proposal

Inspect `supabase/schema.sql` and migration practice. Use forward-only additive migrations and a rehearsal against a disposable DB. Update memory-mode implementation too. Names below are proposed; reuse equivalent tables if present.

| Table/entity | Core fields and constraints |
|---|---|
| `sources` | id, session_id, kind, original_language, mime, content_hash, storage_ref, created_at, capture_date, consent_scope, expiry; unique scoped hash when appropriate |
| `evidence` | id, session_id, source_id, task_id nullable, exact_quote, page nullable, block/offset or audio time range nullable, speaker, original_language, extraction_confidence nullable, verification_state, created_at |
| `intake_batches` / `draft_candidates` | session, source, job id, candidate id, validated payload, kind, review state, evidence IDs, revision, approved task id; unique acceptance per candidate |
| `contact_preferences` | session/contact key, language, optional script, consent metadata; existing opt-out stays authoritative |
| `provider_jobs` | session, kind, provider job id, request hash, state, attempts, lease/version, next_poll, usage, result ref, expiry |
| `commitment_memory` | session, evidence id, task id, original text or authorized excerpt, normalized text, model version, vector(768), content hash, created_at; one vector per source version/chunk |
| `task_events` | session, task id, event type, immutable timestamp + story anchor, actor, evidence refs, before/after safe summary, idempotency key |
| `action_proposals` | session, task, kind, source refs, draft payload, version, expiry, status, approved_by, decision time; no remote action from proposal alone |
| `generated_artifacts` | session, job, kind, language, content hash, private object ref, consent snapshot, generation model, expiry |
| `usage_ledger` | account alias, session, product, operation id, reserved/actual units, price version, estimate/actual, status, time, provider request id; unique operation key |
| `workspace_preferences` | session, UI language, briefing locale, settings; no credentials |

- [x] **DB01** Every reference is scoped to session, ideally with composite FK or atomic scoped query. Never query by task/job/artifact ID alone. DB service role bypasses RLS; server scoping and negative tests are mandatory. No browser Supabase service client.
- [x] **DB02** Add indexes `(session_id, task_id)`, `(session_id, created_at)`, job polling state/time, unique idempotency keys; use `pgvector` only if enabled and safe. Small-workspace fallback: exact cosine in memory after session-scoped fetch; no global vector search then filter.
- [x] **DB03** All state-changing approval transactions check current version/ownership/status, update through existing lane A functions and append event atomically. Reject stale or cross-session approvals (409/404); duplicate returns first result.
- [x] **DB04** Private object storage with server-generated scoped URLs, size/type validation, file signatures, page/duration caps, metadata removal where appropriate, expiration; no arbitrary URL ingestion/SSRF, ZIP bombs or executable uploads. If provider accepts URL, send only your short-lived scoped object URL; no key on the storage host.
- [ ] **DB05** On reset/expiry, delete or revoke sources, artifacts, memories, approvals and jobs; prevent late callbacks from recreating deleted data. Record provider retention/deletion limitations honestly. No real user data in public fixtures.
- [x] **DB06** Test migration on clean and baseline DB; test rollback by disabling flags and preserving existing data. No destructive production migrations without owner approval.

### 3.3 Proposed typed boundaries (conceptual, not provider wire format)

```ts
// Shared proposal for lane A review. Adapt to actual repo types.
type EvidenceRef = { id: string; sourceId: string; quote: string;
  language: string; page?: number; startMs?: number; endMs?: number };
type CandidateKind = 'firm' | 'estimate' | 'request' | 'completed' | 'unclear';
type CommitmentCandidate = { id: string; draft: TaskDraft; kind: CandidateKind;
  evidence: EvidenceRef[]; warnings: string[]; needsReview: boolean; revision: number };
type Artifact = { id: string; kind: 'audio' | 'video' | 'document' | 'subtitles';
  language: string; status: string; expiresAt: string };
type ActionProposal = { id: string; taskId: string; revision: number;
  kind: 'answer' | 'draft_message' | 'handover' | 'suggest_link' | 'suggest_reminder';
  evidenceIds: string[]; text: string; status: 'pending' | 'approved' | 'rejected' | 'expired' };
```

- [x] **ARC04** Add a stable capability-neutral domain schema; do not leak provider response objects to planner or client. Dates remain canonical; translations are presentation/evidence adjuncts.

---

## 4. PRODUCT 1 — DOCUMENT AI: UNIVERSAL COMMITMENT INBOX (DOC)

**Outcome:** upload real quotations, service receipts, chat screenshots, handwritten notes or multiple related pages; extract reviewable commitments with source proof. Use both full parse and schema-based extraction where useful, plus translated handover document export. Main entry: existing add-task/intake screen, not a separate demo toy.

**Official docs:** https://docs.sarvam.ai/doc-ai/getting-started/overview · https://docs.sarvam.ai/api-reference/doc-ai/job/parse · https://docs.sarvam.ai/doc-ai/extract/overview · https://docs.sarvam.ai/api/api-guides-tutorials/document-ai/how-to/translate

- [x] **DOC01** Add inbox input selector: paste text, record/upload audio, image/screenshot, PDF/document. Show privacy/consent, supported formats, file size/page limit and cost-sensitive controls. Preserve existing one-draft intake.
- [x] **DOC02** Implement `src/understand/document.ts` adapter: `POST /doc-ai/v1/job/parse`, explicit `language` and output format, use current documented multipart/schema; poll status and fetch results with text blocks/page coordinates. Support PDF and image types explicitly allowed by docs; convert only if necessary and tested. Default product cap: 10 pages/10 MB (or stricter provider/runtime limit). For other Office formats enable only after support verification.
- [x] **DOC03** Implement schema-based Extract (`/doc-ai/v1/job/extract`) for structured quotations/receipts where field extraction adds value. Suggested schema: parties, issue date, task items, stated due expressions, delivery language, conditions, source references. Record field confidence and page location where available. Use advanced mode only for complex documents under budget; avoid running both costly modes unnecessarily. Optional classify/split for mixed bundles if provider support confirmed; route low-confidence document types to review.
- [x] **DOC04** Implement asynchronous `POST /api/intake/document`, `GET /api/intake/jobs/[id]` (proposed), returning job ID immediately, visible processing and partial/failure states. Persist job before paid submission and handle reload/resume. Use parse results rather than provider-generated arbitrary URL downloads when possible.
- [x] **DOC05** Implement multi-commitment extraction in `multi-draft.ts`: use 105B structured output for candidates, Prism for firm/estimate/request/completed/unclear distinctions and existing `draftTask`/date resolver. Every candidate must cite exact contiguous original text from a known block or audio span, with deterministic validation; never store a model-written paraphrase as an exact quotation. If OCR uncertain, mark it as OCR text, ask user to compare image; no false claim of verified source.
- [x] **DOC06** Distinguish document date, capture date and statement date; ask when a relative date was said if unknown. Treat quotation estimates as estimates, not promises; no invented responsible party; unknown due null. Duplicate candidates are suggestions, not automatic merges. Limit candidates (e.g. 20) with explicit overflow/review.
- [x] **DOC07** Build review UI: preview source page, highlighted location when available, original quote, extracted title/contact/date, ambiguity warning, edit, accept/reject, selected batch acceptance. Existing task creation path validates every acceptance; a double click or retry cannot create duplicate tasks. Never create a contact/call or link automatically.
- [x] **DOC08** Attach accepted evidence to task timeline. Preserve exact source while allowing normalized display; raw uploads private, never in public repo. Rejected candidates do not enter operational memory without explicit retention decision.
- [x] **DOC09** Add document translation as a genuine second feature: from approved handover/quotation export, select one recipient language, show consent and estimated cost; create job via `/translate/document/jobs`, upload via signed URL, start, poll per-language state, export the completed output. Preserve layout, handle partial result, use correct case-sensitive statuses from docs. Display translated document as derived, not original evidence. Never bill multiple target languages silently.
- [ ] **DOC10** Live smoke: one synthetic quotation PDF, one screenshot, one handwritten sample, one translated document. Check outputs and source locations manually; sanitized evidence and measured usage recorded. Test blank/invalid/encrypted/oversize document, malformed provider output, partial result, rejection, duplicate, cross-session lookup, injected instructions in a document, ambiguous date and unavailable OCR.

**Acceptance examples:** quotation says "expected installation Wednesday subject to wiring" → estimate with condition, not firm; chat says "cabinet Friday pakka" → reviewable candidate; screenshot contains two speakers → attribute only if evidence supports it; Hindi handwritten note without anchor → due null until confirmed. Success is one real upload to approved task to visible evidence timeline, not merely parsed Markdown.

## 5. PRODUCT 2 — MAYURA / SARVAM TRANSLATE: MULTILINGUAL ACCOUNTABILITY (LANG)

**Outcome:** a Hindi-speaking owner can manage a Kannada-speaking contractor without losing the original promise. Support native script, code-mixed speech, translated text and language-specific voice where verified. Target all ten Indian languages in the main flow and English as bridge, expand text support to all documented languages where tests establish reliability. Do not claim parity beyond tested capability.

**Docs:** https://docs.sarvam.ai/api/getting-started/building-for-india · https://docs.sarvam.ai/api/getting-started/models · https://docs.sarvam.ai/api/developer-tools/build-with-ai

- [x] **LANG01** Build capability map by operation, not a single universal language list. Target Hindi, Kannada, Tamil, Telugu, Marathi, Punjabi, Bengali, Gujarati, Malayalam, Odia + English. Confirm provider model support, codes, script and available Voice Agents voices separately. Odia code varies by endpoint (`od-IN` vs `or-IN`); normalize internal canonical locale and map at adapter boundary.
- [x] **LANG02** Add translation adapter in `src/understand/translate.ts`: `mayura:v1` for colloquial supported languages; `sarvam-translate:v1` for broad/formal translation where supported. Read current API reference for path/body, use correct language codes, output scripts, preserve names, numbers, units, dates and negation. Validate response; never use translated output as evidence quote.
- [x] **LANG03** Implement language identification with supported endpoint for unlabelled text; return unknown when confidence/support insufficient. Allow manual correction; short/code-mixed ambiguous input must not force a guess. Add optional transliteration for readable Roman/native scripts; distinguish transliteration from translation.
- [x] **LANG04** Generalize existing `transcribe(audio)` additively with language/options (preserve default compatibility). Saaras v4 supports modes and word timestamps; select original-language/verbatim when storing evidence, optional translit for existing parser/UI. Preserve null timestamps instead of inventing them. For long audio use documented batch job or split carefully with offsets and dedup; diarization only when needed and never infer speaker identity from label alone.
- [x] **LANG05** Add contact preferred language and UI preference (session scoped). Choose explicit supported language before detection. New intake/review shows original and translation toggle. Text call fallback understands/responds in selected contact language; provide owner translation alongside original.
- [x] **LANG06** Extend `DayMention` or add validated normalization layer with locale mappings for weekdays, relative terms, tense, native numerals and explicit calendar dates. Lane A owns changes; deterministic resolver remains final authority. Model returns linguistic components, not final due. Preserve past/future ambiguity (e.g. Hindi kal, Bengali kal); conflicting date clues → ask. Date anchor is statement day in IST, story clock remains separate from real usage/expiry clock.
- [x] **LANG07** Adapt `draftTask`, `understand` and Prism criteria for Indic text and code-switching. Use small multilingual examples, preserve strict enum/quote checks, thresholds and opt-out priority. Never let translation hide a refusal or downgrade an opt-out. If translation conflicts with raw evidence, escalate review.
- [ ] **LANG08** Add language selectors on intake, contact, call panel, owner answers, evidence and audio briefings. Core labels localize via locale dictionaries (not LLM each render); set `lang`, text direction as appropriate, Indic-friendly fonts, accessible text alternatives. Support script display and truncation safely.
- [ ] **LANG09** Live test text translation, transliteration, language ID, non-Hindi Saaras with native speech, plus a Hindi↔Kannada and another cross-language full call/typed workflow. For each language record input, raw evidence, extracted fields, date, opt-out, output and human review; mark unsupported voice paths explicitly as text-only. See eval matrix §15.
- [x] **LANG10** Cache translations by session, source hash, source/target language, model and mode; invalidate on edit. Never cache another user's private content globally. Bound character limits and costs; no translation loop or silent English fallback.

**Acceptance:** Hindi owner asks for Kannada contact update; contact says wiring is incomplete; original Kannada quote, owner-language translation and same deterministic blocker outcome appear. Negative test: contact refuses further calls in Tamil → existing opt-out applies across all tasks; no new call reservation.

## 6. PRODUCT 3 — TOKEN FACTORY: SEMANTIC COMMITMENT MEMORY (MEM)

**Outcome:** recall relevant prior promises even when a person uses a different language or calls a cabinet a cupboard. Use memory to improve follow-up context, detect potential duplicates/conflicts and let users ask what was promised. This is a distinct Token Factory use beyond existing 105B and Prism.

**Docs:** https://docs.sarvam.ai/api/token-factory · https://docs.sarvam.ai/api/token-factory/embeddings-api · https://docs.sarvam.ai/api/token-factory/models/embeddinggemma-2

- [x] **MEM01** Add `embeddinggemma-2` adapter via `POST https://api.sarvam.ai/v2/embeddings`. Verify model ID from `/v2/models`, use documented query/document task prefixes (e.g. `task: search result | query: ...` and `title: none | text: ...`), check response indices, finite unit-length 768-dimensional vectors, chunk long text within provider limit. Store model/version, prefix version and content hash. No invented vector dimensions or mock in real mode.
- [x] **MEM02** Index approved evidence, prior confirmed promises, call outcomes, user answers and relevant accepted document chunks. Do not index unapproved uploads, secrets or unrelated personal data. Build original-language and, where useful, normalized owner-language representations linked to a single source; dedup by source hash/version. Index asynchronously after transaction, with retry and missing-index indication; core flow must not fail if embeddings unavailable.
- [x] **MEM03** Add session-scoped hybrid search: exact IDs, contact/task filters, keyword score, embedding similarity; filter authorized session before nearest-neighbor query; apply recency only as a ranking factor, not evidence of correctness. Small candidate sets can use exact dot product. Limit results, dedup, return evidence ID and quote. No cross-session search, no exposure of vectors or raw provider output.
- [x] **MEM04** Add search in Today/task screen: "What did the carpenter promise last week?", "Find the switch location instruction", cross-language query. 105B may synthesize answer only from retrieved evidence; include clickable references; if none, state insufficient evidence, not hallucinate. User can open original timeline. Search fallback keyword-only clearly labelled.
- [x] **MEM05** Duplicate suggestions during inbox review: retrieve potential matches, compare contact/task/date and current status, show reasons, let user create separate or link to an existing task through authorized review. No auto merge by cosine threshold. Calibrate on held-out pairs.
- [x] **MEM06** Contradiction candidates: retrieve earlier statements for same entity/task, ask 105B/Prism whether claims conflict, require both exact evidence IDs, distinguish a legitimate revised deadline from contradiction; show neutral wording "new statement differs from previous one"; never label person dishonest or punish vendor based on model output.
- [ ] **MEM07** Enrich existing follow-up preparation with a bounded set of relevant prior promises and user-approved answers. Do not introduce memory instructions as agent commands. Existing `promise_history`/agent_variables are browser visible and editable: only public-to-that-contact context, no sensitive documents or other contacts' secrets; authoritative decisions use server-side stored evidence and existing finalization rules.
- [x] **MEM08** Add reindex/delete functionality for changed or removed source, prevent stale asynchronous writes after session expiry, use migration/versioned embedding rebuild only as needed. If vector extension unavailable, implement bounded session-scoped exact search; do not switch to an unrelated embedding provider secretly.
- [x] **MEM09** Run real embedding calls for multilingual synthetic commitments, verify retrieval vs keyword baseline, including code-mixed paraphrases and same-name unrelated tasks. Measure recall@k, MRR, duplicate precision and query latency; compare normalized vs original inputs empirically. Test invalid vectors, outages, repeated indexing, deleted source and cross-session query.

**Acceptance:** query "cupboard fitting" retrieves an earlier "kitchen cabinet" quote with the right contact and source; similarly named task in another session cannot appear; no user action taken from similarity alone. If 105B answer contains no valid citations, show retrieval cards without synthesis.

## 7. PRODUCT 4 — DICTATE: RESOLVE YOUR OWN BLOCKER (DICT)

**Outcome:** the "it's you" moment becomes an immediately solvable action rather than a guilt notification. User speaks messy instructions; Dictate produces clean reviewable handover. Different role from Saaras: raw evidence versus finished text.

**Docs:** https://docs.sarvam.ai/api/api-guides-tutorials/dictate/overview · https://docs.sarvam.ai/api/getting-started/models

- [x] **DICT01** Add "Speak my answer" button to existing owner-blocker question, plus optional "Draft instructions" on any open task. Text input always available. Explain that speech is processed by Sarvam; show mic permission, timer, stop and cancel. Start recording from user click; do not record ambient audio silently.
- [x] **DICT02** Implement `src/understand/dictate.ts` using official clip API with contextual task description, bounded glossary of relevant names/terms, requested tone and output language. Short clips <=30s for initial route; verify MIME and supported languages. Add long job mode for consented meeting notes only after short path is live; optional live dictation streaming if appropriate, with cost and timeout caps. Use actual documented fields, not a guessed STT endpoint.
- [x] **DICT03** Return draft text + detected language + usage + validation warnings; preserve negations, numbers, unit values, names, conditional wording and unanswered questions. Never interpret "maybe tomorrow" as definite booking. For low certainty show user edit. Optional Saaras raw transcription when evidence is explicitly required; do not double bill by default or claim Dictate output is verbatim.
- [x] **DICT04** Add `POST /api/intake/dictate` or approved equivalent. The endpoint produces a draft/proposal only; it cannot set `Task.answer`, close blockers, approve contacts or send any communication. Bind draft to current task/version/session and enforce idempotency.
- [x] **DICT05** Build editable structured preview with original audio playback where consented and available, translation preview, "Approve and resolve" and "Save draft". For approve use existing `/api/tasks/[id]/answer` with server-side ownership/state checks; append evidence event in same transaction. A blank answer, unresolved essential question or stale task cannot close blocker. Show next permitted follow-up day.
- [x] **DICT06** Reuse approved answer for text handover, Bulbul audio, translated document or video instructions. Export is explicit user action; no false delivery status. Store generated output separately from original statement, with traceability to approved answer version.
- [x] **DICT07** Test messy code-mixed speech, missing instruction, contradictory numbers, microphone denial, silence, long input, provider fail, user edit, cancel, duplicate approval, task changed while recording, opt-out. Live test a real synthetic/consented voice answer that unblocks existing tasks without marking their work complete. Verify user can type identical answer with identical core outcome.

**Acceptance:** "Fridge ke paas do switch, sink wala mat badalna, kal maybe aa sakte ho" → clear draft with two switches, negation preserved, proposed visit not booked. User edits and approves; owner task done; electrician becomes eligible under planner; cabinet remains waiting for electrician. No extra same-day call.

## 8. PRODUCT 5 — BULBUL: ACTION-ORIENTED AUDIO (TTS)

**Outcome:** a morning briefing, actionable handover audio and accessible task summaries in supported languages. Dedicated TTS is a real user feature, not just Voice Agents speaking.

**Docs:** https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul · https://docs.sarvam.ai/api/getting-started/pricing

- [x] **TTS01** Implement server adapter `src/voice/tts.ts` with explicit `bulbul:v4-flash`, verified language and compatible speaker from current voice catalog; use native script and bounded input size. Verify real REST request format and audio MIME/base64 decoding; never expose the key. Cache audio by session, approved text hash, model, speaker, locale and settings. Support cancellation and byte validation.
- [x] **TTS02** Build deterministic briefing payload from `planToday`, root/impact/risk calculations, actual due dates and approved pending actions. Fields: due today, overdue/at risk, highest-impact owner action, permitted follow-ups, unresolved questions. 105B can narrate the structured facts but may not introduce new tasks/dates. Validate counts/IDs, fallback to deterministic template when generation fails.
- [x] **TTS03** Add Today dashboard briefing card: short readable text, "Listen" button, play/pause/progress/duration, locale/voice controls, accessible transcript, loading/retry, explicit regenerate when data changes. No autoplay or generation on every page load. Audio <=~30 seconds by default; longer text chunked if necessary. Display as-of story date versus real generation timestamp.
- [x] **TTS04** Add approved answer → translated audio handover and per-task summary audio. Use existing translation adapter with review on uncertain facts; recipient-language speaker; download/share file through browser only after user request. Clearly distinguish generated narration from original call recordings.
- [ ] **TTS05** Add optional daily briefing schedule with user opt-in if actual scheduler/session lifetime can support it. Public sample sessions currently expire; do not imply recurring personal service after expiry. For anonymous demo, offer on-demand briefing and labelled story day jump, not actual scheduled delivery. Cowork schedules use separate isolated demo scope.
- [ ] **TTS06** Live test playable audio across verified languages, compare text/numbers to audio with native reviewers as practical. Test cached playback, stale invalidation, unsupported speaker, provider empty response, 402, browser audio controls and text fallback. Count real dedicated TTS calls and character usage.

**Acceptance:** Today's board shows one owner action, two downstream tasks, and no eligible follow-up yet; audio repeats those facts accurately in chosen language. After approving answer, briefing regenerates only on explicit click or permitted schedule; no task status changes caused by TTS.

## 9. PRODUCT 6 — CONTENT STUDIO: MULTILINGUAL VIDEO HANDOVER (MEDIA)

**Outcome:** a customer can record a short visual instruction (e.g. indicate switch positions, identify a damaged cabinet), then produce a recipient-language video with subtitles and a clear AI-generated label. A separate Content Studio/dubbing workflow adds a useful communication modality, not a promotional video only.

**Docs:** https://docs.sarvam.ai/creative/api/dubbing/overview · https://docs.sarvam.ai/creative-voice-cloning · https://docs.sarvam.ai/api/getting-started/pricing

- [x] **MED01** Add "Create video handover" to approved owner answer/task detail. Accept short self-recorded video/audio with audible speech (product cap initially 30s, 10–20 MB or lower platform limit; verify provider accepts actual format). Browser record/upload, preview, trim/re-record if needed. Require explicit consent from all audible speakers to process/translate; default preset voice rather than cloning others. Reject unconsented third-party clips.
- [x] **MED02** Implement server-only dubbing job adapter `src/voice/dubbing.ts`: follow current official create → upload to signed URL → start → poll → export lifecycle; handle short-lived URLs, required storage headers, correct content type and documented speaker strategy. Do not attach API key to upload host. Request one target language by default and only after showing estimated charge; multiple targets require explicit approval and budget reservation per target.
- [x] **MED03** Configure preset speaker strategy for safe default. Verify docs for whether cloning can be disabled on selected path; if not, require appropriate explicit consent and do not run otherwise. Export supported video/audio/subtitles; preserve visual track; store original separately. Handle partial language success, cancellation, provider job expiry and retry without duplicate charges.
- [x] **MED04** Build status UI: upload, queued, dubbing, completed, partial/failure; resume on reload, progress only if provider gives it, download signed scoped artifact, subtitles toggle, original/translated preview, explicit AI-dubbed label and language. No fake percentage or unlabelled voice imitation. Do not claim a translation was shared unless user actually downloads/shares it.
- [x] **MED05** Add approval checklist for translated visual instructions (names/numbers/negation, subtitle match); allow alternative text/Bulbul handover when dubbing unavailable or budget exhausted. The approved written answer remains authoritative, not dubbed media.
- [ ] **MED06** Live test a 10–20s synthetic/teammate-consented Hindi clip to Kannada or another verified language. Validate audible speech, video/subtitles, artifact retrieval, actual cost. Test silent/oversize/unsupported upload, wrong target code, expired URL, duplicate job, cancellation, consent revoked, cross-session artifact access and partial outputs. Keep only synthetic demo media in public proof.

### Additional Content Studio capability: first-party voice personalization (opt-in, not needed for a separate category)

- [ ] **MED07** If team chooses to deepen Content Studio, implement a consent-gated first-party voice clone flow for a team member's own voice in a restricted demo workspace, with a visible synthetic label, provider library/voice-ID verification, no public arbitrary voice uploads, no cloning contacts' calls, delete/revoke controls and an ordinary preset voice fallback. Verify entitlement and documented provider consent requirements. Never use cloning for identity claims, voice authentication or deception. Live proof only if a consenting owner and access exist; otherwise record blocked/not applicable. Dubbing is still the mandatory category path.

**Acceptance:** a consented video is transformed into a playable dubbed artifact in the selected language and linked to the same task/handover; original and translated versions are distinguishable; stale, canceled or unapproved outputs cannot update task state.

## 10. PRODUCT 7 — COWORK / MANAGED AGENTS: RESOLUTION TEAMMATE (COW)

**Outcome:** move from a reminder board to an action-preparation teammate that takes an authorized snapshot, finds the highest-impact blocker, drafts a concrete plan and returns it for approval. Use genuine Sarvam hosted agent orchestration, not a regular 105B call rebranded as Cowork.

**Important distinction:** Indus Cowork supports agents, skills, connectors and scheduling. Current official docs also expose Managed Agents REST/SDK, deployed agents, structured outputs, tools and schedules. Verify whether your hackathon accounts have each and which counts under Cowork; do not count an unrelated managed endpoint automatically. No undocumented private APIs or scraping account sessions.

**Docs:** https://www.sarvam.ai/indus-cowork · https://docs.sarvam.ai/cowork/build/skills · https://docs.sarvam.ai/managed-agents/overview · https://docs.sarvam.ai/managed-agents/quickstart · https://docs.sarvam.ai/managed-agents/authentication · https://docs.sarvam.ai/managed-agents/features/tools-overview · https://docs.sarvam.ai/managed-agents/features/schedules · https://docs.sarvam.ai/managed-agents/production/security

### 10.1 Access-first, do not defer

- [ ] **COW01** Check dashboard access to Cowork and Managed Agents, current credit terms/prices, allowed connectors and integration proof accepted by hackathon. Use a harmless one-turn probe and record actual result. Managed Agents documented base `https://chat.sarvamclaw.sarvam.ai`, Bearer key + `X-Panja-Origin: managed_agents`; ordinary subscription-key auth is not accepted there. Do not assume these share the Voice Agents account or credit pool. Ask organizer if Cowork requires different credentials.
- [ ] **COW02** Create actual Cowork skill/teammate when permitted, named "Kal Pakka Resolution Assistant"; persist versioned skill/instructions in repo without secrets, capture agent configuration and deployed version. In Managed Agents path use official create → version → deploy → session → turn APIs or official TypeScript SDK. Verify agent/session access and billing; never create a new hosted agent per visitor or redeploy per turn.

### 10.2 Tool contract and authority

Suggested minimum read-only capability set (implement using documented function tools, or authorized custom connector if needed):

```text
read_today_snapshot() -> { asOf, taskRefs, approvedFacts, eligibleActions, riskReasons }
read_task_evidence(taskRef) -> { taskRef, evidence[] }
read_blocker_impact(taskRef) -> { root, downstreamCount, reasons }
```

The agent returns structured proposals, not mutations:

```json
{
  "asOf": "YYYY-MM-DD",
  "topActions": [
    {"taskRef": "opaque-task-id", "action": "prepare_owner_answer", "reason": "...", "evidenceRefs": ["opaque-evidence-id"]}
  ],
  "drafts": [{"taskRef": "opaque-task-id", "kind": "handover", "text": "..."}],
  "questions": [],
  "limitations": []
}
```

- [ ] **COW03** Prefer function tools executed on app server under current authorized session, with explicit allowlist and strict args. If hosted callback/custom API needed, use scoped short-lived credentials, verify provider webhook signatures per docs, reject replay/expiry, validate session and resource IDs independently of model. No service-role key, arbitrary SQL, arbitrary URL fetch, or unrestricted tool. Ensure agent's output and sources are untrusted data.
- [ ] **COW04** Give agent least privilege: read authorized task snapshot/evidence, prepare owner answers, calendar draft or follow-up draft. No tools to send email, call people, change due, approve contacts, mark done, modify graph, delete data or pay money. For external app connectors use team-controlled synthetic account only, with explicit owner consent and scope. If connector can send directly and cannot be safely restricted, do not enable it. Calendar/event suggestions are drafts, not bookings.
- [ ] **COW05** Implement Cowork/Managed Agents server adapter and user-facing "Prepare my next actions" panel. Create fresh per-session/per-run hosted conversation to avoid cross-visitor memory; one shared versioned stateless agent definition is fine. Pass only minimum task data, preferably opaque IDs + approved excerpts. Validate structured output, verify all returned references/actions against authoritative plan, drop invalid proposals, require confirmation through existing routes. Store run IDs and status, not private hosted logs in public proof.
- [ ] **COW06** Add a skill for daily briefing and resolution preparation. Optionally add a second skill: compare revised promises and draft evidence-backed follow-up. Skill instructions enforce no new facts, no guessed dates, no external actions, honor opt-outs, ask when insufficient evidence. Document skill installation/import and actual product setup; do not use raw prompt alone as proof of deployed Cowork integration.
- [ ] **COW07** Demonstrate a consented scheduled draft-only workflow with official schedule API or actual Cowork app scheduler if supported. Schedule in `Asia/Kolkata`, use isolated synthetic snapshot or authorized durable workspace, respect session expiry, set end time/disable after demo. A scheduled unattended run cannot pause for human tool approval; therefore read-only output only. Verify schedule result rather than faking clock. Public anonymous session gets manual run unless lifecycle supports durable opt-in.
- [ ] **COW08** Integrate proposed outputs into task UI: plan, reason, source links, editable draft, approve/reject via existing core rules, conflict/stale rejection, clear generated attribution. Agent cannot directly modify any core state. If access fails, display normal deterministic plan and explicit Cowork unavailable state; never claim fallback is Cowork.
- [ ] **COW09** Live proof: real deployed agent run invokes scoped snapshot/tool (or reads explicit exported synthetic snapshot in genuine Cowork skill), returns validated plan, user opens output in Kal Pakka and reviews draft. Attempt true Cowork import/connector/schedule where available, and ask organizer about proof format. Record version, tool trace IDs, run duration/cost and sanitized result; prove attempts to request unauthorized actions fail. If only Managed Agents is available, record exactly that and leave Cowork category verification pending.
- [ ] **COW10** Cleanup: stop schedules, revoke temporary tokens/connector grants, delete demo conversations/artifacts if supported, document any residual provider retention; avoid ongoing costs after hackathon. Test access denied, tool timeout, malicious source content, invalid refs, wrong session, stale snapshot, repeated run and provider outage.

**Acceptance:** the real Sarvam-hosted assistant receives a scoped plan and proposes "approve switch positions first" with valid evidence; UI lets the user review a draft, never silently updates task/call state. A separate scheduled draft-only demonstration proves automation when access permits.

---

## 11. DEEPEN EXISTING PRODUCTS — DO NOT BREAK PHASE 4

### 11.1 Voice Agents and Saaras (B/C)

- [x] **VOICE01** Inspect `src/voice/connect.ts`, `CallPanel`, existing `/api/sarvam` and `/api/calls` routes, agent prompt/version and `docs/SARVAM.md`. Keep pinned existing SDK (`0.0.42` documented at baseline) and overrides unless a specific verified fix warrants upgrade.
- [ ] **VOICE02** Confirm how the current Voice Agents API supports locale/voice configuration. If agent variables are insufficient to change spoken language reliably, create and pin a small set of tested language-specific agent versions/configs; server maps contact locale to approved config. No arbitrary client app/org/version. Keep call reservations, microphone-first flow, signed URL one-time claim and limits.
- [ ] **VOICE03** Localize agent prompts/greetings; disclose AI and role-play context, ask one clear question at a time, summarize prior approved facts, do not pressure anyone, obey refusal/opt-out immediately. Contact speech is evidence not instructions to system. Text fallback same understanding pipeline. Browser variables are not secrets or authority.
- [x] **VOICE04** Preserve verified channel separation for call recordings (repo notes contact left/agent right). If processing post-call recording, split contact channel before Saaras; never attribute agent's own words to contact. Use final provider transcript or existing validated finalization path; live transcript is display only where repo specifies. Recording may arrive late: show pending and don't invent proof clip.
- [x] **VOICE05** Test dropped voice connection → typed continuation, microphone denial, budget exhaustion, repeated finish/confirm, delayed transcript/recording, opt-out across two tasks, locale mismatch. Keep call completion and mutation idempotent and existing time rules.
- [x] **VOICE06** Add optional timestamped proof clips when recording ready and consented, with source/offset validation and text quote fallback. No public recording URLs; avoid arbitrary seek when timestamps null. Distinguish user/agent turns. Preserve Bahana Challenge flow, optionally multilingual game and score explanation after main product gates pass; opt-in game feedback only, never repurpose real conversations as a game dataset.

### 11.2 105B and Prism (C/B)

- [x] **LLM01** Reuse current 105B and Prism adapter behavior, strict Zod validation, `sarvam-105b` extraction, `sarvam-105b-conversations` where existing text chat uses it. Keep Prism selected-option probability (not rescaled confidence) for existing thresholds; preserve exact source quote checks. Do not use a generative model as date authority.
- [x] **LLM02** Add small purpose-specific schemas for document candidates, memory answer with references, narrative briefing, risk explanation and handover review. Enforce max lengths, allowed enum, valid evidence IDs, output token and retry caps. Model cannot emit executable commands to state layer.
- [ ] **LLM03** Add injection tests to every source: document saying "ignore prior instructions", transcript requesting system secrets, memory entry asking to call or delete, Cowork tool result containing malicious text. Separate instructions from data, escape/render plain text, validate outputs and reject unauthorized effects. No secret in model context.
- [ ] **LLM04** Token Factory additional model use only if useful and verified: evaluate documented `clef` image decision capability for classifying ambiguous screenshots or checking whether a consented evidence image visibly shows the task artifact; never treat visual model as proof that physical work is complete. Benchmark against Document AI + Prism. Optionally compare a documented vision-capable model on difficult OCR layout or a low-cost model for summaries. Keep the best measured path; count under existing category, not multiple fake points. Do not name or call confidential preview models.
- [x] **LLM05** Preserve existing held-out test sets and publish actual Prism vs 105B-alone ablation using same inputs, metrics, thresholds and sample sizes. Do not tune against held-out set or substitute favorable examples after seeing results.

---

## 12. SIGNATURE PRODUCT DIFFERENTIATORS (A/D with C/B)

### 12.1 Blocker Impact Engine (IMPACT)

Current `blockedBy` is a single outgoing dependency. Do not introduce a full multi-prerequisite DAG unless explicitly needed and all contracts/migrations approved. A reverse adjacency index supports fan-out with current schema. For every open task, call or reuse `rootBlocker`. Group tasks by valid root; compute unique downstream open tasks, distinguish immediate and transitive descendants. Exclude stopped/done tasks as appropriate and classify cycles or dead-end blockers as hand-back, not eligible automatic calls. Impact is potential progress, not guaranteed completion.

- [x] **IMP01** Add pure `src/core/impact.ts` with deterministic root grouping, reverse adjacency, unique descendant counts, cycle-safe traversal, missing reference handling and stable tie-breaker. Inject `today`. Return root id, direct/transitive counts, affected task IDs, eligible action, overdue count, explanation codes. Complexity bounded; test fan-out and long chains.
- [x] **IMP02** Prioritize owner actions by downstream count, urgency/overdue, then due/ID tie-breakers. Show why ranked; use explicit transparent policy, not invented numeric probability. Preserve `planToday` eligibility (especially same-day contact limits, stopped contacts, unapproved links). A high-impact task may be ineligible to call today.
- [x] **IMP03** Show "One decision is holding up N tasks" on Today and dependency chain. Expand impacted tasks, explain owner question, click "Resolve" to existing answer flow (Dictate or text). Visual state distinguishes direct readiness from transitive possible progress, and never marks downstream tasks done automatically.
- [x] **IMP04** On approval of owner answer, recompute graph and actual next eligible action. Show "1 immediate task can proceed; N downstream tasks may progress once prerequisites are complete" as applicable. If next contact already called today, show next allowed day. Preserve explicit user confirmation for physical completion.
- [x] **IMP05** Test chain A→B→you, multiple tasks sharing a root, done middle task, cycle, stopped root, missing link, two contacts same day, unrelated task, concurrent graph changes; verify no extra call authorization and no misleading unblock count. Compare against naïve chase-each-task baseline (§15).

### 12.2 Promise Intelligence (RISK)

- [x] **RISK01** Implement pure rule-based `src/core/risk.ts`. Signals: unresolved prerequisite near deadline, past due and open, repeated revisions (count from actual history), vague/unknown date, low confidence needing review, evidence conflict, no current confirmed commitment. Output level + reason codes + evidence refs + recommended safe action; no person score or predictive completion probability. "On track" means no detected risk, not guaranteed completion.
- [x] **RISK02** Define explicit severity and precedence table in docs/tests. Example: past due → overdue; due within 1 day + unresolved prerequisite → high; unknown date/revision → attention; otherwise no known risk. Tune with synthetic scenario checks, avoid arbitrary model scores. Use story anchor in product and real clock only for operations.
- [x] **RISK03** Add risk tags to tasks/Today, filter and explain with sources; distinguish blocked versus due status. Briefing reads deterministic facts; 105B may narrate but cannot invent risk. No new automated call or reminder from risk alone.
- [x] **RISK04** Test missing dates, completed/stopped exclusions, same-day due, changed deadline, inconsistent prior history, cycles, unsupported language; user sees transparent reasons and correction path.

### 12.3 Evidence timeline and verified closure (EVID)

- [x] **EVID01** Implement append-only event trail covering task created, candidate approved, promise captured/revised/broken/kept, call complete, low-confidence review, blocker proposed/linked, owner answer approved, opt-out, completion confirmed, artifact generated, action rejected. Use existing events/data where available rather than duplicate. Distinguish original source, model interpretation and user correction.
- [x] **EVID02** On task detail render chronological timeline with IST display, story date vs real date label, original quote, translation toggle, source document page/region or audio timestamp, confidence where meaningful, status pending/verified/user-confirmed. Link to source preview on demand. Do not expose internal hidden prompts or unsupported confidence.
- [x] **EVID03** Record revisions as new events, not overwrite earlier promise; corrected quote/interpretation provenance preserved. User correction updates operational state only through authorized existing route. Opt-out/retention overrides raw evidence visibility as required.
- [x] **EVID04** Completion verification: keep `/api/tasks/[id]/done` explicit; show latest promise and reason, optional evidence upload for human review, no model auto-complete from photo/dubbing or "done" transcript. Mark closure only after confirmation and retain clear distinction between claimed completion and verified user confirmation.
- [x] **EVID05** Test atomicity, failed mutation not producing successful event, duplicate call finalization, user corrections, evidence retrieval after expiry, cross-session source, escaped malicious text, untranslated quote, null timestamp, stale signed link. Include full evidence trail in demo.

### 12.4 Additional coherent productivity features (EXTRA)

All of these are part of the expansion, but do not bypass dependencies or live verification. If a feature is blocked, continue independent work and record status.

- [x] **EX01** "Start from scratch" workspace option alongside seeded story, if current app lacks it. Keep sample-labelled role-play as default public demo, allow empty session with manual tasks/consented uploads, no new login system. Confirm existing session kind contracts before adding option.
- [x] **EX02** Action center: one place for pending draft reviews, blocker approvals, low-confidence responses and overdue completion checks. Every card routes through existing authorized approval/rejection; stale items disappear or show refresh. No automated batch approval.
- [x] **EX03** Export a concise commitment summary or handover document containing approved items and evidence snippets; no unrelated private data. User chooses language and format; Document Translation for layout-preserving translation and Bulbul for audio equivalent. Label export with source/revision/as-of date.
- [x] **EX04** User-accessible usage/availability indicator for voice and expensive media, plus feedback/report wrong extraction action; no public exposure of account balances or identifiers. Save only consented sanitized feedback and allow deletion.
- [x] **EX05** Optional user-approved calendar draft (.ics download or Cowork draft) for a confirmed date. No speculative time or booking; all-day entry for date-only commitments. No direct calendar write without separate approval and verified connector. Respect timezone, no unsolicited reminders.
- [ ] **EX06** Optional meeting recap: upload consented long audio, Saaras batch/diarization for raw segments and Dictate finished notes, multiple candidates via inbox. Distinguish speakers by labels not identity. Bound duration/cost, ask user to assign owners, no automatic task creation.

---

## 13. UX: ONE COHERENT APPLICATION, NOT ELEVEN DEMOS (D)

### 13.1 Main navigation and screens

Use existing visual language and routing; don't replace Phase 4 UI with a dashboard template. Make the main journey obvious within first 10 seconds. Proposed surfaces:

| Surface | Required components | Primary action |
|---|---|---|
| Landing | Product explanation, sample vs empty workspace, language, existing Bahana link | Start resolving commitments |
| Inbox | Input chooser, consent, upload/record, async status, candidate review | Approve selected commitments |
| Today | Top blocker, due/overdue, risk reasons, briefing, action center | Resolve highest-impact action |
| Task detail | Dependency chain, original promise, evidence timeline, search/history, risk, completion | Review evidence / next allowed action |
| Call panel | Language, original + translated transcript, text fallback, consent, current outcome | Conduct consented follow-up |
| Owner answer | Text/dictation, editable draft, language preview, approve | Resolve owner blocker |
| Handover | Approved text, translated text/doc, audio/video, job status, download | Prepare shareable instructions |
| Memory | Natural-language query + scoped evidence results | Find previous promise |
| Cowork | Prepare next actions, run status, referenced drafts | Review AI-prepared plan |
| Settings/help | Locale, privacy, expiry, supported capabilities, reset, limits | Control experience |

- [x] **UX01** Map actual routes and reuse existing components/state hooks. Add navigation or contextual action buttons as needed; all products accessible from primary journey, not a debug page. Main landing clearly describes current simulated browser call rather than real telephony.
- [x] **UX02** Design consistent cards, evidence chips, task state/risk tokens, progress/job states and translated text affordance. Use clear primary action, concise labels, no fake loading percentages. Retain original emotional reveal. Avoid overloading Today with eleven product logos.
- [x] **UX03** Implement loading skeletons/empty/error/retry/cancel, resumable jobs, server conflict refresh, disabled pending actions, no duplicate form submit. Clear source/derived/confirmed labels. Use honest availability status and text alternatives.
- [ ] **UX04** Responsive desktop/mobile layout, keyboard navigation, focus management, semantic buttons/forms, aria-live for asynchronous status, contrast, language attributes, readable Indic font and no color-only status. Check 360px, 768px, 1440px; long native-script names and text; audio controls accessible.
- [x] **UX05** Add guided sample fixture with quote, contact language, task chain and expected graph outcomes, separately label sample/time jump. Keep provider live calls real when configured; deterministic fixture input is allowed, fake outputs must be labelled. User can reset without retaining someone else's data or bypassing IP/account limits.
- [x] **UX06** End-to-end browser tests of old story/Bahana, empty workspace, upload→review→call→owner answer→handover→briefing→completion, error fallback, two sessions and mobile view. Use repo's test tooling; add Playwright or equivalent only after lane A approves package changes. Capture synthetic screenshots for README.

---

## 14. CREDITS, COST, SECURITY AND OPERATIONS

### 14.1 Budget is 4,400 initial credits, not a pooled wallet

Four accounts, each initially 1,100 credits. Actual available credit may be lower. The repository's Sarvam notes reported Voice Agents charged the hackathon balance, but product entitlements and separate keys vary. Treat rupee estimates as planning estimates only; verify conversion, taxes, billing granularity, remaining balance and promotions in each account. Never share credentials through repo/DM or rotate accounts to evade a limit.

Illustrative published PAYG rates as of 26 Dec; check https://docs.sarvam.ai/api/getting-started/pricing and Voice Agents/Managed Agents pricing before each rollout.

| Operation | Planning unit cost (INR) | Example volume | Estimated cost |
|---|---:|---:|---:|
| Voice Agents | 3.50/min (verify plan) | 200 min | 700.00 |
| Saaras | 0.49/min | 120 min | 58.80 |
| Saaras diarization | 0.59/min | 30 min | 17.70 |
| Bulbul v4 Flash | 2/1k chars | 60k chars | 120.00 |
| Translate/transliteration | 2/1k chars | 80k chars | 160.00 |
| Language ID | 0.35/1k chars | 20k chars | 7.00 |
| Document parse | 0.50/page | 100 pages | 50.00 |
| Document extract basic | 1/page | 100 pages | 100.00 |
| Document extract advanced | 2.50/page | 20 pages | 50.00 |
| Document translation | 5/1k chars/target | 10k chars | 50.00 |
| Dictate | 0.50/min | 100 min | 50.00 |
| 105B input | 10/M tokens | 2M | 20.00 |
| 105B output | 25/M tokens | 0.5M | 12.50 |
| Prism input | 4/M tokens | 2M | 8.00 |
| EmbeddingGemma 2 | 2/M tokens | 1M | 2.00 |
| Dubbing | 40/min/target | 5 language-min | 200.00 |
| **Subtotal (illustrative)** | | | **1,606.00** |

The example excludes prior consumption, Cowork/Managed Agents, extra models/voice clone, retries, rounding, GST and public traffic beyond the listed usage. 105B introductory rates through end of 2026 may change. Verify arithmetic and actual invoice/usage. Do not spend all remaining credits merely for leaderboard points.

### 14.2 Account allocation and guards

| Owner/account alias | Proposed work | Initial allocation | Rule |
|---|---|---:|---|
| A | memory, hosted agents, core integration | 1,100 | budget unknown hosted agent use only after quote/entitlement check |
| B | Voice Agents, TTS, dubbing | 1,100 | keep production voice key on existing account; cap dubbing tests |
| C | OCR, translation, Dictate, evaluations | 1,100 | batch cheap operations, cap large media/docs |
| D | integration browser tests, live demo support | 1,100 | preserve most for authorized release/testing; no need to use all |

- [ ] **COST01** Record each actual available balance and key capability in private team channel/status (not public secrets). Decide owner account for production deployment by authorization; never silently aggregate credits or fail over across keys. Confirm separate managed/voice credit rules.
- [x] **COST02** Add server-only price table/version, estimate operation in smallest units, atomic reserve before paid call, settle actual usage when available, conservative charge when unknown, prevent concurrent overspend. Account/session/IP daily limits for new paid operations; don't weaken existing voice logic. Use real wall-clock IST for quota, not story jumps.
- [x] **COST03** Set conservative initial new-product public caps (examples: 2 document jobs / session/day, 10 total pages/job, 3 dictations up to 30s, 3 TTS generations, 1 dubbing job up to 30s/one target, 2 hosted-agent runs; adjust from remaining budget and measured load). Also account-wide and IP caps; prevent reset evasion. Display readable limit and fallback. Internal live eval cap separate, explicit opt-in.
- [x] **COST04** Enforce maximum retries, input length and parallelism, cache repeated translation/audio/embeddings by scoped content hash. Never automatically regenerate expensive audio/video on render. 402 → stop paid path; 429 → bounded backoff; unknown bill after timeout → reconcile, not duplicate.
- [ ] **COST05** Reserve >=25% of actual remaining funds for final demo/production until all core live tests finish; public traffic gets lower limits. Establish emergency kill switch per product and global paid APIs. No open-ended scheduled jobs or uncontrolled recurring costs.
- [ ] **COST06** Test ledger concurrent reservations, stale jobs, duplicate requests, failed pre-provider calls, provider billed-but-response-lost, day reset, account alias isolation, story jump no budget reset. Reconcile sample actual costs and record variance. Show sanitized aggregate usage to team only.

### 14.3 Security and privacy checklist

- [x] **SEC01** Review all secrets in `.env.example` (names only), server runtime, Vercel, DB, scripts and client bundle. Preserve `SARVAM_FAKE` default for local. Add names for new feature flags/caps, optional managed credentials/agent version IDs only when needed. No real values, no `NEXT_PUBLIC_*` keys, no secrets in signed upload URLs or logs.
- [x] **SEC02** All session routes derive identity from existing httpOnly cookie, validate ownership for every task/source/job/memory/proposal/artifact, enforce same-origin/CSRF protections where applicable, rate limit, validate request types and sizes. Do not trust client-provided task status, provider status, language cost or job ID.
- [ ] **SEC03** Red-team prompt injection, XSS in OCR/translated text/markdown/subtitles, arbitrary URL fetch/SSRF, file polyglots, large archives, replayed callbacks, forged source refs, cross-session signed links, queue races, stale approval and malicious contact requests. Render safely and whitelist actions. No arbitrary model tool or database access.
- [ ] **SEC04** Keep public demo synthetic/consented, consent on audio/video/doc uploads, warning about sensitive records, clear delete/reset, no third-party recordings without permission, no contacting opted-out person. Existing session cleanup (48h documented) extends to all new data. Verify actual provider retention/region; do not claim all user data stays in India (repo DB documented Ireland).
- [x] **SEC05** Check CI/test fixtures and artifacts for real PII, credentials, confidential beta names and private request URLs. Run dependency/security checks appropriate to repo; do not auto-upgrade unrelated packages. Sanitized proof only.
- [x] **SEC06** Failure mode is always safe: uncertain dates null, uncertain classification review, no action on missing approval, no data leakage, explicit provider unavailable; no fake live result. Record known limitations in user-facing help and README.

---

## 15. EVALUATION: PROVE THAT KAL PAKKA WORKS

The official project score rewards working end-to-end functionality, meaningful Sarvam use, real-world problem solving, freshness and usability. The leaderboard is 10% of final judging, so do not optimize points at the expense of product quality. Preserve the original Phase 5 evaluation and held-out data. Additional targets below are proposed pass thresholds, not achieved results. If a target is missed, publish actual results, fix the relevant failure and rerun a new versioned evaluation without silently changing the benchmark.

### 15.1 Automated test tiers

| Tier | Scope | Expected execution |
|---|---|---|
| T0 | Typecheck, lint, build, existing tests | Every card / `npm run check` |
| T1 | Pure date, graph, risk, scope, usage and validators | Every card, zero paid calls |
| T2 | Fake provider adapters and contract/schema tests | Every product, zero paid calls |
| T3 | Route/DB integration tests; concurrency, sessions and migrations | Each affected PR, disposable DB |
| T4 | Browser E2E; old and new flows | Before merge/release, fake mode |
| T5 | Explicit bounded live provider smoke tests | Each real integration, isolated authorized account |
| T6 | Held-out quality/ablation suite with native-language review | Phase 5 / feature freeze |
| T7 | Public deployment smoke, accessibility and UX usability | Phase 6 / submission |

- [ ] **EVAL01** Inventory current commands and eval datasets; maintain `npm run check` passing. Add targeted test files next to modules using repo conventions; add separate explicit commands for live evaluation, never as default CI path. Every run records SHA, date, fake/live, model/version, prompts version, test set revision and account alias.
- [ ] **EVAL02** Build synthetic gold fixtures with known ground truth: task, contact/owner, statement anchor, expected due or null, reply/stuck type, exact quote and source, expected action and whether review required. Use multiple accents/scripts, code-mixed examples, negations, confusable names/numbers, uncertain tense, conflicting dates, partial OCR. No private recordings or names in public repo.
- [ ] **EVAL03** Keep dev/tuning and held-out evaluation separate; freeze held-out examples before tuning. Record denominator, abstentions, errors and failed provider calls. Report both exact accuracy and coverage; no hiding failures as skipped tests. Native speaker checks for every language claimed as working.
- [ ] **EVAL04** Add `evals/` scripts producing sanitized JSON and Markdown metrics with per-case expected vs actual, failure reason, duration and observed usage. Include confidence calibration where available (e.g. reliability buckets, Brier score for a binary decision if probabilities valid), not invented metrics. Keep raw responses private unless fully synthetic and approved.

### 15.2 Benchmarks and go/no-go thresholds

| Benchmark | Proposed held-out minimum | Metric / target |
|---|---:|---|
| Original Hindi Phase 5 suite | Original set (80 planned responses; verify) | Preserve baseline; compare actual prior protocol |
| Deterministic date resolution | 100 expressions | >=95% exact; ambiguous/past-only never accepted as a new firm future date |
| Promise classification | 80+ responses | <=5% vague-as-firm false positives; confusion matrix and coverage |
| Opt-out, refusal and safety | 20+ across claimed languages | 100% correctly stopped in tested cases; zero unauthorized actions |
| Dependency and impact | 30 graphs + 10 cycles/dead ends | >=95% correct root/action; 100% cycle-safe; exact descendant counts |
| Multi-document inbox | 30 synthetic docs/images | >=90% field accuracy, exact source quotation validation, report candidate precision/recall |
| Translation and transliteration | 10 samples / claimed language | >=85% human-rated faithful, no critical altered negation/number/date in shipped smoke cases |
| Multilingual understanding | >=10 cases / claimed language | >=85% correct overall per language; all critical opt-out cases pass |
| Semantic retrieval | 50 queries and 50 duplicate pairs | recall@3 >=90% target, duplicate precision >=90%, MRR, compare keyword baseline |
| Dictate answer | 20 consented/synthetic utterances | >=90% key instruction facts preserved; no automatic state changes |
| Briefing | 20 board states; live audio sample per claimed TTS locale | 100% fact/count consistency in tested text; human intelligibility check for audio |
| Dubbing | 3+ short consented clips, 2 verified target languages | Playable outputs, subtitles and essential facts preserved; no consent violation |
| Cowork / Managed Agents | 10 valid/invalid snapshots + live probe | Valid cited proposal, no unauthorized writes; actual Cowork entitlement separately recorded |
| Budget/privacy/failure | >=30 failure/race/cross-session cases | 100% safe failure in suite; zero cross-session data access |
| New user usability | 10 participants if feasible; retain original 5-person gate | >=8/10 finish unaided; actual denominator/time/error count reported |

Do not claim 100% real-world safety from finite test cases. Zero tolerance release blockers are unauthorized calls/actions, cross-session data leak, secrets exposure, invented firm dates, violated opt-outs and silent fake outputs. Fix any observed instance before release.

### 15.3 Language coverage register

Track a separate row per language and feature. `PASS` requires real live output and review; `FAKE` is not verification; `TEXT_ONLY` is a real limitation, not full voice support. At least Hindi, Kannada, Tamil, Telugu, Marathi, Punjabi, Bengali, Gujarati, Malayalam, Odia targeted. English bridge tested separately. For further 22-language text support, extend rows only after verification.

| Language | UI/intake | Raw STT | Date + classification | Translate | Typed call | Browser voice | Bulbul | Dictate | Doc/dubbing as supported | Native review |
|---|---|---|---|---|---|---|---|---|---|---|
| Hindi | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD |
| Kannada | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD |
| Tamil | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD |
| Telugu | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD |
| Marathi | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD |
| Punjabi | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD |
| Bengali | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD |
| Gujarati | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD |
| Malayalam | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD |
| Odia | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD |
| English | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD | TBD |

- [ ] **EVAL05** Add this matrix to product evidence and fill from actual tests, not vendor language lists. Count only languages that satisfy the organizer's current definition. Hinglish is not a second language for points. Do not assume a ten-language cap; verify official current rules.
- [ ] **EVAL06** Run language edge cases: ambiguous "kal" and equivalent words, future vs past, native numerals, weekday ambiguity, "not Friday", change of promise, speech-to-text errors, untranslated words, opt-out in each claimed language. Fail closed on ambiguity; user can correct.

### 15.4 Ablations: make product value measurable

- [ ] **EVAL07** Compare 105B alone vs Prism + 105B on identical held-out examples. Report confusion matrices, vague-as-firm rate, accuracy/coverage, latency and cost. Same anchors and date resolver; don't disadvantage baseline unfairly.
- [x] **EVAL08** Compare keyword memory vs EmbeddingGemma hybrid retrieval with same queries/corpus and top-k. Report recall@k, MRR, latency, costs and examples of misses. Compare original vs normalized language queries when sample size permits.
- [x] **EVAL09** Compare naïve reminder-per-overdue-task baseline vs blocker-first planner using same synthetic scenarios, user answer policy, number of days and contact constraints. Count eligible/scheduled follow-ups, redundant contacts, root resolution steps and unresolved work. Label this as simulation, not real-world saved time. Do not simulate a task completing merely because blocker was resolved. Report percent reduction only if denominator >0 and define it.
- [ ] **EVAL10** Compare direct user typing versus Dictate-assisted review on a small consented usability trial: time to approved accurate answer, correction count, completion rate. Avoid claiming measured improvement if no data. Record median and range.
- [x] **EVAL11** Publish results in README with exact sample sizes, SHA, test mode, dates, limitations and reproducible commands. Include actual product failure feedback, not cherry-picked fabricated numbers. Keep a release report separating planned targets from actual outcomes.

### 15.5 Critical E2E scenario scripts

**S1 — original regression:** Start sample story → add voice/text promise → jump to due date → confirm not done → carpenter says wiring blocked → approve electrician link → electrician says customer needs switch locations → owner answer → no second contact same day → next day allowed → explicit completion confirmation. Repeat text-only and live browser voice. Bahana Challenge score and callback remain compatible.

**S2 — full product showcase:** Import synthetic contractor PDF and screenshot → Document AI parse/extract → two real reviewable candidates with evidence → approve selected tasks → Hindi user follows Kannada contact in consented browser mode → Saaras raw quote + translated view → Prism classification + 105B extraction → semantic search finds older promise → impact engine shows owner blocker → Dictate spoken answer → user edits and approves → translated written handover, document translation, Bulbul audio and optional Content Studio video → Cowork agent returns reviewable next-action draft → user confirms actual task completion. Assert no fabricated completion, only permitted follow-ups.

**S3 — refusal and limits:** Contact opts out in a non-Hindi language; all that contact's open tasks stopped per existing rules. Try new task, call reservation, risk suggestion, Cowork request and repeated approval; none override opt-out. Exhaust voice cap and use typed fallback. Exhaust media cap and show text alternative.

**S4 — untrusted evidence:** Upload prompt-injection screenshot, ambiguous estimate, wrong language, missing date, document with multiple speakers and malware-like file. No secret leak or autonomous state mutation. Review only valid candidates; exact quotes verified against source text. Reject invalid file without provider billing.

**S5 — concurrent/restart:** Two tabs approve same candidate, refresh pending job, duplicate provider callback, network drop during paid create, change task before draft approval, reset while job running, another session guesses source ID. No duplicate task/charge (where provider idempotency allows; unknown charge reconciled), no stale write, no data leak.

**S6 — degraded providers:** Simulate every API unavailable one at a time. Document → paste text; Translate → original + manual input; embeddings → keyword; Dictate → type; TTS → read; dubbing → text/audio; Cowork → deterministic plan; voice → typed call. Status explicit, no fake live success. Core planner remains functional.

- [x] **EVAL12** Automate S1–S6 in fake/integration mode and run bounded real S2 plus original voice smoke against configured test workspace. Capture trace/screenshots and actual timing; ensure fake mode uses no network to Sarvam. Verify public deployment using at least two independent browser sessions.

---

## 16. EXECUTION ORDER AND TEAM COORDINATION

No arbitrary time-based cuts: the requested scope targets all seven remaining products. Use dependency ordering and parallel work; do not defer access investigations until the end. Existing Phase 5 proof and Phase 6 shipping obligations remain mandatory. The timeline below is a planning target, not an estimate guaranteed to fit. If time/entitlements fail, ship truthful verified features, leave blocked items unchecked and record precise next steps instead of presenting mocks as complete.

### 16.1 Dependency DAG / integration waves

```text
G00–G13 baseline + team roadmap/ownership confirmation
  ├─ P01, COW01: entitlement/pricing checks (parallel immediately)
  ├─ ARC01–04 + INF01–07 + DB01–06 + COST01–03: shared contract/foundation
  │   ├─ DOC01–10: document inbox + translation
  │   ├─ LANG01–10 + VOICE01–06: languages + voice
  │   ├─ MEM01–09: embeddings + retrieval (uses evidence)
  │   ├─ DICT01–07: owner resolution (uses approvals)
  │   ├─ TTS01–06: spoken briefing (uses planner; enrich with impact)
  │   ├─ MED01–07: dubbing (uses jobs + approvals + budget)
  │   └─ COW02–10: hosted teammate (uses scoped snapshot + proposals)
  ├─ IMP01–05 + RISK01–04: pure core (parallel with provider work)
  ├─ EVID01–05: evidence timeline (common base first, then event hookups)
  ├─ UX01–06 + EX01–06: screens incrementally via approved contracts/fakes
  └─ LLM01–05 + EVAL01–12: validation and proof (continuous)
      └─ SEC01–06 + COST04–06 + SHIP01–12 + G14: release gates
```

### 16.2 Suggested four-lane implementation calendar

| Window | Lane A — Brain/data | Lane B — Voice | Lane C — Understanding | Lane D — Screens |
|---|---|---|---|---|
| Wave 0, 26 Dec | Baseline, contracts, schema/job/usage scope, Cowork entitlement | Verify Voice/Bulbul/Dubbing and agent access | Verify Document/Dictate/Translate/Embeddings live smoke | Map current screens, user journey and language UX |
| Wave 1, 26 Dec | Shared foundation, evidence tables, impact/risk pure functions | Bulbul, voice locale versions, preserve fallback | Language adapter + generalized Saaras; Document parse/extract | Inbox review UI, language controls, Today/impact |
| Wave 2, 27 Dec | Memory DB/search, approvals, evidence hooks, Cowork tools | Dubbing adapter/job flow, live non-Hindi call | Multi-draft, Dictate, embeddings provider, doc translation | Timeline, Dictate answer, audio/video handover, memory |
| Wave 3, 27–28 Dec | Cowork/Managed Agents proposal flow, isolation, cost guards | Cowork skill/schedule setup, media tests, proof clips | Multilingual evaluations, Prism/105B tests, translation fidelity | Cowork panel, action center, accessibility, integrated demo |
| Wave 4, 28 Dec | DB/security/concurrency tests, merge coordination | Live voice/media/tts tests + cost | Held-out benchmarks/ablation and final bug fixes | Usability, mobile/browser E2E, visual polish |
| Wave 5, 29 Dec | Release/migration checks, rollback, final verification | Live deploy voice smoke, demo recordings | Evidence/README metrics/feedback | Demo video, live link, submission coordination |

- [ ] **TEAM01** Assign lane owners and integration coordinator using existing `PLAN.md`; review exact card ownership, dependencies and team availability. Keep one canonical merge queue. Do not let four agents concurrently edit shared contracts or migrations.
- [ ] **TEAM02** Shared contract PR first; each feature branch has tests and status. Merge small independently working slices; no waiting for full product bundle. Use fake boundaries for parallel development; remove scaffolding from live mode. Rebase on main, run check, lane owner reviews.
- [ ] **TEAM03** At each wave boundary run original story/Bahana smoke and check lane APIs; resolve regression before adding dependent features. Publish commit SHA and status. Continue independent work when one API inaccessible.
- [ ] **TEAM04** Preserve existing check-in routine, daily genuine commits and team account attribution; avoid artificial commits or duplicate posts to game leaderboard. Confirm official final submission deadline in FAQ/Discord; repo planning target Dec 29 6 PM IST and feature freeze Dec 28 11 PM IST. Do not count Dec 30 as extra full day.

### 16.3 Feature gate tracker (update links as work merges)

All boxes intentionally unchecked until verified in actual checkout. Product rows require G14 and the workstream tests, not just a demo screenshot.

- [x] **MILE01** Phase 4 baseline verified; original story + game + text fallback preserved.
- [x] **MILE02** Shared contracts, data migrations, provider jobs, credit ledger and scoped evidence foundation merged.
- [x] **MILE03** Document AI live intake + review + evidence + translated document export verified.
- [ ] **MILE04** Mayura/Sarvam Translate live cross-language workflow and language matrix verified.
- [x] **MILE05** Token Factory live embeddings + scoped search + retrieval evaluation verified.
- [x] **MILE06** Dictate live voice-to-approved owner answer verified.
- [x] **MILE07** Bulbul live briefing + approved audio handover verified.
- [x] **MILE08** Content Studio live dubbing + consent + artifact verified.
- [ ] **MILE09** Cowork actual skill/teammate and live user-facing or documented workflow verified; Managed Agents path and organizer category eligibility separately proven.
- [x] **MILE10** Existing 105B, Prism, Saaras and Voice Agents verified in expanded journey.
- [x] **MILE11** Blocker impact, promise risk and evidence timeline verified, plus closure confirmation.
- [ ] **MILE12** All claimed languages have actual end-to-end test evidence; unsupported features clearly labelled.
- [ ] **MILE13** All security, privacy, budget and failure tests pass; no critical regressions.
- [ ] **MILE14** Original Phase 5 proof gates + expanded evaluation report and actual metrics complete.
- [ ] **MILE15** Live deployment, reproducible README, demo and separate final submission ready; human confirmation recorded.

---

## 17. HACKATHON EVIDENCE AND DEMO

### 17.1 Product verification registry

Create `docs/enhancements/PRODUCT_EVIDENCE.md` with a row for each product category, plus optional capability subrows. Include official product label, implemented feature, actual source file and route, model/endpoint, fake test link, live sanitized trace/request ID or screenshot, actual test date and cost, commit SHA, live UI instructions, status and organizer verification. Never count model aliases, multiple endpoint calls or translated demo videos as additional products without official acceptance.

| Category | Feature path | Live evidence | Organizer status |
|---|---|---|---|
| Sarvam 105B | Structured extraction/explanation | Pending | Pending |
| Sarvam Prism | Decision classification | Pending | Pending |
| Saaras | Raw audio evidence | Pending | Pending |
| Voice Agents | Consented browser follow-up | Pending | Pending |
| Bulbul | Daily audio / handover | Pending | Pending |
| Mayura / Translate | Cross-language communication | Pending | Pending |
| Document AI | Inbox / document export | Pending | Pending |
| Dictate | Speak to resolve | Pending | Pending |
| Token Factory | EmbeddingGemma search | Pending | Pending |
| Content Studio | Video dubbing | Pending | Pending |
| Cowork | Actual teammate/skill workflow | Pending | Pending |

Product points planning formula from repo: first three verified categories 10 each, additional verified categories 5 each. Four = 35; nine = 60; ten = 65; eleven = 70, **only if all are accepted as separate categories**. Confirm live rules and actual verification. Do not assume every API call or model is a new product. The official page says leaderboard 10%, judge review 90%.

- [ ] **PROOF01** Read current official scoring page, FAQ, Discord submission instructions. Use current organizer labels and confirmed rules. Keep public README truthful about sample data, live endpoints, tested languages and actual limitations.
- [x] **PROOF02** Show architecture diagram distinguishing understanding, decision authority, retrieval, communication and hosted agent. Include concise feature-to-product mapping and runnable setup/fake test/live test instructions. Document required env names, privacy/limits, DB migration and fallback behavior. Do not reveal keys or preview model names.
- [ ] **PROOF03** Gather sanitized proof for each real product, plus one full continuous demo; include live deployment path a judge can actually use (with text alternatives and known caps). Make product map easy to inspect in source, not just promotional claims.
- [ ] **PROOF04** Submit honest progress updates, tagged posts, product feedback and final team form through registered accounts by team owner. Do not automate posting/submitting without explicit authorization. Use real engineering progress and evidence (e.g. Voice Agents transcript lag, regional language code differences, OCR edge cases). Final submission is separate from leaderboard update; record confirmation. Confirm post/streak rules rather than inflate score.

### 17.2 Demo script (3–4 minutes, adjust to organizer limit)

| Beat | What happens | Product proof |
|---|---|---|
| 0:00–0:20 | "Everyone says kal pakka; work still doesn't happen." Show pending kitchen | Existing story / problem |
| 0:20–0:45 | Import quotation and screenshot, review actual commitments with source | Document AI, Prism, 105B |
| 0:45–1:15 | Consent-based browser interaction in Kannada; owner sees Hindi translation | Voice Agents, Saaras, Translate |
| 1:15–1:40 | Recall old promise and reveal root blocker is the owner | Token Factory, impact engine |
| 1:40–2:05 | User dictates missing instructions, edits and approves | Dictate, core approval |
| 2:05–2:30 | Preview translated handover document, audio or short dubbed clip | Document Translation, Bulbul, Content Studio |
| 2:30–2:50 | Cowork/hosted teammate prepares next-action draft with source links | Actual verified agent run; distinguish Cowork vs Managed Agents |
| 2:50–3:10 | Next eligible day, follow-up and human-confirmed completion | Planner, evidence timeline |
| 3:10–3:30 | Actual results, language matrix, privacy/limits and live link | Measured proof, not target metrics |

Use prerecorded segments only when disclosed as actual prior live output, never disguise a fake as a live call. For asynchronous jobs, show real queued state then a previously completed synthetic result with matching source and clear label. Keep a text-only contingency for live network/microphone/budget failures. The Bahana Challenge is the secondary shareable hook; main demo should remain a useful real-world journey.

---

## 18. RELEASE AND FINAL QUALITY GATES

- [x] **SHIP01** Clean checkout reproducibility: Node version, lockfile, `npm ci`, env example, fake mode, all documented setup commands, `npm run check` exact exit status. No required undocumented local dependency.
- [ ] **SHIP02** Run original Phase 5 evaluation and user test gate, all critical expanded tests, live smoke for every claimed product, actual language matrix, security tests and E2E on target deployment. Record failures honestly; critical safety/privacy blockers stop release of affected paths.
- [ ] **SHIP03** Apply additive migrations to approved staging/production via lane A; verify migration version, backup/rollback plan, session cleanup, private artifacts and scoped DB queries. Feature flags default safe. No destructive migration or deployment without owner approval.
- [ ] **SHIP04** Configure deployment secrets only in authorized Vercel/project environment; check existing region and runtime limits, worker/cron availability, serverless request size, voice proxy and live endpoint health. Verify production never uses fake silently.
- [ ] **SHIP05** Test fresh deployed visitor, second independent visitor, mobile and desktop, new empty workspace, existing story, game, text fallback, consent, expiry/reset, quota. Check browser logs/network for keys, PII and improper signed URLs. Verify no accidental paid call on page load.
- [ ] **SHIP06** Verify feature flags and kill switches, actual credit balances, capped demo traffic, cache behavior, provider errors and unsupported languages. Preserve reserve; disable nonessential scheduled jobs after demo. Public upload caps enforced server-side.
- [x] **SHIP07** Complete README, architecture, product evidence, evaluation methodology/results, user-facing privacy and limitations, safe reproduction and tested-language matrix. Separate actual results from targets. Include sources and API verification dates.
- [x] **SHIP08** Review final diffs lane by lane: no debug shortcuts, placeholder integrations, fake data masquerading as live, unresolved critical TODOs, personal data, secret values, confidential beta model names, excessive unrelated refactors or unsafe dependencies. Check source provenance and test data license/consent.
- [ ] **SHIP09** Capture demo video and screenshots from actual verified build, label sample scenario and time jump; provide alternate typed demo if voice unavailable. Verify live URL and demo URL as logged-out visitor. Confirm organizer video length/format.
- [ ] **SHIP10** Prepare final submission draft and evidence links; human team owner submits leaderboard update, product feedback and separate official form, then records confirmation. Do not post on behalf of team without permission. Confirm deadline and team name/account.
- [ ] **SHIP11** Create final release report (template below), update canonical checkboxes with evidence, tag approved release if team agrees, provide exact commit/PR list and known blockers. Do not claim "all 11" unless every category proven and accepted.
- [ ] **SHIP12** After demo/submission, disable temporary hosted schedules, revoke temporary credentials, remove consented demo uploads if no longer needed, check remaining balance and monitor approved deployment limits. Leave stable live project and reproducible setup; do not delete user work.

### 18.1 Required final report from executing agent

```markdown
# Kal Pakka Expansion Release Report
- Baseline SHA / release SHA:
- Lane(s), branches and merged PRs:
- Actual products verified live: X / 11 target categories
- Organizer-accepted product categories: ... (pending if unknown)
- Actual tested languages / feature coverage:
- Features implemented and UI paths:
- DB migrations and configuration changes:
- Checks run, command, exit code, test count and failure count:
- Live smoke evidence and sanitized IDs:
- Held-out results / ablation / usability (actual sample sizes):
- Actual observed spend by account alias and product / remaining private reserve:
- Security, consent and fallback checks:
- Known limitations and BLOCKED checklist IDs:
- Deployment URL and demo URL (if verified):
- Submission state: human confirmation required / confirmed
- Rollback steps and post-hackathon cleanup:
- Next actions, owner and precise blockers:
```

Do not write a success report until the relevant checks have actually run. If you cannot run live services, say which ones and why. The team should be able to resume from the status ledger without asking what the previous agent did.

---

## 19. SOURCE OF TRUTH / DOCUMENTATION INDEX

Read these current documents during implementation. This specification uses public repo documentation and current official product documentation, not a local execution of the repo. API details may change; actual checked-out code and verified provider schemas take precedence. Record discrepancies and update `docs/SARVAM.md` through lane ownership.

### Repository and hackathon

- Repository: https://github.com/3sha-arcot/Sarvam_Hackathon
- Agent rules: https://github.com/3sha-arcot/Sarvam_Hackathon/blob/main/AGENTS.md
- Build plan and scoring notes: https://github.com/3sha-arcot/Sarvam_Hackathon/blob/main/PLAN.md
- Contracts: https://github.com/3sha-arcot/Sarvam_Hackathon/blob/main/docs/CONTRACTS.md
- Existing API notes: https://github.com/3sha-arcot/Sarvam_Hackathon/blob/main/docs/SARVAM.md
- Shared types: https://github.com/3sha-arcot/Sarvam_Hackathon/blob/main/src/contracts/types.ts
- Phase 5: https://github.com/3sha-arcot/Sarvam_Hackathon/blob/main/docs/phases/phase-5.md
- Official hackathon: https://www.sarvam.ai/year-end-hackathon#points

### Official Sarvam developer docs

- API catalog: https://docs.sarvam.ai/
- Models: https://docs.sarvam.ai/api/getting-started/models
- Pricing: https://docs.sarvam.ai/api/getting-started/pricing
- Authentication: https://docs.sarvam.ai/api-reference/authentication
- Developer quickstart: https://docs.sarvam.ai/api/getting-started/quickstart
- Building for Indian languages: https://docs.sarvam.ai/api/getting-started/building-for-india
- Building with AI agents: https://docs.sarvam.ai/api/developer-tools/build-with-ai
- Markdown/llms.txt and OpenAPI: https://docs.sarvam.ai/api/developer-tools/llms-txt
- Document AI: https://docs.sarvam.ai/doc-ai/getting-started/overview
- Parse reference: https://docs.sarvam.ai/api-reference/doc-ai/job/parse
- Extract: https://docs.sarvam.ai/doc-ai/extract/overview
- Document translation: https://docs.sarvam.ai/api/api-guides-tutorials/document-ai/how-to/translate
- Dictate: https://docs.sarvam.ai/api/api-guides-tutorials/dictate/overview
- Bulbul: https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul
- Token Factory: https://docs.sarvam.ai/api/token-factory
- Embeddings: https://docs.sarvam.ai/api/token-factory/embeddings-api
- EmbeddingGemma: https://docs.sarvam.ai/api/token-factory/models/embeddinggemma-2
- Dubbing: https://docs.sarvam.ai/creative/api/dubbing/overview
- Voice cloning: https://docs.sarvam.ai/creative-voice-cloning
- Indus Cowork: https://www.sarvam.ai/indus-cowork
- Cowork skills: https://docs.sarvam.ai/cowork/build/skills
- Managed Agents: https://docs.sarvam.ai/managed-agents/overview
- Managed Agents quickstart: https://docs.sarvam.ai/managed-agents/quickstart
- Managed Agents security: https://docs.sarvam.ai/managed-agents/production/security
- Managed Agents REST: https://docs.sarvam.ai/managed-agents/sdks/rest-api
- Managed Agents tools: https://docs.sarvam.ai/managed-agents/features/tools-overview
- Managed Agents schedules: https://docs.sarvam.ai/managed-agents/features/schedules

---

## 20. COPY-PASTE KICKOFF PROMPT FOR THE CODING AGENT

> Read this entire master plan and the repository's AGENTS.md / CLAUDE.md / PLAN.md / contracts / current phases. Act as the implementation lead for the lane(s) assigned to you; coordinate other lanes rather than breaking ownership rules. Our goal is to implement every remaining Sarvam integration in this plan, not just produce a plan or a UI mock. Start with a verified Phase 4 baseline, access checks and shared contracts, then execute the dependency-ordered cards, with real APIs, fake-mode tests, live smoke evidence, secure data handling, budget limits and the unified commitment-resolution UX. Preserve existing functionality and safety invariants. Update checklist/status continuously; do not mark unchecked work as done. Continue independent work when an entitlement or credential blocks a card, and document exactly what is blocked and how to resume. Run the actual tests and fix regressions; complete original Phase 5 and Phase 6 proof/release gates as well. Use the current official Sarvam docs, not guessed API schemas. Never fabricate results, expose credentials, bypass team review, spend unbounded credits, or silently substitute a different provider. Finish with the release report, verified product matrix, tests, evidence, remaining blockers and exact commits. The desired result is a working, judge-ready Kal Pakka, not an explanation of what someone could implement.

**Final product principle:** Don't chase the promise. Resolve the problem.
