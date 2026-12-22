# KanaForge 0.26.0 — contextual vocabulary and grammatical precision

2026-12-22. Targeted review of beginner Japanese, response alternatives,
lexical context, all supported conjugation patterns, transfer integrity and
historic compatibility. No official JLPT certification, teacher endorsement
or claim that every possible natural response has been evaluated.

## Editorial ledger (13 append-only substitutions)

| Previous exercise suffix (p100 unless noted) | New p260 revision | Pedagogical purpose |
| --- | --- | --- |
| word.return.meaning | return-context | Context selects return-home sense of かえる, not change; different conjugations. |
| word.listen.meaning | listen-ask-context | Separate listening to music and asking a person through object/recipient context. |
| word.take-photo.meaning | photo-context | 写真 + とる selects photography, not other homophones. |
| word.wear-upper.meaning | wear-context | Clothing and context distinguish きる (wear) from cut and はく (lower garments/footwear). |
| word.lend.meaning | lend-direction | Identify lender and recipient. |
| word.borrow.meaning | borrow-direction | Identify borrower and source; distinguish from lend. |
| word.know.meaning | know-state | しっています means already knowing someone; distinguish acquisition from resulting state. |
| word.know.recall | know-lemma | Explicit dictionary form しる; distinguish state しっている and normal negative しりません. |
| p140.grammar.nominalized-activity.p1 | nominalizer-running | Accept の and こと where both nominalizations are valid. |
| p140.grammar.nominalized-activity.p2 | nominalizer-cooking | Accept のが and ことが; do not describe both elements as particles. |
| grammar.n-desu-question.p | explanatory-variants | Accept なんです and なのです in an explanatory question, with contextual cue. |
| grammar.occupation-question.p | occupation-reading | Explain なん before ですか versus なに in a particle construction. |
| grammar.te-prohibition.p | prohibition-target | Explicitly request てはいけません; acknowledge てはだめです without treating it as ungrammatical. |

Sources (reference only; all learner-facing examples, prompts, options and
Spanish explanations are original):

- [Irodori Elementary 1 L2](https://www.irodori.jpf.go.jp/assets/data/elementary01/pdf/Y_all.pdf#page=62): photography/listening vocabulary and hobbies.
- [Irodori Elementary 2 L2](https://www.irodori.jpf.go.jp/assets/data/elementary02/pdf/Z_L02.pdf#page=2): wearing garments and footwear.
- [Irodori Starter L10](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_L10_au.pdf#page=21) and [wordlist](https://www.irodori.jpf.go.jp/assets/data/wordlist_X.pdf#page=34): lending versus borrowing.
- [Marugoto Spanish vocabulary](https://marugoto.jpf.go.jp/assets/docs/download/starter_a/MarugotoStarterActivitiesVocabularyIndex2_ES.pdf#page=5): returning home.
- [TUFS Vています (state)](https://www.coelang.tufs.ac.jp/mt/ja/gmod/courses/c01/lesson12/step3/explanation/045.html): state of knowing and ordinary negative.
- [TUFS nominalization](https://www.coelang.tufs.ac.jp/mt/ja/gmod/contents/explanation/080.html): の/こと with emotion and evaluation predicates.
- [NINJAL explanatory のだ](https://kotoba.ninjal.ac.jp/qa/yokuaru/qa-74/) and [dictionary entry なのです](https://kotobank.jp/word/%E3%81%AA%E3%81%AE%E3%81%A7%E3%81%99-589363): explanatory usage and spoken contraction.
- [Irodori Starter L11](https://www.irodori.jpf.go.jp/assets/data/starter/pdf/X_L11_au.pdf#page=19): 何 readings.
- [TUFS permission grammar](https://www.coelang.tufs.ac.jp/mt/ja/gmod/contents/explanation/058.html): permission/prohibition contrasts.
- [Irodori Elementary 1 L1](https://www.irodori.jpf.go.jp/assets/data/elementary01/pdf/Y_L01.pdf#page=18): explicit verb classes and te form.

## Conjugation coverage

The prior golden test described 24 verbs, but only 15 explicit paradigms had
expected strings. Add the remaining 9 × 8 independently specified vectors,
require exactly the full set of 24 verb IDs, and check all 192 forms. Existing
conjugation catalogue, labels and answer keys are unchanged. Nonpast is not
restricted to present time; future interpretation depends on context.

Additionally verify 23 shared authored lemmas × eight forms against real
KotobaBridge 0.5.2 analysis and freeze the resulting reading contract at its
release commit. KanaForge's もつ is absent from the KotobaBridge authored
reference lexicon and excluded explicitly; no lexical equivalence is
inferred by matching kana alone (e.g. かえる return vs change).

## Deep scan and regression gates

- 64 automated Node tests, deterministic content build and offline structural
  audit.
- 2,173 beginner / 2,543 expanded active items, unchanged; 34 / 36 retired
  historical rows, respectively. Current exam pools 2,083 / 2,435.
- 2,597 accepted-answer checks, 5,773 negative checks, zero structural errors.
- Exactly 13 earlier prompts retired and 13 replacements appended; every
  earlier exercise row and bank hash is preserved, including cf-250 for both
  stages; prior exams remain replayable with old scoring.
- Hotfix: the content compiler previously permitted a revision of a contextual
  variant or its linked canonical source even though transfer evidence requires
  both to remain defined and active. Disallow both operations until a defined
  migration exists and flag retired relationships in the structural audit.
- 12 lesson groups, 36 concepts, 144 anchors, unchanged mapping v1 and
  unchanged opt-in scheduling/grade behavior. No consuming app changes.

Remaining: broader editorial review, real learner outcomes and independent
Japanese teacher/native-speaker validation. Vocabulary record definitions
remain historically stable; these are targeted improvements to practice
questions and feedback, not a fully revised dictionary.
