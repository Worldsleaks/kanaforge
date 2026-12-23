import json,copy,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1];s=json.loads((root/'schemas/productive-coverage-v2-v1.schema.json').read_text());Draft202012Validator.check_schema(s);v=Draft202012Validator(s)
script="""const k=require('./index.cjs'),S=k.stackIntegration,P=k.productiveCoverageV2,D=86400000,T=200*D;const opts={now:T};const p=P.review(S.emptyOutcomeLedger(),opts).rows[7];const ids=[p.prerequisites.foundation,p.prerequisites.context,...p.probes.map(q=>q.id)];const events=ids.map((x,i)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:i<2?'practice':'holdout',event:{id:'48000000-0000-4000-8000-'+(i+1).toString(16).padStart(12,'0'),kind:'answer',x,time:(i+1)*30*D,ok:true,rate:'good',assisted:false}}));console.log(JSON.stringify([0,2,ids.length].map(n=>P.review(S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events.slice(0,n),opts).ledger,opts))));"""
empty,ready,done=json.loads(subprocess.check_output(['node','-e',script],cwd=root))
for r in [empty,ready,done]:v.validate(r)
def reject(r,fn):q=copy.deepcopy(r);fn(q);assert not v.is_valid(q)
reject(done,lambda q:q['rows'][7].update(passed=0))
reject(done,lambda q:q['rows'][7]['probes'][0].update(generation='p300'))
reject(done,lambda q:q['rows'][7]['probes'][0].update(qualifiedHorizons=[30]))
reject(done,lambda q:q['rows'][7]['probes'][0].update(qualified=False))
reject(ready,lambda q:q['rows'][7].update(observed=1))
reject(empty,lambda q:q['rows'].append(q['rows'][7]))
reject(done,lambda q:q['rows'][7]['horizons'][0].update(passed=0))
print('Coverage schema: seven corruptions rejected')
