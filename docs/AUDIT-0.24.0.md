# KanaForge 0.24.0 — deep scan (2026-12-22)

## Scope

Additive interop methods, two portable JSON schemas and CLI export. All 11
content packs, generated content factory, canonical curriculum, grading,
evidence, scheduler, exam banks and previous APIs unchanged. No Hikari,
Vercel, Nihongo Life, database or personal progress changes.

## Findings and pre-release hotfixes

- A request containing arbitrary curriculum IDs, unknown mapping versions,
  extra fields or free-text limitations must not drive practice. Pin the
  actual 13-ID 0.4/0.5 mapping, five request fields, exact fixed limitations,
  cardinality and dense unique IDs. Reject impossible counts and out-of-scope
  selections remain explicitly out of scope in the existing plan.
- An array's custom iterator or accessor could bypass bounds in programmatic
  input. Snapshot bounded arrays and plain records through own enumerable
  data descriptors, rejecting extra/symbol/accessor fields and sparse records.
  Do not echo arbitrary text in error messages or validated output.
- Do not let caller options override validated concepts; use the existing
  reading planner and re-evaluate due dates and reserved anchors on every call.
  No events, external answer text, automatic proficiency or scheduler writes.
- Export just immutable metadata and distinguish scope/shape/curriculum/engine
  version. Validate all 24 stage × max-lesson combinations for stable IDs,
  deterministic counts/order, recognition/production split, no shared mutable
  result and no raw answer/history fields. Schemas supplement runtime checks.

## Local evidence

- Node 24.24.0: 58/58 automated tests; six new grouped integration tests.
- `npm run check:content` and structural audit pass. Exact 0.23.0 audit parity
  excluding version only: 2,569 accepted-answer checks, 5,723 negative checks,
  0 structural errors; active count 2,173 beginner / 2,543 expanded unchanged.
- Baseline is the previous main `459eb72f99c24dc1141043f6469589f3497666f8`:
  exact exercise catalogue/current exam bank SHA-256 for both stages preserved;
  manifest metadata hashes for 1, 6, 12 lessons pinned. Prior historical bank
  regression fixtures continue to pass.
- Actual KotobaBridge 0.4.0 and 0.5.0 mappings and four representative context
  requests compared byte-for-byte; five 0.5.0 context request fixtures including
  empty, single, multiple and valid two-concept association. 30 stage/scope
  planner comparisons are exactly equivalent to the prior readingBridge API.
- Python jsonschema 4.26.0 checked both schema definitions, exported document,
  five upstream request fixtures and four invalid payloads. CLI and isolated
  browser-style VM work, no runtime module/network dependency. npm pack dry-run
  contains both schemas. Optional Godot 4.8 headless consumer accepted two
  manifests and rejected duplicate anchor, wrong version and missing input.
- CI Node 18/22/24 is the final release gate, with structural audit and CLI
  export steps added. No native iPad or real player validation; no claim of
  linguistic certification or verified JLPT readiness.
