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
