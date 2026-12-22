# Consumer compatibility and ledger cumulative evidence v1

## Boundary before an explicit handoff

KotobaBridge 0.13.0 exports a consumer manifest from the pinned build. Use `stackIntegration.checkBridgeManifest(manifest, {engineVersion:'0.13.0', transport:'reader'})` (or 'game'). The expected engine version is a host-supplied exact release pin, not a range; externally verify its commit/package integrity. The checker validates the manifest's data-only shape, curriculum and concept set, context-request and practice-handoff versions, handoff budget and the selected transport. Valid-but-incompatible inputs return `compatible:false` with reasons; malformed/unsupported manifest shape throws. Never treat a manifest as an authorized message, artifact attestation, payload validation or proof a real app works. If incompatible, skip the practice offer; independently keep the reader/game usable.

The optional grammar/dialogue contract versions are descriptive, not requirements for reader/game practice transfer. Hosts relying on them must separately check the relevant version and run consumer tests. After compatibility, still validate every actual context handoff and require an explicit learner action; no automatic outcome or credit.

## Cumulative report

`cumulativeEvidence.profile(ledger,{stage:'beginner',lesson:12,now})` reconstructs the complete committed v1 ledger using existing strict outcome validation. It does not accept a replay delta or ambiguous legacy history in place of a canonical ledger. It returns 72 concept-skill rows (or a scoped subset), asOf, global ledger event count and nested view data:

| Dimension | Total target denominator | Interpretation |
| --- | ---: | --- |
| Adaptive | 162 | Recent 30-day item outcomes, not diagnosis |
| Foundation | 144 | Distinct canonical anchors and delayed recall |
| Context | 12 | Curated route target retention |
| Holdout | 8 | First qualified p300 outcomes |
| Scenario | 6 | First qualified p340 everyday scenarios |

Recognition/production are separate. Adaptive targets overlap anchor/context targets; never add denominators across views. The 1-, 7- and 30-day horizons are nested, not three different results. Zero available means not assessed, not failed. First eligible probes do not count as actual attempts, and assessment failure/assistance/exposure never creates clean credit. A clean repeat of a known anchor is not equivalent to transfer on a new probe.

The **new** ledger report is deliberately more conservative than standalone historical views. Distinct event identities at the same target/time cannot establish clean independent evidence; exact ledger replay coalesces, conflicting identity rejects. All known same-concept ordinary targets (including curated diagnostic mappings), route cues and both held-out generations reset relevant intervals. A cue outside the scored subset is not counted as a scored target. Legitimate first held-out evidence requires separate same-skill prerequisites and the full interval since the last recorded cue. Unlogged study and external exposure remain unknown; these measures are not proficiency or JLPT scores.

The report schema is reproducibly generated from the existing static membership and checks ordered concept/skill rows, scope and bounded dimension denominators. Runtime remains authoritative for chronology, aggregate relationships, trusted grading and evidence. Host storage, authentication, consent, real learner validation and curriculum expansion remain outside this release.

0.36.1: distinct grade-free exposure/skip events at the same item and time reset chronological eligibility without removing a previous clean or weak assessed grade. Multiple scored events or grade/exposure collisions at that time are still ambiguous. First-probe exposure still consumes novelty. This correction is scoped to the canonical-ledger cumulative view; historical standalone reports are unchanged.

0.37.0: the [coordinated session planner](CUMULATIVE-SESSION-PLAN.md) consumes the same canonical ledger and strict eligible first-probe semantics. No changes to the report or existing standalone graders.
