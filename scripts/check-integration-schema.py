"""Validate actual portable engine outputs using Draft 2020-12."""
import json
from pathlib import Path
import subprocess
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
script = r"""
const k=require('./index.cjs'),S=k.stackIntegration;
const handoffs=require('./test-fixtures/kotobabridge-handoff-native-v1.json').requests.map(r=>r.handoff);
const proposals=handoffs.map(h=>S.planHandoff([],h,{now:0,lesson:12}));
const make=(i,x,purpose,fields)=>S.validateOutcome({
  schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',
  curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,
  event:{id:'00000000-0000-4000-8000-'+String(i).padStart(12,'0'),x,time:i,...fields}
},{now:100});
const x='@kf:g1.l02.location.2',probe=k.novelAssessment.catalogue()[0].id;
const outcomes=[make(1,x,'practice',{kind:'answer',ok:true,rate:'good',assisted:false}),
make(2,x,'practice',{kind:'answer',ok:true,rate:'hard',assisted:true}),
make(3,x,'exam',{kind:'answer',ok:false,rate:'again',assisted:false}),
make(4,probe,'holdout',{kind:'answer',ok:true,rate:'easy',assisted:false}),
make(5,probe,'holdout',{kind:'skip'}),make(6,x,'practice',{kind:'exposure'})];
const reconciled=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),outcomes,{now:100});
console.log(JSON.stringify({'outcome-ledger':[reconciled.ledger],'outcome-reconciliation':[reconciled],'practice-handoff':handoffs,'practice-proposal':proposals,
'learning-outcome':outcomes,'normalized-outcome-batch':[S.normalizeOutcomeBatch([...outcomes,outcomes[0]],{now:100})]}));
"""
rows = json.loads(subprocess.check_output(["node", "-e", script], cwd=ROOT))
for kind, scenarios in rows.items():
    schema = json.loads((ROOT / f"schemas/{kind}-v1.schema.json").read_text())
    Draft202012Validator.check_schema(schema)
    validator = Draft202012Validator(schema)
    for row in scenarios:
        validator.validate(row)
        assert not validator.is_valid({**row, "history": []})
    if kind == "learning-outcome":
        row = scenarios[0]
        assert not validator.is_valid({**row, "event": {**row["event"], "ok": False}})
        assert not validator.is_valid({**row, "event": {**row["event"], "response": "private"}})
    print(f"{kind}: {len(scenarios)} actual payloads passed")
