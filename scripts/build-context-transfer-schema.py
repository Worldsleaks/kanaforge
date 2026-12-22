import json,sys,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def obj(p,**e):return dict(type='object',additionalProperties=False,required=list(p),properties=p,**e)
def i(lo,hi):return {'type':'integer','minimum':lo,'maximum':hi}
def en(*v):return {'enum':list(v)}
def c(v):return {'const':v}
def ar(v,lo,hi):return {'type':'array','items':v,'minItems':lo,'maxItems':hi}
def nullable(s):return {'oneOf':[s,{'type':'null'}]}
time=nullable(i(0,9007199254740991))
rows=json.loads(subprocess.check_output(['node','-e',"const k=require('./index.cjs');console.log(JSON.stringify(k.cumulativeEvidence.reviewContextTransfer(k.stackIntegration.emptyOutcomeLedger(),{now:0}).rows))"],cwd=root))
probe=obj({'id':{'type':'string'},'firstAt':time,'observations':i(0,50000),'firstOutcome':en('unseen','unconfirmed','exposure','assisted','clean','incorrect'),'qualified':{'type':'boolean'},'quietBeforeMs':time,'reason':en('unseen','conflicting-first-observation','simultaneous-related-cue','not-independent-answer','prerequisites-missing-or-unclean','quiet-interval-too-short','qualified')},allOf=[
 {'if':{'properties':{'observations':c(0)}},'then':{'properties':{'firstAt':c(None),'qualified':c(False),'quietBeforeMs':c(None),'firstOutcome':c('unseen'),'reason':c('unseen')}},'else':{'properties':{'firstAt':i(0,9007199254740991),'firstOutcome':{'not':c('unseen')},'reason':{'not':c('unseen')}}}},
 {'if':{'properties':{'qualified':c(True)}},'then':{'properties':{'firstOutcome':en('clean','incorrect'),'reason':c('qualified'),'quietBeforeMs':i(86400000,9007199254740991)}},'else':{'properties':{'reason':{'not':c('qualified')}}}}])
ref={'$ref':'#/$defs/probe'}
cases=[]
for r in rows:
 cases.append({'properties':{**{k:c(r[k]) for k in ['routeId','concept','family','lesson','skill']},'prerequisites':{'properties':{k:c(r['prerequisites'][k]) for k in ['foundation','context']}},'probes':{'prefixItems':[{'properties':{'id':c(p['id'])}} for p in r['probes']]}}})
row=obj({'routeId':en(*[r['routeId'] for r in rows]),'concept':{'type':'string'},'family':{'type':'string'},'lesson':i(1,12),'skill':en('recognition','production'),'prerequisites':obj({'foundation':{'type':'string'},'context':{'type':'string'},'prepared':{'type':'boolean'}}),'lastCueAt':time,'waitingMs':time,'probes':ar(ref,2,2),'status':en('paired-clean','mixed-first-outcomes','paired-incorrect','single-qualified','no-qualified-first-outcome','unseen'),'qualified':i(0,2),'passed':i(0,2)},anyOf=cases)
# Constrain aggregate counters against the two probe records. JSON Schema
# supports bounded contains counts without relying on custom keywords.
def count(spec,n):return {'contains':{'properties':spec},'minContains':n,'maxContains':n}
row['allOf']=[
 {'if':{'properties':{'qualified':c(n)}},'then':{'properties':{'probes':count({'qualified':c(True)},n)}}} for n in range(3)
]+[
 {'if':{'properties':{'passed':c(n)}},'then':{'properties':{'probes':count({'qualified':c(True),'firstOutcome':c('clean')},n)}}} for n in range(3)
]+[
 {'if':{'properties':{'status':c(status)}},'then':{'properties':{'qualified':c(q),'passed':en(*ps)}}} for status,q,ps in [('paired-clean',2,[2]),('mixed-first-outcomes',2,[1]),('paired-incorrect',2,[0]),('single-qualified',1,[0,1]),('no-qualified-first-outcome',0,[0]),('unseen',0,[0])]
]+[
 {'if':{'properties':{'status':c('unseen')}},'then':{'properties':{'probes':count({'observations':c(0)},2)}},'else':{'properties':{'probes':{'contains':{'properties':{'observations':i(1,50000)}}}}}},
 {'if':{'properties':{'prerequisites':{'properties':{'prepared':c(True)}}}},'then':{'properties':{'waitingMs':i(0,2592000000),'lastCueAt':i(0,9007199254740991)}},'else':{'properties':{'waitingMs':c(None)}}}
]
schema={'$schema':'https://json-schema.org/draft/2020-12/schema','$defs':{'probe':probe,'row':row},**obj({'schemaVersion':c('1.0.0'),'kind':c('paired-context-transfer-review'),'curriculum':c('kanaforge-genki-aligned-g1'),'lesson':i(1,12),'asOf':i(0,9007199254740991),'ledgerEvents':i(0,50000),'minimumHorizon':en(1,7,30),'rows':ar({'$ref':'#/$defs/row'},0,6),'unpairedRoutes':{**ar(en('te-mu','ongoing-recognition'),0,2),'uniqueItems':True},'limitations':ar({'type':'string','maxLength':512},4,4)})}
schema['$id']='https://worldsleaks.github.io/kanaforge/schemas/paired-context-transfer-v1.schema.json'
schema['properties']['rows']['allOf']=[{'contains':{'properties':{'routeId':c(r['routeId'])}},'minContains':0,'maxContains':1} for r in rows]
p=root/'schemas/paired-context-transfer-v1.schema.json';data=json.dumps(schema,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert p.read_text()==data
else:p.write_text(data)
print('Transfer schema generated/verified')
