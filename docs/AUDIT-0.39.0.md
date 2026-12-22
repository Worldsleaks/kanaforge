# KanaForge 0.39.0 — longitudinal recovery and preparation windows

Baseline: 0.38.1 (d5d1abb5485f80122c83abfaba027d2e01022315).

## Design
- Separate opt-in read-only plan from the canonical ledger, requiring explicit
  host clock, existing scope and quotas. Preserve progression assessment/practice
  allocation exactly; recovery uses only spare session slots, only stale
  ordinary observations (strict >30 elapsed days) explicitly due, no new
  items, no inference of forgetting or mastery.
- Recovery shares the selected, reserved, waiting and mature-deferred probe
  exclusion set; never duplicates a concept/skill within ordinary suggestions.
  Current difficulty and unconfirmed observations cannot be displaced.
- Windows show conditional nested 1/7/30-day counts and time until the next
  prepared probe reaches each floor. They include prepared probes even if
  reserved or not currently allocatable. No assessment quota means no windows.
  No grade, future event, review schedule or actual reservation is fabricated.
- No changes to exercise bank, mappings, existing fixed/progression schemas or
  general compatible handoff. New separate structural schema; chronological
  and cue graph invariants are runtime checks.

## Local validation
- Node 24: 166/166 tests. All 14 isolated probes, exact threshold milliseconds,
  stale/due boundary, grade-free exposure, replay/order, capacity/clock,
  reservation and cue-protection tests passed.
- 288 generated fixed-plan histories exact against 0.38.1; 240 progressive
  histories compared with 0.38.0; 240 additional generated histories with
  exact 0.38.1 progression parity and 49 containing genuine due recovery
  suggestions. The latter are simulated histories, not outcome efficacy data.
- Content generator and pedagogy audit: 2,615 positive and 5,819 negative
  answer checks, zero errors. Prior schema checkers and new longitudinal
  schema (15 real plans, 11 malformed variants) passed, npm pack dry-run.
- All 12 historical offline pilots and the new passage-to-longitudinal
  pilot XIII passed locally. CI pins KotobaBridge 0.15.0 (3fb1b57f3453638b853cd8af03dc764626e59f1c) and 0.14.1. Pilot XIII verifies multi-turn handoff,
  stale source refusal, history-free preview, explicit simulated grades,
  prepared-window preservation and resolution of stale recovery only after
  a newly recorded grade.
- No Studio application integration, actual student evaluation, accounts,
  database or scheduling writes. Remote CI must be checked separately.
