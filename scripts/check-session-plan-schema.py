"""Actual plans plus negative counterexamples: no fabricated exercise IDs or quota overflow."""
import json,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
schema=json.loads((root/'schemas/cumulative-session-plan-v1.schema.json').read_text())
Draft202012Validator.check_schema(schema);v=Draft202012Validator(schema)
script="""const k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=40*D,c=S.contractInfo(),p=k.scenarioAssessment.catalogue()[0],q=k.grammarAdaptive.catalogue()[0].items[0],evt=(id,n,time,ok)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:c.curriculum,curriculumVersion:c.curriculumVersion,stage:'beginner',lesson:12,purpose:'practice',event:{id:'37000000-0000-4000-8000-'+String(n).padStart(12,'0'),kind:'answer',x:id,time,ok,assisted:false,rate:ok?'good':'again'}}),l=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),[evt(p.foundation,1,T-7*D,true),evt(p.context,2,T-7*D,true),evt(q.id,3,T-1,false)],{now:T}).ledger;console.log(JSON.stringify([E.plan(S.emptyOutcomeLedger(),{now:0}),E.plan(l,{now:T,limit:2,assessmentLimit:1,newLimit:1}),E.plan(l,{now:T,assessmentLimit:0,newLimit:0,reviews:{[q.id]:{due:T}}}),...Array.from({length:12},(_,i)=>E.plan(l,{now:T,lesson:i+1}))]));"""
rows=json.loads(subprocess.check_output(['node','-e',script],cwd=root))
for r in rows:v.validate(r)
r=rows[1];assert len(r['assessment'])==1 and len(r['practice'])==1
assessment=r['assessment'][0];practice=r['practice'][0]
bad=[{**r,'assessment':[assessment,assessment]},{**r,'limit':1},{**r,'assessmentLimit':0},{**r,'newLimit':0},{**r,'newCount':0},{**r,'assessment':[{**assessment,'id':'@kf:probe.fake'}]},{**r,'assessment':[{**assessment,'horizon':30}]},{**r,'practice':[{**practice,'id':'@kf:fake'}]},{**r,'lesson':1},{**r,'history':[]},{**r,'score':100}]
for b in bad:assert not v.is_valid(b),b
print('cumulative session schema: 15 actual plans and 11 malformed payloads checked')
