'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration;
if(process.argv.length!==4)throw Error('Usage: node examples/stack-pilot-v4/run.cjs KB-0.10.0 KB-0.10.1');
const old=require(path.resolve(process.argv[2],'src','bridge.cjs')),kb=require(path.resolve(process.argv[3],'src','bridge.cjs')),T=40*86400000;
assert.equal(k.version,'0.38.0');assert.equal(old.VERSION,'0.10.0');assert.equal(kb.VERSION,'0.10.1');assert.deepEqual(S.contractInfo().mapping,kb.courseMapping());
const cases=[['これはよくないです。','i-adjective-predicate','よくない','g1.l05.i-adjectives',2],['私は学校に行ってもいいですか。','te-permission','行って','g1.l06.te-form',1],['学生はここで食べてはいけません。','te-prohibition','食べて','g1.l06.te-form',1],['家に帰っていませんでした。','te-iru','帰って','g1.l06.te-form',1]];
const h=[];let explicit=0,empty=0;for(const [i,[text,frame,surface,concept,count]] of cases.entries()){
 assert.equal(old.analyzeGrammarV2(text).sentences[0].frame,null);assert.equal(kb.analyzeGrammarV2(text).sentences[0].frame.id,frame);
 const a=kb.analyzeCourse(text),links=a.links.filter(l=>a.analysis.matches[l.matchIndex].surface===surface&&l.conceptIds.length===1&&l.conceptIds[0]===concept);assert.equal(links.length,count);
 const proposal=[];for(const [j,l] of [[],...links.map(l=>[l])].entries()){
  const requestId='00000000-0000-4000-8000-'+String(i*4+j+1).padStart(12,'0'),opts={requestId,createdAt:T,source:'reader'},selections=l.map(({matchIndex,candidateIndex})=>({matchIndex,candidateIndex}));
  const request=kb.contextHandoff(text,selections,opts);assert.deepEqual(request,old.contextHandoff(text,selections,opts));assert.deepEqual(S.validateHandoff(request),request);
  assert.deepEqual(request.context.conceptIds,j?[concept]:[]);
  const plan=S.planHandoff(h,request,{stage:'beginner',lesson:7,now:T,limit:4,newLimit:2});
  if(j){assert.ok(plan.proposal.selected.length);assert.ok(plan.proposal.selected.every(q=>q.concept===concept&&!q.id.includes(':probe.')));proposal.push(plan.proposal);explicit++;}else{assert.deepEqual(plan.proposal.selected,[]);empty++;}
 }if(count===2)assert.deepEqual(proposal[0],proposal[1]);
}
assert.deepEqual(h,[]);assert.equal(k.scenarioAssessment.profile(h,{now:T}).totals.seen,0);assert.deepEqual(k.scenarioAssessment.plan(h,{now:T}).selected,[]);
console.log(JSON.stringify({bridge:kb.VERSION,baseline:old.VERSION,kanaforge:k.version,synthetic:true,grammarFrames:cases.length,explicitHandoffs:explicit,emptyHandoffs:empty,exactWireParity:true,aliasProposalsEqual:true,scenarioCredit:0}));
