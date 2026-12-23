import json,copy,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1];s=json.loads((root/'schemas/productive-coverage-catalogue-v1.schema.json').read_text());Draft202012Validator.check_schema(s);v=Draft202012Validator(s)
r=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./index.cjs').productiveCoverage.auditCatalogue()))"],cwd=root));v.validate(r)
def reject(fn):q=copy.deepcopy(r);fn(q);assert not v.is_valid(q)
reject(lambda q:q['rows'][4].update(newContexts=4))
reject(lambda q:q['rows'][4].update(difficulty='equivalent'))
reject(lambda q:q['rows'][4].update(otherRouteCues=['dictionary-form']))
reject(lambda q:q['rows'][4].update(addedVisibleCueCount=-1))
reject(lambda q:q['rows'][4].update(answers=['private']))
reject(lambda q:q['coveredConcepts'].pop())
print('Coverage catalogue schema: six corruptions rejected')
