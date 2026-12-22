# KanaForge 0.25.0 — linguistic editorial deep scan

2026-12-22. Targeted review of beginner Japanese grammar, Spanish cues,
accepted alternative answers, and compatibility. The goal is less ambiguous
assessment rather than a larger catalogue. No native-speaker certification is
implied; the structural audit is not a semantic certification.

## Revision ledger

All revisions are in p250 and replace the cited p100 grammar exercise ID
suffix. Instructional form constraints are explicitly stated; a rejected
answer outside the requested construction is not necessarily bad Japanese.

| Previous suffix | Revised suffix | Reason / accepted target |
| --- | --- | --- |
| this-place.p | location-register | Accept どこ and polite どちら for location. |
| which-noun.p | which-bag | Select one among known bags: どの, not type-question どんな. |
| which-noun.r | which-book | Distinguish selecting a known book (どのほん) from asking its type. |
| there-are.p | exist-new-information | New neutral existential information: が; no contrast or addition. |
| negative-existence.p | exist-negative-register | Specify polite ます family: いません, not plain いない. |
| skill-ga.p | skill-neutral | Neutral skill marker が; context excludes contrast and addition. |
| te-may.p | permission-variants | Accept both もいいですか and conversational いいですか. |
| already.p | not-yet-reading | Explicitly specify polite negative ている aspect and the book; よんでいません. |
| become-i.r | weather-change | Ambient cold, not cold to the touch; a change in weather. |
| excess-adjective.r | price-excess | Context establishes price rather than height. |

Sources (consulted for grammatical distinctions; examples and Spanish
explanations are original):

- [Irodori Starter L8](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_L08.pdf#page=22) — neutral existential construction, animate / inanimate.
- [Irodori Starter L17 vocabulary](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_L17.pdf#page=22) — polite location interrogative.
- [Irodori Starter L11](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_L11_au.pdf#page=19) and [Marugoto vocabulary index](https://marugoto.jpf.go.jp/assets/docs/download/starter_c/MarugotoStarterCompetencesVocabularyIndex_EN.pdf) — interrogatives and question targets.
- [Irodori Elementary 2 L8](https://www.irodori.jpf.go.jp/assets/data/elementary02/pdf/Z_L08.pdf#page=19) — not-yet completed action.
- [TUFS Japanese grammar: permission](https://www.coelang.tufs.ac.jp/mt/ja/gmod/contents/explanation/058.html) and [The Japan Forum, permission](https://www.tjf.or.jp/wp/wp-content/uploads/2025/09/4bb78b94f788bb90371df4ef0f9d49d9.pdf#page=2) — permission forms and register.
- [TUFS adjective forms](https://www.coelang.tufs.ac.jp/mt/ja/gmod/courses/c02/lesson22/step1/explanation/040.html) and [Irodori grammar notes](https://www.irodori.jpf.go.jp/assets/data/Grammar_all.pdf) — adjective form and changes.

## Technical and compatibility checks

- 60 Node tests, deterministic content build and offline structural audit.
- 2,173 beginner / 2,543 expanded active items; 21 / 23 historical items,
  respectively; current exam pools 2,083 / 2,435. Exactly ten substitutions.
- 2,581 accepted-answer checks, 5,739 negative checks, zero structural errors.
- Previous catalogue rows and their hashes remain unchanged; all historical
  exam bank hashes and original scoring remain pinned. Current default bank
  changes to cf-250; stored old bank IDs still replay.
- Curriculum: 12 lessons, 36 concepts, 144 anchors; mapping v1 remains pinned.
  Six actual KotobaBridge 0.5.1 requests validated and planned through the
  existing reader planner in both repositories. No learner credit or scheduler
  behavior changed by this revision.
- Existing historical hash tests were scoped to their original release sets,
  not rebaselined. Tests explicitly verify only ten old items were retired and
  ten replacements added. Retired IDs remain addressable, excluded from new
  practice, and preserve past scores; no evidence transfers automatically.

Remaining scope: independent Japanese teacher/native speaker review, broader
editorial review of the remaining exercises, and real learner testing. No claim
of official GENKI affiliation, JLPT certification, or universal grading of
every possible grammatical response.
