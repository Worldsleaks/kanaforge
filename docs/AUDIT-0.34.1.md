# Deep scan 0.34.1 — assessment integrity and balance

Baseline: 0.34.0 (`38375ef09310babd9f147bd9964afe3098770c5f`). No ordinary exercise, exam, grade, scheduler or content-pack edits. Stable six p340 and eight p300 probe IDs; no increase in denominator or change to portable outcome shape.

## Findings and remediation

- The greedy scenario planner could select two production tasks even when a balanced pair of eligible recognition/production tasks was possible (e.g. routine-nonpast, routine-negative, past-negative). With only six fixed candidates, exhaustive deterministic subset selection maximizes distinct family count within the limit and then minimizes skill imbalance. Ties use lesson and ID order; chosen tasks are alternated when possible. This is coverage optimization, not a weighted proficiency score.
- The p300 planner recognized reserved p340 families but did not consistently block reservations for sibling p300 targets or related ordinary practice. Both holdout planners now suppress candidates in any reserved mapped concept/family, including explicit route targets. Existing interval rules remain unchanged. No reservation is persisted.
- Distinct event identities at the same target/time previously collapsed to one clean p300 bucket. They now produce unconfirmed evidence rather than a qualified first result or a clean prerequisite. Exact replay of the same identity remains idempotent. Historical computed p300 profiles (including unified holdout summaries) may become more conservative; history is not rewritten. Existing ordinary contextual evaluator retains its prior behavior.
- Scenario profile/plan schema v1 now enforces the stable ID-to-concept/route/scene/skill/lesson mapping and valid observation/first-outcome/horizon combinations. Valid engine outputs from 0.34.0 remain accepted. These are structural checks, not authenticating history or recomputing aggregate counts.
- P340 production prompts explicitly identify the grammar task; this is controlled production, not unprompted spontaneous transfer. No wording/answer changes to the previously published six probes; preserve historical comparability.

## Verification

- 127 Node tests: existing 124 plus three groups. Exhaustive independent bitmask oracle covers 64 eligible subsets × 6 limits × 5 reservation states = 1,920 plans, with reversed-history parity. Eight old probes checked for exact versus distinct same-time replay, recovery and reciprocal family reservations. Existing 50,000-event bound and ledger regression tests retained.
- Structural audit of frozen ordinary, p300 and p340 content, six schema scripts including 14 scenario profile/plan payloads and malformed metadata/state cases; package dry run.
- Retain three earlier pinned pilots and add a fourth at exact KotobaBridge 0.10.1 commit `3e7ffbc39f668ab1d2e5a371f91108007585645e`, comparing four newly matched v2 clauses with 0.10.0. Five explicit and four empty v1 handoffs are byte-equivalent as canonical JSON objects, both lexical alias proposals agree, no automatic credit or curriculum mapping.

No real learner validation, native app integration, deployment, persistence or authentication claim. Hikari and Nihongo Life not modified.
