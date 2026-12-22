"""Validate actual engine output; no learner history in payloads."""
import json
from pathlib import Path
import subprocess
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
script = r"""
const k=require('./index.cjs'), t=k.reinforcement.catalogue()[0].contexts[0], D=86400000;
const a={id:'a',kind:'answer',x:t,time:0,ok:true,rate:'good'}, b={...a,id:'b',time:7*D};
const profiles=[[],[a,b],[a,b,{...b,ok:false,rate:'again'}],[a,b,{...b,id:'failed-exam',time:8*D,exam:true,ok:false,rate:'again'}]];
const opts={now:40*D}, reviews={[t]:{due:7*D}};
console.log(JSON.stringify({profile:profiles.map(h=>k.contextAssessment.profile(h,opts)),plan:profiles.map(h=>k.contextAssessment.plan(h,{...opts,reviews}))}));
"""
rows = json.loads(subprocess.check_output(["node", "-e", script], cwd=ROOT))
for kind, scenarios in rows.items():
    schema = json.loads((ROOT / f"schemas/context-assessment-{kind}-v1.schema.json").read_text())
    Draft202012Validator.check_schema(schema)
    validator = Draft202012Validator(schema)
    for i, row in enumerate(scenarios):
        validator.validate(row)
        assert not validator.is_valid({**row, "history": []})
        print(f"context-assessment {kind} scenario {i+1}: valid")
