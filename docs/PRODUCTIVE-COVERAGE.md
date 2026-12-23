# Extended productive coverage (v1)
`productiveCoverage.catalogue()`, `question(id)`, `grade(id,response,{assisted})`
expose nine isolated p490 prompts. Only the grade call returns expected answers.
Accepted forms are authored kana/kanji spellings, NFC and outer whitespace only.
No ordinary/exam enrollment. Record viewed (unanswered) prompts as holdout exposure,
and record actual responses as holdout answers using the existing canonical ledger.
Three new routes:
- dictionary-form (lesson 8): two distinct productive dictionary-form anchors.
- short-negative (lesson 8): two distinct productive short-negative anchors.
- short-past-affirmative (lesson 9): affirmative short-past anchor and のむ conjugation.
`productiveCoverage.review(ledger,{now,lesson=12,minimumHorizon=7,routes})`
combines those nine IDs with the fifteen earlier productive probes, seven routes
in total. Use each generation's own question and grade API. Old reports and
denominators remain separate; this report cannot be used as automatic credit.
Qualification uses immutable first encounters, clean ordinary prerequisites
and 1/7/30-day mapped cue gaps, including known exact answer overlap. Horizons
are nested and elapsed clean span is not elapsed time without study.
Unrecorded exposure and empirical task difficulty are unknown. No mastery score
or assessment equivalence claim. Schema: `schemas/productive-coverage-v1.schema.json`.

## 0.49.1 audit
`productiveCoverage.auditCatalogue()` returns explicit covered and uncovered
curriculum concepts, route cue counts, directed other-route probe cue links
and authored class contrasts (never psychometric difficulty estimates).
`productiveCoverage.audit(ledger,{now,lesson,minimumHorizon,routes,minimumSpanDays=30})`
uses the stability rule from the legacy longitudinal audit over the expanded
review: 7/30/90-day elapsed span, independent freshness at 30 days, unresolved
later conflict/difficulty and finite unseen contexts. Read-only.
The cue map now also includes cases where a target spelling is a normalized
substring of another ordinary or holdout prompt, choice label or order token.
This intentionally errs toward protecting novelty and may overblock. It does
not infer actual memorization and does not exhaustively scan explanations,
hints, paraphrases or unlogged exposure. Reservations of new IDs protect their
known cues in the existing adaptive/coordinated planners; old IDs and prior
denominators remain intact. The widened cue screening applies to the combined
coverage report, not retroactively to the old longitudinal report.
Schemas: `schemas/productive-coverage-audit-v1.schema.json` and
`schemas/productive-coverage-catalogue-v1.schema.json`.
