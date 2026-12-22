"""Generate/check static v1 membership from the frozen adaptive catalogue."""
import json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]
if len(sys.argv)>2 or len(sys.argv)==2 and sys.argv[1]!='--check':
    raise SystemExit('usage: build-adaptive-schemas.py [--check]')
CHECK = len(sys.argv)==2
C=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('./index.cjs').grammarAdaptive.catalogue()))"],cwd=ROOT));groups=[(c,skill,[q for q in c['items'] if q['skill']==skill]) for c in C for skill in ['recognition','production']];enum=lambda items:{'enum':list(items)};num=lambda min=0,max=None:{'type':'integer','minimum':min,**({'maximum':max} if max is not None else {})};obj=lambda props:{'type':'object','additionalProperties':False,'properties':props,'required':list(props)};arr=lambda item,min,max:{'type':'array','items':item,'minItems':min,'maxItems':max};ref=lambda x:{'$ref':'#/$defs/'+x};states=['incorrect','assisted','clean','unconfirmed','stale','unseen','exposure-only'];base={'schemaVersion':{'const':'1.0.0'},'stage':enum(['beginner','expanded']),'lesson':num(1,12),'lookbackDays':{'const':30}};common={'concept':enum(c['concept'] for c in C),'lesson':num(1,12),'skill':enum(['recognition','production'])};time={'type':['integer','null'],'minimum':0,'maximum':9007199254740991};id={'type':'string','pattern':'^@kf:','minLength':1};limits=arr({'type':'string','minLength':1},3,3)
item=obj({'id':id,**common,'kind':enum(['anchor','contrast-practice','route-foundation','context']),'state':enum(states),'lastObservationAt':time,'lastExposureAt':time})
for state,ob,ex in [('unseen','null','null'),('exposure-only','null','integer')]+[(state,'integer','integer') for state in states[:5]]:item.setdefault('allOf',[]).append({'if':{'properties':{'state':{'const':state}}},'then':{'properties':{'lastObservationAt':{'type':ob},'lastExposureAt':{'type':ex}}}})
row=obj({**common,'focus':{'type':'string','minLength':1},'status':enum(['needs-reinforcement','unconfirmed','no-current-difficulty','insufficient-evidence']),'counts':obj({s:num() for s in states}),'items':arr(ref('item'),1,162)})
sel=obj({'id':id,**common,'sourceId':id,'difficulty':enum(['incorrect','assisted']),'reason':enum(['due','new'])})
for c,skill,items in groups:
 ids=[q['id'] for q in items];ifprops={'concept':{'const':c['concept']},'skill':{'const':skill}}
 itemprops={'concept':{'const':c['concept']},'lesson':{'const':c['lesson']},'skill':{'const':skill}}
 expected=[{'properties':{'id':{'const':q['id']},'kind':{'const':q['kind']},**itemprops}} for q in items]
 rowprops={'lesson':{'const':c['lesson']},'focus':{'const':c['focus']},'items':{'minItems':len(items),'maxItems':len(items),'prefixItems':expected}}
 row.setdefault('allOf',[]).append({'if':{'properties':ifprops},'then':{'properties':rowprops}})
 sel.setdefault('allOf',[]).append({'if':{'properties':ifprops},'then':{'properties':{'lesson':{'const':c['lesson']},'id':enum(ids),'sourceId':enum(ids)}}})
summary=obj({'available':num(0,36),'needsReinforcement':num(0,36),'unconfirmed':num(0,36)})
profile={'$schema':'https://json-schema.org/draft/2020-12/schema','title':'KanaForge grammar adaptive profile v1',**obj({**base,'totals':obj({'recognition':summary,'production':summary}),'rows':arr(ref('row'),6,72),'limitations':limits}),'$defs':{'row':row,'item':item}}
plan={'$schema':'https://json-schema.org/draft/2020-12/schema','title':'KanaForge grammar adaptive plan v1',**obj({**base,'available':num(0,162),'newCount':num(0,8),'selected':arr(ref('selection'),0,8),'limitations':limits}),'$defs':{'selection':sel}}
for kind,x in [('profile',profile),('plan',plan)]:
    path=ROOT/f'schemas/grammar-adaptive-{kind}-v1.schema.json'
    expected=json.dumps(x,indent=2,ensure_ascii=False)+'\n'
    if CHECK:
        if path.read_text()!=expected: raise SystemExit(f'Stale adaptive schema: {path.name}')
    else: path.write_text(expected)
    print(f'{path.name}: {"verified" if CHECK else "generated"}')
