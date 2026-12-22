import json,copy,subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1];s=json.loads((root/'schemas/productive-context-catalogue-audit-v1.schema.json').read_text());Draft202012Validator.check_schema(s);v=Draft202012Validator(s)
r=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./index.cjs').productiveAssessment.auditCatalogue()))"],cwd=root));v.validate(r)
def reject(fn):q=copy.deepcopy(r);fn(q);assert not v.is_valid(q)
reject(lambda q:q['rows'][0].update(difficulty='empirical'))
reject(lambda q:q['rows'][0]['items'][0].update(ordinaryAnswerOverlaps=0))
reject(lambda q:q['rows'][0]['items'][0].update(answers=['private']))
reject(lambda q:q['rows'][0].update(comparability='same-class-different-lexeme'))
reject(lambda q:q.update(learner='private'))
print('Productive editorial audit schema validated, five corruptions rejected')
