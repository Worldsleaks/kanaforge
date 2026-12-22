"""Reproduce the v1 cumulative report schema from the exact published catalogue."""
import json,sys,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
if sys.argv[1:] not in ([],['--check']):raise SystemExit('usage: build-cumulative-schema.py [--check]')
sample=json.loads(subprocess.check_output(['node','-e',"const k=require('./index.cjs');console.log(JSON.stringify(k.cumulativeEvidence.profile(k.stackIntegration.emptyOutcomeLedger(),{now:0})))"],cwd=root))
defs=json.loads((root/'schemas/competency-profile-v1.schema.json').read_text())['$defs']
def obj(props):return {'type':'object','additionalProperties':False,'required':list(props),'properties':props}
def num(maximum):return {'type':'integer','minimum':0,'maximum':maximum}
def arr(item,min_count,max_count):return {'type':'array','items':item,'minItems':min_count,'maxItems':max_count}
enum=lambda xs:{'enum':list(xs)}
ref=lambda key:{'$ref':'#/$defs/'+key}
states=list(sample['rows'][0]['adaptive']['counts'])
row=obj({'concept':enum(dict.fromkeys(r['concept'] for r in sample['rows'])),'lesson':{'type':'integer','minimum':1,'maximum':12},'skill':enum(['recognition','production']),
         'adaptive':obj({'status':enum(['needs-reinforcement','unconfirmed','no-current-difficulty','insufficient-evidence']),'counts':obj({state:num(162) for state in states})}),
         'foundation':ref('retentionSummary'),'context':ref('retentionSummary'),'holdout':ref('holdoutSummary'),'scenario':ref('holdoutSummary')})
defs['row']=row
def dim_bound(dimension,available):
    names=['observed','practiced','clean','weak','unconfirmed'] if dimension in ('foundation','context') else ['seen']
    horizons=['observed','confirmed','eligible'] if dimension in ('foundation','context') else ['eligible','attempted','passed']
    return {'properties':{'available':{'const':available},**{name:num(available) for name in names},'horizons':{'properties':{str(day):{'properties':{name:num(available) for name in horizons}} for day in (1,7,30)}}}}
positions=[]
for r in sample['rows']:
    count=sum(r['adaptive']['counts'].values())
    props={'concept':{'const':r['concept']},'lesson':{'const':r['lesson']},'skill':{'const':r['skill']},
           'adaptive':{'properties':{'counts':{'properties':{state:num(count) for state in states}}}}}
    for dim in ['foundation','context','holdout','scenario']:
        available=r[dim]['available']
        name=('retentionBound' if dim in ('foundation','context') else 'holdoutBound')+str(available)
        if name not in defs:defs[name]=dim_bound(dim,available)
        props[dim]=ref(name)
    positions.append({'$ref':'#/$defs/row','properties':props})
x={'$schema':'https://json-schema.org/draft/2020-12/schema','title':'KanaForge cumulative evidence (canonical ledger) v1',**obj({
    'schemaVersion':{'const':'1.0.0'},'stage':enum(['beginner','expanded']),'lesson':{'type':'integer','minimum':1,'maximum':12},'asOf':num(9007199254740991),'ledgerEvents':num(50000),'horizons':{'const':[1,7,30]},
    'rows':{**arr(ref('row'),6,72),'prefixItems':positions},'limitations':arr({'type':'string','minLength':1},4,4)}),'$defs':defs}
x['allOf']=[]
for lesson in range(1,13):
    n=sum(r['lesson']<=lesson for r in sample['rows'])
    x['allOf'].append({'if':{'properties':{'lesson':{'const':lesson}}},'then':{'properties':{'rows':{'minItems':n,'maxItems':n}}}})
target=root/'schemas/cumulative-evidence-v1.schema.json'
expected=json.dumps(x,indent=2,ensure_ascii=False)+'\n'
if sys.argv[1:]:
    if target.read_text()!=expected:raise SystemExit('stale cumulative schema')
else:target.write_text(expected)
print('cumulative-evidence-v1 schema '+('verified' if sys.argv[1:] else 'generated'))
