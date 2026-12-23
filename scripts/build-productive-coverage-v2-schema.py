import json,sys,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
base=json.loads((root/'schemas/productive-context-transfer-v1.schema.json').read_text())
def obj(p,**e):return dict(type='object',additionalProperties=False,required=list(p),properties=p,**e)
def i(lo,hi):return {'type':'integer','minimum':lo,'maximum':hi}
def en(*v):return {'enum':list(v)}
def c(v):return {'const':v}
def ar(v,lo,hi):return {'type':'array','items':v,'minItems':lo,'maxItems':hi}
def when(spec,then):return {'if':{'properties':spec},'then':{'properties':then}}
time={'oneOf':[i(0,9007199254740991),{'type':'null'}]}
rows=json.loads(subprocess.check_output(['node','-e',"const k=require('./index.cjs');console.log(JSON.stringify(k.productiveCoverageV2.review(k.stackIntegration.emptyOutcomeLedger(),{now:0}).rows))"],cwd=root))
probe=base['$defs']['probe']
probe['properties'].update(generation=en('p300','p340','p470','p490','p500'),qualifiedHorizons=en([], [1], [1,7], [1,7,30]));probe['required']+=['generation','qualifiedHorizons']
probe['allOf']+=[when({'reason':{'not':en('qualified','quiet-interval-too-short')}},{'qualifiedHorizons':c([])})]
for lo,hi,h in [(0,86400000-1,[]),(86400000,604800000-1,[1]),(604800000,2592000000-1,[1,7]),(2592000000,9007199254740991,[1,7,30])]:
 probe['allOf'].append(when({'reason':en('qualified','quiet-interval-too-short'),'quietBeforeMs':i(lo,hi)},{'qualifiedHorizons':c(h)}))
probe['allOf'].append(when({'quietBeforeMs':c(None)},{'qualifiedHorizons':c([])}))
summary={'qualified':i(0,4),'passed':i(0,4),'firstCleanAt':time,'lastCleanAt':time,'cleanSpanMs':time}
horizon=obj({'days':en(1,7,30),**summary},allOf=[when({'passed':c(0)},{'firstCleanAt':c(None),'lastCleanAt':c(None),'cleanSpanMs':c(None)}),when({'passed':i(1,4)},{k:i(0,9007199254740991) for k in ['firstCleanAt','lastCleanAt','cleanSpanMs']})])
cases=[]
for r in rows:
 cases.append({'properties':{**{k:c(r[k]) for k in ['routeId','concept','family','lesson','skill']},'prerequisites':{'properties':{k:c(r['prerequisites'][k]) for k in ['foundation','context']}},'probes':{'minItems':len(r['probes']),'maxItems':len(r['probes']),'prefixItems':[{'properties':{'id':c(p['id']),'generation':c(p['generation'])}} for p in r['probes']]}}})
row=base['$defs']['row'];row['anyOf']=cases;row['allOf']=[]
row['properties'].update(probes=ar({'$ref':'#/$defs/probe'},3,4),status=en('no-qualified','qualified-errors-only','single-clean','mixed-qualified','multiple-clean'),observed=i(0,4),horizons={'type':'array','minItems':3,'maxItems':3,'prefixItems':[{'allOf':[{'$ref':'#/$defs/horizon'},{'properties':{'days':c(d)}}]} for d in [1,7,30]],'items':False},**summary)
row['required']=list(row['properties'])
def count(spec,n):return {'contains':{'properties':spec},'minContains':n,'maxContains':n}
for n in range(5):
 for field,spec in [('qualified',{'qualified':c(True)}),('passed',{'qualified':c(True),'firstOutcome':c('clean')}),('observed',{'observations':i(1,50000)})]:
  row['allOf'].append(when({field:c(n)},{'probes':count(spec,n)}))
for status,rule in [('no-qualified',{'qualified':c(0),'passed':c(0)}),('qualified-errors-only',{'qualified':i(1,4),'passed':c(0)}),('single-clean',{'qualified':c(1),'passed':c(1)}),('multiple-clean',{'qualified':i(2,4),'passed':i(2,4)}),('mixed-qualified',{'qualified':i(2,4),'passed':i(1,3)})]:
 row['allOf'].append(when({'status':c(status)},rule))
row['allOf'].append(when({'passed':c(0)},{'firstCleanAt':c(None),'lastCleanAt':c(None),'cleanSpanMs':c(None)}))
schema=base;schema['$id']='https://worldsleaks.github.io/kanaforge/schemas/productive-coverage-v2-v1.schema.json';schema['$defs']['horizon']=horizon;schema['properties']['kind']=c('productive-coverage-v2-review');schema['properties']['limitations']=ar({'type':'string','maxLength':512},3,3)
# Each qualifying horizon is nested within the mapped first-encounter gap;
# constrain the selected minimum horizon against each individual probe.
schema['allOf']=[when({'minimumHorizon':c(d)},{'rows':{'items':{'properties':{'probes':{'items':{'if':{'properties':{'qualifiedHorizons':{'contains':c(d)}}},'then':{'properties':{'qualified':c(True)}},'else':{'properties':{'qualified':c(False)}}}}}}}}) for d in [1,7,30]]
row['properties']['routeId']=en(*[r['routeId'] for r in rows])
schema['properties']['rows']['maxItems']=11
schema['properties']['rows']['allOf']=[{'contains':{'properties':{'routeId':c(r['routeId'])}},'minContains':0,'maxContains':1} for r in rows]
# Verify exact horizon counts against nested qualifying probe records.
for j,d in enumerate([1,7,30]):
 for n in range(5):
  for key,spec in [('qualified',{'qualifiedHorizons':{'contains':c(d)}}),('passed',{'qualifiedHorizons':{'contains':c(d)},'firstOutcome':c('clean')})]:
   row['allOf'].append(when({'horizons':{'prefixItems':[{}]*j+[{'properties':{key:c(n)}}]}},{'probes':count(spec,n)}))
for q in range(5):
 for p in range(q+1):
  status='no-qualified' if q==0 else 'qualified-errors-only' if p==0 else 'mixed-qualified' if p!=q else 'single-clean' if p==1 else 'multiple-clean'
  row['allOf'].append(when({'qualified':c(q),'passed':c(p)},{'status':c(status)}))
p=root/'schemas/productive-coverage-v2-v1.schema.json';data=json.dumps(schema,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert p.read_text()==data
else:p.write_text(data)
