# KanaForge 0.39.1 — longitudinal integrity
Baseline 0.39.0 (85a6be22b44c16ae1532d5dd5be1a01e88193f55).
Reproduced: two contradictory observations of one ordinary item at an identical
timestamp become stale after 30 days; the previous planner suggested due
recovery from this unconfirmed evidence. Track the latest normalized outcome
internally and require a credible clean/incorrect/assisted observation for
recovery. Freshly recorded independent grades may qualify once stale; exposures
and replay cannot repair a conflict. The existing progression planner, profile
and ordinary adaptive behavior remain unchanged.
Window schema enforces a shared bounded prepared set, nonincreasing nested
counts, zero empty history evidence and consistent selected/waiting counts.
Two new regressions including a 90-day simulated chronology; 15 malformed
schema cases. Simulation is not real educational efficacy.
