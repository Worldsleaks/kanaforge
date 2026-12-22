import json,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
schema=json.loads((root/'schemas/cumulative-itinerary-plan-v1.schema.json').read_text());Draft202012Validator.check_schema(schema);v=Draft202012Validator(schema)
script="""const k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D,x=k.grammarAdaptive.catalogue()[0].items[0].id,evt=(id,n,time)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:'40000000-0000-4000-8000-'+String(n).padStart(12,'0'),kind:'answer',x:id,time,ok:true,assisted:false,rate:'good'}}),l=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),[evt(x,1,T-31*D)],{now:T}).ledger;console.log(JSON.stringify([E.planItinerary(S.emptyOutcomeLedger(),{now:0}),E.planItinerary(l,{now:T,limit:4,minimumHorizon:7,reviews:{[x]:{due:T}}}),...Array.from({length:12},(_,i)=>E.planItinerary(l,{now:T,lesson:i+1,minimumHorizon:[1,7,30][i%3],protectWaiting:i%2===0,reviews:{[x]:{due:T}}})),E.planItinerary(l,{now:T,assessmentLimit:0,newLimit:0,reviews:{[x]:{due:T}}})]));"""
rows=json.loads(subprocess.check_output(['node','-e',script],cwd=root))
for r in rows:v.validate(r)
r=rows[0];q=r['introductions'][0];c=r['coverage'][0]
bad=[{**r,'kind':'other'},{**r,'totalNewCount':0},{**r,'introductionLimit':0},{**r,'introductions':[{**q,'id':'@kf:unknown'}]},{**r,'introductions':[q,q]},{**r,'coverage':[]},{**r,'coverage':[{**c,'lesson':2},*r['coverage'][1:]]},{**r,'coverage':[{**c,'recognition':{**c['recognition'],'observed':1}},*r['coverage'][1:]]},{**r,'nextLesson':None},{**r,'nextLesson':2},{**r,'score':10}]
for b in bad:assert not v.is_valid(b),b
print('Itinerary schema: 15 actual plans and 11 malformed payloads')
