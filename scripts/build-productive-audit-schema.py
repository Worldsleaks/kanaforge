import json,sys,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
r=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./index.cjs').productiveAssessment.auditCatalogue()))"],cwd=root))
# Fixed editorial catalogue snapshot; the generation check detects changed
# rows and overlap counts. Learner results never belong in this contract.
schema={'$schema':'https://json-schema.org/draft/2020-12/schema','$id':'https://worldsleaks.github.io/kanaforge/schemas/productive-context-catalogue-audit-v1.schema.json','type':'object','additionalProperties':False,'required':list(r),'properties':{'schemaVersion':{'const':'1.0.0'},'kind':{'const':'productive-context-catalogue-audit'},'rows':{'const':r['rows']},'limitations':{'const':r['limitations']}}}
p=root/'schemas/productive-context-catalogue-audit-v1.schema.json';data=json.dumps(schema,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert p.read_text()==data
else:p.write_text(data)
print('Productive editorial audit schema generated/verified')
