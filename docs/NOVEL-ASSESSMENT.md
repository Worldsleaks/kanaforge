# Novel contextual assessment v1 (KanaForge 0.30)

Eight original held-out probes (four recognition, four production) belong
to the existing eight editorial routes and five topic families. They are
not in the ordinary exercise banks, exam pool, content factory or scheduler.
All four production answers differ from both explicit prerequisites.
Public source/specs contain the answers: these are withheld from ordinary
practice, not secret or protected test items.

| Route | Held-out situation | Skill |
| --- | --- | --- |
| distance | Locate an umbrella in a shop | recognition |
| routine-nonpast | Morning tea routine | recognition |
| routine-negative | Not watching a film | production |
| past-affirmative | Bought shoes yesterday | recognition |
| past-negative | Did not drink water yesterday | production |
| te-mu | Request that someone rest | production |
| ongoing-recognition | Studying during a phone call | recognition |
| ongoing-production | Speaking with a friend | production |

## Host integration

```js
const k = require('@worldsleaks/kanaforge');
const plan = k.novelAssessment.plan(history, {
  stage: 'beginner', lesson: 12, now: Date.now(),
  horizon: 7, limit: 4, reserved: []
});
const selected = plan.selected[0];
if (selected) {
  const question = k.novelAssessment.question(selected.id);
  // Present only the question. Revalidate current reservations and history.
  // Grade only after submission, with the actual explicit assistance flag.
  const result = k.novelAssessment.grade(selected.id, learnerResponse, {
    assisted: false
  });
  // Persist one canonical outcome event for this encounter.
}
const report = k.novelAssessment.profile(history, {now: Date.now()});
```

`catalogue()` returns detached metadata, including explicit foundation and
context prerequisite IDs and family. `question(id)` contains the prompt,
format, skill, lesson and choice labels when applicable; no answer key,
hint or feedback. `item(id)` returns a full detached exercise for trusted
host tools; never display it before submission. `grade` requires explicit
boolean assistance; no score or history is persisted by the engine.

## Evidence contract and limitations

- Use the existing outcome-only event shape: id, kind, x, time, ok, rate,
  assisted, optional exam/method. Milliseconds are nonnegative safe integers.
  Supply canonical reconciled dense history (maximum 50,000 rows). New
  probe independent answers require explicit assisted:false and consistent
  outcome metadata. Do not write raw responses into the assessment.
- A probe must have two explicit, clean, same-skill practice prerequisites
  and a gap of at least the requested horizon since recorded exposure anywhere
  in its family (polite nonpast/negative, past affirmative/negative,
  progressive recognition/production share families; distance and te-mu
  each form one). Exposures, skips, exams, contradictory records and
  malformed grade metadata with valid identity consume elapsed time.
- For a first encounter use one **canonical terminal outcome**: answer
  with truthful assistance flag, or exposure/skip if shown but not answered.
  A host that logs exposure and answer as separate events will conservatively
  lose novelty; do not erase exposure records. If a probe was presented
  outside the app, record exposure. Unknown exposure cannot be inferred.
- If the first recorded bucket is early, assisted, exam, skipped,
  exposure-only, malformed or ambiguous, it cannot qualify. Same-family
  simultaneous exposure also prevents a qualifying interval. A later
  clean answer cannot rescue an earlier failed/consumed holdout. Conflicting
  sync copies can retrospectively quarantine evidence, by design.
- 1/7/30-day horizons are nested, not three separate attempts. Totals and
  recognition/production denominators report eligible, attempted and passed.
  An independently wrong qualifying first answer counts attempted, not passed.
- A plan only suggests unseen eligible probes, respects reservations and
  selects at most one probe per family. Thus up to five suggestions can
  be selected even when all eight are eligible. Prioritize lesson breadth,
  skill mix, lesson and deterministic ID. Recompute before every presentation.
  No automatic reservations, schedules, grades or progress are written.

Output schemas: [profile](../schemas/novel-assessment-profile-v1.schema.json)
and [plan](../schemas/novel-assessment-plan-v1.schema.json).
There are no raw responses, event identifiers or review timestamps in the
profile or plan. The pilot measures first **recorded** results in closely
related contexts, not true first-ever exposure, far transfer, mastery,
psychometric reliability, JLPT readiness or a validated learning outcome.
The ordinary cf-270, content, scheduler and 0.29 contextual assessment
contracts are unchanged. Hosts remain responsible for trustworthy logging,
authorization, privacy, and native UI integration.
