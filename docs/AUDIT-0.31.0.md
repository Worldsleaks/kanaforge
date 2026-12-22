# Deep scan and regression audit — KanaForge 0.31.0

## Scope and gate

Portable integration only. Hikari and Nihongo Life application code, live
Supabase, scheduler and ordinary exercises are outside this release.
The exact engine baseline is 0.30.1; the cross-engine fixture is generated
from the actual KotobaBridge 0.8.0 indexed native adapter at commit
`726085723d5fa49b354b1246a722f6ac84013af7`.

## Findings and fixed behavior

- Prior read-only context requests had no portable correlation identity.
  The new envelope is strict/versioned with separate request UUID and clock.
- Legacy context planning could ignore incomplete historical anchors or
  select a duplicate ID's first copy. The opt-in wrapper now rejects
  contradictory IDs and unreconciled anchor observations before delegation.
- Outcome transport cannot infer a correct answer from exposure or a
  suggestion. New outcome validation requires coherent explicit grade,
  assistance, purpose, scope and catalogue membership; exposure/skip never
  gets answer credit.
- Unbounded or reordered batches could be ambiguous. Normalization is
  bounded to 2,048 rows, sorted by timestamp and ID, exact duplicates folded,
  conflicts rejected as a whole. Snapshot accepted history/review fields
  without reading raw responses or invoking ordinary accessors.
- New structural JSON schemas describe handoff, proposal, outcomes and
  normalized batches. The engine is stricter on catalogue, clock and batch
  semantics; a schema is not an authorization or authenticity check.

## Verification

- 108 Node tests, including 7 added integration scenarios and the earlier
  synthetic retention corpus (2,108 histories and 50,000-copy stress).
- 27 real native Godot handoffs including empty/unmapped/linked and
  multi-selection requests; exact mapping and proposal parity with the
  existing v1 planner, no automatic credit.
- Draft 2020-12 validation of 27 handoffs, 27 proposals, 6 outcomes and
  a normalized batch; rejection of extra/private fields and inconsistent grades.
- Full beginner/expanded exercise catalogue, both cf-270 exam catalogues,
  eight holdout specifications, reinforcement routes and empty assessment
  profiles hashed against frozen 0.30.1 baseline.
- Existing content regeneration check, content audit and package smoke.
  CI repeats Node 18/22/24 and schema validation under Node 22.
- No new third-party runtime dependency, network transport or persistence.

## Remaining limits

Structural validation cannot authenticate an observation. Cross-batch identity
ledger, signed transport if required, real consent, trusted host grading,
synchronized state, and app-specific integration and user testing remain
future separate gates. No claim of JLPT outcome validity from this code audit.
