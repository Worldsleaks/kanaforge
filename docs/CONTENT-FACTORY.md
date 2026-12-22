# Editorial workflow

1. Create a new immutable JSON pack in `content/packs/` with schema 1, ID, title and optional words/concepts/passages/dialogues. Use explicit stable slug IDs; no IDs derived from row position. Do not edit a released pack. Corrections that change an answer or variant receive a new versioned ID with a documented crosswalk if needed.
2. A word has lesson (1–12), category, reading in kana, optional written form, Spanish meaning, optional accepted kana alternatives and note. Bare reading and recall cue must be unique within the compiled corpus; use a contextual grammar/reading exercise for ambiguous homophones. Each pack must provide at least three eligible distinct vocabulary cues per stage at or before its earliest lesson in that stage.
3. A grammar subtopic has lesson, title, explanation, prerequisite IDs, independent recognition targets (prompt, correct, 2–3 distractors, hint) and constrained production targets (prompt, answers, hint). Prerequisites may be existing `g1.lXX.slug` anchors or valid factory concepts; cycles/future lessons are rejected.
4. A passage has lesson, title, original Japanese, Spanish translation and explicitly scored comprehension questions, each with a textual evidence sentence. Dialogue records have ordered turns with speaker, Japanese and translation.
5. Run `npm run build:content`, `npm run check:content`, `npm test` and review the coverage report. Kana-only stage uses kana prompts; Kanji and katakana are expanded-stage material. Treat difficulty and lesson alignment as editorial heuristics. The compiler cannot automatically certify naturalness, semantic equivalence, or JLPT level.
6. Have a qualified Japanese teacher review before treating this content as a formal curriculum. Never import book exercises or unofficial copied question banks.

All content is original and static. No user-data, model calls or network are needed.

## Audio, sound and kanji records

- `audio`: short original Japanese script, title, lesson, translation and questions. Prompt excludes transcript; hints explicitly reveal it and must mark help. `audioManifest()` returns canonical text keys. Hosts must supply recording or Japanese speech synthesis and verify successful full playback. The optional bank is not in the fixed cached-audio exam.
- `sounds`: two valid kana spellings with distinct meanings; the compiler generates a written contrast and counts moras from the existing phonetics engine. This is not discrimination of actual recorded speech.
- `kanji`: one Han glyph, Spanish meaning, two different containing vocabulary words with explicit kana readings, and distinct kana distractors for the first word. Only expanded stage. No stroke-order or handwriting evaluation is claimed.

The full factory is independent of historical exam banks. Each release appends a frozen bank derived from explicit pack IDs; the optional listening bank remains excluded from the fixed cached-audio exam. Test fixtures assert both hashes and historical mixed-outcome question sequences.


## Guided study records (0.15)

A pack may contain `guides` (non-scored). One guide per existing curriculum anchor, with explicit `id`, `lesson`, `concept` (existing anchor ID), `goal`, `pattern`, `explanation`, `pitfall` and exactly two `examples` (`japanese`, `translation`, exact substring `focus`, explanatory `note`). Every displayed field must be compatible with the beginner kana stage. A guide's stable `cf.<pack>.guide.<id>` is a study-record identifier, never an exercise key. `content.guides({lesson,stage,concept})` returns the immutable records; `content.record(id)` can resolve them. Guide coverage is reported separately from scored targets. See GUIDED-STUDY.md.

### Optional verbatim reading evidence (0.27.0)

A new pack may specify `"readingEvidence": "verbatim"`. For dialogue or
passage questions, the evidence must quote an exact Japanese substring of
one turn or passage, and include Japanese script. For dialogues, the
aggregate translation must equal the ordered turn translations joined by
newlines as `speaker + ": " + translation`. The guard verifies source
grounding and data consistency, not linguistic truth or answer uniqueness.
Earlier packs retain their historical explanatory evidence and scoring.
