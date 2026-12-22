# KanaForge 0.27.0 — everyday context

2026-12-22. Original dialogue and constrained practice aligned approximately
with beginner course objectives, not copied from a textbook, nor formal
JLPT certification. Native-speaker/teacher validation remains outstanding.

## Editorial ledger

| Scene | Lesson | Targets |
| --- | --- | --- |
| Station directions | 2 | Destination and あそこ (distant from both interlocutors) |
| School morning | 3 | Contrast しちじ and はちじ; polite nonpast and いきません |
| Yesterday at the library | 4 | Identify speaker/action; distinguish ました / ませんでした; よみませんでした |
| Ordering tea | 6 | Object/place, まってください and よんでください (only よんで requested) |
| Phone call at home | 7 | Identify ongoing actions; たべています, きいています in explicit current context |

The first, second and fourth scenes share selected original utterances with
the KotobaBridge subtitle examples, rendered here in beginner hiragana.
Translations are separate from scored prompts. Choice distractors contrast
explicit source facts; constrained text prompts name the exact form and
do not reject alternative full-sentence translations as if they were
incorrect Japanese. Existing alternatives and 192 golden conjugations stay
unchanged.

## Deep scan

- Five original dialogues, ten reading questions, four supplemental grammar
  topics with four recognition and four production targets: 18 new active
  beginner exercises. 29 original dialogues and 77 supplementary topics.
- Hotfix: previously the content compiler treated evidence as arbitrary
  explanation. New optional `readingEvidence: "verbatim"` ensures the
  actual Japanese excerpt is present within a single turn (or passage);
  requires Japanese script, rejects punctuation-only or fabricated evidence,
  and checks that aggregate dialogue translation equals the ordered turn
  translations. Legacy packs allow explanatory evidence and remain byte-for-byte
  intact. The check is structural, not a proof of semantic correctness.
- Frozen complete 0.26 exercise and cf-260 examination catalogues validated by
  hashes. Current cf-270 appends exactly 18 rows; 144 canonical anchors,
  36 core concepts, 24 transfer variants, 36 historical revisions unchanged.
- 2,191 beginner / 2,561 expanded active; 34 / 36 historical; 2,101 / 2,453
  current exam rows. Structural audit: 2,615 positive and 5,819 negative
  grading checks, zero errors. 68 Node tests.
- Three minimal context requests extracted from the actual KotobaBridge
  0.6.0 sample tracks (commit 81348d557af1dcf9ad8e6278c5fd029806a2975b).
  Offline fixture contains only versioned concept envelopes and fixture
  identifiers, not cue text/timing, answers or learner history. Exact
  agreement with existing readingBridge planner, no automatic credit
  or new evidence. No Hikari or Nihongo Life changes.

Remaining: genuine device interaction, independent human review of Japanese
and empirical learning outcomes. The engine is not an automatic translator
or arbitrary exercise generator; reading practice remains explicit and
canonical.
