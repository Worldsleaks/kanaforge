import json,pathlib,subprocess,copy
from jsonschema import Draft202012Validator
from referencing import Registry,Resource
root=pathlib.Path(__file__).resolve().parents[1]
base='https://worldsleaks.github.io/kanaforge/schemas/'
registry=Registry().with_resources([(base+name,Resource.from_contents(json.loads((root/'schemas'/name).read_text()))) for name in ['conceptual-response-review-v1.schema.json','cumulative-tutor-plan-v1.schema.json']])
v=Draft202012Validator(json.loads((root/'schemas/conceptual-reinforcement-plan-v1.schema.json').read_text()),registry=registry);v.check_schema(v.schema)
rows=json.loads(subprocess.check_output(['node','-e',"""const k=require('./index.cjs'),e=k.cumulativeEvidence,l=k.stackIntegration.emptyOutcomeLedger(),now=60*86400000;console.log(JSON.stringify(['c1','c0'].map(response=>e.planConceptualReinforcement(l,{now,lesson:1,itemId:'@kf:g1.l01.identity.1',response,sessionOptions:{limit:4,weeklyGoal:{weekStart:now,recognition:1,production:1}}}))));"""],cwd=root))
for r in rows:v.validate(r)
def reject(fn):q=copy.deepcopy(rows[0]);fn(q);assert not v.is_valid(q)
reject(lambda q:q['session'].update(protectWaiting=False))
reject(lambda q:q['recommendations'][0].update(plannedIds=[]))
reject(lambda q:q['recommendations'][0].update(disposition='deferred-by-tutor'))
reject(lambda q:q['protectedConcepts'].clear())
reject(lambda q:q['review'].update(lesson=0))
print('Reinforcement schema validated; five invalid variants rejected')
