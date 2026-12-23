import json,copy,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
from referencing import Registry,Resource
root=Path(__file__).resolve().parents[1];base='https://worldsleaks.github.io/kanaforge/schemas/';name='productive-longitudinal-v1.schema.json'
review=json.loads((root/'schemas'/name).read_text());registry=Registry().with_resource(base+name,Resource.from_contents(review))
s=json.loads((root/'schemas/productive-longitudinal-audit-v1.schema.json').read_text());Draft202012Validator.check_schema(s);v=Draft202012Validator(s,registry=registry)
script="""const k=require('./index.cjs'),S=k.stackIntegration,P=k.productiveAssessment,D=86400000,T=150*D;const opts={now:T,minimumHorizon:30};const p=P.reviewLongitudinal(S.emptyOutcomeLedger(),opts).rows[0];const [a,b]=p.probes.map(q=>q.id),ids=[p.prerequisites.foundation,p.prerequisites.context,a,b,a];const events=ids.map((x,i)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:i<2?'practice':'holdout',event:{id:'48000000-0000-4000-8000-'+(i+1).toString(16).padStart(12,'0'),kind:'answer',x,time:[T-91*D,T-90*D,T-60*D,T-30*D,T][i],ok:i!==4,rate:i===4?'again':'good',assisted:false}}));console.log(JSON.stringify([0,4,5].map(n=>P.auditLongitudinal(S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events.slice(0,n),{now:T}).ledger,opts))));"""
empty,stable,difficulty=json.loads(subprocess.check_output(['node','-e',script],cwd=root))
for r in [empty,stable,difficulty]:v.validate(r)
assert stable['rows'][0]['status']=='spaced-clean-evidence' and difficulty['rows'][0]['status']=='later-difficulty'
def reject(r,fn):q=copy.deepcopy(r);fn(q);assert not v.is_valid(q)
reject(stable,lambda q:q['rows'][0].update(independentAgeMs=2592000001))
reject(difficulty,lambda q:q['rows'][0].update(status='spaced-clean-evidence'))
reject(difficulty,lambda q:q['rows'][0].update(lastLaterIssueAt=None))
reject(empty,lambda q:q.update(minimumSpanDays=8))
reject(stable,lambda q:q['review']['rows'][0].update(passed=0))
reject(stable,lambda q:q['rows'].append(q['rows'][0]))
print('Longitudinal audit schema: six corruptions rejected')
