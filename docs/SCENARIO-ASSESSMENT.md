# Everyday scenario assessment (0.34.x)

Six original Spanish-instruction, beginner-script questions, separate from ordinary practice, exam, and the eight p300 holdouts. They measure first recorded contextual performance, not certified learning or JLPT readiness.

| Setting | Skill | Grammar |
| --- | --- | --- |
| Market | Recognition | Location demonstratives |
| Evening reading | Recognition | Polite habitual nonpast |
| Cafe | Production | Polite negative nonpast |
| Travel conversation | Recognition | Polite affirmative past |
| Bookshop | Production | Polite negative past |
| Reading room | Production | Te-iru ongoing action |

## Host API

`scenarioAssessment.catalogue()` returns stable p340 IDs, scenes, concept, route, prerequisites and skill. `question(id)` returns a detached answer-free prompt and options when applicable. Call `grade(id, response, {assisted:false})` only after a genuine learner submission; a choice uses its option ID, production uses the requested kana form. The grading response contains feedback. Record a terminal answer, skip or exposure in the existing portable `learning-outcome` v1 envelope with `purpose:'holdout'`. Never emit an outcome for a suggestion alone. Reconcile against a host-owned ledger and reconstruct cumulative history with `stackIntegration.historyFromLedger`.

`profile(history,{stage:'beginner',lesson:7,now})` outputs a read-only profile; `plan(history,{stage:'beginner',lesson:7,now,horizon:7,limit:4,reserved:[]})` suggests first-recorded probes. The separate v1 JSON schemas describe these outputs. The host owns reservations, exposure logging and scheduling. Pass ordinary and old holdout reservations if relevant. Only one selected probe per family; 0.34.1 maximizes distinct eligible families within the requested limit and then minimizes the recognition/production difference. Both the p300 and p340 planners respect mapped family reservations. `available` counts eligible unreserved candidates, not distinct families. Report recognition and production separately.

## Evidence rules

- Exact 1/7/30 day elapsed time from the latest recorded related cue, including ordinary targets mapped to the same concept, route targets and both holdout generations. No claim about unlogged exposure.
- Both designated same-skill prerequisites must have previously been explicitly independently correct; assistance, unconfirmed evidence and failed exams revoke eligibility. Exposure resets the interval without pretending it was a graded answer.
- Any recorded encounter with the target consumes its novelty; repetitions cannot rewrite its first outcome. Distinct same-time related events do not establish an independent interval. Conflicting identity records reject the view; exact replays coalesce.
- History is bounded to 50,000 records, read without raw answers, and never mutated. No automatic credit. Old p300 denominators remain eight; new p340 observations count as family cues for future old holdout eligibility. Competency foundation interval evidence also considers mapped new probes. This deliberately does not merge or inflate historical scores.
- Grammatical analysis in KotobaBridge 0.10.0 is a separate opt-in v2 view; the handoff still requires explicitly selected mapped lexical candidates. No new automatic mapping for grammar frames.

Real classroom/learner validation and host integration are pending; no application or storage change is authorized.

0.34.1 tightens serialized row metadata and valid horizon/observation combinations, and treats distinct same-time p300 identities as unconfirmed rather than one clean result. The production probes explicitly cue the target grammar; they measure controlled production, not spontaneous grammar selection. The published prompts and accepted answers have not changed.
