import json,sys,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def obj(p,**e):return dict(type='object',additionalProperties=False,required=list(p),properties=p,**e)
def i(lo,hi):return {'type':'integer','minimum':lo,'maximum':hi}
def en(*v):return {'enum':list(v)}
def c(v):return {'const':v}
def ar(v,lo,hi):return {'type':'array','items':v,'minItems':lo,'maxItems':hi}
report=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./index.cjs').productiveCoverage.auditCatalogue()))"],cwd=root))
fixed=['routeId','concept','lesson','contexts','newContexts','comparison','difficulty','verbClasses']
def row(r):
 return obj({**{key:c(r[key]) for key in fixed},**{key:i(0,50000) for key in ['mappedCueCount','exactAnswerCueCount','visibleTextCueCount','addedVisibleCueCount','totalCueCount']},'otherRouteCues':{**ar(en(*[q['routeId'] for q in report['rows'] if q['routeId']!=r['routeId']]),0,6),'uniqueItems':True}})
schema={'$schema':'https://json-schema.org/draft/2020-12/schema','$id':'https://worldsleaks.github.io/kanaforge/schemas/productive-coverage-catalogue-v1.schema.json',**obj({'schemaVersion':c('1.0.0'),'kind':c('productive-coverage-catalogue-audit'),'coveredConcepts':c(report['coveredConcepts']),'uncoveredConcepts':c(report['uncoveredConcepts']),'rows':{'type':'array','minItems':7,'maxItems':7,'prefixItems':[row(r) for r in report['rows']],'items':False},'limitations':ar({'type':'string','maxLength':512},3,3)})}
p=root/'schemas/productive-coverage-catalogue-v1.schema.json';data=json.dumps(schema,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert p.read_text()==data
else:p.write_text(data)
