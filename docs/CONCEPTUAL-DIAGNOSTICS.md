# Editorial conceptual diagnostics

KanaForge 0.20 adds an optional diagnostic layer on top of existing immutable
exercise specifications. 24 selected recognition anchors (two per lesson)
have 48 hand-authored explanations of the exact incorrect choice. Every linked
production exercise is a distinct, active, same-concept, same-lesson target.
Choice labels are validated against the immutable options at initialization.

`diagnostics.explain(id, optionId, {stage})` returns the pedagogical contrast
when the option is explicitly authored and incorrect, otherwise null. It
does not infer the student's intent, grade again, echo the selected option, or
store the response. `diagnostics.catalogue()` lists the focus and targets,
not the distractor patterns. Never expose the explanation before an attempt.

`diagnostics.profile(history, {stage,lesson,now,reviews,reserved,limit})`
uses canonical independent practice outcomes only; incorrect and assisted
latest observations within the previous 30 days are possible topics for
reinforcement, not inferred misconceptions. Unknown grades, wrong methods,
exams, future/negative time, duplicate IDs, and expired failures do not create
independent evidence. Prioritizes incorrect before assisted, then recent
observations; offers at most one explicitly linked production practice per
focus, only new or due, not reserved, and not already independently solved
after the source difficulty. A later clean source resolves the focus.
Host-supplied reviews and reservations must be current. This is a conservative
selection heuristic, not a validated diagnosis or grade.

No scoring, scheduler, exam bank, corpus size or mastery anchor changes.
No learner text or answer choice needs to be persisted.
