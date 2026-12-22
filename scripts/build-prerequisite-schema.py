"""Generate exact graph and bounded review schemas from the versioned public graph."""
import itertools,json,pathlib,subprocess,sys
root=pathlib.Path(__file__).resolve().parents[1]
graph=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./index.cjs').cumulativeEvidence.prerequisiteGraph()))"],cwd=root))
def obj(properties,**extra):return dict(type='object',additionalProperties=False,required=list(properties),properties=properties,**extra)
def integer(lo,hi):return dict(type='integer',minimum=lo,maximum=hi)
def arr(items,lo,hi):return dict(type='array',items=items,minItems=lo,maxItems=hi,uniqueItems=True)
def const(x):return {'const':x}
def enum(xs):return {'enum':xs}
ids=[n['id'] for n in graph['nodes']]
concept=enum(ids)
skill=enum(['recognition','production'])
states=['clean','incorrect','assisted','unconfirmed','stale','unseen','exposureOnly']
status=enum(['needs-reinforcement','unconfirmed','insufficient-evidence','stale-evidence','recent-observations'])
counts=[];cases=[]
for i,j in itertools.combinations_with_replacement(range(len(states)),2):
 c=dict.fromkeys(states,0);c[states[i]]+=1;c[states[j]]+=1;c={'available':2,**c};counts.append(c)
 s='needs-reinforcement' if c['incorrect']+c['assisted'] else 'unconfirmed' if c['unconfirmed'] else 'insufficient-evidence' if c['unseen']+c['exposureOnly'] else 'stale-evidence' if c['stale'] else 'recent-observations'
 cases.append({'properties':{'counts':const(c),'status':const(s)}})
relation=obj({'targetId':concept,'distance':integer(1,35)})
row=obj({'id':concept,'lesson':integer(1,12),'skill':skill,'distance':integer(1,35),'relations':arr(relation,1,8),'status':status,'counts':enum(counts)},allOf=[{'oneOf':cases},{'oneOf':[{'properties':{'id':const(n['id']),'lesson':const(n['lesson'])}} for n in graph['nodes']]}])
attention=obj({'id':concept,'skill':skill,'status':enum(status['enum'][:-1])})
review=obj({'schemaVersion':const('1.0.0'),'kind':const('curriculum-prerequisite-review'),'curriculum':const(graph['curriculum']),'lesson':integer(1,12),'asOf':integer(0,9007199254740991),'ledgerEvents':integer(0,50000),'targets':arr(concept,1,8),'limit':integer(1,12),'rows':arr(row,0,70),'attention':arr(attention,0,12),'limitations':const(graph['limitations'])},allOf=[{'if':{'properties':{'limit':const(i)}},'then':{'properties':{'attention':{'maxItems':i}}}} for i in range(1,13)])
# Restrict every target, antecedent and relation to the reported lesson.
for lesson in range(1,13):
 scoped=[n['id'] for n in graph['nodes'] if n['lesson']<=lesson]
 review['allOf'].append({'if':{'properties':{'lesson':const(lesson)}},'then':{'properties':{'targets':{'items':enum(scoped)},'rows':{'items':{'properties':{'lesson':{'maximum':lesson},'id':enum(scoped),'relations':{'items':{'properties':{'targetId':enum(scoped)}}}}}},'attention':{'items':{'properties':{'id':enum(scoped)}}}}}})
for name,schema in [('graph',const(graph)),('review',review)]:
 path=root/'schemas'/f'curriculum-prerequisite-{name}-v1.schema.json'
 schema={'$schema':'https://json-schema.org/draft/2020-12/schema','$id':f'https://worldsleaks.github.io/kanaforge/schemas/{path.name}',**schema}
 data=json.dumps(schema,ensure_ascii=False,indent=2)+'\n'
 if '--check' in sys.argv:assert path.read_text()==data,path
 else:path.write_text(data)
print('Prerequisite schemas generated/verified')
