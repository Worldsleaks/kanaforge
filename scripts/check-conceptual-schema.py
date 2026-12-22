import json,pathlib,subprocess,copy
from jsonschema import Draft202012Validator
root=pathlib.Path(__file__).resolve().parents[1];v=Draft202012Validator(json.loads((root/'schemas/conceptual-response-review-v1.schema.json').read_text()));v.check_schema(v.schema)
rows=json.loads(subprocess.check_output(['node','-e',"""const k=require('./index.cjs'),e=k.cumulativeEvidence,l=k.stackIntegration.emptyOutcomeLedger();console.log(JSON.stringify(['c1','c0'].flatMap(response=>[false,true].map(assisted=>e.diagnoseConceptualResponse(l,{now:100,lesson:11,itemId:'@kf:g1.l11.desire.1',response,assisted})))));"""],cwd=root))
for r in rows:v.validate(r)
def reject(fn):q=copy.deepcopy(rows[0]);fn(q);assert not v.is_valid(q)
reject(lambda q:q.update(result='correct'))
reject(lambda q:q.update(lesson=3))
reject(lambda q:q.update(limit=1))
reject(lambda q:q['item'].update(skill='production'))
reject(lambda q:q['focus'][0].update(reason='prior-observed-difficulty'))
reject(lambda q:q.update(response='private'))
print('Conceptual response schema validated; six invalid variants rejected')
