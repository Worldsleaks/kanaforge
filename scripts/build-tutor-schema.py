"""Generate tutor contract from itinerary, retaining its existing constraints."""
import json,sys,copy
from pathlib import Path
root=Path(__file__).resolve().parents[1]
s=json.loads((root/'schemas/cumulative-itinerary-plan-v1.schema.json').read_text())
s['title']='KanaForge cumulative tutor plan v1';p=s['properties'];p['kind']={'const':'cumulative-tutor-plan'}
def integer(lo,hi):return {'type':'integer','minimum':lo,'maximum':hi}
def record(properties):return {'type':'object','additionalProperties':False,'required':list(properties),'properties':properties}
def prop(k,v):return {'properties':{k:v}}
def cond(k,v,then):return {'if':prop(k,{'const':v}),'then':{'properties':then}}
def contains(group,n):return {'contains':group,'minContains':0,'maxContains':n}
p['gapLimit']=integer(0,8)
gap=copy.deepcopy(s['$defs']['introduction'])
gap['properties']['reason']={'enum':['encounter-without-observation','unconfirmed-observation']}
gap['properties']['review']={'enum':['due','untracked']}
gap['properties']['elapsedMs']=integer(0,9007199254740991);gap['required']=list(gap['properties'])
s['$defs']['gap']=gap
p['gaps']={'type':'array','maxItems':8,'uniqueItems':True,'items':{'$ref':'#/$defs/gap'}}
measure=record({k:integer(0,72) for k in ['target','observed','remaining']})
# Exact remaining = max(0, target - observed), with bounded counts.
measure['allOf']=[{'if':prop('target',{'const':n}),'then':{'anyOf':[{'properties':{'observed':integer(n,72),'remaining':{'const':0}}}]+[{'properties':{'observed':{'const':m},'remaining':{'const':n-m}}} for m in range(n)]}} for n in range(73)]
s['$defs']['weekMeasure']=measure
p['weekly']=record({'weekStart':integer(0,9007199254740991),**{skill:{'$ref':'#/$defs/weekMeasure'} for skill in ['recognition','production']}})
s['required']=list(p)
rules=s['allOf']
# Five arrays share a single capacity. Existing four-array constraints retained.
for n in range(1,9):
 combos=[]
 for a in range(min(4,n)+1):
  for b in range(n-a+1):
   for c in range(n-a-b+1):
    for d in range(n-a-b-c+1):
     combos.append({'properties':{k:{'maxItems':x} for k,x in zip(['assessment','practice','recovery','gaps','introductions'],[a,b,c,d,n-a-b-c-d])}})
 rules.append({'if':prop('limit',{'const':n}),'then':{'anyOf':combos,'properties':{'gapLimit':integer(0,n)}}})
for n in range(9):rules.append(cond('gapLimit',n,{'gaps':{'maxItems':n}}))
for n in range(1,13):
 rules.append(cond('lesson',n,{'gaps':{'items':prop('lesson',integer(1,n))},'weekly':{'properties':{skill:{'properties':{k:integer(0,6*n) for k in ['target','observed','remaining']}} for skill in ['recognition','production']}}}))
for item in gap['allOf']:
 group=item['if']
 rules.append(prop('gaps',contains(group,1)))
 for kind in ['practice','recovery','introductions']:
  rules.append({'if':prop(kind,{'contains':group}),'then':prop('gaps',contains(group,0))})
for c in s['$defs']['waitingProbe']['properties']['concept']['enum']:
 group=prop('concept',{'const':c})
 rules.append({'if':prop('assessment',{'contains':group}),'then':prop('gaps',contains(group,0))})
 rules.append({'if':{'properties':{'protectWaiting':{'const':True},'waiting':{'contains':group}}},'then':prop('gaps',contains(group,0))})
rules.append(cond('ledgerEvents',0,{'gaps':{'maxItems':0},'weekly':{'properties':{skill:prop('observed',{'const':0}) for skill in ['recognition','production']}}}))
for n in range(1,72):
 rules.append(cond('ledgerEvents',n,{'weekly':{'properties':{skill:prop('observed',integer(0,n)) for skill in ['recognition','production']}}}))
# Timing relationships, trust, and actual ledger/anchor membership are enforced by the runtime.
out=root/'schemas/cumulative-tutor-plan-v1.schema.json';encoded=json.dumps(s,ensure_ascii=False,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert out.read_text()==encoded,'tutor schema drift'
else:out.write_text(encoded)
print('Tutor schema generated/verified')
