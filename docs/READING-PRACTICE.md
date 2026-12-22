# Optional reading practice 0.23.0

`readingBridge.plan(history, {concepts, reviews, reserved, stage, lesson, now, limit, newLimit})`
is an additive read-only selector. It reuses the 144 immutable course anchors,
the cumulative evidence interpretation, and caller-supplied scheduler dates
and canonical reservations. Concepts must be known, unique and dense. The
default limit is six targets, of which at most three may be unpracticed.
A due weak or unconfirmed prior attempt takes precedence over an ordinary due
review, then fresh targets; ties diversify concepts and skills.

A target with historical practice but no scheduler record is unavailable,
not assumed due. Invalid dates and reservations fail closed; review dates in
the future are never advanced. The result lists canonical IDs and reasons,
not a new event schema, grade, raw reading, or claim of contextual mastery.
Callers must recompute against current review/reservation state at explicit
confirmation; the existing scheduler owns any subsequent real practice.
