import json,sys,copy,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def old(n):return json.loads((root/'schemas'/(n+'.schema.json')).read_text())
def obj(p,**extra):return dict(type='object',additionalProperties=False,required=list(p),properties=p,**extra)
def c(x):return {'const':x}
def i(lo,hi):return {'type':'integer','minimum':lo,'maximum':hi}
def en(v):return {'enum':v}
def ar(v,lo,hi):return {'type':'array','items':v,'minItems':lo,'maxItems':hi,'uniqueItems':True}
def when(spec,then):return {'if':{'properties':spec},'then':{'properties':then}}
base='https://worldsleaks.github.io/kanaforge/schemas/'
def save(n,s):
 p=root/'schemas'/(n+'.schema.json');s.update({'$schema':'https://json-schema.org/draft/2020-12/schema','$id':base+p.name});out=json.dumps(s,separators=(',',':'))+'\n'
 if '--check' in sys.argv:assert p.read_text()==out,p
 else:p.write_text(out)
data=json.loads(subprocess.check_output(['node','-e',"const k=require('./index.cjs'),P=k.integratedLearning;console.log(JSON.stringify({contract:P.contractInfo(),review:P.review(k.stackIntegration.emptyOutcomeLedger(),{now:0}),coverage:P.auditCatalogue()}))"],cwd=root))
rows=data['review']['rows'];routes=[r['routeId'] for r in rows];ids=data['contract']['conceptIds'];concepts=en(ids)
def route_constraints():return [{'contains':{'properties':{'routeId':c(r)}},'minContains':0,'maxContains':1} for r in routes]
# Clone prior strong longitudinal checks; replace only new generation/cases.
review=old('productive-coverage-v2-v1');review['properties']['kind']=c('integrated-productive-review')
review['$defs']['probe']['properties']['generation']=en(['p300','p340','p470','p490','p500','p510'])
r=review['$defs']['row'];r['properties']['routeId']=en(routes);r['anyOf']=[{'properties':{**{k:c(q[k]) for k in ['routeId','concept','family','lesson','skill']},'prerequisites':{'properties':{k:c(q['prerequisites'][k]) for k in ['foundation','context']}},'probes':{'minItems':len(q['probes']),'maxItems':len(q['probes']),'prefixItems':[{'properties':{'id':c(p['id']),'generation':c(p['generation'])}} for p in q['probes']]}}} for q in rows]
review['properties']['rows'].update(maxItems=23,allOf=route_constraints());save('integrated-productive-review-v1',review)
audit=old('productive-coverage-v2-audit-v1');audit['properties']['kind']=c('integrated-productive-audit');audit['properties']['review']={'$ref':base+'integrated-productive-review-v1.schema.json'};audit['properties']['rows'].update(maxItems=23,allOf=route_constraints());audit['properties']['rows']['items']['properties']['routeId']=en(routes);save('integrated-productive-audit-v1',audit)
plan=old('productive-coverage-v2-plan-v1');p=plan['properties'];p['kind']=c('integrated-productive-plan');p['limit']=i(1,12)
itemids=lambda r:[r['prerequisites']['foundation'],r['prerequisites']['context']]+[q['id'] for q in r['probes']]
p['rows'].update(maxItems=23,allOf=route_constraints());p['rows']['items']['properties']['routeId']=en(routes);p['rows']['items']['anyOf']=[{'properties':{'routeId':c(r['routeId']),'selectedIds':ar(en(itemids(r)),0,2)}} for r in rows]
p['selected']=ar({'oneOf':[obj({'id':c(id),'routeId':c(r['routeId']),'concept':c(r['concept']),'family':c(r['family']),'purpose':c('holdout' if id.startswith('@kf:probe.') else 'practice')}) for r in rows for id in itemids(r)]},0,12)
plan['allOf']=[when({'limit':c(n)},{'selected':{'maxItems':n}}) for n in range(1,13)];save('integrated-productive-plan-v1',plan)
time=i(0,9007199254740991);uid={'type':'string','minLength':36,'maxLength':36,'pattern':'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'}
receipt=obj({'schemaVersion':c('1.0.0'),'kind':c('learning-outcome'),'curriculum':c('kanaforge-genki-aligned-g1'),'curriculumVersion':c('1.0.0'),'stage':c('beginner'),'lesson':i(1,12),'purpose':c('practice'),'event':obj({'id':uid,'kind':c('exposure'),'x':{'type':'string','pattern':r'^@kf:cue\.bundle\.v1\.[01][0-9a-f]{7}\.[01][0-9a-f]{7}$'},'time':time})})
ref={'$ref':base+'integrated-productive-plan-v1.schema.json'}
journey=obj({'schemaVersion':c('1.0.0'),'kind':c('integrated-reading-journey'),'status':en(['unavailable','record-exposure-first','ready','no-covered-route']),'reason':en([None,'invalid-manifest','incompatible-manifest','invalid-handoff','concept-outside-lesson']),'requestId':{'oneOf':[uid,c(None)]},'focusConceptIds':ar(concepts,0,12),'exposedConceptIds':ar(concepts,0,29),'uncovered':ar(concepts,0,12),'exposure':{'oneOf':[receipt,c(None)]},'plan':{'oneOf':[ref,c(None)]},'limitations':ar({'type':'string','maxLength':512},3,3)},allOf=[
 when({'status':c('unavailable')},{'reason':{'type':'string'},'requestId':c(None),'focusConceptIds':c([]),'exposedConceptIds':c([]),'uncovered':c([]),'exposure':c(None),'plan':c(None)}),
 when({'status':{'not':c('unavailable')}},{'reason':c(None),'requestId':uid,'focusConceptIds':ar(concepts,1,12),'exposedConceptIds':ar(concepts,1,29)}),
 when({'status':c('record-exposure-first')},{'exposure':receipt,'plan':c(None)}),
 when({'status':c('ready')},{'exposure':c(None),'plan':ref}),
 when({'status':c('no-covered-route')},{'exposure':c(None),'plan':c(None)})
]);save('integrated-reading-journey-v1',journey)
coverage=data['coverage'];cases=[]
for r in coverage['routes']:
 props={k:c(v) for k,v in r.items() if k not in ('tasks','otherRouteCues')};props['tasks']=ar(en(r['tasks']),len(r['tasks']),len(r['tasks']))
 other=r['otherRouteCues'];props['otherRouteCues']=ar({'oneOf':[obj({'routeId':c(q['routeId']),'count':c(q['count'])}) for q in other]} if other else {},len(other),len(other));cases.append(obj(props))
catalog=obj({'schemaVersion':c('1.0.0'),'kind':c('integrated-catalogue-audit'),'difficulty':c('not-calibrated'),'coveredConcepts':ar(en(coverage['coveredConcepts']),23,23),'uncoveredConcepts':ar(en(coverage['uncoveredConcepts']),13,13),'mappedConceptIds':ar(concepts,29,29),'routes':{**ar({'oneOf':cases},23,23),'allOf':[{'contains':{'properties':{'routeId':c(r)}},'minContains':1,'maxContains':1} for r in routes]}});save('integrated-catalogue-audit-v1',catalog)
contract=obj({**{k:c(v) for k,v in data['contract'].items() if k not in ('engineVersion','conceptIds')},'engineVersion':{'type':'string','pattern':r'^[0-9]{1,6}\.[0-9]{1,6}\.[0-9]{1,6}$'},'conceptIds':ar(concepts,29,29)});save('integrated-learning-consumer-v1',contract)
