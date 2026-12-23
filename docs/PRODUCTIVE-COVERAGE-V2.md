# Productive coverage V2 and reading journey
The new `productiveCoverageV2` API adds 16 authored p500 probes
(i-adjective inflection, na-adjective attributive/past use, explicit likes,
comparative construction), alongside nine p490 questions. All are isolated
from ordinary and exam banks. The V2 review aggregates all 40 production IDs
over 11 routes and five generations. Older reports and question APIs are not
changed; dispatch p300/p340/p470 through their corresponding old question API.
`catalogue()`, `question(id)`, `grade(id,response,{assisted})`,
`review(ledger,{now,lesson,minimumHorizon,routes})`, `audit(...)`.
Only grade returns keys. Accepted Japanese strings are finite authored
kana/kanji spellings; NFC and outer whitespace accepted, arbitrary separators
or different sentence constructions not graded as equivalent. New IDs have
two distinct same-skill prerequisites and 1/7/30-day known cue gaps.
`plan(ledger,{now,lesson=12,minimumHorizon=7,routes,reserved=[],limit=4})`
is read-only. Recompute before showing questions; select at most six, respect
known reservations, quiet windows and conflicting candidates. Actual response
or exposure must be recorded with canonical outcomes. No score, schedule,
reservation or automatic credit; unknown exposures remain unknown.
## Reading → productive practice
`planReadingJourney(ledger, handoff, manifest,{now,lesson,engineVersion,eventIds,minimumHorizon,limit,reserved})`
requires the existing confirmed reader handoff (not an editorial report),
pinned compatibility, and one stable UUID per selected concept. A new
canonical ID namespace @kf:cue.reader.<mapped-concept-id> accepts exposure
only with purpose practice; it is not an exercise, answer or exam.
- First call returns record-exposure-first and missing exposure envelopes.
- Host explicitly reconciles them using stackIntegration.reconcileOutcomeBatch.
- Repeat with same IDs; ready returns bounded relevant productive suggestions,
  or no-covered-route if the concept is not represented. Unavailable denies
  invalid/incompatible input. Missing or future handoff, invalid scope and
  conflicting event identity are rejected. No raw text in the ledger.
- A reading exposure resets known quiet time but cannot satisfy prerequisites
  or give credit. Use the same event identities across host replay.
No portable mapping or wire-shape change. Readers with newer cue IDs require
0.50+ to read the ledger: older engines will reject unknown IDs. Likes and
comparison remain locally selectable; their concepts are not added to the
older portable bridge manifest. No application deployments.
Schemas: productive-coverage-v2-v1, productive-coverage-v2-audit-v1,
productive-coverage-v2-plan-v1, reading-productive-journey-v1.

## 0.50.1 safeguards and pilot
A focused plan protects other prepared unseen routes throughout the current
lesson. Reserving a known V2 holdout expands its known cue family. Conflicting
recommendations are deferred (including budget deferrals); a fully protected
route may need an explicit host choice, not automatic exposure. Comparative
preference forms also cue the preference predicate, not conversely. Reader
events are pinned to the concept lesson, and legacy 0.50.0 replay at a higher
lesson is accepted only with otherwise identical canonical identity.
`auditCatalogue()` reports explicit task groups, directed other-route probe cue
counts and gaps (11/36 concepts covered, 25 uncovered); no answer keys,
calibrated difficulty or coverage assertions for absent concepts.
Pilot 24 runs a real eight-turn KotobaBridge reading, confirmed selections,
two exposure records, actual grades for six prerequisites and seven distinct
held-out probes, later incorrect repeat, corrective re-practice, independent
new recovery and stale evidence on another route over 123 simulated days.
Manual selection of an unseen probe after recorded difficulty is explicit in
the pilot; it is not an automatic recovery policy.
