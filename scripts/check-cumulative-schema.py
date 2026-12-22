"""Validate actual canonical-ledger reports and compatibility decisions."""
import json,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
script="""const k=require('./index.cjs'),S=k.stackIntegration,D=86400000,T=40*D,q=k.grammarAdaptive.catalogue()[0].items[0],M={schemaVersion:'1.0.0',kind:'bridge-consumer-manifest',engine:'kotobabridge',engineVersion:'0.12.0',curriculumVersion:'1.0.0',mapping:S.contractInfo().mapping,contracts:{course:'1.0.0',contextRequest:'1.0.0',practiceHandoff:'1.0.0',reader:'1.0.0',gamePack:'1.0.0',grammarV1:'1.0.0',grammarV2:'2.0.0',dialogue:'1.0.0'},limits:{handoffBytes:4096}},evt={schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:M.mapping.curriculum,curriculumVersion:'1.0.0',stage:'beginner',lesson:1,purpose:'practice',event:{id:'00000000-0000-4000-8000-000000000001',kind:'answer',x:q.id,time:T,ok:false,rate:'again',assisted:false}},ledger=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),[evt],{now:T}).ledger;console.log(JSON.stringify({manifest:M,compatible:[S.checkBridgeManifest(M,{engineVersion:'0.12.0',transport:'reader'}),S.checkBridgeManifest(M,{engineVersion:'0.11.1',transport:'game'})],profiles:[...Array.from({length:12},(_,i)=>k.cumulativeEvidence.profile(S.emptyOutcomeLedger(),{lesson:i+1,now:T})),k.cumulativeEvidence.profile(ledger,{now:T})]}));"""
x=json.loads(subprocess.check_output(['node','-e',script],cwd=root))
def validator(name):
    schema=json.loads((root/'schemas'/name).read_text());Draft202012Validator.check_schema(schema);return Draft202012Validator(schema)
validator('bridge-consumer-manifest-v1.schema.json').validate(x['manifest'])
v=validator('bridge-compatibility-v1.schema.json')
for r in x['compatible']:
    v.validate(r)
    assert not v.is_valid({**r,'compatible':not r['compatible']})
    assert not v.is_valid({**r,'history':[]})
v=validator('cumulative-evidence-v1.schema.json')
for r in x['profiles']:
    v.validate(r)
    first=r['rows'][0]
    for edit in ({'concept':'invented'},{'skill':'production' if first['skill']=='recognition' else 'recognition'},{'foundation':{**first['foundation'],'available':99}},{'scenario':{**first['scenario'],'seen':99}},{'response':'secret'}):
        assert not v.is_valid({**r,'rows':[{**first,**edit}]+r['rows'][1:]})
    assert not v.is_valid({**r,'rows':[first]+r['rows'][:-1]})
    assert not v.is_valid({**r,'rows':r['rows'][:-1]})
    assert not v.is_valid({**r,'score':100})
print('consumer compatibility: actual pass/refusal; cumulative report: 12 lesson scopes and graded case, malformed shapes rejected')
