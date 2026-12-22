import json,sys,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def obj(p,**extra):return dict(type='object',additionalProperties=False,required=list(p),properties=p,**extra)
def c(v):return {'const':v}
def en(*v):return {'enum':list(v)}
def i(lo,hi):return {'type':'integer','minimum':lo,'maximum':hi}
def ar(v,lo,hi):return {'type':'array','items':v,'minItems':lo,'maxItems':hi}
r=json.loads(subprocess.check_output(['node','-e',"const k=require('./index.cjs');console.log(JSON.stringify(k.cumulativeEvidence.auditContextTransfer(k.stackIntegration.emptyOutcomeLedger(),{now:0})))"],cwd=root))
rows=r['review']['rows'];variations={q['routeId']:q['variation'] for q in r['rows']}
actions=['refresh-prerequisites','reserved-related-family','preserve-quiet-window','eligible-unseen-check','deferred-by-bounds','paired-evidence-observed','new-authored-context-needed']
item=obj({'routeId':en(*variations),'variation':en(*variations.values()),'repeatObservations':i(0,50000),'evidence':en('paired-clean-shared-target','paired-clean-changed-target','not-paired-clean'),'action':en(*actions),'candidateId':{'type':['string','null']}},anyOf=[{'properties':{'routeId':c(q['routeId']),'variation':c(variations[q['routeId']]),'candidateId':en(None,*[p['id'] for p in q['probes']]),'evidence':en('not-paired-clean','paired-clean-shared-target' if variations[q['routeId']].startswith('shared-') else 'paired-clean-changed-target')}} for q in rows],allOf=[{'if':{'properties':{'action':c('eligible-unseen-check')}},'then':{'properties':{'candidateId':{'type':'string'}}},'else':{'properties':{'candidateId':c(None)}}}])
selection=obj({'routeId':en(*variations),'id':{'type':'string'},'family':{'type':'string'},'skill':en('recognition','production')},anyOf=[{'properties':{'routeId':c(q['routeId']),'family':c(q['family']),'skill':c(q['skill']),'id':en(*[p['id'] for p in q['probes']])}} for q in rows])
schema={'$schema':'https://json-schema.org/draft/2020-12/schema','$id':'https://worldsleaks.github.io/kanaforge/schemas/paired-context-transfer-audit-v1.schema.json',**obj({'schemaVersion':c('1.0.0'),'kind':c('paired-context-transfer-audit'),'review':{'$ref':'paired-context-transfer-v1.schema.json'},'limit':i(1,6),'rows':ar(item,0,6),'selected':ar(selection,0,6),'limitations':ar({'type':'string','maxLength':512},4,4)},allOf=[{'if':{'properties':{'limit':c(n)}},'then':{'properties':{'selected':{'maxItems':n}}}} for n in range(1,7)])}
schema['properties']['selected']['allOf']=[{'contains':{'properties':{'family':c(f)}},'minContains':0,'maxContains':1} for f in sorted(set(q['family'] for q in rows))]
p=root/'schemas/paired-context-transfer-audit-v1.schema.json';data=json.dumps(schema,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert p.read_text()==data
else:p.write_text(data)
print('Transfer audit schema generated/verified')
