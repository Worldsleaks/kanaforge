# KanaForge 0.38.1 — prepared assessment protection
Baseline: 0.38.0, commit e88e850684a212ed900c2538bc5b9bab10c114a3.

## Reproduced defects and fixes
- Two concepts with mature 30-day probes and one assessment slot: under the default policy, the unselected concept could receive related ordinary practice and lose its mature window. Protect mature, prepared opportunities in the practice-only exclusion set; never exclude them from assessment solely because they are protected. Keep the below-floor waiting list and v1 shape unchanged. Assessment quota zero or explicit protectWaiting:false preserves remediation behavior. This can deliberately reduce the number of proposed practice items.
- Editorial preview could accept a v1 handoff dated after its explicit preview clock. Reject it as invalid-handoff after compatibility and transport checks. Existing general compatible-handoff planner is unchanged; this is not authentication or a maximum age check.

## Local validation
- Node 24: 161 tests passed; all 14 isolated probes and elapsed threshold tests, mature two-concept regression, empty/large ledger and clock consistency.
- 288 generated histories: exact fixed-horizon/session profile and adaptive parity versus 0.38.0.
- 240 generated histories: exact progressive opt-out output except the updated explanatory limitation, preserved assessment rank and waiting metadata; 15 default-policy plans changed.
- Content generator check and 2,615 positive / 5,819 negative answer checks: zero errors. All existing schema builders/checkers passed; no new curriculum, exercise bank or grading.
- Eleven historical offline pilots and pilot XII passed. Pilot XII pins KotobaBridge 0.14.1 (bc690fc18c03094be09906e507d09ff6244577b4) and 0.14.0, verifies old digest refusal, exact handoff parity, future-clock refusal, simulated grades, mature deferral and next independent opportunity.
- No live learner, application, database or Studio migration validation. Local tests are not evidence of actual learning efficacy or remote CI success.
