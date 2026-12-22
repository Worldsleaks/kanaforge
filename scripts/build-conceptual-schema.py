import json,pathlib,subprocess,sys
root=pathlib.Path(__file__).resolve().parents[1]
anchors=json.loads(subprocess.check_output(['node','-e',"const k=require('./index.cjs');console.log(JSON.stringify(k.grammarAdaptive.catalogue().flatMap(c=>c.items.filter(q=>q.kind==='anchor').map(({id,concept,lesson,skill})=>({id,concept,lesson,skill})))))"],cwd=root))
review=json.loads((root/'schemas/curriculum-prerequisite-review-v1.schema.json').read_text())
row=review['properties']['rows']['items'];ids=list(dict.fromkeys(x['concept'] for x in anchors))
def obj(p,**extras):return dict(type='object',additionalProperties=False,required=list(p),properties=p,**extras)
def integer(lo,hi):return dict(type='integer',minimum=lo,maximum=hi)
def arr(items,lo,hi):return dict(type='array',items=items,minItems=lo,maxItems=hi,uniqueItems=True)
def const(v):return {'const':v}
def enum(v):return {'enum':v}
skill=enum(['recognition','production']);focus=obj({'id':enum(ids),'skill':skill,'reason':enum(['current-incorrect','current-assisted','prior-observed-difficulty','check-prerequisite-evidence'])})
contrast=obj({'evidence':const('selected-distractor'),'focus':{'type':'string','minLength':1,'maxLength':256},'message':{'type':'string','minLength':1,'maxLength':512},'relatedPrerequisite':enum([None,*ids])})
schema=obj({'schemaVersion':const('1.0.0'),'kind':const('conceptual-response-review'),'curriculum':const('kanaforge-genki-aligned-g1'),'lesson':integer(1,12),'asOf':integer(0,9007199254740991),'ledgerEvents':integer(0,50000),'item':enum(anchors),'result':enum(['correct','assisted-correct','incorrect','assisted-incorrect']),'contrast':{'anyOf':[const(None),contrast]},'prerequisites':arr(row,0,70),'limit':integer(1,8),'focus':arr(focus,0,8),'limitations':arr({'type':'string','minLength':1,'maxLength':512},4,4)},allOf=[
 {'if':{'properties':{'result':const('correct')}},'then':{'properties':{'contrast':const(None),'focus':{'maxItems':0}}},'else':{'properties':{'focus':{'minItems':1,'prefixItems':[{'properties':{'reason':enum(['current-incorrect','current-assisted'])}}],'items':{'properties':{'reason':enum(['prior-observed-difficulty','check-prerequisite-evidence'])}}}}}},
 {'if':{'properties':{'result':const('assisted-correct')}},'then':{'properties':{'contrast':const(None),'focus':{'prefixItems':[{'properties':{'reason':const('current-assisted')}}]}}}},
 {'if':{'properties':{'result':enum(['incorrect','assisted-incorrect'])}},'then':{'properties':{'focus':{'prefixItems':[{'properties':{'reason':const('current-incorrect')}}]}}}},
 *[{'if':{'properties':{'limit':const(i)}},'then':{'properties':{'focus':{'maxItems':i}}}} for i in range(1,9)],
 *[{'if':{'properties':{'lesson':const(i)}},'then':{'properties':{'item':enum([a for a in anchors if a['lesson']<=i]),'prerequisites':{'items':{'properties':{'lesson':{'maximum':i}}}}}}} for i in range(1,13)]
])
schema={'$schema':'https://json-schema.org/draft/2020-12/schema',**schema}
p=root/'schemas/conceptual-response-review-v1.schema.json';data=json.dumps(schema,ensure_ascii=False,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert p.read_text()==data
else:p.write_text(data)
print('Conceptual response schema generated/verified')
