#!/usr/bin/env bash
# Independent offline interoperability smoke; optional Godot 4 tool, not a game integration.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
node "$root/cli.cjs" export-curriculum 12 expanded > "$tmp/full.json"
node "$root/cli.cjs" export-curriculum 2 beginner > "$tmp/partial.json"
node -e 'const fs=require("node:fs"),a=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));a.lessons[0].concepts[0].anchors[0].id=a.lessons[0].concepts[0].anchors[1].id;process.stdout.write(JSON.stringify(a));' "$tmp/full.json" > "$tmp/duplicate.json"
node -e 'const fs=require("node:fs"),a=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));a.schemaVersion="2.0.0";process.stdout.write(JSON.stringify(a));' "$tmp/full.json" > "$tmp/version.json"
cat > "$tmp/project.godot" <<'GODOT'
config_version=5
[application]
config/name="KanaForge Interop Smoke"
GODOT
cat > "$tmp/test.gd" <<'GDSCRIPT'
extends SceneTree

# A bounded test consumer for the current canonical export; not a production
# validator or save format in Nihongo Life.
func validate(path: String, lesson_count: int) -> bool:
	if not FileAccess.file_exists(path):
		return false
	var data = JSON.parse_string(FileAccess.get_file_as_string(path))
	if not data is Dictionary or data.get("schemaVersion") != "1.0.0" or data.get("curriculum") != "kanaforge-genki-aligned-g1" or data.get("curriculumVersion") != "1.0.0":
		return false
	if data.get("maxLesson") != lesson_count or not data.get("counts") is Dictionary or not data.get("lessons") is Array or data.lessons.size() != lesson_count:
		return false
	var concepts := {}
	var anchors := {}
	for i in range(lesson_count):
		var lesson = data.lessons[i]
		if not lesson is Dictionary or lesson.get("lesson") != i + 1 or not lesson.get("concepts") is Array or lesson.concepts.size() != 3:
			return false
		for c in lesson.concepts:
			if not c is Dictionary or not c.get("id") is String or not c.id.begins_with("g1.l%02d." % (i + 1)) or concepts.has(c.id) or not c.get("anchors") is Array or c.anchors.size() != 4:
				return false
			concepts[c.id] = true
			for j in range(4):
				var a = c.anchors[j]
				if not a is Dictionary or a.get("id") != "@kf:" + c.id + "." + str(j + 1) or anchors.has(a.id) or a.get("skill") != ("recognition" if j < 2 else "production"):
					return false
				anchors[a.id] = true
	return data.counts.get("lessons") == lesson_count and data.counts.get("concepts") == concepts.size() and data.counts.get("anchors") == anchors.size()

func _initialize():
	if not validate("res://full.json", 12) or not validate("res://partial.json", 2):
		printerr("Valid manifest rejected")
		quit(1)
		return
	if validate("res://duplicate.json", 12) or validate("res://version.json", 12) or validate("res://missing.json", 12):
		printerr("Invalid manifest accepted")
		quit(1)
		return
	print("KanaForge Godot export smoke: 2 accepted, 3 rejected")
	quit(0)
GDSCRIPT
"${GODOT:-godot}" --headless --path "$tmp" --script test.gd
