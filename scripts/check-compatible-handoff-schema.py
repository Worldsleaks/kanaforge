"""Validate all five compatible handoff decisions and reject impossible combinations."""
import json,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
def load(name):return json.loads((root/'schemas'/name).read_text())
s=load('compatible-handoff-plan-v1.schema.json')
for key,name in [('compatibility','bridge-compatibility-v1.schema.json'),('proposal','practice-proposal-v1.schema.json')]:
    source=load(name);source.pop('$schema');assert s['$defs'][key]==source
Draft202012Validator.check_schema(s)
v=Draft202012Validator(s)
script="""const k=require('./index.cjs'),S=k.stackIntegration,c=S.contractInfo(),m={schemaVersion:'1.0.0',kind:'bridge-consumer-manifest',engine:'kotobabridge',engineVersion:'0.12.1',curriculumVersion:'1.0.0',mapping:c.mapping,contracts:{course:'1.0.0',contextRequest:'1.0.0',practiceHandoff:'1.0.0',reader:'1.0.0',gamePack:'1.0.0',grammarV1:'1.0.0',grammarV2:'2.0.0',dialogue:'1.0.0'},limits:{handoffBytes:4096}},h={schemaVersion:'1.0.0',kind:'practice-context',requestId:'00000000-0000-4000-8000-000000000001',createdAt:0,source:'game',curriculum:c.curriculum,curriculumVersion:c.curriculumVersion,context:{schemaVersion:'1.0.0',mappingVersion:'1.0.0',selectionCount:1,conceptIds:['g1.l02.location'],limitations:['Explicit candidate associations only, not a diagnosis of a difficulty.','No text, candidate identity, spans, learner history or practice credit is included.']}},o={engineVersion:'0.12.1',transport:'game',practice:{lesson:2,now:0}};console.log(JSON.stringify([[h,m],[h,null],[h,{...m,engineVersion:'0.12.0'}],[null,m],[{...h,source:'reader'},m]].map(([h,m])=>S.planCompatibleHandoff([],h,m,o))));"""
rows=json.loads(subprocess.check_output(['node','-e',script],cwd=root))
assert len(rows)==5 and rows[0]['status']=='ready'
for r in rows:
    v.validate(r)
    assert not v.is_valid({**r,'status':'unavailable' if r['status']=='ready' else 'ready'})
    assert not v.is_valid({**r,'history':[]})
    assert not v.is_valid({**r,'proposal':None if r['status']=='ready' else rows[0]['proposal']})
print('compatible handoff: five actual decisions and impossible combinations checked')
