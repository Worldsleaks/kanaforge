# KanaForge 0.37.1 — quota and host boundary audit

Baseline 0.37.0 (3b66411ed0065e49bc25414817fe5b95917aaf9f).

- 154 Node tests, including independently constructed equal-assessment tie counterexample: 0.37.0 unnecessarily left the due practice slot empty; 0.37.1 retains equally balanced assessment and fills that slot. Reversed event order, Map/plain-object schedule parity, external reservations and not-yet-due exclusions verified.
- 288 deterministic mixed histories compared with 0.37.0: identical assessment count and both balance metrics; no reduction in practice count (one improved mixed history); exact profile and standalone adaptive plan parity. No new grades, exercise items, IDs or curriculum.
- Existing content build, structural audit, all ten local schema validations, three schema regeneration checks and package dry-run passed. All ordinary/probe grade and wire contracts are unchanged.
- Ten offline pilots passed locally. Pilot X pins KotobaBridge 0.13.0/0.13.1 and checks closed reader callbacks, minimal v1 wire parity, explicit pin refusal, five actual synthetic grader outcomes, coordinated quotas, reservations and idempotent replay. CI repeats with exact commits.
- No changes to Nihongo Life, Nihongo Studio or Hikari Academy. Host app acceptance, independent linguistic/educational review and real learner efficacy remain outstanding; no production storage, deployment or new credit.
