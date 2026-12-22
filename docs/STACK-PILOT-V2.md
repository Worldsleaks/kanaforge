# Stack integration pilot II — isolated acceptance circuit

KotobaBridge 0.9.2 exact commit
`3c4e7e073787928355e863358d1d13a4db7f03e6`, KanaForge 0.33.0.
No modifications to Hikari, Nihongo Life, Supabase or Vercel.

## Reproduce

From the KanaForge root with exact trusted KotobaBridge checkout and Node:

```sh
node examples/stack-pilot-v2/run.cjs ../KotobaBridge
GODOT=/path/to/godot bash examples/stack-pilot-v2/export-native.sh ../KotobaBridge > /tmp/stack-pilot-v2.json
diff -u examples/stack-pilot-v2/native-handoffs.json /tmp/stack-pilot-v2.json
```

The Node 22 CI checkout verifies the exact pin. Native fixtures were generated
and reproduced byte-for-byte locally with Godot 4.8 headless. Both old and new
pinned pilots remain in CI. The exporter only creates a throwaway mini-project;
it does not access the actual game. The ten original scenarios cover station,
home, library, school, shop, classroom and garden, plus an ambiguous noun,
a formula without a mapping, and quoted content. No selection is automatically
made from an ambiguous or quoted clause. The explicit reviewed selections are
matched by exact surface and concept IDs in both adapters. Three empty requests
produce no proposal. Reservations suppress the selected targets; no proposal
is a grade. Synthetic answers go through the existing canonical grading API.

## Single-writer fixture

The local snapshot is only inside a fresh temporary directory. It enforces
a 1 MiB fixture cap, strict UTF-8 and exact compact canonical ledger bytes
(using the existing reconciliation API); it rejects duplicate decoded keys,
duplicate identities, truncated or malformed bytes and history from a future
clock. This is intentionally not an arbitrary external JSON import API.
A separate process is terminated at each of three boundaries: before
writing, after file sync before same-directory rename, and after replacement
and directory sync before acknowledgement. The parent verifies committed
bytes and only discards a known uncommitted synthetic staging file after
validating the primary. A missing or corrupt primary is never initialized
automatically. Replay after lost acknowledgement adds no event, and a
conflicting batch cannot partially write a valid companion event.

Expected synthetic output: 20 validated envelopes, ten matched reader/native
context and proposal pairs, seven linked scenarios and three empty, eight
committed observations after one seven-day production recall, seven ignored
replays, three process interruptions, corruption/missing-state rejection,
no raw response persisted. The earlier pilot separately checks held-out
transfer and assisted/exam/skip behavior. These are engineering acceptance
tests, not real learner efficacy or an official JLPT assessment.

## Boundaries

Linux/CI single-process-at-a-time fixture with separate worker processes,
not a concurrent writer, authenticated store, real-world crash/power-loss
guarantee, safe external import, arbitrary filesystem recovery or production
database. No network or personal data. A host must still implement genuine
transactionality, consent, access control, and independent validation before
production integration. No runtime engine API, curriculum or storage contract
changed.
