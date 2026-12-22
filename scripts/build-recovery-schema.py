import json,pathlib,subprocess,sys
root=pathlib.Path(__file__).resolve().parents[1]
nodes=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./index.cjs').grammarAdaptive.catalogue().map(c=>({...c,items:c.items.filter(i=>i.kind==='anchor')}))))"],cwd=root))
ids=[n['concept'] for n in nodes];anchors=[q['id'] for n in nodes for q in n['items']]
def obj(p,**extras):return dict(type='object',additionalProperties=False,required=list(p),properties=p,**extras)
def integer(lo,hi):return dict(type='integer',minimum=lo,maximum=hi)
def arr(items,lo,hi):return dict(type='array',items=items,minItems=lo,maxItems=hi,uniqueItems=True)
def const(v):return {'const':v}
def enum(v):return {'enum':v}
def nullable(s):return {'anyOf':[const(None),s]}
clock=integer(0,9007199254740991);skill=enum(['recognition','production']);count=integer(0,50000)
difficulty=obj({'itemId':enum(anchors),'at':clock,'kind':enum(['incorrect','assisted'])});validation=obj({'itemId':enum(anchors),'at':clock})
statuses=['no-difficulty-observed','needs-correction','waiting','eligible-for-check','validated','stale-validation','unconfirmed']
row=obj({'id':enum(ids),'lesson':integer(1,12),'skill':skill,'status':enum(statuses),'episodes':count,'validatedEpisodes':count,'relapses':count,'difficulty':nullable(difficulty),'correctionAt':nullable(clock),'validation':nullable(validation),'unconfirmedAt':nullable(clock),'lastCueAt':nullable(clock),'remainingMs':nullable(integer(0,2592000000))},allOf=[
 {'if':{'properties':{'status':enum(['validated','stale-validation'])}},'then':{'properties':{'difficulty':difficulty,'validation':validation,'correctionAt':clock,'validatedEpisodes':{'minimum':1}}},'else':{'properties':{'validation':const(None)}}},
 {'if':{'properties':{'status':enum(['waiting','eligible-for-check'])}},'then':{'properties':{'difficulty':difficulty,'correctionAt':clock,'remainingMs':integer(0,2592000000)}},'else':{'properties':{'remainingMs':const(None)}}},
 {'if':{'properties':{'status':const('waiting')}},'then':{'properties':{'remainingMs':{'minimum':1}}}},
 {'if':{'properties':{'status':const('eligible-for-check')}},'then':{'properties':{'remainingMs':const(0)}}},
 {'if':{'properties':{'status':const('unconfirmed')}},'then':{'properties':{'unconfirmedAt':clock,'correctionAt':const(None)}},'else':{'properties':{'unconfirmedAt':const(None)}}},
 {'if':{'properties':{'status':const('needs-correction')}},'then':{'properties':{'difficulty':difficulty,'correctionAt':const(None)}}},
 {'if':{'properties':{'status':const('no-difficulty-observed')}},'then':{'properties':{'difficulty':const(None),'correctionAt':const(None),'episodes':const(0),'validatedEpisodes':const(0),'relapses':const(0)}}},
 {'oneOf':[{'properties':{'id':const(n['concept']),'lesson':const(n['lesson']),'skill':const(s),'difficulty':nullable({'properties':{'itemId':enum([q['id'] for q in n['items'] if q['skill']==s])}}),'validation':nullable({'properties':{'itemId':enum([q['id'] for q in n['items'] if q['skill']==s])}})}} for n in nodes for s in skill['enum']]}
])
# Within the row's existing types, explicitly constrain non-null IDs.
for v in row['allOf'][-1]['oneOf']:
 for key in ['difficulty','validation']:v['properties'][key]['anyOf'][1]['type']='object'
schema={'$schema':'https://json-schema.org/draft/2020-12/schema',**obj({'schemaVersion':const('1.0.0'),'kind':const('conceptual-recovery-review'),'curriculum':const('kanaforge-genki-aligned-g1'),'lesson':integer(1,12),'asOf':clock,'ledgerEvents':count,'minimumHorizon':enum([1,7,30]),'targets':arr(enum(ids),1,36),'rows':arr(row,2,72),'limitations':arr({'type':'string','minLength':1,'maxLength':512},4,4)},allOf=[{'if':{'properties':{'lesson':const(i)}},'then':{'properties':{'targets':{'items':enum([n['concept'] for n in nodes if n['lesson']<=i])},'rows':{'items':{'properties':{'lesson':{'maximum':i}}}}}}} for i in range(1,13)])}
p=root/'schemas/conceptual-recovery-review-v1.schema.json';data=json.dumps(schema,ensure_ascii=False,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert p.read_text()==data
else:p.write_text(data)
print('Conceptual recovery schema generated/verified')
