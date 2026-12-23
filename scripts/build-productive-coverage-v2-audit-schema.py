import json,sys,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def obj(p,**e):return dict(type='object',additionalProperties=False,required=list(p),properties=p,**e)
def i(lo,hi):return {'type':'integer','minimum':lo,'maximum':hi}
def en(*v):return {'enum':list(v)}
def c(v):return {'const':v}
def ar(v,lo,hi):return {'type':'array','items':v,'minItems':lo,'maxItems':hi}
def when(spec,then):return {'if':{'properties':spec},'then':{'properties':then}}
time={'oneOf':[i(0,9007199254740991),{'type':'null'}]}
ids=['routine-negative','past-negative','te-mu','ongoing-production','dictionary-form','short-negative','short-past-affirmative','i-adjective-inflection','na-adjective-use','preference-expression','comparison-expression']
row=obj({'routeId':en(*ids),'independentAgeMs':time,'unseen':i(0,4),'repeatObservations':i(0,50000),'laterConflictGroups':i(0,50000),'laterDifficultyObservations':i(0,50000),'lastLaterIssueAt':time,'status':en('later-conflict','later-difficulty','mixed-first-outcomes','no-qualified-evidence','qualified-errors-only','prerequisite-refresh','insufficient-independent-evidence','short-span','stale-evidence','spaced-clean-evidence'),'action':en('refresh-prerequisites','clarify-later-conflict','review-recorded-difficulty','spaced-evidence-observed','new-authored-context-needed','preserve-quiet-window','eligible-unseen-context')},allOf=[
 when({'laterConflictGroups':i(1,50000)},{'status':c('later-conflict'),'lastLaterIssueAt':i(0,9007199254740991)}),
 when({'laterConflictGroups':c(0),'laterDifficultyObservations':i(1,50000)},{'status':c('later-difficulty'),'lastLaterIssueAt':i(0,9007199254740991)}),
 when({'laterConflictGroups':c(0),'laterDifficultyObservations':c(0)},{'lastLaterIssueAt':c(None)}),
 when({'status':c('spaced-clean-evidence')},{'independentAgeMs':i(0,2592000000),'action':c('spaced-evidence-observed')}),
 when({'status':c('stale-evidence')},{'independentAgeMs':i(2592000001,9007199254740991)}),
 when({'status':en('no-qualified-evidence','qualified-errors-only')},{'independentAgeMs':c(None)}),
 when({'unseen':c(0)},{'action':{'not':en('preserve-quiet-window','eligible-unseen-context')}})
])
base='https://worldsleaks.github.io/kanaforge/schemas/'
schema={'$schema':'https://json-schema.org/draft/2020-12/schema','$id':base+'productive-coverage-v2-audit-v1.schema.json',**obj({'schemaVersion':c('1.0.0'),'kind':c('productive-coverage-v2-audit'),'review':{'$ref':base+'productive-coverage-v2-v1.schema.json'},'minimumSpanDays':en(7,30,90),'freshnessDays':c(30),'rows':{**ar(row,0,11),'allOf':[{'contains':{'properties':{'routeId':c(id)}},'minContains':0,'maxContains':1} for id in ids]},'limitations':ar({'type':'string','maxLength':512},3,3)})}
p=root/'schemas/productive-coverage-v2-audit-v1.schema.json';data=json.dumps(schema,separators=(',',':'))+'\n'
if '--check' in sys.argv:assert p.read_text()==data
else:p.write_text(data)
