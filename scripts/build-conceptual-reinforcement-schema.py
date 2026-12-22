import json,pathlib,subprocess,sys
root=pathlib.Path(__file__).resolve().parents[1]
def obj(p,**extras):return dict(type='object',additionalProperties=False,required=list(p),properties=p,**extras)
def const(v):return {'const':v}
def enum(v):return {'enum':v}
def arr(items,lo,hi):return dict(type='array',items=items,minItems=lo,maxItems=hi,uniqueItems=True)
ids=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./index.cjs').cumulativeEvidence.prerequisiteGraph().nodes.map(n=>n.id)))"],cwd=root))
recommendation=obj({'id':enum(ids),'skill':enum(['recognition','production']),'action':enum(['review-current-contrast','review-current-response','practice-without-help','reinforce-observed-prerequisite','clarify-conflicting-evidence','refresh-stale-evidence','check-missing-evidence']),'disposition':enum(['included-by-tutor','deferred-by-tutor']),'plannedIds':arr({'type':'string','minLength':1,'maxLength':128},0,8)},allOf=[{'if':{'properties':{'disposition':const('included-by-tutor')}},'then':{'properties':{'plannedIds':{'minItems':1}}},'else':{'properties':{'plannedIds':{'maxItems':0}}}}])
schema={'$schema':'https://json-schema.org/draft/2020-12/schema','$id':'https://worldsleaks.github.io/kanaforge/schemas/conceptual-reinforcement-plan-v1.schema.json',**obj({'schemaVersion':const('1.0.0'),'kind':const('conceptual-reinforcement-plan'),'review':{'$ref':'conceptual-response-review-v1.schema.json'},'protectedConcepts':arr(enum(ids),1,2),'session':{'allOf':[{'$ref':'cumulative-tutor-plan-v1.schema.json'},{'properties':{'protectWaiting':const(True)}}]},'recommendations':arr(recommendation,0,8),'limitations':arr({'type':'string','maxLength':512},3,3)},allOf=[{'if':{'properties':{'review':{'properties':{'result':const('correct')}}}},'then':{'properties':{'recommendations':{'maxItems':0}}}}])}
p=root/'schemas/conceptual-reinforcement-plan-v1.schema.json';data=json.dumps(schema,ensure_ascii=False,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert p.read_text()==data
else:p.write_text(data)
print('Conceptual reinforcement schema generated/verified')
