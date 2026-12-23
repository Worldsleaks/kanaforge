# Proposed Japanese learning stack integration roadmap

Status: Gate A engine contracts consolidated in KotobaBridge 0.18.1 and KanaForge 0.42.1. Host integration still requires separate approval.
No application deployment or migration is authorized by this document.

## Current baseline

| Component | State |
| --- | --- |
| KotobaBridge | 0.16.0, local linguistic/dialogue analysis, separate grammar v1/v2 frames, indexed Godot pack and strict portable v1 handoff |
| KanaForge | 0.42.1, adaptive grammar and standalone pedagogy/assessment engine and isolated everyday scenarios, versioned contracts, host replay ledger and separate unified competence evidence |
| Hikari | 4.0.0 frozen pending user validation; embeds KotobaBridge 0.4.0 and KanaForge 0.23.0 |
| Nihongo Life | Standalone Godot development; native pack infrastructure exists in KotobaBridge but actual game integration is not validated |
| Supabase | Hikari authentication and optional canonical history synchronization |
| Vercel | Hikari distribution, kept unchanged until explicit approval |

KotobaBridge maps explicit candidate selections to canonical concept IDs;
KanaForge suggests existing activities based on scope, history, reviews
and reservations. Hikari owns presentation, learner actions and its
history. Godot can consume generated JSON without Node at runtime. There
is no shared live cross-host mastery database today.

## Gate A — interoperable contracts (engines only; implemented)

See [contracts](STACK-CONTRACTS.md) and [audit](AUDIT-0.31.0.md). Portable transport shapes and engine-level fixtures are complete. Host-side durability, authenticity and real app validation remain open.

- Pin exact source commits, mapping v1, curriculum v1 and context request
  v1. Keep concept/exercise IDs immutable; version extensions separately.
- Golden fixture: game dialogue → indexed native candidate → minimal
  context request → KanaForge proposal, including ambiguous/no-link
  selection, old schema and malformed data. No implicit credit.
- Define outcome contract for ordinary practice, assisted/incorrect,
  skip/exposure, exam and held-out terminal observation; idempotent event
  identity, explicit timestamp and scope. No raw text, answers, tokens
  or identifiers beyond the minimum needed. Separate transfer evidence
  from ordinary practice and avoid reusing held-out prompts.
- Golden replay of old histories; audit no collateral grading, scheduling
  or data migration. Engines may add compatibility tooling only.

## Gate B — Hikari integration candidate (requires approval after 4.0 tests)

- Candidate Hikari 4.1 on an isolated branch; upgrade vendored motors one
  at a time to exact approved commits. Start with reading bridge and old
  practice APIs; preserve exam bank/history/scheduler and recovery of pending
  sessions. Compare old/new outputs, document intentional assessment changes.
- Build and run local + staging browser tests: login, offline mode,
  service-worker upgrade, synchronized history, IME on Japanese input,
  Safari/iPad and accessibility. No Supabase schema migration initially.
- Promote only after user approval, exact tested artifact and rollback
  reference. No current production changes.

## Gate C — Nihongo Life offline pilot (separate game branch and approval)

- Once existing game RC validation is closed, bundle one original station
  dialogue and small curriculum manifest. Build pack with pinned Node/ICU;
  Godot loads indexed res:// JSON, shows ordinary dialogue on failure.
- Player explicitly chooses a candidate. The game emits a minimal context
  request only; never claim mastery or automatically award practice credit.
  No runtime Node, web API or direct database credentials. Start with a
  local explicit export/import or host handoff, not automatic live sync.
- Test save/load, offline, keyboard/controller, Japanese display, resource
  export filters, packaging, native Windows and latency/memory budget.

## Gate D — educational integration and optional synchronization

- Candidate Hikari 4.2 (version provisional): feature-flag contextual and
  held-out assessment, answer-free presentation, explicit assistance and
  one canonical terminal encounter. Respect exposure and skip semantics;
  preserve old scheduling. Use canonical outcomes to render reports.
- A later reviewed cross-host protocol can import game context requests
  with consent, deduplication and version checks. Initially requests are
  practice suggestions, not learner-history events. Any actual game
  learning outcome transfer would require a separately defined event
  contract, authorization/RLS, offline retry/conflict handling, privacy
  review, idempotency and rollback before touching Supabase.
- End-to-end user test: station interaction → explicit candidate →
  relevant Hikari activity → actual answer → history → later independent
  context check. Repeated cues do not create credit; offline failure does
  not erase data. Pilot with real learners; no claim of JLPT readiness.

## Release policy

Each gate has a separate candidate branch, immutable commit, reproducible
CI evidence, compatibility/rollback notes and explicit application approval.
Do not advance Hikari or the game merely because an engine release passed.
Proposed version numbers beyond the current releases are not commitments.


## Isolated synthetic pilot — implemented

See [STACK-PILOT.md](STACK-PILOT.md). The acceptance circuit pins
KotobaBridge 0.9.1, runs both engines offline, verifies an actual native
Godot fixture against a reader handoff, tests canonical grading and ledger
reload/replay, and demonstrates separate recall/holdout evidence.
This is a technical test, not a real learner efficacy study or a live
application integration. Gate B and C still require explicit app approval.

## Isolated synthetic pilot II — implemented

[STACK-PILOT-V2.md](STACK-PILOT-V2.md) pins KotobaBridge 0.9.2, extends the
reader/native acceptance circuit to ten original everyday scenarios and
exercises three separate process interruptions and retry boundaries in a
temporary single-writer fixture. No app, real learner, concurrency or
production migration approval follows from these checks.

## Isolated scenario assessment — implemented

[Scenario model](SCENARIO-ASSESSMENT.md): six additional held-out scenarios and a pinned synthetic bridge 0.10.0 Node pilot. Keep grammar v2 observations separate from explicit handoff mapping. Existing app gates remain unchanged; validate actual learner encounters and native app behavior before adoption.

## Engine refinement gates — 0.10.1 / 0.34.1

Fourth pinned offline pilot compares four refined grammar clauses with the previous engine: explicit alias alternatives retain identical practice proposals, empty selection remains empty, and no new mapping or automatic learning credit is introduced. Scenario coverage and independent evidence checks are hardened without touching app gates.

## Dialogue and adaptive grammar — 0.11.0 / 0.35.0

The fifth pinned pilot verifies that dialogue frames and explicit adjacent exchanges introduce no new handoff mapping or automatic learning evidence. Only a genuinely submitted and reconciled practice outcome can inform the new same-concept/same-skill, due/new-aware adaptive planning API. The application validation and approval gates remain unchanged.

## Consolidation gate — 0.11.1 / 0.35.1

Sixth pinned offline pilot reproduces a suppressed ambiguous dialogue reply while holding explicit handoff wire parity, then validates actual synthetic wrong / assisted / clean grades, replay, and inclusive 30-day expiration. Closed contracts and ordinary content are retained. Before 0.12.0 / 0.36.0, prioritize consumer contract verification and tests in real study sessions; no application integration or deployment is approved by these checks.

## Consumer compatibility and cumulative evidence — 0.12.0 / 0.36.0

Seventh pinned offline pilot verifies the shared manifest schema, explicit compatibility decisions for both transports, fail-closed practice offers and unchanged handoff wire format. A canonical ledger supports strict delayed scenario evidence and rejects contaminated intervals without inflating the other holdout dimension. The new cumulative report preserves five independent evidence views and historical APIs. Gates B/C/D remain subject to app testing and explicit approval; next consolidate 0.12.1 / 0.36.1 before adoption.

## Recovery and evidence consolidation — 0.12.1 / 0.36.1

Strict manifest wire import and a refusal-first compatible planning API close malformed/incompatible metadata and source mismatch without reading learner state. Distinct grade-free exposures at the same target/time are one chronological interruption, not contradictory answers. Mixed or multiply scored same-time records remain unconfirmed. Next: 0.13.0 / 0.37.0, focused on reproducible host adapter acceptance and educational validation before any application migration.

## Revision-safe reader and coordinated study sessions — 0.13.0 / 0.37.0

Ninth pinned offline pilot rejects a stale reader choice even if the numeric indices still exist, accepts a current choice with an unchanged minimal handoff, and demonstrates a canonical session where independent evidence and adaptive practice coexist without planned cue contamination. No application deployment or student efficacy claim. Next: 0.13.1 / 0.37.1 stress host boundaries, quota edge cases and actual educational review before Gate B.

## Host lifecycle and quota consolidation — 0.13.1 / 0.37.1

Local reader cancellation and reuse of the exact snapshot; equal-quality assessment allocation preserves more valid ordinary practice when possible. Tenth offline integration pilot verifies cancelled callbacks, existing v1 wire and explicit grading/quota behavior. Independent educational review and actual application validation remain required before Gate B.

## Offline editorial preview and progression — 0.14.0 / 0.38.0

Separate explicit source/digest-bound editorial v1 handoff and no-history proposal preview; progressive per-probe horizon selection protects prepared waiting cues without writing reservations. Studio 0.4.0 remains pinned to its existing 0.13.0 contract; a future Studio adoption must validate and explicitly approve the new contract. No app, real student or storage migration.


## Editorial and progression hotfix — 0.14.1 / 0.38.1

Confirm from one verified editorial snapshot, refuse ambiguous integer wire
tokens in the editorial CLI and future-dated editorial preview requests,
protect already mature independent probes awaiting quota. Fixed-horizon
planning and explicit remediation opt-out are preserved. Pilot XII pins
KotobaBridge bc690fc18c03094be09906e507d09ff6244577b4; no Studio migration or learner-data access.


## Contextual passage and longitudinal recovery — 0.15.0 / 0.39.0

A new separate passage contract binds source, speaker/order, review counters
and conservative dialogue context to a digest. Explicit choices produce an
unchanged minimal v1 reader handoff. A new longitudinal plan preserves the
existing assessment/practice allocation, adds due stale recovery in unused
slots and reports conditional preparation windows. Pilot XIII validates the
standalone passage-to-preview and actual grade-to-recovery flow. No host
migration, forecasting or application changes are authorized.


## Corpus review and curriculum itinerary — 0.16.0 / 0.40.0

Patch releases tighten parallel passage contracts and prevent stale contradictory
observations from becoming recovery candidates. A separate local corpus review
report and cold-start-capable curriculum itinerary extend the standalone
engines. Audit flags are not approval or a handoff; real host encounters remain
necessary before evidence changes. No app migration is authorized.

## Coverage map and weekly tutor — 0.17.0 / 0.41.0

Editorial coverage remains source-only and separate from canonical learner outcomes. Weekly targets use actual distinct ordinary anchor observations with a host clock; gap recovery protects independent evidence and never writes state. Host adoption requires separate validation.

## Independent editorial coverage and bounded study cycles — 0.18.1 / 0.42.1

Editorial v2 adds nine associations for lessons 10–12; the 13-concept portable mapping and handoff remain v1. Study cycles count distinct actual ordinary observations and use bounded weekly effort targets through the tutor. Host integration is not approved by these engine releases.

## Next integrated milestone proposal (after 0.50.1)
Rather than independent micro-releases, coordinate a vertical slice:
1. Freeze a version-pinned editorial passage, read-only report, confirmed
   handoff, canonical exposure transaction and assessment outcome contracts.
2. Expand covered concepts by coherent lesson clusters and explicitly audit
   task variety, cross-route cues and human-reviewed linguistic samples.
3. Separately coordinate Nihongo Studio's editorial bundle validation and
   Hikari's real reading-to-practice workflow with replay-safe persistence.
4. Only after host-level compatibility and lifecycle tests, connect Nihongo
   Life's contextual reading events to the same contract; game progression
   must remain distinct from independent language evidence.

Acceptance gates: pinned cross-engine runs, whole-journey acceptance tests,
adversarial and legacy parity checks, explicit evidence limits, and real
learner/linguistic review. Application work requires the respective project
owner and is not included in 0.50.1.

## Integrated Learning Engine 0.51.0 milestone
Completed in both engine repositories: 29-concept pinned reading transport,
23 productive routes, canonical one-receipt exposure and encounter API,
128-day cross-engine pilot. Next milestone: coordinate a durable host
implementation (Studio publishes compatible content, Hikari reads it and
persists one receipt/outcome per encounter); verify actual learner use and
error recovery before extending game integration. The remaining 13 concepts
are explicit curriculum gaps, not completed mastery. Do not edit the
application repositories from the engine release without separate approval.
