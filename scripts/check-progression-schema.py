import json,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
schema=json.loads((root/'schemas/cumulative-progression-plan-v1.schema.json').read_text());Draft202012Validator.check_schema(schema);v=Draft202012Validator(schema)
script="""const k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=40*D,p=k.novelAssessment.catalogue()[0],q=k.novelAssessment.catalogue().find(p=>p.routeId==='routine-negative'),w=k.grammarAdaptive.catalogue()[0].items[0],evt=(id,n,time,ok)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:'38000000-0000-4000-8000-'+String(n).padStart(12,'0'),kind:'answer',x:id,time,ok,assisted:false,rate:ok?'good':'again'}}),l=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),[evt(p.foundation,1,T-6*D,true),evt(p.context,2,T-6*D,true),evt(q.foundation,3,T-30*D,true),evt(q.context,4,T-30*D,true),evt(w.id,5,T-1,false)],{now:T}).ledger;console.log(JSON.stringify([E.planProgression(S.emptyOutcomeLedger(),{now:0}),E.planProgression(l,{now:T,limit:4,minimumHorizon:7,newLimit:2}),...Array.from({length:12},(_,i)=>E.planProgression(l,{now:T,lesson:i+1,minimumHorizon:[1,7,30][i%3],protectWaiting:i%2===0})),E.planProgression(l,{now:T,assessmentLimit:0})]));"""
rows=json.loads(subprocess.check_output(['node','-e',script],cwd=root))
for r in rows:v.validate(r)
r=rows[1];assert r['waiting'] and r['assessment'] and r['practice']
w=r['waiting'][0];a=r['assessment'][0]
bad=[{**r,'kind':'other'},{**r,'ledgerEvents':0},{**r,'waiting':[w,w]},{**r,'waiting':[{**w,'remainingMs':0}]},{**r,'waiting':[{**w,'protectedByPolicy':False}]},{**r,'assessment':[{**a,'horizon':1}]},{**r,'assessmentLimit':0},{**r,'waiting':[{**w,'id':'@kf:probe.unknown'}]},{**r,'minimumHorizon':30,'assessment':[{**a,'horizon':7}]},{**r,'score':10}]
for b in bad:assert not v.is_valid(b),b
print('Progression schema: 15 actual plans, 10 malformed payloads')
