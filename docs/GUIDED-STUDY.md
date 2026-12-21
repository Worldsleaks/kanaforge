# Guided study · 0.15.0

Purpose: give Spanish-speaking learners a compact, contextual explanation before practising existing objectives, without inflating progression.

- Pack p150 contains exactly 36 guides tied to the existing 36 curriculum anchors (three per lesson, all twelve lesson groupings).
- Each guide has a goal, structure, explanation, two independent example sentences or form transformations, Spanish translation, a literal highlighted fragment and explanatory note, and a common learner pitfall.
- Each guide references the same four immutable mastery targets (two recognition, two production) in the curriculum. Reading a guide, navigating or revealing a translation never generates exercise evidence. No new exercise identifiers, bank, scoring rules, intervals or mastery conditions.
- The guide API defaults to beginner-stage records; fields are checked for stage, length, anchor/lesson validity, duplicate anchors and Japanese examples, exact focus substring and deep immutability. Clients should render every input as text, not markup.
- Existing exercise catalogues and exam banks are verified against frozen hashes from 0.14.0. Study-only counts are separate.

## Editorial scope

The Spanish explanations and Japanese examples are original and designed to supplement the twelve-lesson scope of GENKI I. They emphasize common distinctions for Spanish speakers (particles as grammatical roles, predicate position, no separate future conjugation, adjective/verb forms, negation, relative modification, comparison, desire and obligation). Groupings are indicative rather than exhaustive. Grammar reviewed editorially; no qualified native-teacher or formal JLPT review. Not affiliated with the publisher; do not copy source examples or exercises.

Reference resources for topic scope and cross-checking:
- GENKI third-edition overview: https://genki3.japantimes.co.jp/en/intro
- Japan Foundation Irodori learning materials: https://www.irodori.jpf.go.jp/en/
- Previous coverage: N5-COVERAGE.md

The compiler validates structure and references, not the semantic equivalence, naturalness or level of arbitrary Japanese. Guides are immutable after release; subsequent substantive corrections should use explicit versioned replacements rather than modifying published packs.

## Host contract

Fetch the guide for the selected anchor and show examples as optional study assistance. Explicit practice can use the existing curriculum targets; the learner retains normal grading and scheduling. Completing a study screen alone does not count as practice, retention, route progress or mastery. The guide does not certify conversational Japanese, handwriting or pronunciation.
