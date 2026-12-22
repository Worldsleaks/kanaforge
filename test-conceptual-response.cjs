'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
const catalogue=k.grammarAdaptive.catalogue(),anchors=catalogue.flatMap(c=>c.items.filter(q=>q.kind==='anchor'));
const item=id=>k.exam.item(id);
const evt=(q,n,time,grade={ok:true,rate:'good',assisted:false},kind='answer',purpose='practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'49000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind,x:q.id,time,...(kind==='answer'?grade:{})}});
const ledger=events=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger;
const base={now:T,lesson:12,itemId:'@kf:g1.l11.desire.1',response:'c1'};
t('0.44 canonical response, reviewed contrast and independent prerequisite evidence without credit',()=>{
 const empty=S.emptyOutcomeLedger(),cold=E.diagnoseConceptualResponse(empty,base);a.equal(cold.result,'incorrect');a.equal(cold.contrast.relatedPrerequisite,'g1.l03.polite-verbs');a.equal(cold.ledgerEvents,0);a.equal(cold.focus[1].reason,'check-prerequisite-evidence');
 const [r0,r1]=anchors.filter(q=>q.concept==='g1.l03.polite-verbs'&&q.skill==='recognition'),[p0]=anchors.filter(q=>q.concept==='g1.l03.polite-verbs'&&q.skill==='production');
 const l=ledger([evt(r0,1,T,{ok:false,rate:'again',assisted:false}),evt(r1,2,T),evt(p0,3,T)]),before=JSON.stringify(l),actual=E.diagnoseConceptualResponse(l,base);
 a.equal(actual.focus[1].reason,'prior-observed-difficulty');a.equal(actual.focus[1].skill,'recognition');a.equal(actual.prerequisites.find(r=>r.skill==='production').counts.clean,1);a.equal(JSON.stringify(l),before);a.equal(actual.ledgerEvents,3);a.equal(empty.outcomes.length,0);
 const grade=k.exercises.grade(item(base.itemId),'c0',{assisted:false});a.equal(grade.correct,true);
 const good=E.diagnoseConceptualResponse(l,{...base,response:'c0'});a.equal(good.result,'correct');a.equal(good.contrast,null);a.deepEqual(good.focus,[]);
 const helped=E.diagnoseConceptualResponse(l,{...base,response:'c0',assisted:true});a.equal(helped.result,'assisted-correct');a.equal(helped.focus[0].reason,'current-assisted');
 const helpedBad=E.diagnoseConceptualResponse(l,{...base,assisted:true});a.equal(helpedBad.result,'assisted-incorrect');
});
t('0.44 every canonical anchor agrees with existing grading and rejects invented identifiers',()=>{
 for(const q of anchors){const spec=item(q.id),wrong=spec.format==='choice'?spec.options.find(o=>!spec.answers.includes(o.id)).id:'違う答え',raw={now:T,lesson:q.lesson,itemId:q.id,response:spec.answers[0]};
  for(const [response,assisted] of [[spec.answers[0],false],[spec.answers[0],true],[wrong,false],[wrong,true]]){
   const grade=k.exercises.grade(spec,response,{assisted}),r=E.diagnoseConceptualResponse(S.emptyOutcomeLedger(),{...raw,response,assisted});
   a.equal(r.result,grade.correct?(assisted?'assisted-correct':'correct'):(assisted?'assisted-incorrect':'incorrect'));a.equal(r.item.concept,q.concept);a.equal(r.item.skill,q.skill);a.equal(r.ledgerEvents,0);a.ok(r.focus.every(f=>f.skill===q.skill));a.ok(r.focus.length<=4);
   if(spec.format==='text')a.equal(r.contrast,null);a.ok(!Object.hasOwn(r,'response'));a.ok(!Object.hasOwn(r,'expected'));
  }
  a.throws(()=>E.diagnoseConceptualResponse(S.emptyOutcomeLedger(),{...raw,response:spec.format==='choice'?'not-a-choice':'　。'}),TypeError);
 }
 for(const opts of [{itemId:'unknown'},{lesson:2},{now:NaN},{limit:0},{limit:9},{assisted:1},{response:{id:'c1'}},{extra:1}])a.throws(()=>E.diagnoseConceptualResponse(S.emptyOutcomeLedger(),{...base,...opts}),TypeError);
 const obj={...base};Object.defineProperty(obj,'response',{enumerable:true,get(){throw Error('getter executed')}});a.throws(()=>E.diagnoseConceptualResponse(S.emptyOutcomeLedger(),obj),TypeError);
});
