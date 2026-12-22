'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration;
if(process.argv.length!==3)throw Error('Usage: node examples/stack-pilot-v3/run.cjs PATH-TO-KOTOBA-BRIDGE-0.10.0');
const kb=require(path.resolve(process.argv[2],'src','bridge.cjs')),T=40*86400000;
assert.equal(k.version,'0.40.0');assert.equal(kb.VERSION,'0.10.0');assert.deepEqual(S.contractInfo().mapping,kb.courseMapping());
const cases=[['駅はどこですか。','location-question','どこ','g1.l02.location'],['ここで本を読んでもいいですか。','te-permission','読んで','g1.l06.te-form'],['私は今本を読んでいます。','te-iru','読んで','g1.l06.te-form'],['これは新しいです。','i-adjective-predicate','新しい','g1.l05.i-adjectives']];
let selected=0;const history=[];
for(const [i,[text,frame,surface,concept]] of cases.entries()){
 assert.equal(kb.analyzeGrammarV2(text).sentences[0].frame.id,frame);
 const a=kb.analyzeCourse(text),links=a.links.filter(l=>a.analysis.matches[l.matchIndex].surface===surface&&l.conceptIds.length===1&&l.conceptIds[0]===concept);
 assert.equal(links.length,1);
 for(const [j,l] of [[],links].entries()){
  const requestId='00000000-0000-4000-8000-'+String(i*2+j+1).padStart(12,'0');
  const request=kb.contextHandoff(text,l.map(({matchIndex,candidateIndex})=>({matchIndex,candidateIndex})),{requestId,createdAt:T,source:'reader'});
  assert.deepEqual(S.validateHandoff(request),request);assert.deepEqual(request.context.conceptIds,j?[concept]:[]);
  const plan=S.planHandoff(history,request,{stage:'beginner',lesson:7,now:T,limit:4,newLimit:2});
  if(j){assert.ok(plan.proposal.selected.length);selected+=plan.proposal.selected.length;assert.ok(plan.proposal.selected.every(q=>q.concept===concept&&!q.id.includes(':probe.')));}else assert.deepEqual(plan.proposal.selected,[]);
 }
}
assert.deepEqual(history,[]);assert.equal(k.scenarioAssessment.profile(history,{now:T}).totals.seen,0);assert.deepEqual(k.scenarioAssessment.plan(history,{now:T}).selected,[]);
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,synthetic:true,grammarFrames:cases.length,explicitHandoffs:4,emptyHandoffs:4,ordinarySuggestions:selected,scenarioCredit:0,newMapping:false}));
