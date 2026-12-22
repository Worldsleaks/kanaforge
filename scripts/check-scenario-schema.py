"""Validate emitted isolated scenario profiles and plans, including invalid extensions."""
import json
from pathlib import Path
import subprocess
from jsonschema import Draft202012Validator

root = Path(__file__).resolve().parents[1]
script = r"""
const S=require('./index.cjs').scenarioAssessment,D=86400000;
const e=(x,id,time,extra={})=>({id,x,time,kind:'answer',ok:true,rate:'good',assisted:false,...extra});
const all=S.catalogue(),p=all[0],h=[e(p.foundation,'f',0),e(p.context,'c',D)],a=e(p.id,'a',8*D);
const full=all.flatMap(q=>[e(q.foundation,'f-'+q.id,0),e(q.context,'c-'+q.id,D)]);
const scenarios=[[],h,[...h,a],[...h,{...a,ok:false,rate:'again'}],[...h,{...a,assisted:true}],[...h,{...a,kind:'skip'}],full];
console.log(JSON.stringify({profile:scenarios.map(x=>S.profile(x,{now:40*D})),plan:scenarios.map(x=>S.plan(x,{now:40*D}))}));
"""
for kind, rows in json.loads(subprocess.check_output(['node','-e',script],cwd=root)).items():
    schema=json.loads((root/f'schemas/scenario-assessment-{kind}-v1.schema.json').read_text())
    Draft202012Validator.check_schema(schema)
    validator=Draft202012Validator(schema)
    for i, row in enumerate(rows):
        validator.validate(row)
        assert not validator.is_valid({**row,'history': []})
        key='rows' if kind=='profile' else 'selected'
        if row[key]:
            item=row[key][0]
            other_skill='production' if item['skill']=='recognition' else 'recognition'
            for extra in ({'id':'@kf:probe.p300.distance'},{'scene':'unknown'},{'answer':'secret'},{'skill':other_skill},{'lesson':12},{'routeId':'invented'},{'concept':'g1.l07.progressive' if item['concept']!='g1.l07.progressive' else 'g1.l02.location'}):
                assert not validator.is_valid({**row,key:[{**item,**extra}]})
            if kind=='profile':
                for extra in ({'observations':0,'firstOutcome':'clean'},{'observations':1,'firstOutcome':'unseen'},{'observations':1,'firstOutcome':'assisted','qualifiedHorizons':[1]},{'eligibleHorizons':[30]},{'observations':1,'firstOutcome':'clean','eligibleHorizons':[1]}):
                    assert not validator.is_valid({**row,key:[{**item,**extra}]})
        print(f'scenario-assessment {kind} case {i+1}: valid')
