"""Validate engine-produced complete and scoped competence views."""
import json
import subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
s=json.loads((root/'schemas/competency-profile-v1.schema.json').read_text())
Draft202012Validator.check_schema(s)
v=Draft202012Validator(s)
script=r"""
const k=require('./index.cjs'),D=86400000,r=k.novelAssessment.catalogue()[0],e=(x,id,t,extra={})=>({id,x,time:t,kind:'answer',ok:true,rate:'good',assisted:false,...extra});
const clean=[e(r.foundation,'f',0),e(r.context,'c',D),e(r.id,'p',8*D)];
console.log(JSON.stringify([k.competency.profile([],{now:0,lesson:1}),k.competency.profile([],{now:0,stage:'expanded'}),k.competency.profile(clean,{now:40*D}),k.competency.profile([...clean,e(r.foundation,'bad',9*D,{rate:'bad'})],{now:40*D})]));
"""
for row in json.loads(subprocess.check_output(['node','-e',script],cwd=root)):
 v.validate(row)
 assert not v.is_valid({**row,'score':100})
 assert not v.is_valid({**row,'history':[]})
print('competency-profile: 4 actual payloads passed')
