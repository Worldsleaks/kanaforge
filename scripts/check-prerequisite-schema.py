import copy,json,pathlib,subprocess
from jsonschema import Draft202012Validator
root=pathlib.Path(__file__).resolve().parents[1]
graph,review=json.loads(subprocess.check_output(['node','-e',"""const k=require('./index.cjs');const e=k.cumulativeEvidence;console.log(JSON.stringify([e.prerequisiteGraph(),e.reviewPrerequisites(k.stackIntegration.emptyOutcomeLedger(),{now:100,targets:['g1.l12.advice','g1.l11.desire'],limit:2})]));"""],cwd=root))
for n,p in [('graph',graph),('review',review)]:
 v=Draft202012Validator(json.loads((root/'schemas'/f'curriculum-prerequisite-{n}-v1.schema.json').read_text()));v.check_schema(v.schema);v.validate(p)
 def reject(fn):
  q=copy.deepcopy(p);fn(q);assert not v.is_valid(q)
 if n=='graph':reject(lambda q:q['nodes'][0]['prerequisites'].append({'id':q['nodes'][0]['id'],'reason':'cycle'}))
 else:
  reject(lambda q:q['rows'][0]['counts'].update(clean=3))
  reject(lambda q:q['rows'][0].update(status='recent-observations'))
  reject(lambda q:q['rows'][0].update(lesson=12))
  reject(lambda q:q['targets'].append(q['targets'][0]))
  reject(lambda q:q.update(limit=1))
  reject(lambda q:q.update(lesson=1))
print('Prerequisite graph/review schema: runtime outputs and seven rejected variants')
