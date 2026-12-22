# Longitudinal cumulative plan v1 — 0.39.1

```js
const plan = kanaforge.cumulativeEvidence.planLongitudinal(ledger, {
  stage: 'beginner', lesson: 5, now: hostClockMs,
  minimumHorizon: 7, protectWaiting: true,
  limit: 6, assessmentLimit: 2, newLimit: 3, recoveryLimit: 2,
  reviews: hostReviewDueTimes, reserved: hostReservedIds
});
```

The explicit safe-integer host clock and canonical outcome ledger are required.
No history from generated or merely displayed editorial packets is accepted.
This is a read-only proposal with one shared session capacity.

1. Preserve the existing progression assessment and active-difficulty practice
   exactly (including ranking, reservations, due/new budgets, and protection
   of below-floor and mature deferred probes).
2. Fill only unused slots with **recovery**, up to recoveryLimit (default 2,
   capped by limit). A candidate must have an ordinary observed item whose
   latest observation is strictly older than 30 elapsed days and an explicit
   host review due at or before now. Exposure-only and unseen items are not
   recovery; future/missing/malformed reviews do not qualify. A current weak
   or unconfirmed skill cannot be replaced by stale recovery.
3. Recovery respects all assessment cue protection and reservations, never
   duplicates a practice item or concept/skill, and uses no new-item quota.
   Prefer insufficient-current-evidence groups, then uncovered concepts,
   oldest due and observation age, with deterministic tie-breaks.
   Stale observations are not proof of forgetting, mastery, or current error.
4. Conditional `windows` describe each 1/7/30-day horizon for prepared,
   unencountered first probes: `atOrAbove`, `below`, and `nextInMs` (minimum
   positive remaining time among below-threshold probes or null).
   Counts include prepared probes even if reserved or competing for quota;
   horizons are nested, not additive. They are **not** predictions of available
   sessions or grades. If assessmentLimit is zero, windows are empty.

With protection disabled, related recovery may intentionally interrupt a
prepared probe's interval; external reservations and selected probes stay
protected. Recompute from actual recorded encounters and current host review
state before each session; planned windows may change or disappear. No
future ledger, event, review schedule, raw answer, learner identity, credit,
proficiency score or new content is produced.

The structural schema is separate; cue relations, chronology and conditional
window counts depend on the trusted runtime. Existing plan/planProgression,
adaptive APIs, portable v1 handoffs and curriculum remain unchanged.

0.39.1: last credible ordinary outcomes may enter recovery when stale. Contradictory/unconfirmed observations cannot become eligible merely through aging; a new credible outcome is needed. Window schemas reject different prepared-set totals, increasing nested counts and inconsistent waiting/assessment counts.
