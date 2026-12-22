# KanaForge 0.30.0 — deep scan

Eight original pilot holdouts, kept out of ordinary learning and exams.
Four recognition, four production. Explicit same-skill prerequisites and
novel production answers (みません, のみませんでした, やすんで,
はなしています), plus distinct reading situations. The initial editorial
draft reused two prerequisite verb answers and a recognition verb; replaced
with different lexical/contextual cues before release. This is a conservative
near-transfer pilot, not human or psychometric certification.

## Findings and hotfixes

- A malformed grade with a valid probe identity/time was initially ignored,
  incorrectly making a previously encountered item look fresh. Such records
  now consume novelty and cannot confer credit; malformed mapped practice
  also invalidates the relevant evidence conservatively.
- Closely related routes could cue each other even when the exact route
  gap elapsed. Five explicit families now reset the interval on sibling
  exposure, including another holdout; one candidate per family.
- First independent probe answers require an explicit assistance flag.
  Wrong, assisted, early, skipped, exam and conflicting first encounters
  cannot be rescued by repeat practice. Strict own-data history checks,
  cross-scope sync quarantine and same-time cue exclusion retained.
- Answer-free presentation separate from canonical grading; full specs
  remain public, not a secure test bank.

## Verification

Frozen SHA-256 snapshots of all 0.29 ordinary exercise catalogues, cf-270
exam banks, eight route definitions and empty 0.29 assessment profile.
Active catalogue still 2,191 beginner / 2,561 expanded, 34/36 historical,
2,101/2,453 examination items. Ordinary structural audit: 2,615 positive
and 5,819 negative checks; isolated probes: 8 positive and 16 negative
checks. Zero structural errors. No new ordinary exercise, exam item,
core anchor, transfer variant or scheduler migration.

93 Node tests, including browser VM, first observation and history safety,
isolated holdout grading and old APIs. 12 actual novel profile/plan schema
cases, prior schema smoke, generated content freshness, package and Godot
curriculum export checks. Four real native edge context requests generated
with KotobaBridge 0.7.1 (98684550f468dc6e94f9fac6b77116cf5beb22ca) in Godot
4.8 headless are compatible and give no automatic assessment credit.
CI checks Node 18/22/24 and Python schema smoke on Node 22.

Reproduce with npm run check:content, npm test, npm run audit,
python scripts/check-reinforcement-schema.py,
python scripts/check-context-assessment-schema.py,
python scripts/check-novel-assessment-schema.py,
bash scripts/check-godot-export.sh and npm pack --dry-run.

No Hikari/Nihongo Life changes. Human linguistic review, host integration,
real student trials and independent validation of novelty/learning outcomes
remain pending.
