"""Materialize the separate progression v1 schema from the frozen session schema."""
import json,sys,copy
from pathlib import Path
root=Path(__file__).resolve().parents[1]
s=json.loads((root/'schemas/cumulative-session-plan-v1.schema.json').read_text())
s['title']='KanaForge cumulative progression plan v1'
p=s['properties'];p['kind']={'const':'cumulative-progression-plan'};p['minimumHorizon']=p.pop('horizon');p['protectWaiting']={'type':'boolean'}
waiting=copy.deepcopy(s['$defs']['probe']);w=waiting['properties']
del w['horizon'],w['reason'];w['remainingMs']={'type':'integer','minimum':1,'maximum':2592000000};w['protectedByPolicy']={'type':'boolean'}
waiting['required']=list(w);s['$defs']['waitingProbe']=waiting
p['waiting']={'type':'array','items':{'$ref':'#/$defs/waitingProbe'},'maxItems':14,'uniqueItems':True}
s['required']=list(p)
rules=s['allOf']=[r for r in s['allOf'] if 'horizon' not in r.get('if',{}).get('properties',{})]
def prop(key,value):return {'properties':{key:value}}
def cond(key,value,then):return {'if':prop(key,{'const':value}),'then':{'properties':then}}
def contains(key,value,maximum):return {'contains':prop(key,{'const':value}),'minContains':0,'maxContains':maximum}
for lesson in range(1,13):rules.append(cond('lesson',lesson,{'waiting':{'items':prop('lesson',{'maximum':lesson})}}))
for h in [1,7,30]:rules.append(cond('minimumHorizon',h,{'assessment':{'items':prop('horizon',{'enum':[v for v in [1,7,30] if v>=h]})},'waiting':{'items':prop('remainingMs',{'maximum':h*86400000})}}))
for b in [True,False]:rules.append(cond('protectWaiting',b,{'waiting':{'items':prop('protectedByPolicy',{'const':b})}}))
rules.append(cond('assessmentLimit',0,{'waiting':{'maxItems':0}}))
rules.append(cond('ledgerEvents',0,{k:{'maxItems':0} for k in ['assessment','practice','waiting']}))
for id in w['id']['enum']:
    rules.append(prop('waiting',contains('id',id,1)))
    rules.append({'if':prop('waiting',{'contains':prop('id',{'const':id})}),'then':prop('assessment',contains('id',id,0))})
for c in w['concept']['enum']:
    rules.append({'if':{'properties':{'protectWaiting':{'const':True},'waiting':{'contains':prop('concept',{'const':c})}}},'then':{'properties':{k:contains('concept',c,0) for k in ['assessment','practice']}}})
out=root/'schemas/cumulative-progression-plan-v1.schema.json';encoded=json.dumps(s,ensure_ascii=False,indent=2)+'\n'
if '--check' in sys.argv:
    if out.read_text()!=encoded:raise SystemExit('cumulative progression schema drift')
    print('cumulative progression schema verified')
else:out.write_text(encoded)
