import copy,json,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
s=json.loads((root/'schemas/cumulative-study-cycle-plan-v1.schema.json').read_text());Draft202012Validator.check_schema(s);v=Draft202012Validator(s)
code="""const k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
const q=k.grammarAdaptive.catalogue()[0].items.find(q=>q.kind==='anchor');
const e={schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:1,purpose:'practice',event:{id:'44000000-0000-4000-8000-000000000001',kind:'answer',x:q.id,time:T,ok:true,rate:'good',assisted:false}};
const opts={now:T+7*D,lesson:1,limit:4,assessmentLimit:0,cycleGoal:{start:T,weeks:4,recognition:6,production:6,recognitionWeeklyCap:2,productionWeeklyCap:1}};
console.log(JSON.stringify([E.planStudyCycle(S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),[e],{now:opts.now}).ledger,opts),E.planStudyCycle(S.emptyOutcomeLedger(),opts)]));"""
plans=json.loads(subprocess.check_output(['node','-e',code],cwd=root))
for p in plans:v.validate(p)
r=plans[0]
def mutate(f):q=copy.deepcopy(r);f(q);assert not v.is_valid(q)
mutate(lambda q:q['cycle'].update(weeks=1))
mutate(lambda q:q['cycle'].update(weeksRemaining=4))
mutate(lambda q:q['cycle']['elapsedWeeks'].pop())
mutate(lambda q:q['cycle']['elapsedWeeks'][0].update(week=2))
mutate(lambda q:q['cycle']['recognition'].update(weeklyTarget=3))
mutate(lambda q:q['cycle']['recognition'].update(observedBeforeWeek=5))
mutate(lambda q:q['cycle']['production'].update(remaining=0))
mutate(lambda q:q['session'].update(gapLimit=9))
mutate(lambda q:q['session']['weekly']['recognition'].update(target=0,remaining=0))
mutate(lambda q:q['session']['weekly']['production'].update(observed=1,remaining=0))
mutate(lambda q:q['cycle']['elapsedWeeks'][-1]['recognition'].update(firstObserved=1,observed=1))
print('Cycle schema: two real plans and eleven rejected variants')
