'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration,G=k.grammarAdaptive;
if(process.argv.length!==4)throw Error('Usage: node examples/stack-pilot-v5/run.cjs KB-0.10.1 KB-0.11.0');
const old=require(path.resolve(process.argv[2],'src','bridge.cjs')),kb=require(path.resolve(process.argv[3],'src','bridge.cjs')),T=40*86400000;
assert.equal(k.version,'0.35.0');assert.equal(kb.VERSION,'0.11.0');assert.equal(old.VERSION,'0.10.1');assert.deepEqual(S.contractInfo().mapping,kb.courseMapping());
const turns=[{speaker:'a',text:'駅はどこですか。'},{speaker:'b',text:'駅はあそこです。'},{speaker:'a',text:'本を読んで、学校に行きます。'}],dialogue=kb.analyzeDialogue(turns);
assert.equal(dialogue.exchanges[0].kind,'location-topic-reply');assert.equal(dialogue.turns[2].sentences[0].connector.kind,'te-link');
const cases=[[turns[0].text,'どこ','g1.l02.location'],[turns[1].text,'あそこ','g1.l02.location'],[turns[2].text,'読んで','g1.l06.te-form']];
let linksCount=0,emptyCount=0;const h=[],proposals=[];
for(const [i,[text,surface,concept]] of cases.entries()){
 const a=kb.analyzeCourse(text),links=a.links.filter(l=>a.analysis.matches[l.matchIndex].surface===surface&&l.conceptIds.length===1&&l.conceptIds[0]===concept);assert.equal(links.length,1);
 for(const [j,l] of [[],links].entries()){
  const requestId='00000000-0000-4000-8000-'+String(i*2+j+1).padStart(12,'0'),o={requestId,createdAt:T,source:'reader'},selections=l.map(({matchIndex,candidateIndex})=>({matchIndex,candidateIndex}));
  const request=kb.contextHandoff(text,selections,o);assert.deepEqual(request,old.contextHandoff(text,selections,o));assert.deepEqual(S.validateHandoff(request),request);assert.deepEqual(request.context.conceptIds,j?[concept]:[]);
  const plan=S.planHandoff(h,request,{stage:'beginner',lesson:7,now:T,limit:4,newLimit:2});
  if(j){assert.ok(plan.proposal.selected.length);proposals.push(plan.proposal.selected);linksCount++;}else{assert.deepEqual(plan.proposal.selected,[]);emptyCount++;}
 }
}
assert.deepEqual(h,[]);assert.equal(G.plan(h,{now:T}).selected.length,0);
// An actual learner submission (synthetic wrong choice here), rather than
// the reader's structural marker, is what enters the outcome ledger.
const candidates=G.catalogue().flatMap(c=>c.items),q=proposals.flat().map(p=>k.exam.item(p.id)).find(q=>q&&q.format==='choice'&&candidates.some(c=>c.id===q.id));assert.ok(q);
const wrong=q.options.find(o=>!q.answers.includes(o.id));assert.ok(wrong);const grade=k.exercises.grade(q,wrong.id,{assisted:false});assert.equal(grade.correct,false);
const event={schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:7,purpose:'practice',event:{id:'10000000-0000-4000-8000-000000000001',kind:'answer',x:q.id,time:T,ok:grade.correct,rate:grade.rate,assisted:grade.assisted}};
const merged=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),[event],{now:T}),history=S.historyFromLedger(merged.ledger,{now:T}),plan=G.plan(history,{now:T,lesson:7});
assert.equal(history.length,1);assert.ok(plan.selected.length);assert.ok(plan.selected.every(p=>p.sourceId===q.id&&p.concept===q.concept&&p.skill===q.skill));assert.equal(k.scenarioAssessment.profile(history,{now:T}).totals.seen,0);
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,synthetic:true,dialogueTurns:turns.length,exchanges:dialogue.exchanges.length,explicitHandoffs:linksCount,emptyHandoffs:emptyCount,exactWireParity:true,committedActualGrade:history.length,adaptiveSuggestions:plan.selected.length,automaticCredit:false}));
