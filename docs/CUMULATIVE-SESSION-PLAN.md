# Coordinated cumulative session plan (0.37.0)

`cumulativeEvidence.plan(ledger, options)` is an opt-in, read-only host planning API for one canonical learner ledger. It coordinates two different activities rather than adding an overall score: first independent assessment opportunities and adaptive practice for observed difficulties.

```js
const plan = kanaforge.cumulativeEvidence.plan(ledger, {
  stage: 'beginner', lesson: 7, now: hostClockMs, horizon: 7,
  limit: 6, assessmentLimit: 2, newLimit: 3,
  reviews: hostReviewDueTimes, reserved: hostReservedIds
});
```

- `limit` is a total cap (1–8), `assessmentLimit` is 0–4 up to that cap (default min(2,limit)), `newLimit` is 0–limit (default min(3,limit)); `horizon` is exactly 1, 7 or 30 elapsed days. Validated stage, lesson and host clock match the cumulative report.
- Assessment uses the same canonical history, same-skill prerequisites and strict concept/family cue timing as the cumulative evidence report. Both generations of isolated probes remain distinct; novelty is consumed by any logged encounter. At most one selected probe per concept/family, exact bounded subset allocation first maximizes selected distinct concepts, then balances recognition/production and probe kind; since 0.37.1, among equal assessment allocations maximize eligible practice count, then retain deterministic lesson/ID tie order. No selection means no recorded eligible independent opportunity within the requested bounds, not lack of knowledge.
- Ordinary reinforcement fills the remaining slots using the existing adaptive planner (recent incorrect/assisted item outcomes, due times, new quota and per-skill diversity). Selected or externally reserved holdouts block their full related family/concept cues. An ordinary reservation on a relevant cue prevents assessment of that family/concept; valid unknown reservation IDs are immaterial. This conservatively avoids offering potentially contaminating practice. Due/new quota is not exceeded; no arbitrary filler exercises.
- Output separates `assessment` (kind, concept, route, skill, horizon, opaque item ID) and `practice` (existing adaptive selection shape); no raw responses, prompt, answer key or synthetic grades. The closed `schemas/cumulative-session-plan-v1.schema.json` is generated from the existing adaptive selection and current probe catalogue. Runtime checks enforce cue relations and chronological eligibility; schema alone does not.
- The host must show an assessment opportunity separately, avoid additional cues and recompute after every actual encounter or reservation change. Record genuine exposure/skip or grader outcome in the canonical ledger, including a shown probe that is not answered. A plan alone is not exposure, learning credit, reservation, scheduling, persistence or a guaranteed future assessment. Invalid ledger/host input throws rather than silently dropping data. A learner may decline assessment (assessmentLimit=0).

No new curriculum/exercises, app changes, production storage, efficacy claims or JLPT certification. Existing `profile`, standalone planners and grader APIs are unchanged.
