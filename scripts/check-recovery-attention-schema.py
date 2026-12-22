import json,pathlib,subprocess,copy
from jsonschema import Draft202012Validator
from referencing import Registry,Resource
root=pathlib.Path(__file__).resolve().parents[1];base='https://worldsleaks.github.io/kanaforge/schemas/'
name='conceptual-recovery-review-v1.schema.json';registry=Registry().with_resource(base+name,Resource.from_contents(json.loads((root/'schemas'/name).read_text())))
v=Draft202012Validator(json.loads((root/'schemas/conceptual-recovery-attention-v1.schema.json').read_text()),registry=registry);v.check_schema(v.schema)
reports=json.loads(subprocess.check_output(['node','-e',"""const k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;const make=(n,time,ok)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:1,purpose:'practice',event:{id:'4e000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind:'answer',x:'@kf:g1.l01.identity.1',time,ok,rate:ok?'good':'again',assisted:false}});const events=[make(1,T-14*D,false),make(2,T,true)];console.log(JSON.stringify([1,2].map(n=>E.planConceptualRecoveryReview(S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events.slice(0,n),{now:T}).ledger,{now:T,lesson:1,targets:['g1.l01.identity']}))));"""],cwd=root))
for r in reports:v.validate(r)
def reject(r,fn):q=copy.deepcopy(r);fn(q);assert not v.is_valid(q)
reject(reports[0],lambda q:q['attention'][0].update(action='delayed-independent-check'))
reject(reports[0],lambda q:q.update(limit=0))
reject(reports[1],lambda q:q['waiting'][0].update(remainingMs=0))
reject(reports[1],lambda q:q['review'].update(lesson=0))
print('Recovery attention schema validated; four invalid variants rejected')
