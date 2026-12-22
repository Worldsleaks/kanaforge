"""Validate emitted adaptive profile/plan schema and static membership."""
import json, subprocess
from pathlib import Path
from jsonschema import Draft202012Validator
root=Path(__file__).resolve().parents[1]
script=r"""const G=require('./index.cjs').grammarAdaptive,T=40*86400000,c=G.catalogue()[0],p=c.items[0],e=(x,id,extra={})=>({id,x,time:T,kind:'answer',ok:false,rate:'again',assisted:false,...extra});const cases=[[],[e(p.id,'a')],[e(p.id,'a',{assisted:true})],[e(p.id,'a',{rate:'bad'})],[e(p.id,'a',{kind:'exposure'})],G.catalogue().flatMap(c=>c.items.map((p,i)=>e(p.id,c.concept+'-'+i)))];console.log(JSON.stringify({profile:cases.map(x=>G.profile(x,{now:T})),plan:cases.map(x=>G.plan(x,{now:T,limit:8,newLimit:8}))}));"""
outputs=json.loads(subprocess.check_output(['node','-e',script],cwd=root))
for kind,rows in outputs.items():
 schema=json.loads((root/f'schemas/grammar-adaptive-{kind}-v1.schema.json').read_text());Draft202012Validator.check_schema(schema);v=Draft202012Validator(schema)
 for i,row in enumerate(rows):
  v.validate(row);assert not v.is_valid({**row,'history':[]})
  key='rows' if kind=='profile' else 'selected'
  if row[key]:
   x=row[key][0];other='production' if x['skill']=='recognition' else 'recognition'
   for extra in ({'skill':other},{'lesson':12 if x['lesson']!=12 else 1},{'concept':'invented'},{'response':'secret'}):
    assert not v.is_valid({**row,key:[{**x,**extra}]+row[key][1:]})
   if kind=='plan':
    for extra in ({'id':'@kf:probe.p340.distance'},{'sourceId':'@kf:g1.l12.obligation.1'},{'difficulty':'clean'}):assert not v.is_valid({**row,key:[{**x,**extra}]+row[key][1:]})
   else:
    for extra in ({'id':'@kf:probe.p340.distance'},{'state':'unseen','lastExposureAt':1},{'kind':'context' if x['items'][0]['kind']!='context' else 'anchor'}):
     assert not v.is_valid({**row,key:[{**x,'items':[{**x['items'][0],**extra}]+x['items'][1:]}]+row[key][1:]})
  print(f'grammar-adaptive {kind} case {i+1}: valid')
  if kind=='profile':
   assert not v.is_valid({**row,'rows':[row['rows'][0]]+row['rows'][:-1]})
   assert not v.is_valid({**row,'lesson':1})
   first=row['rows'][0]
   wrong_counts={**first['counts'],'unseen':first['counts']['unseen']+1}
   assert not v.is_valid({**row,'rows':[{**first,'counts':wrong_counts}]+row['rows'][1:]})
   wrong_status='needs-reinforcement' if first['status']!='needs-reinforcement' else 'insufficient-evidence'
   assert not v.is_valid({**row,'rows':[{**first,'status':wrong_status}]+row['rows'][1:]})
  else:
   assert not v.is_valid({**row,'newCount':row['newCount']+1})
   if row['selected']:
    assert not v.is_valid({**row,'selected':[row['selected'][0]]*2,'available':2,'newCount':2 if row['selected'][0]['reason']=='new' else 0})
    assert not v.is_valid({**row,'available':0})
