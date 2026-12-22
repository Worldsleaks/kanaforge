# Stack integration pilot — isolated and synthetic

Engine versions: KotobaBridge 0.9.1 (commit
`52704f441340204cceac709a89407bc1499c872c`) and KanaForge 0.32.1.
No changes to Hikari, Nihongo Life, Supabase or Vercel. No accounts,
network transport, real learner data or actual persisted study activity.

## Run locally

Check out the exact KotobaBridge commit in a separate directory, then from
this KanaForge checkout:

```bash
node examples/stack-pilot/run.cjs ../KotobaBridge
```

The CI matrix repeats the pilot under Node 22 with an exact public
KotobaBridge checkout and verifies its commit. The native fixture is
generated from the actual Godot adapter (local Godot 4.8 headless), not
invented JSON. With trusted Godot installed, reproduce it:

```bash
bash examples/stack-pilot/export-native.sh ../KotobaBridge > /tmp/native-handoff.json
diff -u examples/stack-pilot/native-handoff.json /tmp/native-handoff.json
```

The test uses the independently authored station dialogue. Select the
exact どこ candidate in the reader, and compare the indexed Godot handoff
for the same concept. The request IDs and producer categories remain
different, while the proposals are identical. Handoff, an empty selection,
and viewing a proposal yield no learning credit. A reservation suppresses
the corresponding proposal. Unknown concept/private-field payloads reject.

Next, explicitly grade reviewed synthetic responses using the canonical
exercise and held-out grading APIs. Persist the original outcome ledger
in a fresh local temporary directory, reload it between deliveries and
derive full history from that committed snapshot. Replays produce no new
events/writes; a conflicting batch containing an otherwise valid new
observation leaves the snapshot unchanged. It then verifies correct assisted
practice is not independent, production recall after exactly seven days,
a later eligible held-out recognition result, an incorrect response, and
an ungraded skip. Exam semantics are covered by separate regression tests.

Expected report: 2 matching proposals, 9 accepted outcomes, 3 ignored
replays, conflicting batch rejected, 1 independent production recall
confirmation at seven days, 1 qualified held-out transfer observation at
seven days, no raw responses persisted. These are deterministic **synthetic**
test results, not estimates of learner effectiveness. The fixture writes
8 snapshots including initialization and removes the entire temp directory
in a finally block.

## Remaining gates

The fixture uses same-directory atomic rename in a single process, not
durable crash recovery, authenticated or concurrent production writes.
Actual learner consent, host-specific presentation, long-term efficacy,
cross-device synchronization and rollback tests require separate work.
The pilot never publishes grades or modifies the Hikari/Nihongo Life apps.
