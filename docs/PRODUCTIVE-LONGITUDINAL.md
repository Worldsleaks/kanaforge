# Longitudinal productive review (v1)
`productiveAssessment.reviewLongitudinal(ledger,{now,lesson=12,minimumHorizon=7,routes})`
accepts the canonical outcome ledger. It aggregates only recorded production probes
from p300, p340 and p470 on four existing routes: routine-negative, past-negative,
te-mu and ongoing-production. The te-mu route has three probes, the others four.
No item or question contract changes. Use each generation's own question/grade API.
Qualification requires a clean ordinary same-skill foundation and context, a single
independent answer at its first recorded encounter, and an entire known 1, 7 or 30
day gap since the last family/concept/known exact-answer cue. Incorrect independent
answers qualify as observed difficulties, not passes. Exposure, assistance and
simultaneous observations consume novelty. Repeats never upgrade first evidence.
`qualifiedHorizons` and `horizons` are nested, not additive. Counts and
`firstCleanAt`, `lastCleanAt`, `cleanSpanMs` use the selected minimum horizon;
span zero means one clean first encounter, null means none. Multiple clean first
outcomes provide limited observed transfer evidence, not continuous retention,
psychometrically equivalent difficulty, mastery, or JLPT readiness.
Read-only and deterministic. Record all known exposure; unlogged exposure is unknown.
Schema: `schemas/productive-longitudinal-v1.schema.json`.

## Stability audit (0.48.1)
`productiveAssessment.auditLongitudinal(ledger,{now,lesson,minimumHorizon,routes,minimumSpanDays=30})`
wraps the review with conservative evidence statuses. The minimum span is 7, 30 or
90 days; 30-day freshness refers to latest qualified clean *first* outcome, not
repeat practice. A span of at least two distinct first successes, current
prerequisites, no qualified incorrect outcome and no later difficulty/conflict
are required for spaced-clean-evidence. Groups after the latest clean first
outcome containing multiple related observations including a route probe are
unconfirmed; later incorrect/assisted answers remain visible even after a clean
repeat. A later *new* independent clean first outcome can supersede earlier
unqualified later signals; qualified mixed first outcomes remain mixed.
The action is advisory: refresh prerequisites, clarify conflict, review difficulty,
preserve quiet time, use an eligible unseen context, request a new authored
context, or acknowledge spaced evidence. No reservation or scheduling is made.
Schema: `schemas/productive-longitudinal-audit-v1.schema.json`.
