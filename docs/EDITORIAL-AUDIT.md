# Editorial audit and review policy

## Running the scan

```sh
npm run check:content
npm run audit
npm test
```

The audit is dependency-free, generates deterministic JSON from the bundled public content, never reads learner history, and exits nonzero for invalid structure. The report separates initial/expanded stages, active/historical targets and exam availability. All explicit accepted answers are graded twice (unassisted and assisted); distractors and invalid responses must fail. Learner-facing beginner script checks exclude retired content because it remains replayable; the active bank is checked in full. Prompt collisions are allowed only for distinct audio or recognition/production of a common concept.

## Methodological boundaries

The official JLPT overview ([level summary](https://www.jlpt.jp/sp/e/about/levelsummary.html), [N5 item purposes](https://jlpt.jp/e/guideline/pdf/n5_e_revised.pdf)) distinguishes language knowledge, reading and listening. KanaForge also exercises written production and phonetics as supporting learning activities; neither is an official speaking/writing score. Its adaptive diagnostic and progress indicators are not official JLPT scores or a guarantee of success. Keep recall, assisted success and delayed practice separate. Distributed practice and self-testing inform the design ([Dunlosky et al., 2013](https://doi.org/10.1177/1529100612453266); article DOI 10.1177/1529100612453266). The app's particular intervals and thresholds are pragmatic and not independently validated.

The structural audit does not establish semantic uniqueness, naturalness, prosody, official syllabus completeness or native review. For new releases: independently review the prompt, constrained answer and distractors; check script stage, context/speaker and Spanish translation; use append-only revisions where a published scoring target changes; pin every historic exam and rerun browser upgrade tests. Native review remains an explicit open gate before public claims of pedagogical certification.
