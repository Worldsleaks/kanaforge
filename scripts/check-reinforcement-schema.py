"""Development-only JSON Schema smoke against actual offline engine output."""
import json
from pathlib import Path
import subprocess
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
schema = json.loads((ROOT / "schemas/reinforcement-plan-v1.schema.json").read_text())
Draft202012Validator.check_schema(schema)
v = Draft202012Validator(schema)
script = r"""
const k=require('./index.cjs'), r=k.reinforcement.catalogue(), now=1000;
const e=(id,x,ok)=>({id,kind:'answer',x,time:999,ok,rate:ok?'good':'again'});
const one=r[0].foundations[0],target=r[0].contexts[0];
const h=r.map((x,i)=>e('e'+i,x.foundations[0],false));
console.log(JSON.stringify([
 k.reinforcement.plan([],{now}),
 k.reinforcement.plan(h,{now,limit:8,newLimit:8}),
 k.reinforcement.plan([e('a',one,false)],{now,reviews:{[target]:{due:now}},newLimit:0}),
 k.reinforcement.plan([e('same',one,false),e('same',one,true)],{now})
]));
"""
rows = json.loads(subprocess.check_output(["node", "-e", script], cwd=ROOT))
for i, row in enumerate(rows):
    v.validate(row)
    assert not v.is_valid({**row, "history": []})
    print(f"reinforcement scenario {i+1}: valid")
