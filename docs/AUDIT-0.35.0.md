# Deep scan 0.35.0 — grammar-specific adaptive reinforcement

Baseline 0.34.1 (`04bc6b2795c8328d4154fc9f23a049fca2a449e0`). New opt-in API only; 36 existing concepts and 162 existing ordinary targets (144 anchors + 18 linked), split into 72 concept-skill rows. Ordinary exam, grade, scheduler, packs, diagnostics, holdout definitions and existing profile APIs untouched.

## Findings and pre-release hardening

- A failure is an item-level observation, not an inferred wrong grammatical rule. The new view uses explicit coherent grades and assistance flags; an unrelated correct answer cannot erase a difficulty. No unknown or assisted result becomes a clean mastery observation. Explicitly malformed grades become unconfirmed.
- Distinct same-target identities at the same timestamp are ambiguous even when the outcome matches; an exact replay is idempotent and a conflicting identity anywhere rejects the snapshot. Reject invalid related clock/ID/kind, including trailing newline identifiers. Ignore raw response and review getters; bounded history and deterministic ordering.
- Prevent seen or exposed targets without valid reviews from being scheduled as new. Respect due times, new quota, same-skill membership, distinct targets, one selection per concept/skill, and reciprocal holdout-concept reservations. A different target already independently solved after the source failure is not suggested for that source. Exams, exposures, dialogue markers and held-out outcomes cannot fabricate ordinary weakness or recovery.
- Strict profile/plan schemas pin membership to generated catalogue data; validate malformed IDs, wrong skills/lessons, state timestamps and hidden payloads. Generator check keeps schema bytes reproducible. No persistence or scheduling mutation.

## Verification

- 134 local Node tests (127 prior + seven adaptive groups): each of 162 mapped targets tested for actual weak/recovery and same skill, 14 explicit outcome cases, exact boundary, conflict/replay, 50,000-event bound, review/holdout reservations, canonical ledger grade, browser VM parity. No raw answers read.
- Structural editorial audit covers 2,615 ordinary accepted-answer and 5,819 negative checks, previous holdout/route checks and new adaptive topology. Content build check and seven schema scripts, including six profile and six plan outputs. Package dry-run.
- Five offline pinned pilots. Fifth checks exact KB 0.11.0 commit `e1e5d0add2f9e2dc1a09d63fee078470015f0050` against 0.10.1: three dialogue turns, one explicit exchange, three explicit and three empty context requests identical to prior wire format. A genuine synthetic graded wrong-choice submission was reconciled in the portable ledger; only then a same-skill adaptive suggestion appears. No automatic credit.

Limits: outcome-only evidence is not a diagnosis of a misconception or a validated measure of JLPT ability. No native app integration, persistence, deployment, student study or database change.
