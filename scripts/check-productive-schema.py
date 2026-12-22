import json,copy,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
from referencing import Registry,Resource
root=Path(__file__).resolve().parents[1];base='https://worldsleaks.github.io/kanaforge/schemas/';name='productive-context-transfer-v1.schema.json';review=json.loads((root/'schemas'/name).read_text());Draft202012Validator.check_schema(review)
registry=Registry().with_resource(base+name,Resource.from_contents(review))
s=json.loads((root/'schemas/productive-context-transfer-plan-v1.schema.json').read_text());Draft202012Validator.check_schema(s);v=Draft202012Validator(s,registry=registry)
script="""const k=require('./index.cjs'),S=k.stackIntegration,P=k.productiveAssessment,D=86400000,T=60*D;const opts={now:T};const p=P.review(S.emptyOutcomeLedger(),opts).rows[0];const ids=[p.prerequisites.foundation,p.prerequisites.context,...p.probes.map(q=>q.id)];const events=ids.map((x,i)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:i<2?'practice':'holdout',event:{id:'47000000-0000-4000-8000-'+(i+1).toString(16).padStart(12,'0'),kind:'answer',x,time:[T-15*D,T-14*D,T-7*D,T][i],ok:true,rate:'good',assisted:false}}));console.log(JSON.stringify([0,2,4].map(n=>P.plan(S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events.slice(0,n),opts).ledger,opts))));"""
empty,ready,done=json.loads(subprocess.check_output(['node','-e',script],cwd=root))
for r in [empty,ready,done]:v.validate(r)
assert ready['selected'] and done['review']['rows'][0]['status']=='paired-clean'
def reject(r,fn):q=copy.deepcopy(r);fn(q);assert not v.is_valid(q)
reject(ready,lambda q:q['selected'][0].update(skill='recognition'))
reject(ready,lambda q:q['selected'].append(q['selected'][0]))
reject(ready,lambda q:q['selected'][0].update(id='unknown'))
reject(done,lambda q:q['review']['rows'][0].update(passed=0))
reject(done,lambda q:q['review']['rows'][0]['probes'][0].update(id='@kf:probe.p300.routine-negative'))
print('Productive schemas validated; five corruptions rejected')
