# Consolidation deep scan — 0.35.1

Baseline 0.35.0 (d3f13791c9f6f8f859b595be56ed56505eb10362). Same 36 concepts, 162 existing targets, 72 concept-skill rows and 30-day inclusive window. No content/assessment bank or existing grade, ledger, scheduler and application modifications.

## Reproduced defects and fixes

- A clean alternate at exactly the source failure timestamp was eligible for immediate reinforcement, despite no reliable ordering. Exclude same-time and later independent clean targets for that source, without awarding recovery to the failed item.
- Greedy alternate-first selection could spend the only new-item slot on a group with an equally difficult due alternative, leaving another weak group without reinforcement. When quota is scarce and there is a new-only group, substitute an eligible due item in the chosen group at the same difficulty; retain existing ordering otherwise. This bounded heuristic is not a global schedule optimizer.
- Tighten reproducible v1 schemas: exact ordered profile rows and lesson scope, counts for actual item states and matching row status, unique concept/skill proposal per group, selection scope, exact newCount, and selection count not above available. Retain the same payload shapes and static catalogue. Chronology, actual source evidence and full aggregate totals remain runtime concerns.

## Validation

- 137 Node tests, including three new adaptive groups and recovery, exposure, aging, replay checks for every one of 72 concept-skill rows. Existing content and all previous assessment, grading and integration tests retained.
- Content build reproducibility, structural audit (2,615 accepted-answer and 5,819 negative checks), seven schema scripts and package dry-run.
- Six offline pinned pilots. New circuit pins KotobaBridge 0.11.1 (4f51863e664cc77c612fd832b1702a219b4f2d94) and 0.11.0: suppress ambiguous location reply but retain exact explicit handoff; canonical synthetic wrong → assisted → clean, exact replay, 30-day expiration boundary and no holdout credit/raw responses persisted.
- No new curriculum, student validation, production data, application integration or deployment. Same-item clean means no current difficulty on that item, not guaranteed long-term retention.
