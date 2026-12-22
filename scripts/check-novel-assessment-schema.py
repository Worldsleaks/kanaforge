"""Validate actual held-out assessment profile/plan outputs."""
import json
from pathlib import Path
import subprocess
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
script = r"""
const k=require('./index.cjs'), r=k.novelAssessment.catalogue()[0], D=86400000;
const e=(x,id,time,ok=true,extra={})=>({id,x,time,kind:'answer',ok,rate:ok?'good':'again',assisted:false,...extra});
const h=[e(r.foundation,'f',0),e(r.context,'c',0)], a=e(r.id,'a',7*D);
const scenarios=[[],h,[...h,a],[...h,{...a,ok:false,rate:'again'}],[...h,{...a,assisted:true}],[...h,a,{...a,ok:false,rate:'again'}]];
const opts={now:40*D};
console.log(JSON.stringify({profile:scenarios.map(x=>k.novelAssessment.profile(x,opts)),plan:scenarios.map(x=>k.novelAssessment.plan(x,opts))}));
"""
rows = json.loads(subprocess.check_output(["node", "-e", script], cwd=ROOT))
for kind, scenarios in rows.items():
    schema = json.loads((ROOT / f"schemas/novel-assessment-{kind}-v1.schema.json").read_text())
    Draft202012Validator.check_schema(schema)
    validator = Draft202012Validator(schema)
    for i, row in enumerate(scenarios):
        validator.validate(row)
        assert not validator.is_valid({**row, "history": []})
        print(f"novel-assessment {kind} scenario {i+1}: valid")
