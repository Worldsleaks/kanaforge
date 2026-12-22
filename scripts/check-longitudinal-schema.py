import json,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
schema=json.loads((root/'schemas/cumulative-longitudinal-plan-v1.schema.json').read_text());Draft202012Validator.check_schema(schema);v=Draft202012Validator(schema)
script="""const k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D,p=k.novelAssessment.catalogue()[0],w=k.grammarAdaptive.catalogue()[0].items[0],evt=(id,n,time)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:'39000000-0000-4000-8000-'+String(n).padStart(12,'0'),kind:'answer',x:id,time,ok:true,assisted:false,rate:'good'}}),l=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),[evt(p.foundation,1,T-6*D),evt(p.context,2,T-6*D),evt(w.id,3,T-31*D)],{now:T}).ledger;console.log(JSON.stringify([E.planLongitudinal(S.emptyOutcomeLedger(),{now:0}),E.planLongitudinal(l,{now:T,limit:4,minimumHorizon:7,reviews:{[w.id]:{due:T}}}),...Array.from({length:12},(_,i)=>E.planLongitudinal(l,{now:T,lesson:i+1,minimumHorizon:[1,7,30][i%3],protectWaiting:i%2===0,reviews:{[w.id]:{due:T}}})),E.planLongitudinal(l,{now:T,assessmentLimit:0,reviews:{[w.id]:{due:T}}})]));"""
rows=json.loads(subprocess.check_output(['node','-e',script],cwd=root))
for r in rows:v.validate(r)
r=rows[1];assert r['recovery'] and r['windows'] and r['waiting']
q=r['recovery'][0];w=r['windows'][0]
bad=[{**r,'kind':'other'},{**r,'ledgerEvents':0},{**r,'recoveryLimit':0},{**r,'recovery':[{**q,'elapsedMs':30*86400000}]},{**r,'recovery':[{**q,'id':'@kf:unknown'}]},{**r,'recovery':[{**q,'concept':'g1.l02.location'}]},{**r,'recovery':[q,q]},{**r,'windows':[]},{**r,'windows':[{**w,'horizon':7},*r['windows'][1:]]},{**r,'windows':[{**w,'below':0,'nextInMs':1},*r['windows'][1:]]},{**r,'score':10}]
bad.extend([
 {**r,'windows':[{**w,'atOrAbove':14,'below':1,'nextInMs':1},*r['windows'][1:]]},
 {**r,'windows':[{**w,'atOrAbove':0,'below':0,'nextInMs':None},*r['windows'][1:]]},
 {**r,'waiting':[]},
 {**rows[0],'windows':[{**x,'atOrAbove':1} for x in rows[0]['windows']]},
])
for b in bad:assert not v.is_valid(b),b
print('Longitudinal schema: 15 actual plans and 15 malformed payloads')
