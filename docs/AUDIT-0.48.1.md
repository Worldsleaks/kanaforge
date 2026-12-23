# 0.48.1 longitudinal stability audit — 2026-12-23
Reproduce: `npm test`, `npm run check:content`, `npm run audit`,
`python scripts/check-productive-longitudinal-audit-schema.py`,
`node test-productive-longitudinal-parity.cjs <0.48.0>`.
- Fifteen existing probe IDs, four productive routes, three generations; no new
  item, outcome or examination contract. Longitudinal cue maps include exact
  answer overlaps from all relevant generations.
- Check threshold boundaries, immutable first observations, later incorrect and
  assisted responses, same-time conflicts, negative exams, stale independent
  evidence, exhausted contexts and reverse replay. Repeats never renew freshness.
- 240 synthetic histories compared against independently specified expectations;
  240 additional differential histories preserve earlier productive and
  longitudinal results; six invalid audit schema mutations rejected.
- This is not a psychometric estimate, proof of retention or level certification.
  Unobserved exposure and differences in task difficulty remain unknown.
- Pilot 22 uses actual grading from all three generations plus two prerequisite
  exercises; feeds an actual later incorrect repeat and verifies that the earlier
  independent observations are unchanged. KotobaBridge 0.24.1 is pinned; editorial
  hypotheses cannot be implicitly converted into a practice handoff.
