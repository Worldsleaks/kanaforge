# Unified competency evidence v1

The optional `competency.catalogue({stage,lesson})` enumerates stable
curriculum concepts and identifiers only. `competency.profile(history,
{stage,lesson,now})` produces a complete scoped read-only evidence view
from trusted canonical host history. No raw typed responses are read.
Use cumulative committed history, not only the latest replay delta.

| Dimension | Recognition | Production | Total |
| --- | ---: | ---: | ---: |
| Canonical foundation anchors | 72 | 72 | 144 |
| Curated contextual targets | 8 | 4 | 12 |
| Isolated held-out probes | 4 | 4 | 8 |

Each dimension has its own counts and 1/7/30-day horizons. Foundation
and context distinguish available, observed, practiced, clean, weak,
unconfirmed, and delayed observations/confirmation/eligibility.
Holdouts distinguish available, seen, first qualified attempts and
passes; repeated exposure is not transfer. No aggregate proficiency
score, no implicit credit, and no claim that these are equivalent exams.

The 8 editorial routes and 8 probes attach to 5 of the 36 concepts
(location, polite verbs, polite past, te-form, progressive). The other
31 concepts have zero contextual/held-out targets, which means not
assessed by those dimensions, not low proficiency. Supplementary route
foundations influence the cue interval but are not counted as canonical
curriculum anchors. The existing contextual and novel evaluators retain
their own route/family criteria and historical outputs.

Foundation recall is deliberately more conservative than the legacy
assessment view: explicit unaided outcomes are required, failed exams
and credible malformed/contradictory records invalidate stale clean
evidence, and other mapped concept observations (including route targets
and probes) reset the cue interval. Simultaneous related observations
cannot establish a delayed interval. This is limited to curated mapped
targets, not proof of no outside exposure. Conflicting raw identity
copies fail the entire view. Unsupported/invalid historical observations
without usable identity/time cannot be trusted as evidence.

The host owns storage, access control, consent, and trusted grading.
The view is not a standardized language examination and cannot predict
JLPT success. It does not update history, grades, practice queues or schedules.


## Consistent evidence policy (0.32.1)

The unified view now requires explicit unassisted reporting for independent
foundation and contextual observations and held-out prerequisites. A legacy
good/again answer with unknown assistance is treated as unconfirmed in this
read-only view, not silently counted as independent success or failure.
The standalone context and novel evaluators retain their historical rules.
This may lower computed unified profiles from incomplete old history; no
stored grade, schedule, catalogue or alternate evaluator is rewritten.

After a host reload, use `stackIntegration.historyFromLedger(ledger,{now})`
to derive the complete canonical history. Never use only the last
`reconcileOutcomeBatch(...).events` delta as the cumulative profile.
