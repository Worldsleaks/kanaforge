# KanaForge 0.28.0 — contextual reinforcement deep scan

2026-12-22. No new exercise content; focus on quality of selection and
data integrity. The eight editorial associations link 25 existing targets
across lessons 2, 3, 4, 6, 7. Both directions tested individually. Examples
and policy in [Contextual reinforcement](CONTEXTUAL-REINFORCEMENT.md).

## Findings and hotfixes

- A first adaptive implementation discarded conflicting sync IDs but
  then could resurrect an earlier failure or mark a previously seen
  target new. Reproduced both cases. Quarantine all conflicting valid
  observations for mapped IDs across lesson scopes, preserve seen and
  uncertainty markers, require a strictly later valid practice observation
  to supersede uncertainty. Conflicting same-time outcomes do not depend
  on input order. Exact duplicates remain idempotent.
- Validate scope, reservations and safe integer timestamps, reject malformed
  options, ignore unsupported observations and do not read response text
  or accessor properties. Validate plan limit before deriving defaults to avoid invoking attacker-controlled numeric coercion. Contradictory success/failure ratings stay
  unconfirmed. Filter exams/exposures and wrong practice methods.
- Distinct eligible/blocked target counts, new/due caps, one proposal per
  route, current reviews and reservations, no recommendation for targets
  with later clean practice. No inferred mastery or change to due dates.
- Structural audit independently checks route IDs, unique targets, scope,
  active status and distinction between foundation and p270 context.

## Verified regression and interop

- 76 Node tests; deterministic content build; complete frozen 0.27
  exercise catalogue and cf-270 exam bank hashes unchanged. Existing
  scheduler, exam, assessment, transfer and personalized outputs unchanged
  by requesting the new plan. Browser-style VM and Godot export smoke.
- 2,191 beginner / 2,561 expanded active; 34 / 36 historical;
  2,101 / 2,453 exam rows; 144 canon anchors and 24 transfer variants.
  2,615 positive and 5,819 negative grading checks, zero structural errors.
- Four actual JSON proposal outputs validate against the new schema in
  development-only CI. No runtime dependency.
- Three minimal context envelopes from actual KotobaBridge 0.6.1 release
  57092b6f3d6ac76918e5f95fdf832d7061bae249 common-mode examples.
  Two explicit location associations remain valid in mapping v1; the
  gratitude formula has no linked grammar candidate, so the empty envelope
  generates no canonical practice. Context requests alone never create
  adaptive weakness or study credit.

Remaining limits: coverage is eight manually specified routes, not automatic
error classification. Empirical learning impact, independent teacher/native
review, wider route coverage and Hikari/Nihongo Life host usability remain
unvalidated. No change to either host.
