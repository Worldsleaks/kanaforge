# Personalized curriculum itinerary v1 — 0.40.0

```js
const itinerary = kanaforge.cumulativeEvidence.planItinerary(ledger, {
  now: hostClockMs, stage: 'beginner', lesson: 5,
  minimumHorizon: 7, protectWaiting: true, limit: 6,
  assessmentLimit: 2, recoveryLimit: 2, newLimit: 3,
  introductionLimit: 2, reviews: hostReviewDueTimes,
  reserved: hostReservedIds
});
```

Requires the canonical ledger, explicit safe integer host clock and scope.
Uses the 144 existing beginner foundation anchors (36 concepts, 12 lessons,
recognition and production separately). No copyrighted textbook material,
new exercise bank, official JLPT mapping claim or proficiency threshold.

1. Preserve the longitudinal assessment, active difficulty practice and
   credible stale recovery allocation exactly.
2. Count available, encountered (actual recorded exposure/skip/answer),
   observed (ordinary recorded observations, even unconfirmed) and unseen
   anchors per lesson and skill. No coverage change from a proposal.
3. `nextLesson` is the earliest scoped lesson with an unseen anchor, not a
   readiness decision. If none, null. Without actual grade evidence, all
   anchors can have encounter coverage but zero observed counts.
4. Introduce only genuinely unseen canonical anchors at that lesson, in
   remaining shared session slots and remaining new-item quota.
   `introductionLimit` defaults to min(limit,3,newLimit). Respect selected,
   reserved, waiting and mature deferred probe cue protection, scheduled
   review entries, and current weak/unconfirmed groups. Do not silently skip
   to a later lesson when the earlier one is unavailable.
5. Favor unrepresented concepts and fewer prior encounters, balance skills,
   and avoid repeat concept/skill proposals. `newCount` remains the number
   of new active-practice suggestions; `totalNewCount` adds introductions.
   Replan after each actual host encounter, review or reservation change.

The plan contains no raw response, learner identity, schedule write,
predicted grades, test certification or app state. A corpus report is
not an outcome or handoff. Existing progress/longitudinal plans and portable
contracts remain unchanged. The separate schema enforces structural quotas;
host trust and runtime determine cue and history invariants.
