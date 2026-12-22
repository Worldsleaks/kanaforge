import json,pathlib,subprocess,sys
root=pathlib.Path(__file__).resolve().parents[1]
def obj(p,**extras):return dict(type='object',additionalProperties=False,required=list(p),properties=p,**extras)
def const(v):return {'const':v}
def enum(v):return {'enum':v}
def integer(lo,hi):return dict(type='integer',minimum=lo,maximum=hi)
def arr(items,lo,hi):return dict(type='array',items=items,minItems=lo,maxItems=hi,uniqueItems=True)
ids=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./index.cjs').cumulativeEvidence.prerequisiteGraph().nodes.map(n=>n.id)))"],cwd=root))
skill=enum(['recognition','production']);attention=obj({'id':enum(ids),'skill':skill,'status':enum(['unconfirmed','needs-correction','stale-validation','eligible-for-check']),'action':enum(['clarify-conflict','practice-without-help','reinforce-renewed-difficulty','review-recorded-error','recheck-stale-validation','delayed-independent-check']),'relapses':integer(0,50000)},allOf=[{'if':{'properties':{'status':const(status)}},'then':{'properties':{'action':enum(actions)}}} for status,actions in [('unconfirmed',['clarify-conflict']),('needs-correction',['practice-without-help','reinforce-renewed-difficulty','review-recorded-error']),('stale-validation',['recheck-stale-validation']),('eligible-for-check',['delayed-independent-check'])]])
waiting=obj({'id':enum(ids),'skill':skill,'action':enum(['preserve-quiet-window','wait-before-retention-recheck']),'remainingMs':integer(1,2592000000)})
schema={'$schema':'https://json-schema.org/draft/2020-12/schema','$id':'https://worldsleaks.github.io/kanaforge/schemas/conceptual-recovery-attention-v1.schema.json',**obj({'schemaVersion':const('1.0.0'),'kind':const('conceptual-recovery-attention'),'review':{'$ref':'conceptual-recovery-review-v1.schema.json'},'limit':integer(1,12),'attention':arr(attention,0,12),'waiting':arr(waiting,0,72),'limitations':arr({'type':'string','maxLength':512},3,3)},allOf=[{'if':{'properties':{'limit':const(i)}},'then':{'properties':{'attention':{'maxItems':i}}}} for i in range(1,13)])}
p=root/'schemas/conceptual-recovery-attention-v1.schema.json';data=json.dumps(schema,ensure_ascii=False,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert p.read_text()==data
else:p.write_text(data)
print('Recovery attention schema generated/verified')
