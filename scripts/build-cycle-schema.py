"""Generate bounded cycle contract embedding the tutor schema unchanged."""
import json,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
session=json.loads((root/'schemas/cumulative-tutor-plan-v1.schema.json').read_text())
defs=session.pop('$defs');session.pop('$schema');session.pop('title')
def integer(lo,hi):return {'type':'integer','minimum':lo,'maximum':hi}
def record(properties):return {'type':'object','additionalProperties':False,'required':list(properties),'properties':properties}
def prop(k,v):return {'properties':{k:v}}
def cond(k,v,then):return {'if':prop(k,{'const':v}),'then':{'properties':then}}
skills=['recognition','production'];bound=72
m=record({k:integer(0,bound) for k in ['target','observed','remaining','observedBeforeWeek','firstObservedThisWeek','weeklyCap','weeklyTarget','unallocatedAtWeekStart']})
m['allOf']=[cond('observed',n,{'observedBeforeWeek':integer(0,n),'firstObservedThisWeek':integer(0,n)}) for n in range(bound+1)]
m['allOf'] += [cond('weeklyCap',n,{'weeklyTarget':integer(0,n)}) for n in range(bound+1)]
m['allOf'] += [cond('target',n,{'remaining':integer(0,n),'weeklyTarget':integer(0,n),'unallocatedAtWeekStart':integer(0,n)}) for n in range(bound+1)]
# Exact remaining and sum of before/current observations.
m['allOf'] += [{'if':prop('observed',{'const':n}),'then':{'anyOf':[{'properties':{'observedBeforeWeek':{'const':b},'firstObservedThisWeek':{'const':n-b}}} for b in range(n+1)]}} for n in range(bound+1)]
defs['weekArithmetic']={'allOf':defs['weekMeasure'].pop('allOf')}
defs['weekMeasure']['allOf']=[{'$ref':'#/$defs/weekArithmetic'}]
m['allOf'].append({'$ref':'#/$defs/weekArithmetic'})
defs['cycleMeasure']=m
w=record({'observed':integer(0,bound),'firstObserved':integer(0,bound)})
w['allOf']=[cond('observed',n,{'firstObserved':integer(0,n)}) for n in range(bound+1)]
defs['cycleWeek']=record({'week':integer(1,6),**{skill:w for skill in skills}})
cycle=record({'start':integer(0,9007199254740991),'weeks':integer(2,6),'currentWeek':integer(1,6),'weekStart':integer(0,9007199254740991),'weeksRemaining':integer(1,6),**{skill:{'$ref':'#/$defs/cycleMeasure'} for skill in skills},'elapsedWeeks':{'type':'array','minItems':1,'maxItems':6,'prefixItems':[{'allOf':[{'$ref':'#/$defs/cycleWeek'},prop('week',{'const':i})]} for i in range(1,7)],'items':False}})
cycle['allOf']=[cond('currentWeek',n,{'elapsedWeeks':{'minItems':n,'maxItems':n},'weeks':integer(max(2,n),6)}) for n in range(1,7)]
cycle['allOf'] += [{'if':{'properties':{'weeks':{'const':w},'currentWeek':{'const':n}}},'then':prop('weeksRemaining',{'const':w-n+1})} for w in range(2,7) for n in range(1,w+1)]
s={'$schema':'https://json-schema.org/draft/2020-12/schema','title':'KanaForge cumulative study cycle plan v1',**record({'schemaVersion':{'const':'1.0.0'},'kind':{'const':'cumulative-study-cycle-plan'},'cycle':cycle,'session':session,'limitations':{'type':'array','minItems':3,'maxItems':3,'items':{'type':'string','maxLength':512}}}),'$defs':defs}
# Scope bounds across the nested session and cycle; temporal and history proof remain runtime checks.
s['allOf']=[{'if':prop('session',prop('lesson',{'const':n})),'then':prop('cycle',{'properties':{**{skill:{'properties':{k:integer(0,6*n) for k in m['properties']}} for skill in skills},'elapsedWeeks':{'items':{'properties':{skill:{'properties':{k:integer(0,6*n) for k in w['properties']}} for skill in skills}}}}})} for n in range(1,13)]
# Weekly effort target and actual observation count must agree with the
# nested tutor view. Cross-link target and current week's observation row.
for skill in skills:
 for n in range(73):
  s['allOf'].append({'if':prop('cycle',prop(skill,prop('weeklyTarget',{'const':n}))),'then':prop('session',prop('weekly',prop(skill,prop('target',{'const':n}))))})
 for week in range(1,7):
  for n in range(73):
   s['allOf'].append({'if':{'properties':{'cycle':prop('currentWeek',{'const':week}),'session':prop('weekly',prop(skill,prop('observed',{'const':n})))}},
    'then':prop('cycle',prop('elapsedWeeks',{'prefixItems':[{}]*(week-1)+[prop(skill,prop('observed',{'const':n}))]}))})
out=root/'schemas/cumulative-study-cycle-plan-v1.schema.json';encoded=json.dumps(s,ensure_ascii=False,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert out.read_text()==encoded,'cycle schema drift'
else:out.write_text(encoded)
print('Study cycle schema generated/verified')
