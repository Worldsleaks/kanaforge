# Progressive cumulative sessions v1 (0.38.1)

The separate read-only `cumulativeEvidence.planProgression(ledger, options)`
plans from one canonical ledger of actual recorded student encounters.

```js
const plan = kanaforge.cumulativeEvidence.planProgression(ledger, {
  stage: 'beginner', lesson: 7, now: hostClockMs,
  minimumHorizon: 7, protectWaiting: true,
  limit: 6, assessmentLimit: 2, newLimit: 3,
  reviews: hostReviewDueTimes, reserved: hostReservedIds
});
```

- Minimum horizon is exactly 1, 7 or 30 elapsed days (default 7).
  A first independent probe is offered only after its exact clean same-skill
  prerequisites, no recorded encounter of that probe, and sufficient time
  since the last concept/family cue. Each selected probe reports its **highest
  currently eligible** interval (1/7/30). It is one opportunity, not three
  grades; a 30-day observation also meets 7 and 1 day thresholds.
- Assessment ranking first maximizes distinct eligible concepts, then balances
  recognition/production and both probe generations, then prefers more 30-day
  and 7-day opportunities. Among equal-ranked sets maximize ordinary practice
  count; use the same total/assessment/new quotas and cue protections as 0.37.1.
- `waiting` lists already prepared, unseen probes below the minimum horizon
  with milliseconds remaining if no further recorded cue occurs. By default
  `protectWaiting:true` prevents planned ordinary practice **and** competing
  probes with related concept/family cues. Since 0.38.1, ordinary practice
  also protects mature prepared probes awaiting an assessment slot, even if
  quota or balance defers them. This can deliberately reduce practice count;
  mature probes do not appear in the below-floor waiting list.
  The remaining time resets on actual
  relevant exposure; it is not a deadline or guarantee. Set false deliberately
  to favor remediation; existing external reservations still apply. If the
  learner declines assessment (`assessmentLimit:0`), no waiting policy is
  applied and the waiting list is empty.
- No preview, recommendation or reservation creates an event. Actual
  independent answers/assistance/skips/exposures must be reconciled in the
  canonical ledger. Recording a seen probe consumes novelty, even a skip.
  Never re-use a first probe to manufacture longer retention evidence. The
  host must replan before displaying an activity and after each encounter.
- No raw response, prompt, answer key or raw learner event IDs are emitted.
  Returned structure is `cumulative-progression-plan-v1.schema.json`; runtime
  additionally enforces cue relations and chronology. No new exercise,
  grading, schedule write, score, storage or certification. Existing
  `cumulativeEvidence.plan` (single fixed horizon) remains unchanged.

## Editorial preview, separate from learner sessions

`stackIntegration.planEditorialHandoff(handoff, manifest, {engineVersion,
stage,lesson,now,limit})` accepts an explicit v1 reader handoff with a
matching pinned manifest, then calls the existing compatibility-gated
planner with **empty** history and a capped ordinary new-item quota.
No history, reviews or reservations input is accepted; no stored learner
state accessed. A valid empty or out-of-scope request returns an empty proposal.
Malformed/unsupported manifest or handoff and source mismatch use the existing
refusal-first compatibility contract. A reader handoff dated after the explicit
preview clock is refused as invalid-handoff; this is a clock consistency check,
not authentication or a freshness guarantee. No claim is made that the handoff is
authentic, authored by Studio or a grading event. A real learner must opt in
and supply actual outcomes through the existing independent ledger flow.

This boundary permits offline proposal previews from KotobaBridge 0.14.1
editorial confirmations, not actual Studio integration. Review and licensing
remain human responsibilities. Existing v1 proposal and compatibility schemas
are unchanged.
