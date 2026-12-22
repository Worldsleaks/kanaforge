# Deep scan 0.32.1 — competency consistency and integration pilot

The 0.32.0 unified view could count contextual readiness/held-out success
from historical good outcomes without explicit assistance, even while the
foundation summary correctly withheld independent credit. The new unified
snapshot projects such credible independent-looking answers to unconfirmed
observations before all three evaluators; assisted answers, exposures and
exam behavior stay distinct. The projection is local only. Legacy standalone
evaluators retain their prior outputs (regression tested). Computed unified
profiles may conservatively decrease for incomplete old records.

Reconciliation returns a delta, which is not cumulative history after reload.
The new bounded `historyFromLedger` validates the same original envelopes,
checks duplicate identities and deterministically projects every committed
event. No additional event, grade, I/O, storage or migration. Test recovers
more than 2,048 outcomes across transport batches, plus skip, exam, holdout,
corruption and replay cases.

119 Node tests including three new groups. Existing 2,108 synthetic
retention histories and 50,000-copy/capacity cases remain. Profile and contract
schema validation, exact 0.30.1 content hashes, content regeneration, structural
audit and package smoke preserved. The separate offline acceptance pilot
uses actual KotobaBridge 0.9.1 indexed Godot output and JavaScript reader
output, explicit synthetic canonical grading, atomic snapshot replacement
and readback, duplicate replay, failed transaction, privacy checks and delayed
evidence. The pinned checkout and fixture are checked in CI. See
[STACK-PILOT.md](STACK-PILOT.md).

No new runtime dependency or app deployment. Technical pilot does not
validate real learner proficiency, authentication, concurrent storage or
cross-device synchronization.
