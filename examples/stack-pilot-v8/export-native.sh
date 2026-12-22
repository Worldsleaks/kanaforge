#!/usr/bin/env bash
# Produce evidence from the actual pinned Godot adapter; no game project.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bridge="$(cd "${1:?Usage: export-native.sh PATH-TO-KOTOBA-BRIDGE-0.12.1}" && pwd)"
commit=b63cd026e3c713713416fd8dfdfff53337babad0
if git -C "$bridge" rev-parse --is-inside-work-tree >/dev/null 2>&1 && test "$(git -C "$bridge" rev-parse --show-toplevel)" = "$bridge"; then
  test "$(git -C "$bridge" rev-parse HEAD)" = "$commit"
fi
test "$(node -p "require(process.argv[1]+'/package.json').version" "$bridge")" = 0.12.1
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp "$bridge/godot/kotobabridge_pack.gd" "$tmp/"
cp "$here/../stack-pilot-v2/scenarios.json" "$tmp/"
node - "$here/../stack-pilot-v2/scenarios.json" "$tmp/source.json" <<'JS'
const fs=require('node:fs'),[input,out]=process.argv.slice(2);
const scenarios=JSON.parse(fs.readFileSync(input));
fs.writeFileSync(out,JSON.stringify({schemaVersion:'1.0.0',packId:'stack-pilot-v8',lines:scenarios.map(({id,text})=>({id,text}))}));
JS
node "$bridge/scripts/build-game-pack.cjs" --file "$tmp/source.json" > "$tmp/pack.json"
printf 'config_version=5\n[application]\nconfig/name="Offline stack pilot VIII"\n' > "$tmp/project.godot"
cat > "$tmp/pilot.gd" <<'GDSCRIPT'
extends SceneTree
const Adapter=preload("res://kotobabridge_pack.gd")
func _initialize():
    var index=Adapter.open_pack("res://pack.json")
    if index==null:
        quit(1)
        return
    var rows=JSON.parse_string(FileAccess.get_file_as_string("res://scenarios.json"))
    var requests=[]
    for n in range(rows.size()):
        var row=rows[n]
        var line=Adapter.get_line(index,row.id)
        var selections=[]
        if row.surface!=null:
            for hint in line.hints:
                if hint.surface==row.surface:
                    for i in range(hint.candidates.size()):
                        if hint.candidates[i].conceptIds==row.concepts:
                            selections.append({"matchIndex":hint.index,"candidateIndex":i})
            if selections.size()!=1:
                printerr("Missing unique reviewed selection: ",row.id)
                quit(2)
                return
        var e=Adapter.context_handoff(index,row.id,selections,{"requestId":"00000000-0000-4000-8000-%012x"%(n+100),"createdAt":0,"source":"game"})
        if e.is_empty():
            quit(3)
            return
        requests.append({"id":row.id,"handoff":e})
    print("PILOT_HANDOFF:",JSON.stringify(requests))
    quit()
GDSCRIPT
"${GODOT:-godot}" --headless --path "$tmp" --script res://pilot.gd > "$tmp/out.txt"
node - "$tmp/out.txt" "$commit" <<'JS'
const fs=require('node:fs'),[file,commit]=process.argv.slice(2);
const lines=fs.readFileSync(file,'utf8').split(/\r?\n/).filter(x=>x.startsWith('PILOT_HANDOFF:'));
if(lines.length!==1)throw Error('Missing native fixture');
process.stdout.write(JSON.stringify({bridgeVersion:'0.12.1',sourceCommit:commit,requests:JSON.parse(lines[0].slice('PILOT_HANDOFF:'.length))},null,2)+'\n');
JS
