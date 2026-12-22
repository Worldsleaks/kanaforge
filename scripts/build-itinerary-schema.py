"""Generate new itinerary schema from strengthened longitudinal schema and canonical anchor catalogue."""
import json,sys,subprocess,itertools
from pathlib import Path
root=Path(__file__).resolve().parents[1]
s=json.loads((root/'schemas/cumulative-longitudinal-plan-v1.schema.json').read_text())
s['title']='KanaForge cumulative itinerary plan v1'
p=s['properties'];p['kind']={'const':'cumulative-itinerary-plan'}
def integer(low,high):return {'type':'integer','minimum':low,'maximum':high}
def record(properties):return {'type':'object','additionalProperties':False,'required':list(properties),'properties':properties}
def prop(k,v):return {'properties':{k:v}}
def cond(k,v,then):return {'if':prop(k,{'const':v}),'then':{'properties':then}}
def contains(group,n):return {'contains':group,'minContains':0,'maxContains':n}
anchors=json.loads(subprocess.check_output(['node','-e',"const k=require('./index.cjs');console.log(JSON.stringify(k.grammarAdaptive.catalogue().flatMap(c=>c.items.filter(q=>q.kind==='anchor'))))"],cwd=root))
p['introductionLimit']=integer(0,8);p['totalNewCount']=integer(0,8)
s['$defs']['introduction']=record({'id':{'enum':[q['id'] for q in anchors]},'concept':{'enum':sorted({q['concept'] for q in anchors})},'lesson':integer(1,12),'skill':{'enum':['recognition','production']},'reason':{'const':'unseen-curriculum-anchor'}})
groups=[]
for c in sorted({q['concept'] for q in anchors}):
 for skill in ['recognition','production']:
  items=[q for q in anchors if q['concept']==c and q['skill']==skill];group={'properties':{'concept':{'const':c},'skill':{'const':skill}}};groups.append(group)
  s['$defs']['introduction'].setdefault('allOf',[]).append({'if':group,'then':{'properties':{'id':{'enum':[q['id'] for q in items]},'lesson':{'const':items[0]['lesson']}}}})
p['introductions']={'type':'array','maxItems':8,'uniqueItems':True,'items':{'$ref':'#/$defs/introduction'}}
def coverage_skill():
 row=record({'available':{'const':6},'encountered':integer(0,6),'observed':integer(0,6),'unseen':integer(0,6)})
 row['allOf']=[cond('encountered',n,{'observed':{'maximum':n},'unseen':{'const':6-n}}) for n in range(7)]
 return row
s['$defs']['anchorCoverage']=record({'lesson':integer(1,12),'recognition':coverage_skill(),'production':coverage_skill()})
p['coverage']={'type':'array','minItems':1,'maxItems':12,'prefixItems':[{'allOf':[{'$ref':'#/$defs/anchorCoverage'},prop('lesson',{'const':i})]} for i in range(1,13)],'items':False}
p['nextLesson']={'anyOf':[{'type':'null'},integer(1,12)]}
s['required']=list(p)
rules=s['allOf']
# All arrays share the same session capacity; use compact maximum-capacity
# combinations instead of repeating every conditional case.
for n in range(1,9):
 combos=[]
 for a in range(min(4,n)+1):
  for b in range(n-a+1):
   for c in range(n-a-b+1):
    combos.append({'properties':{k:{'maxItems':x} for k,x in zip(['assessment','practice','recovery','introductions'],[a,b,c,n-a-b-c])}})
 rules.append({'if':prop('limit',{'const':n}),'then':{'anyOf':combos}})
for n in range(9):
 rules.append(cond('introductionLimit',n,{'introductions':{'maxItems':n}}))
 rules.append(cond('newLimit',n,{'totalNewCount':{'maximum':n},'introductionLimit':{'maximum':n}}))
 for length in range(9-n):
  rules.append({'if':{'properties':{'newCount':{'const':n},'introductions':{'minItems':length,'maxItems':length}}},'then':prop('totalNewCount',{'const':n+length})})
for n in range(1,13):
 rules.append(cond('lesson',n,{'coverage':{'minItems':n,'maxItems':n},'nextLesson':{'anyOf':[{'type':'null'},integer(1,n)]}}))
 complete={'properties':{skill:prop('unseen',{'const':0}) for skill in ['recognition','production']}}
 rules.append({'if':prop('nextLesson',{'const':n}),'then':{'properties':{'introductions':{'items':prop('lesson',{'const':n})},'coverage':{'minItems':n,'prefixItems':[complete]*(n-1)+[{'not':complete}]}}}})
rules.append(cond('nextLesson',None,{'introductions':{'maxItems':0},'coverage':{'prefixItems':[{'properties':{skill:prop('unseen',{'const':0}) for skill in ['recognition','production']}}]*12}}))
for group in groups:
 rules.append(prop('introductions',contains(group,1)))
 for kind in ['practice','recovery']:
  rules.append({'if':prop(kind,{'contains':group}),'then':prop('introductions',contains(group,0))})
for c in s['$defs']['waitingProbe']['properties']['concept']['enum']:
 group=prop('concept',{'const':c})
 rules.append({'if':prop('assessment',{'contains':group}),'then':prop('introductions',contains(group,0))})
 rules.append({'if':{'properties':{'protectWaiting':{'const':True},'waiting':{'contains':group}}},'then':prop('introductions',contains(group,0))})
rules.append(cond('ledgerEvents',0,{'coverage':{'prefixItems':[{'properties':{skill:prop('encountered',{'const':0}) for skill in ['recognition','production']}}]*12}}))
# Generated artifact is compact; source generator is the human-readable contract.
out=root/'schemas/cumulative-itinerary-plan-v1.schema.json';encoded=json.dumps(s,ensure_ascii=False,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert out.read_text()==encoded,'itinerary schema drift'
else:out.write_text(encoded)
print('Itinerary schema generated/verified')
