import json,sys,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def obj(p,**extra):return dict(type='object',additionalProperties=False,required=list(p),properties=p,**extra)
def c(v):return {'const':v}
def en(*v):return {'enum':list(v)}
def i(lo,hi):return {'type':'integer','minimum':lo,'maximum':hi}
def ar(v,lo,hi):return {'type':'array','items':v,'minItems':lo,'maxItems':hi}
rows=json.loads(subprocess.check_output(['node','-e',"const k=require('./index.cjs');console.log(JSON.stringify(k.productiveAssessment.review(k.stackIntegration.emptyOutcomeLedger(),{now:0}).rows))"],cwd=root))
selection=obj({'id':{'type':'string'},'routeId':en(*[q['routeId'] for q in rows]),'family':{'type':'string'},'skill':c('production')},anyOf=[{'properties':{'routeId':c(q['routeId']),'family':c(q['family']),'id':en(*[p['id'] for p in q['probes']])}} for q in rows])
schema={'$schema':'https://json-schema.org/draft/2020-12/schema','$id':'https://worldsleaks.github.io/kanaforge/schemas/productive-context-transfer-plan-v1.schema.json',**obj({'schemaVersion':c('1.0.0'),'kind':c('productive-context-transfer-plan'),'review':{'$ref':'productive-context-transfer-v1.schema.json'},'limit':i(1,4),'selected':ar(selection,0,4),'limitations':ar({'type':'string','maxLength':512},4,4)},allOf=[{'if':{'properties':{'limit':c(n)}},'then':{'properties':{'selected':{'maxItems':n}}}} for n in range(1,5)])}
schema['properties']['selected']['allOf']=[{'contains':{'properties':{'family':c(f)}},'minContains':0,'maxContains':1} for f in sorted(set(q['family'] for q in rows))]
p=root/'schemas/productive-context-transfer-plan-v1.schema.json';data=json.dumps(schema,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert p.read_text()==data
else:p.write_text(data)
print('Productive plan schema generated/verified')
