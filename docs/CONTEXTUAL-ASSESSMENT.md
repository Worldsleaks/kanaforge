# Contextual assessment v1 (KanaForge 0.29)

The existing eight contextual reinforcement routes contain 13 foundation
and 12 contextual exercises. They are an editorial subset, not a representative
JLPT test. The 144 anchors, 24 transfer variants, bank cf-270 and other
assessment APIs remain unchanged. The new API is opt-in and read-only.

```js
const k = require('@worldsleaks/kanaforge');
const profile = k.contextAssessment.profile(history, {
  stage: 'beginner', lesson: 12, now: Date.now()
});
const plan = k.contextAssessment.plan(history, {
  stage: 'beginner', lesson: 12, now: Date.now(), horizon: 7,
  limit: 8, reviews, reserved: []
});
```

Pass a dense array of at most 50,000 documented outcome events, not raw
learner responses. A valid practice event includes `id`, `kind: 'answer'`,
`x` (exercise ID), `time` (Unix milliseconds), `ok` and preferably
`rate` (good/easy/ hard/again as appropriate); `assisted`, `exam` and
`method` retain the reinforcement contract. Exposure and skip records need
only id, kind, x and time. Only mapped route targets are considered.
Stage is beginner or expanded; lesson is inclusive 1–12. Both stages share
the same curated beginner targets.

## Evidence and interpretation

- Distinct target denominators: available, observed, practiced, clean, weak,
  unconfirmed. Context recognition/production separately; pairedCleanRoutes
  counts routes containing at least one currently clean foundation and one
  currently clean context. It does not demonstrate transfer.
- Clean requires independent correct practice. At least one earlier clean
  practice of the **same target**, followed by the horizon interval since
  the last recorded exposure anywhere in the route, is required for a
  delayed opportunity. A single 30-day opportunity counts at all three
  nested thresholds; do not sum horizons as independent attempts.
- Attempts/successes at each horizon are historical distinct timestamp
  buckets; current is confirmed delayed evidence not subsequently invalidated.
  Eligibility is a clean prerequisite plus elapsed interval, not a result.
  Wrong, assisted, ambiguous or failed exam evidence invalidates current
  confirmation; a failed exam does not count as practice and requires fresh
  clean practice before a new delayed opportunity.
- Duplicate event IDs with identical normalized outcomes coalesce; conflicting
  copies are quarantined across all known routes, even outside lesson scope.
  Contradictory simultaneous buckets do not award attempts. Simultaneous
  related targets may update practice state but cannot create delayed recall.
  Valid skip/exposure/exam events interrupt the interval. Unrecorded exposure
  is unknown; repeated items are not a proof of generalization or proficiency.
- The planner suggests only eligible previously clean contextual targets
  with an explicit due schedule (plain object or Map, own integer `due`
  millisecond field). Missing/malformed, future and reserved schedules are
  separately counted. No new items. Limit 1–12, default 8, priority by lesson
  and route breadth then skill balance, time and stable ID. A plan must be
  revalidated with current host state; it neither reserves nor grades items.

Outputs conform to the [profile schema](../schemas/context-assessment-profile-v1.schema.json)
and [plan schema](../schemas/context-assessment-plan-v1.schema.json).
No raw answers, event IDs, review timestamps or automatic credit are emitted.
The host remains responsible for authorization, private storage, trustworthy
outcome logging and scheduling. This is not a psychometrically validated test.

KotobaBridge native game context envelopes can be passed explicitly to
`interop.planContext`; a selection alone never creates assessment evidence.
No changes are required to an existing host unless it opts into the new API.

For the separate first-recorded novel-context pilot (0.30), see [Novel assessment](NOVEL-ASSESSMENT.md). The 0.29 retention API remains unchanged.

### 0.30.1 evidence hardening

A known target encounter with valid ID, kind and timestamp but malformed grade metadata is now a conservative unconfirmed observation: it resets the route interval, invalidates the target's current clean evidence, and is not counted as a scored practice attempt. Explicit exposure/skip still only breaks the interval. Delayed attempts count interpretable independent correct/incorrect outcomes only; explicitly assisted outcomes still count as practice but not independent delayed attempts. Historical computed contextual summaries may change; ordinary grades, stored history, scheduler and old assessment APIs do not.
