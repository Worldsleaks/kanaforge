# Reading bridge 0.22.1

`KanaForge.readingBridge.profile(history, {concepts, stage='beginner', lesson=12, now=Date.now()})`
returns schema 1.0.0 with ordered concept aggregates. IDs must be dense, unique,
existing curriculum IDs. Concepts after the requested lesson are explicitly
out-of-scope; in-scope concepts expose the number of canonical anchors
available, practiced, latest clean/weak/unconfirmed and clean/available
recognition and production anchors, plus currently confirmed seven-day
delayed recall. No anchor IDs, answer content or event IDs are emitted.

The existing assessment profile remains authoritative. Opening a reader,
selecting a lexical candidate, or opening a guide never awards practice,
mastery or delayed evidence. This API does not write or schedule anything.
