import json,copy,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
from referencing import Registry,Resource
root=Path(__file__).resolve().parents[1]
names=['integrated-productive-review-v1','integrated-productive-audit-v1','integrated-productive-plan-v1','integrated-reading-journey-v1','integrated-catalogue-audit-v1','integrated-learning-consumer-v1']
schemas=[json.loads((root/'schemas'/(n+'.schema.json')).read_text()) for n in names]
for s in schemas:Draft202012Validator.check_schema(s)
registry=Registry().with_resources([(s['$id'],Resource.from_contents(s)) for s in schemas]);v=[Draft202012Validator(s,registry=registry) for s in schemas]
script="""const k=require('./index.cjs'),S=k.stackIntegration,P=k.integratedLearning,T=1000000000,empty=S.emptyOutcomeLedger(),engineVersion='0.27.0',opts={now:T,lesson:12,engineVersion},m={schemaVersion:'1.0.0',kind:'integrated-learning-manifest',engine:'kotobabridge',engineVersion,curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',mappingVersion:'3.0.0',conceptIds:P.contractInfo().conceptIds,limits:{selections:12,handoffBytes:4096}},h={schemaVersion:'1.0.0',kind:'integrated-reading-context',engineVersion,curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',mappingVersion:'3.0.0',requestId:'51000000-0000-4000-8000-000000000001',createdAt:T,focusConceptIds:['g1.l11.desire'],exposedConceptIds:['g1.l11.desire','g1.l12.advice']};const pending=P.journey(empty,h,m,opts),l=S.reconcileOutcomeBatch(empty,[pending.exposure],{now:T}).ledger;console.log(JSON.stringify([P.review(l,{now:T}),P.audit(l,{now:T}),P.plan(l,{now:T,limit:12}),pending,P.auditCatalogue(),P.contractInfo(),P.journey(l,h,m,opts),P.journey(l,{},m,opts)]));"""
data=json.loads(subprocess.check_output(['node','-e',script],cwd=root))
for s,x in zip(v,data):s.validate(x)
for x in data[6:]:v[3].validate(x)
Draft202012Validator(json.loads((root/'schemas/learning-outcome-v1.schema.json').read_text())).validate(data[3]['exposure'])
def reject(i,fn):x=copy.deepcopy(data[i]);fn(x);assert not v[i].is_valid(x)
reject(0,lambda x:x['rows'][-1]['probes'][0].update(generation='p500'));reject(0,lambda x:x['rows'][0].update(passed=1))
reject(1,lambda x:x['rows'][0].update(status='stale-evidence'))
reject(2,lambda x:x.update(limit=1));reject(2,lambda x:x['selected'][0].update(purpose='holdout'))
reject(3,lambda x:x.update(status='ready'));reject(3,lambda x:x['exposure']['event'].update(kind='answer'));reject(3,lambda x:x['exposure']['event'].update(x='@kf:cue.reader.g1.l11.desire'))
reject(4,lambda x:x.update(difficulty='calibrated'));reject(4,lambda x:x['coveredConcepts'].pop());reject(5,lambda x:x['conceptIds'].pop())
print('Six integrated wire schemas and canonical receipt: eleven corruption controls passed')
