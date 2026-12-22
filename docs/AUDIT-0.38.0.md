# KanaForge 0.38.0 — progressive cumulative sessions and editorial boundary

Baseline 0.37.1 (6201c98454fd8278e4b40d16683d5a550ac0e069).

- 160 Node tests: all 14 isolated probes × 1/7/30-day exact thresholds, one millisecond before, recorded cue resets, novelty consumption, mixed 1/7/30 selections, longest eligible horizon, waiting protection/opt-out, reservation, unrelated encounter, due/new budgets, empty ledger and safe-integer bounds. Full 50,000-event exposure-only ledger manufactured no grades, waiting or assessment.
- Direct differential against 0.37.1: 288 synthetic mixed histories produced exactly identical fixed-horizon plans and cumulative reports, as well as standalone adaptive profiles/plans. No existing curriculum, bank, grading or legacy APIs changed.
- Content build and structural audit passed: 2,615 positive and 5,819 negative answer checks, no errors. Existing and new schema checks, reproducible schema generators and package dry-run passed; progression schema validated 15 actual plans and 10 malformed counterexamples.
- All eleven offline pilots passed. Pilot XI uses KotobaBridge 0.14.0 (4c2494839898d43dc988c01875cc58ae1707aa42) and 0.13.1: current-source digest refusal, exact v1 handoff parity, explicit pin gating, no-history preview, five recorded synthetic grader outcomes, 30-day ready / 7-day waiting and unrelated due practice, exposure consumption and replay. No private Studio data.
- The new planner defaults to minimum 7 days and waiting protection; explicitly opt out to prioritize related remediation instead. A waiting interval depends on recorded cues only and is not guaranteed. Previews never constitute credit. No actual learner testing, independent education/linguistic review, application adoption or deployment.
