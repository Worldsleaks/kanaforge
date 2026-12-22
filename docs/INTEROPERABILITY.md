# KanaForge 0.24.0 — curriculum and context interoperability v1

This version adds a portable canonical curriculum manifest and a strict
consumer adapter for KotobaBridge context requests. It does **not** add content,
change grading, recall schedules, evidence, exam banks or existing APIs. No
host upgrade, data migration, accounts or network dependency are required.

## Curriculum export

```sh
node cli.cjs export-curriculum             # 12 lessons, beginner
node cli.cjs export-curriculum 6 expanded  # inclusive max lesson
node cli.cjs export-curriculum 12 expanded > curriculum.json
```

```js
const k = require('./index.cjs');
const manifest = k.interop.exportCurriculum({stage:'beginner',maxLesson:12});
```

The `curriculum-export-v1.schema.json` contract is metadata only:

- `schemaVersion` (shape), `curriculum` (`kanaforge-genki-aligned-g1`),
  `curriculumVersion` (canonical structure) and `engineVersion` (provenance)
  are distinct. Hosts must check compatibility, not assume future versions.
- `stage` is `beginner` or `expanded`; `maxLesson` is an **inclusive upper
  bound** from 1 to 12. Both stages contain the same canonical anchors today;
  this is not the full factory exercise bank. `counts` describes the export.
- Lessons preserve canonical order. Each contains three concept IDs and their
  current active anchor IDs, with explicit recognition/production skill,
  stage and response format. Currently 12 lessons, 36 concepts, 144 anchors
  (72 recognition + 72 production). IDs are stable, not offsets or array indexes.
- No prompts, answers, grades, time, event IDs, review due dates, learner data
  or progress are exported. No new credit is implied by importing the file.
  The engine remains authoritative for exercise specifications/grades.
- A consumer validates the schema, rejects unsupported versions, verifies
  counts, order, references and uniqueness before indexing. Cross-field
  integrity is enforced here by construction and deterministic tests, not by
  JSON Schema alone. Serialize using UTF-8. Store only static catalogue metadata.

`interop.contextMapping()` returns the exact 13 concept IDs supported by
KotobaBridge mapping v1 (including future-lesson concepts). It is a mapping
inventory, not an export scope or a proficiency claim. Both methods return
fresh data; mutate a returned file/object without mutating the engine.

## Context request boundary

```js
// Request comes from KotobaBridge.contextRequest(text, explicitSelections).
// Pass the original versioned request, not arbitrary IDs or raw text.
const validated = k.interop.validateContextRequest(request);
const proposal = k.interop.planContext(history, validated, {
  stage: 'beginner', lesson: 3, now: Date.now(), reviews, reserved,
  limit: 6, newLimit: 3
});
```

- The adapter only accepts the exact five fields of KotobaBridge request v1,
  mapping version 1.0.0, 0–12 selections, deduplicated IDs from the pinned
  mapping (13 maximum; up to two associations per selection), and the fixed
  two limitations emitted by KotobaBridge 0.4.0/0.5.0. Zero selections require
  zero IDs; nonzero selections require at least one ID. Unknown versions,
  extra fields, raw passage, invalid IDs, malformed arrays/records, unexpected
  limitations and contradictory counts fail closed. Canonicalization sorts IDs.
- Request shape is **not authentication** or proof that a human selected a
  candidate. The host must obtain explicit choice, keep the exact local text
  state, and revalidate the plan with current local history, review timestamps
  and reservations at confirmation. Do not execute a cached external plan.
- `planContext` passes only validated concepts and allowed existing planner
  options to `readingBridge.plan`; no external `concepts` override, scheduling,
  reservation, storage or grade write. Existing bounds and scope apply. An
  out-of-scope concept stays out of scope; future/reserved/unscheduled practiced
  anchors cannot be proposed as due. The response is the unchanged plan v1.
- Options/requests are plain JSON-like own enumerable data records. Bounded
  dense arrays are copied by their own indices, not arbitrary iterators. Native
  host reviews may still use the existing Map format. Untrusted objects should
  be parsed from bounded JSON before calling; this is not a same-process sandbox.

## Validation and future hosts

The fixture at `test-fixtures/kotobabridge-context-v1.json` was generated using
published KotobaBridge 0.5.0 (exact source commit recorded), including a zero,
single, multiple and two-concept selection. The 0.4.0 API produces the same
requests for the same passages. The baseline pins the exact prior catalogue
and exam hashes. No Hikari or Nihongo Life code is included or modified.

Optional Godot 4 smoke with entirely synthetic static files:

```sh
bash scripts/check-godot-export.sh
```

The smoke demonstrates headless JSON interchange, not feature integration in
Nihongo Life, native playtesting or an approved Godot save format. A later
version can define a more complete content package; no raw user events or
personal history should be exported as part of this metadata contract.
