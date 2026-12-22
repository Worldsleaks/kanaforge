#!/usr/bin/env bash
# Reproduce the tiny native fixture with a locally installed trusted Godot.
set -euo pipefail
bridge="$(cd "${1:?Usage: bash export-native.sh PATH-TO-KOTOBABRIDGE}" && pwd)"
commit=52704f441340204cceac709a89407bc1499c872c
if git -C "$bridge" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  test "$(git -C "$bridge" rev-parse HEAD)" = "$commit"
fi
test "$(node -p "require(process.argv[1]+'/package.json').version" "$bridge")" = 0.9.1
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp "$bridge/godot/kotobabridge_pack.gd" "$tmp/"
node "$bridge/scripts/build-game-pack.cjs" --file "$bridge/examples/game-dialogue.json" > "$tmp/pack.json"
printf 'config_version=5\n[application]\nconfig/name="Offline stack pilot"\n' > "$tmp/project.godot"
cat > "$tmp/pilot.gd" <<'GDSCRIPT'
extends SceneTree
const Adapter=preload("res://kotobabridge_pack.gd")
func _initialize():
    var index=Adapter.open_pack("res://pack.json")
    if index==null:
        quit(1)
        return
    var line=Adapter.get_line(index,"station.question")
    var selections=[]
    for hint in line.hints:
        if hint.surface=="どこ":
            for i in range(hint.candidates.size()):
                if hint.candidates[i].conceptIds==["g1.l02.location"]:
                    selections.append({"matchIndex":hint.index,"candidateIndex":i})
    if selections.size()!=1:
        quit(2)
        return
    var e=Adapter.context_handoff(index,"station.question",selections,{"requestId":"00000000-0000-4000-8000-000000000002","createdAt":1700000000000,"source":"game"})
    if e.is_empty():
        quit(3)
        return
    print("PILOT_HANDOFF:",JSON.stringify(e))
    quit()
GDSCRIPT
godot --headless --path "$tmp" --script res://pilot.gd > "$tmp/out.txt"
node - "$tmp/out.txt" "$commit" <<'JS'
const fs=require('node:fs'),[file,commit]=process.argv.slice(2);
const lines=fs.readFileSync(file,'utf8').split(/\r?\n/).filter(x=>x.startsWith('PILOT_HANDOFF:'));
if(lines.length!==1)throw Error('Missing native fixture');
process.stdout.write(JSON.stringify({bridgeVersion:'0.9.1',sourceCommit:commit,handoff:JSON.parse(lines[0].slice('PILOT_HANDOFF:'.length))},null,2)+'\n');
JS
