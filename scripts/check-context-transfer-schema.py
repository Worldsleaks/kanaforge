import json,copy,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1];s=json.loads((root/'schemas/paired-context-transfer-v1.schema.json').read_text());Draft202012Validator.check_schema(s);v=Draft202012Validator(s)
program="""const k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;const opts={now:T};const r=E.reviewContextTransfer(S.emptyOutcomeLedger(),opts);const p=r.rows[0];const ids=[p.prerequisites.foundation,p.prerequisites.context,...p.probes.map(q=>q.id)];const events=ids.map((x,i)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:i<2?'practice':'holdout',event:{id:'46000000-0000-4000-8000-'+(i+1).toString(16).padStart(12,'0'),kind:'answer',x,time:[T-15*D,T-14*D,T-7*D,T][i],ok:true,rate:'good',assisted:false}}));const l=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,opts).ledger;console.log(JSON.stringify(E.reviewContextTransfer(l,opts)));"""
r=json.loads(subprocess.check_output(['node','-e',program],cwd=root));v.validate(r);assert r['rows'][0]['status']=='paired-clean'
def reject(fn):q=copy.deepcopy(r);fn(q);assert not v.is_valid(q)
reject(lambda q:q['rows'][0].update(skill='production'))
reject(lambda q:q['rows'][0]['probes'][0].update(qualified=False))
reject(lambda q:q['rows'][0]['probes'][0].update(id='unknown'))
reject(lambda q:q['rows'][1]['probes'][0].update(observations=1))
reject(lambda q:q.update(rawResponse='private'))
reject(lambda q:q['rows'][0].update(passed=1))
reject(lambda q:q['rows'][0].update(qualified=0))
reject(lambda q:q['rows'][0].update(status='unseen'))
reject(lambda q:q['rows'][1].update(waitingMs=0))
reject(lambda q:q['rows'].__setitem__(1,copy.deepcopy(q['rows'][0])))
print('Transfer schema validated; ten corruptions rejected')
