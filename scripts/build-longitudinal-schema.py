"""Generate longitudinal plan schema; keep every prior progression constraint."""
import copy,json,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
s=json.loads((root/'schemas/cumulative-progression-plan-v1.schema.json').read_text())
s['title']='KanaForge cumulative longitudinal plan v1'
p=s['properties'];p['kind']={'const':'cumulative-longitudinal-plan'}
def integer(low,high):return {'type':'integer','minimum':low,'maximum':high}
def record(properties):return {'type':'object','additionalProperties':False,'required':list(properties),'properties':properties}
def prop(k,v):return {'properties':{k:v}}
def cond(k,v,then):return {'if':prop(k,{'const':v}),'then':{'properties':then}}
def contains(k,v,maxi):return {'contains':prop(k,{'const':v}),'minContains':0,'maxContains':maxi}
p['recoveryLimit']=integer(0,8)
# Reuse portable ordinary membership from the progression practice definition.
ordinary=copy.deepcopy(s['$defs']['selection'])
rp=ordinary['properties'];rp={k:rp[k] for k in ['id','concept','lesson','skill']}
rp.update(reason={'const':'stale-due'},elapsedMs=integer(30*86400000+1,9007199254740991))
s['$defs']['recovery']=record(rp)
# Copy the legacy tuple membership constraints for id/concept/lesson/skill only.
for rule in ordinary.get('allOf',[]):
 if set(rule.get('if',{}).get('properties',{}))=={'concept','skill'}:
  q=copy.deepcopy(rule)
  if 'properties' in q.get('then',{}):
   q['then']['properties']={k:v for k,v in q['then']['properties'].items() if k in rp}
  s['$defs']['recovery'].setdefault('allOf',[]).append(q)
p['recovery']={'type':'array','maxItems':8,'uniqueItems':True,'items':{'$ref':'#/$defs/recovery'}}
def window(h):
 row=record({'horizon':{'const':h},'atOrAbove':integer(0,14),'below':integer(0,14),'nextInMs':{'anyOf':[{'type':'null'},integer(1,h*86400000)]}})
 row['allOf']=[cond('below',0,{'nextInMs':{'type':'null'}}),{'if':prop('below',{'minimum':1}),'then':prop('nextInMs',integer(1,h*86400000))}]
 return row
p['windows']={'type':'array','maxItems':3,'prefixItems':[window(h) for h in [1,7,30]],'items':False}
s['required']=list(p)
rules=s['allOf']
rules.append(cond('assessmentLimit',0,{'windows':{'maxItems':0}}))
rules.append({'if':prop('assessmentLimit',{'minimum':1}),'then':prop('windows',{'minItems':3})})
rules.append(cond('ledgerEvents',0,{'recovery':{'maxItems':0}}))
for n in range(9):rules.append(cond('recoveryLimit',n,{'recovery':{'maxItems':n}}))
for lesson in range(1,13):rules.append(cond('lesson',lesson,{'recovery':{'items':prop('lesson',{'maximum':lesson})}}))
for limit in range(1,9):
 rules.append(cond('limit',limit,{'recoveryLimit':{'maximum':limit}}))
 for a in range(min(limit,4)+1):
  for b in range(limit-a+1):
   rules.append({'if':{'properties':{'limit':{'const':limit},'assessment':{'minItems':a,'maxItems':a},'practice':{'minItems':b,'maxItems':b}}},'then':prop('recovery',{'maxItems':limit-a-b})})
for concept in s['$defs']['waitingProbe']['properties']['concept']['enum']:
 rules.append({'if':{'properties':{'protectWaiting':{'const':True},'waiting':{'contains':prop('concept',{'const':concept})}}},'then':prop('recovery',contains('concept',concept,0))})
for rule in s['$defs']['recovery'].get('allOf',[]):
 group=rule['if'];group_limit={'contains':group,'minContains':0,'maxContains':1}
 rules.append(prop('recovery',group_limit))
 rules.append({'if':prop('practice',{'contains':group}),'then':prop('recovery',{'contains':group,'minContains':0,'maxContains':0})})
for concept in s['$defs']['waitingProbe']['properties']['concept']['enum']:
 rules.append({'if':prop('assessment',{'contains':prop('concept',{'const':concept})}),'then':prop('recovery',contains('concept',concept,0))})
# Conditional windows are nested counts over the same prepared set, <=14.
# Compact reusable total definitions avoid expanding the same tuple repeatedly.
def pair(a,b):return {'properties':{'atOrAbove':{'const':a},'below':{'const':b}}}
def at(index,rule):
 return {'prefixItems':[{}]*index+[rule],'minItems':index+1}
for total in range(15):
 s['$defs']['windowTotal'+str(total)]={'anyOf':[pair(a,total-a) for a in range(total+1)]}
rules.append({'if':prop('assessmentLimit',{'minimum':1}),'then':prop('windows',{'anyOf':[{'prefixItems':[{'$ref':'#/$defs/windowTotal'+str(total)}]*3} for total in range(15)]})})
for i in [0,1]:
 for n in range(15):
  rules.append({'if':prop('windows',at(i,prop('atOrAbove',{'const':n}))),'then':prop('windows',at(i+1,prop('atOrAbove',{'maximum':n})))})
rules.append(cond('ledgerEvents',0,{'windows':{'items':False,'prefixItems':[pair(0,0)]*3}}))
for i,h in enumerate([1,7,30]):
 for n in range(15):
  rules.append({'if':{'properties':{'minimumHorizon':{'const':h},'windows':at(i,prop('below',{'const':n}))}},'then':prop('waiting',{'minItems':n,'maxItems':n})})
  rules.append({'if':{'properties':{'minimumHorizon':{'const':h},'windows':at(i,prop('atOrAbove',{'const':n}))}},'then':prop('assessment',{'maxItems':n})})
# Remaining cross-field relations (matching tuples, prepared windows and
# runtime cue graph) are authoritatively validated by the planner.
out=root/'schemas/cumulative-longitudinal-plan-v1.schema.json'
encoded=json.dumps(s,ensure_ascii=False,indent=2)+'\n'
if '--check' in sys.argv:assert out.read_text()==encoded,'longitudinal schema drift'
else:out.write_text(encoded)
print('Longitudinal schema generated/verified')
