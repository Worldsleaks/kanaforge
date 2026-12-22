import copy,json,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
s=json.loads((root/'schemas/cumulative-tutor-plan-v1.schema.json').read_text());Draft202012Validator.check_schema(s);v=Draft202012Validator(s)
code="""const k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
const anchors=k.grammarAdaptive.catalogue().flatMap(c=>c.items.filter(q=>q.kind==='anchor')),a=anchors[0],b=anchors.find(q=>q.lesson===1&&q.skill==='production');
const e=(q,n,kind)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:1,purpose:'practice',event:{id:'42000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind,x:q.id,time:T-D,...(kind==='answer'?{ok:true,rate:'good',assisted:false}:{})}});
const ledger=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),[e(a,1,'exposure'),e(b,2,'answer')],{now:T}).ledger;
const opts={now:T,lesson:2,limit:4,assessmentLimit:0,weeklyGoal:{weekStart:T-6*D,recognition:2,production:1}};
console.log(JSON.stringify([E.planTutor(ledger,opts),E.planTutor(S.emptyOutcomeLedger(),opts),E.planTutor(ledger,{...opts,limit:1,newLimit:0,gapLimit:1}),E.planTutor(ledger,{...opts,gapLimit:0})]));"""
plans=json.loads(subprocess.check_output(['node','-e',code],cwd=root))
for p in plans:v.validate(p)
r=plans[0];assert r['gaps'] and r['introductions']
def mutate(f):
 q=copy.deepcopy(r);f(q);assert not v.is_valid(q)
mutate(lambda q:q['weekly']['recognition'].update(remaining=0))
mutate(lambda q:q['weekly']['production'].update(observed=73))
mutate(lambda q:q.update(gapLimit=0))
mutate(lambda q:q['gaps'].append(copy.deepcopy(q['gaps'][0])))
mutate(lambda q:q.update(limit=1))
mutate(lambda q:q['gaps'][0].update(lesson=12))
mutate(lambda q:q['gaps'][0].update(review='future'))
mutate(lambda q:q.update(ledgerEvents=0))
mutate(lambda q:q['weekly']['recognition'].update(target=13,remaining=13))
mutate(lambda q:(q.update(ledgerEvents=1),q['weekly']['recognition'].update(target=2,observed=2,remaining=0)))
print('Tutor schema: four actual plans and ten rejected variants')
