# Productive contextual transfer v1

`productiveAssessment.catalogue()`, `question(id)`, `grade(id,response,{assisted:false})`, `review(ledger,{now,lesson,minimumHorizon,routes})` and `plan(ledger,{now,lesson,minimumHorizon,routes,reserved,limit})`.

Eight isolated p470 text-production probes, two per route: polite nonpast negative, polite past negative, む→んで, and progressive て+います. Every prompt supplies the dictionary form and Spanish gloss; no options, keys, hints, explanations or prerequisite identifiers are included in question/catalogue payloads. Grade using the current exercise normalizer and explicit assistance flag; accepted kana and reviewed kanji are authored. No exam/practice inclusion. Host must record an answer as the first encounter if answered, or exposure/skip when viewed but not answered; never silently omit an encounter. Do not call grade before the learner answers.

Reviews use only canonical ledger events, with exact same-skill prerequisite records and 1/7/30-day family quiet gaps, including new and older holdout generations. Exposure, assistance, conflicts, simultaneous cues and premature answers consume novelty without qualifying. First wrong answers remain wrong even after repeats. New probe events and reservations protect old related assessments and practice; old denominators, ordinary/exam bank and wire shapes are unchanged. Plan suggests at most four unseen candidates, one per family; not automatic scheduling or reservation.

Schemas: `productive-context-transfer-v1.schema.json`, `productive-context-transfer-plan-v1.schema.json`. These contexts compare bounded authored tasks, not calibrated proficiency; unrecorded exposure is unknown. A client on older engine versions will reject new IDs: upgrade consumers before writing p470 events to a shared ledger. No other ecosystem components are updated here.

## 0.47.1 audit

Single-form grading now accepts explicit kana/kanji spellings after NFC normalization and outer whitespace trimming. Internal punctuation/spaces and trailing punctuation no longer assemble a correct verb. It remains a written form check, not general sentence grading.

`productiveAssessment.auditCatalogue()` is a host/editorial report (not a learner question) with target, class comparison, declared difficulty, two accepted spellings per item, exact normalized answer-overlap counts, and mapped/expanded cue counts. Three pairs contrast verb classes; the む pair uses the same class with distinct lexemes. The same task target and declared difficulty do not establish equal empirical difficulty. Eight ordinary exact-answer overlaps are already covered by mapped cues; no older probe answer overlaps were found. The audit derives an extended cue set from matching text answers; any extra cues affect only new productive review/plan and explicit p470 reservations in legacy planning. Known exposures reset quiet time; nothing proves that a learner has never seen a lexical form.

Question/catalogue payloads do not contain answer keys, but the open-source engine is not an exam security boundary. Do not query grading or the editorial audit before answering. Schema `schemas/productive-context-catalogue-audit-v1.schema.json`. See [audit](AUDIT-0.47.1.md).
