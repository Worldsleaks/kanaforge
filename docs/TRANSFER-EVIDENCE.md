# Delayed context transfer evidence

## Purpose
Retrieval practice and distributed practice motivate the use of a delayed contextual check (see [Dunlosky et al., 2013](https://doi.org/10.1177/1529100612453266)). The 24-hour threshold is a conservative product heuristic, not a validated optimum. The 24 original pairs are designed for beginner-level practice approximately aligned with GENKI I objectives, not official JLPT material.

## Contract
```js
const k = require('@worldsleaks/kanaforge');
const report = k.transfer.profile(history, { stage: 'beginner', lesson: 5, now: Date.now() });
console.log(report.totals, report.skills, report.candidates);
```
Only explicit linked source/variant IDs in the selected lesson and stage contribute; retired sources are replayable but not offered as new candidates. Valid timestamps and stable event IDs are required. Chronological replay deduplicates events. For practice, correct good/easy (or explicit unassisted without a rating) is clean; hard or explicit help is assisted; invalid/unknown ratings are unconfirmed. Incorrect answers remain incorrect. Exam answers and explicit exposure events, including host-recorded skips, are exposure only. The interval is measured from the latest logged exposure to either target. First delayed success requires no earlier recorded variant exposure; later delayed success is a separate observation. An intervening incorrect, assisted or unconfirmed practice observation invalidates current delayed confirmation until a fresh delayed independent variant success. Historical first delayed success is retained. The candidate list never starts practice or awards credit on its own.

Hosts must supply canonical reconciled event history; explicit exposure events use kind: 'exposure', id, x, time. No raw typed responses are read or returned. Host omissions, unlogged reading, answer guessing, selection cues and activity outside the application limit what can be inferred. First recorded attempt does not mean first-ever exposure. Recognition and production are separate; the figures do not represent validated mastery, a pass probability, or official JLPT score. No persistent data migration or scheduler changes.
