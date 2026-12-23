import json,copy,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
from referencing import Registry,Resource
root=Path(__file__).resolve().parents[1];names=['productive-coverage-v2-plan-v1.schema.json','reading-productive-journey-v1.schema.json'];p,j=[json.loads((root/'schemas'/n).read_text()) for n in names]
for s in [p,j]:Draft202012Validator.check_schema(s)
registry=Registry().with_resource(p['$id'],Resource.from_contents(p));v=Draft202012Validator(j,registry=registry);pv=Draft202012Validator(p)
script="""const k=require('./index.cjs'),S=k.stackIntegration,P=k.productiveCoverageV2,T=1000000000,empty=S.emptyOutcomeLedger(),engineVersion='0.26.0',opts={now:T,lesson:5,engineVersion,eventIds:['50010000-0000-4000-8000-000000000001'],minimumHorizon:7},m={schemaVersion:'1.0.0',kind:'bridge-consumer-manifest',engine:'kotobabridge',engineVersion,curriculumVersion:'1.0.0',mapping:S.contractInfo().mapping,contracts:{course:'1.0.0',contextRequest:'1.0.0',practiceHandoff:'1.0.0',reader:'1.0.0',gamePack:'1.0.0',grammarV1:'1.0.0',grammarV2:'2.0.0',dialogue:'1.0.0'},limits:{handoffBytes:4096}},h={schemaVersion:'1.0.0',kind:'practice-context',requestId:'00000000-0000-4000-8000-000000000001',createdAt:T,source:'reader',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',context:{schemaVersion:'1.0.0',mappingVersion:'1.0.0',selectionCount:1,conceptIds:['g1.l05.i-adjectives'],limitations:['Explicit candidate associations only, not a diagnosis of a difficulty.','No text, candidate identity, spans, learner history or practice credit is included.']}};const pending=P.planReadingJourney(empty,h,m,opts),l=S.reconcileOutcomeBatch(empty,pending.exposures,{now:T}).ledger;console.log(JSON.stringify([pending,P.planReadingJourney(l,h,m,opts),P.planReadingJourney(l,{},m,opts),P.plan(empty,{now:T,lesson:5})]));"""
pending,ready,unavailable,plan=json.loads(subprocess.check_output(['node','-e',script],cwd=root))
for x in [pending,ready,unavailable]:v.validate(x)
pv.validate(plan)
out=Draft202012Validator(json.loads((root/'schemas/learning-outcome-v1.schema.json').read_text()))
for x in pending['exposures']:out.validate(x)
def reject(r,fn,validator=v):q=copy.deepcopy(r);fn(q);assert not validator.is_valid(q)
reject(pending,lambda q:q.update(status='ready'))
reject(pending,lambda q:q['exposures'][0]['event'].update(kind='answer'))
reject(pending,lambda q:q['exposures'][0]['event'].update(x='@kf:g1.l05.i-adjectives.3'))
reject(ready,lambda q:q.update(plan=None))
reject(unavailable,lambda q:q.update(reason=None))
reject(plan,lambda q:q['selected'][0].update(purpose='holdout'),pv)
reject(plan,lambda q:q.update(limit=1),pv)
print('Reading journey/plan schemas: seven corruptions rejected; canonical exposure schema compatible')
