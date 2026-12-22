import json,pathlib,subprocess,copy
from jsonschema import Draft202012Validator
root=pathlib.Path(__file__).resolve().parents[1];v=Draft202012Validator(json.loads((root/'schemas/conceptual-recovery-review-v1.schema.json').read_text()));v.check_schema(v.schema)
reports=json.loads(subprocess.check_output(['node','-e',"""const k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;const make=(x,n,time,ok)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:1,purpose:'practice',event:{id:'4c000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind:'answer',x,time,ok,rate:ok?'good':'again',assisted:false}});const events=[make('@kf:g1.l01.identity.1',1,T-14*D,false),make('@kf:g1.l01.identity.1',2,T-7*D,true),make('@kf:g1.l01.identity.2',3,T,true)];console.log(JSON.stringify([0,1,2,3].map(n=>E.reviewConceptualRecovery(S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events.slice(0,n),{now:T}).ledger,{now:T,lesson:1,targets:['g1.l01.identity']}))));"""],cwd=root))
for r in reports:v.validate(r)
def reject(fn):q=copy.deepcopy(reports[3]);fn(q);assert not v.is_valid(q)
reject(lambda q:q['rows'][0].update(validation=None))
reject(lambda q:q['rows'][0].update(status='waiting'))
reject(lambda q:q['rows'][0]['validation'].update(itemId='@kf:g1.l01.identity.3'))
reject(lambda q:q['rows'][0].update(validatedEpisodes=0))
reject(lambda q:q.update(minimumHorizon=2))
print('Recovery schema validated; five invalid variants rejected')
