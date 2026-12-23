import json,sys,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
a=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./index.cjs').productiveCoverageV2.auditCatalogue()))"],cwd=root))
def obj(properties,**extra):return dict(type='object',additionalProperties=False,required=list(properties),properties=properties,**extra)
def c(v):return {'const':v}
def ar(items,lo,hi):return dict(type='array',uniqueItems=True,items=items,minItems=lo,maxItems=hi)
def en(values):return {'enum':values}
def i(lo,hi):return dict(type='integer',minimum=lo,maximum=hi)
routes=a['routes'];ids=[r['routeId'] for r in routes]
cases=[]
for r in routes:
    props={k:c(v) for k,v in r.items() if k not in ('tasks','otherRouteCues')}
    props['tasks']=ar(en(r['tasks']),len(r['tasks']),len(r['tasks']))
    other=r['otherRouteCues']
    props['otherRouteCues']=ar({'oneOf':[obj({'routeId':c(q['routeId']),'count':c(q['count'])}) for q in other]} if other else {},len(other),len(other))
    cases.append(obj(props))
out={'$schema':'https://json-schema.org/draft/2020-12/schema','$id':'https://worldsleaks.github.io/kanaforge/schemas/productive-coverage-v2-catalogue-audit-v1.schema.json',**obj({
    'schemaVersion':c('1.0.0'),'kind':c(a['kind']),'difficulty':c('not-calibrated'),
    'coveredConcepts':ar(en(a['coveredConcepts']),len(a['coveredConcepts']),len(a['coveredConcepts'])),
    'uncoveredConcepts':ar(en(a['uncoveredConcepts']),len(a['uncoveredConcepts']),len(a['uncoveredConcepts'])),
    'routes':{**ar({'oneOf':cases},len(routes),len(routes)),'allOf':[{'contains':{'properties':{'routeId':c(x)}},'minContains':1,'maxContains':1} for x in ids]}
})}
p=root/'schemas/productive-coverage-v2-catalogue-audit-v1.schema.json';s=json.dumps(out,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert p.read_text()==s
else:p.write_text(s)
