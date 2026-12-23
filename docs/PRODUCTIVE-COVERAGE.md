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
