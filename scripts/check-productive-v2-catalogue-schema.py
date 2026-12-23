import json,copy,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
a=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./index.cjs').productiveCoverageV2.auditCatalogue()))"],cwd=root))
schema=json.loads((root/'schemas/productive-coverage-v2-catalogue-audit-v1.schema.json').read_text())
Draft202012Validator.check_schema(schema);v=Draft202012Validator(schema);v.validate(a)
def reject(fn):
    b=copy.deepcopy(a);fn(b);assert not v.is_valid(b)
reject(lambda b:b.update(difficulty='calibrated'))
reject(lambda b:b['routes'][0].update(holdouts=999))
reject(lambda b:b['routes'][0].update(answers=['leak']))
reject(lambda b:b['coveredConcepts'].pop())
reject(lambda b:b['routes'].__setitem__(1,b['routes'][0]))
print('V2 catalogue audit: five corruptions rejected')
