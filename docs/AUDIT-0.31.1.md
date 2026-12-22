# Deep scan 0.31.1 — portable outcome replay

0.31.0 deduplicated only within a batch. Re-delivery after a host restart
could multiply evidence if the host appended normalized events blindly.
This opt-in pure reconciliation helper validates original outcomes in a
host-owned per-learner snapshot; canonical event identities, purpose,
scope and grades are compared across batches. Only new observations are
returned, sorted deterministically. Conflicts or corrupt/duplicate snapshot
IDs reject the entire batch with no mutation. Capacity overflow fails
closed (50,000 unique events), never silently evicts. Timestamp signed-zero
is canonicalized before serialization. Existing grading/scheduling and
ordinary/novel/context catalogues are unchanged.

111 Node tests, including reload/retry, mixed/reordered delivery, cross-batch
grade/purpose/clock conflicts, bad snapshots/accessors and 50,000 identity
capacity stress. Existing corpus and baseline hashes retained; actual
ledger and reconciliation schema outputs smoke-tested. Content regeneration
and audit remain clean. Host atomic persistence, trusted grading, identity
binding and concurrency controls remain app responsibilities, not promises
made by this pure function.
