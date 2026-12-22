# KanaForge 0.30.1 — deep scan

## Findings reproduced against 0.30.0

A clean context at day 0 and day 7, followed by a valid-identity answer
with a malformed rating on day 14, left the old profile clean, current
and eligible at day 40. The malformed grade had been silently discarded.
Now the credible encounter resets the route interval and marks the target
unconfirmed until fresh independent practice, without counting a scored
attempt. Malformed prerequisite encounters are similarly conservative.
The normalizer reads only own data descriptors and never raw responses.

A day-7 assisted correct answer after clean day-0 practice previously
counted as a delayed opportunity. A wrong answer explicitly marked assisted
could also be treated as independent incorrect. Now only interpretable
independent correct/incorrect outcomes count toward delayed attempts;
assisted practice still counts as practice and invalidates clean evidence.
Uninterpretable/contradictory grades are observations only. Legacy
reinforcement, ordinary grading and scheduler behavior are not changed.
Computed contextual/novel profiles can change on replay of affected history;
no stored history, exam scores or grades are rewritten.

## Verification

- 101 Node tests across two test files. Deterministic independent outcome
  expectations for 1,188 contextual boundary histories (12 targets × 3
  horizons × 3 offsets × 11 outcomes) and 792 novel boundary histories
  (8 probes × same matrix), plus duplicate/permutation replay.
- 128 seeded mixed histories with conflict, aggregate and plan invariants;
  50,000 synchronized copies do not multiply evidence, 50,001 rejected.
  Additional targeted family-cue, malformed descriptor, recovery and
  cross-scope conflict checks.
- Frozen SHA-256 snapshots of both complete ordinary catalogues, cf-270
  banks, routes, eight full held-out probe specs and empty 0.30 payloads.
  Structural audit retains 2,615 positive and 5,819 negative checks,
  plus 8/16 held-out checks, zero errors.
- Three actual native context requests from the new indexed KotobaBridge
  0.7.2 handle (commit bbf0dcf10089141117cd6498a2e077f22619dda7) match
  the 0.7.0 fixture exactly, including empty request. No implicit learning
  credit. Prior schema tests, generated-content check, Godot export and
  package dry run retained.

Synthetic histories check logic, not real learner behavior, psychometric
calibration, retention rates or JLPT proficiency. Remaining: real device
and host integration, learner pilots, independently reviewed Japanese.
No Hikari/Nihongo Life changes.

Reproduce: npm test; npm run check:content; npm run audit; Python schema
checks; bash scripts/check-godot-export.sh; npm pack --dry-run.
