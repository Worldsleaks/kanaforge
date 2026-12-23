# Integrated Learning Engine (0.51.0)
The opt-in integratedLearning namespace covers 88 distinct productive
holdout IDs, 23 of 36 curriculum concepts, and six generations. Adds 48
authored contexts in 12 routes: questions, possession, nominal negation/
addition, permission/request, superlative/change, intention, desire,
non-exhaustive examples, experience, explanation, advice/excess, and
obligation/no-need. The nine lesson 10–12 concept groups now have production
routes. Existing ordinary bank IDs and V2 report denominators are unchanged.
The 29-concept bridge mapping is pinned independently of legacy mappings.
## Host transaction
1. Compare contractInfo().conceptIds with KotobaBridge's
   integratedManifest().conceptIds; require explicit engine version pin.
2. Build the local reading packet and confirm specific candidates in the
   bridge. Pass only the resulting handoff and manifest to
   journey(ledger,handoff,manifest,{now,lesson,engineVersion,
   minimumHorizon=7,limit=6,reserved=[]}).
3. First call returns record-exposure-first and **one** canonical
   exposure envelope. Persist through stackIntegration.reconcileOutcomeBatch.
   No journey plan before this receipt is present; standalone grading is host-controlled.
4. Retry with same request ID, time and concept sets; returns ready
   (or no-covered-route) with no duplicate exposure. The receipt's
   ID is the original request UUID; its target is
   `@kf:cue.bundle.v1.<focusMask>.<exposedMask>` using eight lowercase
   hexadecimal digits per mask, bit positions in the fixed sorted 29-concept
   mapping. Freeze v1 positions forever. The receipt's lesson is the highest
   lesson represented in the possible exposure set, not the host study level.
   The same UUID with changed time, concept sets or unrelated event fails
   closed; a new UUID represents a new encounter, not source deduplication.
   The host must persist the UUID **before** its first transport retry.
5. The plan is advisory, limited to 12 items, protects prepared unseen
   routes across the lesson (not just selected) and marks deferrals.
   Recompute from the current ledger before showing a prompt.
6. question(id) returns presentation-only payload for all 88 held-outs
   and their ordinary prerequisites. answerOutcome(id,response,
   {eventId,time,now,assisted}) grades and produces a canonical outcome;
   exposureOutcome(id,{eventId,time,now}) handles an abandoned encounter.
   Persist via the existing reconciliation API. Use the actual encounter
   time when the prompt was first shown, and report assistance explicitly.
   Record **one** answer or one exposure for that encounter, not both
   beforehand; separate prompt exposures consume novelty. These methods
   cannot prove what the host actually displayed and do not authorize a
   selection. Raw answer strings are not included in the outcome.
## Evidence and limitations
review, audit, plan, catalogue, auditCatalogue support whole-journey
read-only evidence. First encounters only, clean same-skill prerequisites,
exact 1/7/30-day known exposure gaps, later difficulty, staleness, and
explicit directed construction overlap. Focus selects practice; all
associated concepts (including unselected ones) conservatively reset
mapped windows. Exact normalized answer/visible prompt overlap and
known directed subconstruction association are not exhaustive natural
language equivalence. There are no calibrated scores, live student
retention results, or automatic grants of mastery. A protected/conflicting
route may require an explicit host choice. Recovery after later difficulty
requires a new independent context, not a repeat; the pilot chooses this
explicitly after reviewing the recorded error and practising again.
V2 remains stable on old ledgers and observes new bundle/new-probe cue
exposures for its routes; use the integrated API for the expanded workflow.
Older engines cannot accept new ledger IDs. New handoffs are not v1
practice-context handoffs. The host needs a compatible engine version,
durable storage, transactional reconciliation and explicit per-encounter
identity; no host is implemented or deployed in this release. Validations
are not authentication. Six integrated schemas cover consumer, review,
audit, plan, journey, catalogue audit; the receipt fits the original
structural outcome schema, with masks and canonical lesson checked at
runtime. Human review of naturalness, acceptable variants and student
difficulty remains required.
## Reproducible pilot
Run node examples/stack-pilot-v25/run.cjs /path/to/KotobaBridge-0.27.0.
The pilot runs an eight-turn reading, six focus concepts, 16 possible
exposure concepts, 16 real engine-graded prerequisites, 19 distinct real
engine-graded holdouts, two reading receipts, replay/identity rejection,
an incorrect repeat and independent recovery after 128 simulated days.
Other five focus routes become stale. No learner trial, application
integration or automatic credit.
