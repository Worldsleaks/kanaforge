# Cumulative weekly adaptive tutor v1 — 0.41.0

    const tutor = kanaforge.cumulativeEvidence.planTutor(ledger, {
      now: hostClockMs, lesson: 5, limit: 6, assessmentLimit: 2,
      newLimit: 3, recoveryLimit: 2, introductionLimit: 2, gapLimit: 2,
      weeklyGoal: { weekStart: hostWeekStartMs, recognition: 6, production: 6 },
      reviews: hostReviewDueTimes, reserved: hostReservedIds
    });

The host defines the start of the week, in safe integer epoch milliseconds. The window is inclusive from weekStart to now, with elapsed time strictly less than seven 24-hour days. Targets are integers from zero to the number of scoped canonical anchors of each skill (six per lesson). No timezone assumption or automatic rollover.

- weekly reports targets, number of distinct anchors with at least one unambiguous ordinary answer in the window, and remaining target. Clean, wrong and assisted answers are legitimate observations, **not mastery or correctness credit**. Multiple records for one target at the same timestamp are ambiguous (including exposure + answer); repeated attempts on separate timestamps do not multiply distinct-anchor progress. Skip, exposure, exam and held-out probes alone cannot satisfy goals.
- Assessment, active difficulty practice and credible stale recovery retain exactly the longitudinal allocation. gaps fill only spare slots before unseen introductions. Candidates are already encountered canonical anchors with no ordinary observation or an unconfirmed last observation (including an aged conflict); no new-item quota. An explicit host review must be due, not in the future or malformed. Untracked encountered anchors can be proposed as unscheduled gap recovery. Weak active groups are serviced by ordinary reinforcement, not this new tier. Reservations, independent-probe cue protection, and group uniqueness apply.
- Prioritize skill target shortfall, then breadth, explicit due reviews and older exposure. This priority is only a selection heuristic. Weekly progress never counts suggestions; an actual host outcome and replan is required. Coverage and nextLesson preserve encounter semantics, not advancement readiness.
- gapLimit defaults to min(limit,2), can be zero. Existing planItinerary, longitudinal and portable contracts retain their behavior. The new schema schemas/cumulative-tutor-plan-v1.schema.json validates bounded objects, static relationships and shared capacity. The API validates actual ledger provenance/temporal relationships and never writes to the host.

No real learner data or learning-effectiveness validation. No integration into Studio, Hikari or Life. The owner of the learner data controls time, review, consent, grade and storage.
