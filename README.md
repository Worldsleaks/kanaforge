# KanaForge · かな

A small, dependency-free Japanese kana learning engine for Node.js and classic browser scripts. Built for educational apps, local-first study and reproducible practice sessions.

## Release 0.4.1 (0.4.0 + phonetics hotfix)

`learning.review(previous, observation)` schedules a review and preserves the Hikari v2/v3 scheduling policy; `learning.scheduleCompatible` is the backwards-compatibility entry point. `learning.replay(specs, history, {now})` replays deduplicated ordered answer observations. `learning.summarize` separates production and recognition, and reports unassisted recall observations at ≥24 h, ≥7 d, ≥30 d with denominators (null when no evidence). Intervals refer to time since the preceding attempt on that item, not an experiment or JLPT score. `learning.plan` prioritizes due and weak items, then introduces a bounded number of new ones, and excludes ordinary early reviews unless explicitly requested. All computation is local and pure, with no learner storage or network.

## Release 0.3.0

`exercises.define(spec)` validates an immutable host-neutral exercise; `exercises.grade(spec, response, {assisted})` scores explicit alternatives, choice IDs or token permutations and returns feedback plus recognition/production skill. The host supplies audio for dictation. `exercises.starter(stage)` returns 24 original Spanish questions across nine exercise types (20 beginner, 4 expanded). `exercises.kana(glyph, {direction})` creates a stable exercise from a kana. When writing from ambiguous rōmaji, all matching spellings are accepted. It is not a general semantic translation or speech evaluator.

## Release 0.2.0

`phonetics.analyze(text, {particleIndices})` splits common modern kana into moras and reports orthographic rōmaji, explicit particle readings, candidate long-vowel sequences and unsupported glyphs. `phonetics.extendedCatalogue()` lists 30 common loanword kana entries separately from the original 208. This is a conservative writing aid: it is not IPA, accent, speech scoring, a dictionary for kanji or a guarantee of vowel pronunciation.

```sh
node cli.cjs analyze がっこう
```

## Release 0.1.0

- 208 modern kana entries: 104 hiragana + 104 katakana (46 basic, 33 yōon combinations, 25 voiced and semi-voiced entries per script).
- Stable glyph keys, script/group metadata and common rōmaji alternatives.
- Unicode normalization (including half-width katakana and decomposed dakuten).
- Separate reading and dictation scoring. Dictation tolerates standard-Japanese homophones; reading maintains the distinction between ambiguous alternate spellings.
- Deterministic, bounded practice planning using existing learner review metadata: overdue, reinforcement, new, then optional reviewed cards. At most five unfamiliar items by default.
- No network, accounts, telemetry, database, dependencies or modification of caller-owned review data.

The catalogue focuses on common modern kana, not every possible loanword combination, archaic sign, mora or pronunciation rule. It is not a JLPT proficiency certification and does not evaluate handwriting, pitch accent or speech.

## Quick start

```sh
node --test test.cjs
node cli.cjs list hiragana
node cli.cjs check ぎょ gyo
node cli.cjs check ぢ じ dictation
node cli.cjs plan katakana 10
```

```js
const kana = require('./index.cjs');
const cards = kana.catalogue('hiragana');
const correct = kana.checkAnswer('ぬ', 'nu');
const questions = kana.plan({
  now: 1000, limit: 10, newLimit: 5,
  reviews: { 'ぬ': { level: 0, due: 500, needsWork: true } }
});
```

`catalogue(script)` returns immutable entries; `cards(script)` returns `[glyph, reading]` pairs. `lookup(glyph)` returns an entry or `null`. Scripts are `hiragana`, `katakana`, or `both`. `checkAnswer` accepts `reading` (default) or `dictation`. The latter accepts rōmaji and either kana script, which expresses recognition of sounds rather than spelling accuracy. Use the reading mode for written kana identification. `plan` accepts an optional eligible-glyph iterable and either a map or plain object of review records (`level`, `due` in Unix milliseconds, `needsWork`). `now` should be passed explicitly for replayable results. The returned `reason` is `due`, `reinforce`, `new`, or `review`. Without existing reviews, only `newLimit` new entries are returned. This engine does not assign future due dates: the host remains responsible for scheduling and storing answers.

## Browser integration

Serve `index.cjs` as a JavaScript resource with a JS MIME type, or include it directly in an offline bundle. It exposes the `KanaForge` binding in a classic script. No external CDN is needed.

## Hikari Academy integration

KanaForge is designed as the shared kana layer for Hikari Academy. Hikari retains its existing learner records, answer event schema, spaced-repetition rules, audio, Genki-aligned course and Supabase/local sync. The app vendors a pinned copy of this engine to guarantee offline availability. No personal learner data is included in this repository.

Run `node --test test.cjs` before vendoring a release. Check that glyph keys and order remain stable when updating Hikari.

## Learning references

See [learning references and content policy](docs/LEARNING-REFERENCES.md). The engine is independent and uses original implementation and general Japanese language facts, not textbook quiz banks.

## License

MIT. The kana inventory and readings are general language facts; code is provided as-is. See LICENSE.
