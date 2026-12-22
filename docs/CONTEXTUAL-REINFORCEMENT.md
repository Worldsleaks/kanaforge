# Contextual reinforcement (0.28.0)

```js
const routes = KanaForge.reinforcement.catalogue();
const options = {stage: "beginner", lesson: 7, now: Date.now(),
  reviews, reserved, limit: 6, newLimit: 3};
const proposal = KanaForge.reinforcement.plan(history, options);
```

The example requires the host's local history, review schedule and
reservations. The API is synchronous, local-only and opt-in. The host
recomputes the plan immediately before practice rather than treating a
proposal as authority to schedule or start exercises. No raw answers,
dialogue text, source event IDs, review timestamps or learner progress
are returned; selected rows contain existing target and source-exercise
IDs, route, skill, lesson, weak outcome, direction and due/new reason.

## Explicit routes

| Focus | Foundation example | Context example |
| --- | --- | --- |
| Distance | あそこ for a distant object | Recognize the station's location |
| Polite nonpast | Recognize a routine | Interpret the school schedule |
| Polite negative | Negate a polite verb | Say you are not going to school |
| Affirmative past | Recognize/produce past | Identify the library activity |
| Negative past | Conjugate past negative | Identify who did not go or produce よみませんでした |
| Te-form in む | のむ → のんで | よむ → よんで in a request |
| Ongoing recognition | Recognize action in progress | Interpret a phone dialogue |
| Ongoing production | Complete て + います | Produce たべています |

The exact route membership is inspectable via `catalogue()`. Targets need
not test the identical skill: recognition and production can be complementary.
A route association is not a diagnosis of the particular misconception, a
claim of transfer, or an assessment of proficiency.

## Policy and bounds

- Scope: lesson 1–12, beginner or expanded. Suggest up to 1–8 rows (default
  six), new cap 0–limit (default min(3, limit)); one target per route.
- Use only a latest unresolved **incorrect or assisted** practice observation
  no older than 30 days. Valid clean/uncertain later practice stops a weak
  recommendation. Exams, skips, exposures, future timestamps, invalid
  method/rate or malformed observations cannot create weakness. Legacy
  correct observations without confirmed independence stay unconfirmed.
- Exact duplicate event IDs produce one observation. Conflicting valid
  copies for mapped targets are quarantined across all route lessons;
  uncertainty persists until a later independent practice observation.
  Contradictory same-time practice outcomes stay unconfirmed. Exposures and
  conflicts count as seen, so they cannot make a target falsely new.
- A target is eligible if genuinely unpracticed with no review or if a
  valid explicit due date is at or before now. Seen targets with no
  schedule are unavailable; future or malformed reviews and reservations
  are excluded. Later clean target practice suppresses that source-target
  suggestion. New count never exceeds the new-item cap.
- Rank incorrect before assisted, then recent source difficulty, due before
  fresh within equal source time, chronological due and stable IDs.
  Counts are distinct target IDs before caps; eligible takes precedence,
  then reserved, waiting, unavailable, recovered. Conflicting event count
  is across recognized route exercises even outside the requested lesson.
- Dense bounded history (50,000 entries) and reservations (10,000).
  Scope and timestamps are validated; review due times must be safe
  nonnegative integer milliseconds. Plain own-data options and events;
  invalid observations ignored, invalid options rejected, arbitrary
  JavaScript proxies are not a security sandbox.
- Schema: [reinforcement-plan-v1.schema.json](../schemas/reinforcement-plan-v1.schema.json).
  Structural schema does not enforce the caller's actual schedule or
  editorial route semantics. No new mastery anchors, bank or scheduler.

The host still grades only explicit learner attempts through existing
APIs. Hikari and Nihongo Life integrations are not modified.
