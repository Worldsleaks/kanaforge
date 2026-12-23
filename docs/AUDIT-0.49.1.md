# Productive coverage and contamination audit — 2026-12-23
Reproduce: `npm test`, `npm run check:content`, `npm run audit`,
`node test-productive-coverage-parity.cjs <0.49.0>`, and
`python scripts/check-productive-coverage-audit-schema.py`.
- 24 distinct productive contexts, nine new IDs, seven of 36 curriculum
  concepts. Remaining 29 concepts are gaps in this opt-in assessment, not
  learner deficiencies. Three new classes per new route, no calibrated
  psychometric equivalence or JLPT readiness assertion.
- Found exact-answer-only cue protection missed visible target forms in
  other questions: おきる appears in a short-negative anchor prompt and an
  older polite-past-negative question. Both now reset the expanded route's
  quiet interval. 134 new (route, cue ID) associations, not unique item count.
- Reviewed first encounter, positive/negative/assisted/ambiguous outcomes,
  quiet interval thresholds, stale evidence, later conflicts and repeat
  immutability. 240 independently specified synthetic histories and 240
  uncontaminated differential histories; exact legacy evidence preserved.
- Seven new review-schema corruptions, six audit-schema corruptions and six
  catalogue-schema corruptions rejected. No raw answers in catalogue and
  review/audit payloads, scheduling, persistence or automatic credit.
- Limitations: substrings overblock some cues; no exhaustive natural-language
  equivalence, unknown exposures or empirical learner validation.
- Integration pilot 23 pins KotobaBridge 0.25.1, rejects editorial discourse
  as a practice handoff, checks ambiguous antecedents and orphan punctuation,
  grades two prerequisites and three new production exercises, verifies
  cross-competency exposure and later difficulty without altering first evidence.
