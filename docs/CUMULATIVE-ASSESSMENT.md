# Cumulative learning evidence

Scope: the 144 published GENKI-aligned course anchors (36 concepts × 4
questions), 12 per lesson, evenly split recognition and production.
The learner-facing stage remains unchanged. This is a limited original
curriculum sample, not the official JLPT item bank or a validated pass score.

`assessment.profile(history,{stage,lesson,now})` returns the full anchor
denominator, distinct practiced/clean/weak/unconfirmed targets, lesson and
concept summaries, separate recognition and production summaries, and
horizon metrics for 1, 7 and 30 days. Rows preserve the current last practice
outcome and the time of the last recorded exposure. Filtered canonical
history is replayed chronologically (event ID as tie-breaker).

For each horizon, a practice opportunity requires an earlier clean practice
answer and sufficient elapsed time since the last recorded answer or exposure.
Each qualifying attempt may be incorrect, assisted, unconfirmed or clean.
Observed counts distinct anchors with opportunities, confirmed counts distinct
anchors whose latest independent evidence still supports a delayed clean
answer, and eligible counts anchors with a clean latest practice answer and
enough time elapsed to attempt another check. Repeated attempts never inflate
the distinct denominators. A later error, assistance, unconfirmed response
or failed exam suspends current delayed confirmation; a new independent
clean delayed check can restore it. Exam success or explicit exposure/skip
interrupts the time interval but awards no practice evidence. Unlogged
study, guessing, clock errors and external exposures remain limitations.

`assessment.plan(history,{stage,lesson,now,horizon,limit,reviews,reserved})`
returns only previously clean targets meeting the selected elapsed interval
and not reserved or scheduled for a future date. Hosts supply current
canonical reviews and reservation lists; missing review entries are treated
as not scheduled. Prioritizes breadth across lessons/concepts, then
recognition/production balance, then oldest actual exposure; does not force
fill a session if there are insufficient eligible items. A plan alone earns
no credit, does not alter the scheduler, and is not an exam. The host can
offer practice through existing workshop controls with transparent feedback.

No raw responses are read, persisted or returned. No existing item, grade,
bank, routes, scheduler or mastery anchors have been changed.

For the separate opt-in contextual subset and route-exposure retention rules in 0.29, see [Contextual assessment](CONTEXTUAL-ASSESSMENT.md). The existing cumulative assessment is unchanged.
