# Deep scan — 0.29.0

## Scope and compatibility

No content expansion. SHA-256 snapshots of the complete 0.28.0 exercise
catalogues, cf-270 exam catalogues and eight contextual route definitions
are pinned. 2,191 beginner / 2,561 expanded active; 34 / 36 historical;
2,101 / 2,453 exam items; 144 anchors and 24 transfer variants unchanged.

Structural scan: 2,615 accepted-answer checks, 5,819 negative checks;
zero structural errors, including the 13 foundation / 12 contextual
assessment denominators. This is not human linguistic certification.

## Findings and hotfixes

- A failed exam originally cleared confirmation but left the target clean,
  allowing misleading eligibility and a subsequent delayed success without
  reacquisition. Now marks it unconfirmed until independent clean practice;
  an exam still never creates a practice attempt.
- Conflicting synchronized event IDs (including cross-lesson copies),
  contradictory same-time outcomes and simultaneous related items are handled
  conservatively. Duplicate timestamp/outcome observations cannot multiply
  attempts. Exposure, skipped prompts and exams interrupt the route interval.
- Missing schedules are unknown rather than due; own data descriptors,
  bounded arrays, strict option validation and no raw response access.
  Read-only outputs do not alter historical grades, plans or scheduling.

## Reproducible checks

Run `npm run check:content`, `npm test`, `npm run audit`,
`python scripts/check-reinforcement-schema.py`,
`python scripts/check-context-assessment-schema.py`, and
`npm pack --dry-run`. The latter schema check validates eight actual
profile/plan cases, including empty, positive, conflicting and failed exam.
CI executes Node 18/22/24 and Python schema smoke on Node 22.

The native fixture was produced by Godot 4.8 headless using the actual
KotobaBridge 0.7.0 adapter (commit b91a33a08ed75cbdf4ee60e26b038376417b8ef9)
and station-demo pack: station location, school polite-verb request,
and an empty formula request. Tests verify the existing interop contract
and no implicit credit. The separate Godot curriculum export smoke also
checks two valid and three invalid exports.

No Hikari or Nihongo Life repository changes. Actual host UI, learning
outcomes, telemetry completeness and native-speaker review remain unvalidated.
