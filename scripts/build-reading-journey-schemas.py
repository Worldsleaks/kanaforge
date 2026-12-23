import json,sys,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def obj(p,**e):return dict(type='object',additionalProperties=False,required=list(p),properties=p,**e)
def i(lo,hi):return {'type':'integer','minimum':lo,'maximum':hi}
def en(*v):return {'enum':list(v)}
def c(v):return {'const':v}
def ar(v,lo,hi):return {'type':'array','items':v,'minItems':lo,'maxItems':hi,'uniqueItems':True}
def when(spec,then):return {'if':{'properties':spec},'then':{'properties':then}}
data=json.loads(subprocess.check_output(['node','-e',"const k=require('./index.cjs');console.log(JSON.stringify({rows:k.productiveCoverageV2.review(k.stackIntegration.emptyOutcomeLedger(),{now:0}).rows,concepts:k.stackIntegration.contractInfo().mapping.conceptIds}))"],cwd=root));rows=data['rows'];concepts=data['concepts'];routes=[r['routeId'] for r in rows]
time=i(0,9007199254740991);nullable={'oneOf':[time,c(None)]}
actions=en('refresh-prerequisites','clarify-later-conflict','review-recorded-difficulty','spaced-evidence-observed','new-authored-context-needed','preserve-quiet-window','eligible-unseen-context','reserved-related-cue','protected-other-quiet-window','deferred-by-cue-conflict','deferred-by-budget')
ids=lambda r:[r['prerequisites']['foundation'],r['prerequisites']['context']]+[p['id'] for p in r['probes']]
row=obj({'routeId':en(*routes),'action':actions,'waitingMs':nullable,'unseen':i(0,4),'selectedIds':ar({'type':'string'},0,2)},anyOf=[{'properties':{'routeId':c(r['routeId']),'selectedIds':ar(en(*ids(r)),0,2)}} for r in rows],allOf=[when({'action':{'not':en('refresh-prerequisites','eligible-unseen-context')}},{'selectedIds':c([])})])
cases=[obj({'id':c(id),'routeId':c(r['routeId']),'concept':c(r['concept']),'family':c(r['family']),'purpose':c('holdout' if id.startswith('@kf:probe.') else 'practice')}) for r in rows for id in ids(r)]
base='https://worldsleaks.github.io/kanaforge/schemas/'
plan={'$schema':'https://json-schema.org/draft/2020-12/schema','$id':base+'productive-coverage-v2-plan-v1.schema.json',**obj({'schemaVersion':c('1.0.0'),'kind':c('productive-coverage-v2-plan'),'asOf':time,'lesson':i(1,12),'minimumHorizon':en(1,7,30),'ledgerEvents':i(0,50000),'limit':i(1,6),'rows':{**ar(row,0,11),'allOf':[{'contains':{'properties':{'routeId':c(r)}},'minContains':0,'maxContains':1} for r in routes]},'selected':ar({'oneOf':cases},0,6),'limitations':ar({'type':'string','maxLength':512},3,3)})}
plan['allOf']=[when({'limit':c(n)},{'selected':{'maxItems':n}}) for n in range(1,7)]
# Reader cue IDs are explicit exposure-only events in the existing outcome envelope.
uid={'type':'string','pattern':'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'}
exposure=obj({'schemaVersion':c('1.0.0'),'kind':c('learning-outcome'),'curriculum':c('kanaforge-genki-aligned-g1'),'curriculumVersion':c('1.0.0'),'stage':c('beginner'),'lesson':i(1,12),'purpose':c('practice'),'event':obj({'id':uid,'kind':c('exposure'),'x':en(*['@kf:cue.reader.'+x for x in concepts]),'time':time})})
ref={'$ref':plan['$id']}
journey={'$schema':'https://json-schema.org/draft/2020-12/schema','$id':base+'reading-productive-journey-v1.schema.json',**obj({'schemaVersion':c('1.0.0'),'kind':c('reading-productive-journey'),'status':en('unavailable','record-exposure-first','ready','no-covered-route'),'reason':en(None,'invalid-manifest','incompatible-manifest','invalid-handoff','transport-mismatch','concept-outside-lesson'),'requestId':{'oneOf':[uid,c(None)]},'concepts':ar(en(*concepts),0,13),'uncovered':ar(en(*concepts),0,13),'exposures':ar(exposure,0,13),'plan':{'oneOf':[ref,c(None)]},'limitations':ar({'type':'string','maxLength':512},3,3)},allOf=[
 when({'status':c('unavailable')},{'reason':{'type':'string'},'requestId':c(None),'concepts':c([]),'uncovered':c([]),'exposures':c([]),'plan':c(None)}),
 when({'status':{'not':c('unavailable')}},{'reason':c(None),'requestId':uid}),
 when({'status':c('record-exposure-first')},{'exposures':ar(exposure,1,13),'plan':c(None)}),
 when({'status':c('ready')},{'exposures':c([]),'plan':ref}),
 when({'status':c('no-covered-route')},{'exposures':c([]),'plan':c(None)})
])}
for name,schema in [('productive-coverage-v2-plan-v1.schema.json',plan),('reading-productive-journey-v1.schema.json',journey)]:
 p=root/'schemas'/name;out=json.dumps(schema,separators=(',',':'))+'\n'
 if '--check' in sys.argv:assert p.read_text()==out
 else:p.write_text(out)
