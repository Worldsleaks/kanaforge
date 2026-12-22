"""Generate the v1 coordinated plan schema from the fixed engine catalogue."""
import json,subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def load(name):return json.loads((root/'schemas'/name).read_text())
adaptive=load('grammar-adaptive-plan-v1.schema.json')
source="""const k=require('./index.cjs'),c=k.competency.catalogue();console.log(JSON.stringify([...k.novelAssessment.catalogue().map(p=>({...p,kind:'holdout'})),...k.scenarioAssessment.catalogue().map(p=>({...p,kind:'scenario'}))].map(p=>({id:p.id,kind:p.kind,routeId:p.routeId,concept:c.find(x=>x.routeIds.includes(p.routeId)).id,lesson:p.lesson,skill:p.skill}))));"""
probes=json.loads(subprocess.check_output(['node','-e',source],cwd=root))
def bound(lo,hi):return {'type':'integer','minimum':lo,'maximum':hi}
def enum(values):return {'enum':values}
def prop(key,value):return {'properties':{key:value}}
def cond(key,value,then):return {'if':prop(key,{'const':value}),'then':{'properties':then}}
def limit_items(n):return {'maxItems':n}
def contains(key,value,lo,hi):return {'contains':prop(key,{'const':value}),'minContains':lo,'maxContains':hi}
horizon=enum([1,7,30])
probe_fields={'id':enum([p['id'] for p in probes]),'kind':enum(['holdout','scenario']),'concept':enum(list(dict.fromkeys(p['concept'] for p in probes))),'routeId':enum(list(dict.fromkeys(p['routeId'] for p in probes))),'lesson':bound(1,12),'skill':enum(['recognition','production']),'horizon':horizon,'reason':{'const':'first-recorded-independent-probe'}}
probe={'type':'object','additionalProperties':False,'properties':probe_fields,'required':list(probe_fields),'allOf':[cond('id',p['id'],{k:{'const':v} for k,v in p.items() if k!='id'}) for p in probes]}
properties={'schemaVersion':{'const':'1.0.0'},'stage':enum(['beginner','expanded']),'lesson':bound(1,12),'asOf':bound(0,9007199254740991),'ledgerEvents':bound(0,50000),'horizon':horizon,'limit':bound(1,8),'assessmentLimit':bound(0,4),'newLimit':bound(0,8),'assessment':{'type':'array','items':{'$ref':'#/$defs/probe'},'maxItems':4,'uniqueItems':True},'practice':{'type':'array','items':{'$ref':'#/$defs/selection'},'maxItems':8,'uniqueItems':True},'newCount':bound(0,8),'limitations':{'type':'array','items':{'type':'string','minLength':1},'minItems':3,'maxItems':3}}
s={'$schema':'https://json-schema.org/draft/2020-12/schema','title':'KanaForge cumulative session plan v1','type':'object','additionalProperties':False,'properties':properties,'required':list(properties),'$defs':{'probe':probe,'selection':adaptive['$defs']['selection']},'allOf':[]}
rules=s['allOf']
# Exact catalogue membership of adaptive practice, scope, unique concept/skill,
# and correct newCount already have reproducible schema rules. Translate them
# to the "practice" property, excluding the previous API's available field.
for rule in adaptive.get('allOf',[]):
    if '"available"' in json.dumps(rule):continue
    rules.append(json.loads(json.dumps(rule).replace('"selected"','"practice"')))
for lesson in range(1,13):rules.append(cond('lesson',lesson,{'assessment':{'items':prop('lesson',{'maximum':lesson})}}))
for h in [1,7,30]:rules.append(cond('horizon',h,{'assessment':{'items':prop('horizon',{'const':h})}}))
for cap in range(5):rules.append(cond('assessmentLimit',cap,{'assessment':limit_items(cap)}))
for cap in range(9):rules.append(cond('newLimit',cap,{'newCount':{'maximum':cap}}))
for slots in range(1,9):
    rules.append(cond('limit',slots,{'assessmentLimit':{'maximum':min(4,slots)},'newLimit':{'maximum':slots},'assessment':limit_items(min(4,slots)),'practice':limit_items(slots)}))
    for n in range(1,min(4,slots)+1):
        rules.append({'if':{'properties':{'limit':{'const':slots},'assessment':{'minItems':n}}},'then':prop('practice',limit_items(slots-n))})
# No two selected probes may share a concept; no practice of that concept.
for concept in probe_fields['concept']['enum']:
    rules.append(prop('assessment',contains('concept',concept,0,1)))
    rules.append({'if':prop('assessment',{'contains':prop('concept',{'const':concept})}),'then':prop('practice',contains('concept',concept,0,0))})
out=root/'schemas/cumulative-session-plan-v1.schema.json'
encoded=json.dumps(s,ensure_ascii=False,indent=2)+'\n'
if '--check' in sys.argv:
    if out.read_text()!=encoded:raise SystemExit('cumulative session schema drift')
    print('cumulative session schema verified')
else:out.write_text(encoded)
