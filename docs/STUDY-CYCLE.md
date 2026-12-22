# Adaptive study cycle v1 — 0.42.0

    const result = kanaforge.cumulativeEvidence.planStudyCycle(ledger, {
      now: hostClockMs, lesson: 5, limit: 6, assessmentLimit: 2,
      newLimit: 3, recoveryLimit: 2, introductionLimit: 2, gapLimit: 2,
      cycleGoal: {start: hostCycleStartMs, weeks: 4, recognition: 18,
        production: 18, recognitionWeeklyCap: 6, productionWeeklyCap: 6},
      reviews: hostReviewDueTimes, reserved: hostReservedIds
    });

Cycle duration is 2–6 consecutive seven-24-hour-day windows, from explicit safe-integer epoch start, and the host clock must be inside the cycle. No timezone assumptions or automatic rollover. Goals and weekly caps range from zero to the scoped canonical anchor count for each skill (six per lesson).

Cycle progress counts distinct scoped anchors with at least one ordinary unambiguous answer in the cycle. Wrong and assisted answers are legitimate observations, not mastery. Multiple answers for the same item/time (including exposure) are excluded as conflicts; exposure, skip, exam and held-out probe alone do not count. Elapsed weeks report distinct observations and first-in-cycle observations separately, so a repeat cannot add cumulative progress. No future weeks or projected grades are emitted.

Weekly target = min(explicit weekly cap, ceil(cycle distinct shortfall at week start / number of weeks remaining including current)). This is an effort recommendation, stable within the week for unchanged pre-week history. Weekly repeats may satisfy effort but not distinct cycle progress. UnallocatedAtWeekStart reports the portion exceeding the capped weekly effort capacity; it is not an achievable-goal forecast. Missed weeks do not automatically accumulate unlimited work or change session quotas. Zero goals/caps are valid. A late imported historical outcome may update the retrospective count and recommendation.

The nested session is the same weekly tutor given the derived targets and original quotas, reservations and review timing. Assessment, active-practice, stale recovery, gap recovery and introduction policies remain independent. Actual outcomes and replan are required. No schedule writes, automatic progress, proficiency, calendar dates or official JLPT certification.

The self-contained schema is schemas/cumulative-study-cycle-plan-v1.schema.json. Timing, cross-row sums and actual history provenance are runtime checks.

No real learner data or host-app changes.

0.42.1: the generated schema additionally binds weekly effort targets and current-week actual observation counts to the nested tutor. Six synthetic six-week profiles compare cycle reports with an independent oracle and explicit tutor calls. Runtime still establishes exact cross-week sums and clock/provenance.
