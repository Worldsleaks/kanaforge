'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration,P=k.productiveAssessment,D=86400000,T=60*D;
const kb=require(path.resolve(process.argv[2],'src','bridge.cjs'));a.equal(k.version,'0.49.0');a.equal(kb.VERSION,'0.23.1');
const source={schemaVersion:'1.0.0',passageId:'studio.'+'a'.repeat(48),turns:[{id:'a',speaker:'a',text:'明日は休みだから早く起きなくてもいいです。明日は試験だから勉強しなければなりません。'}]},report=kb.analyzeSemanticScope(source);
const [permit,oblige]=report.turns[0].sentences.map(q=>q.predicates[1]);a.equal(permit.polarity,'negative');a.equal(permit.modality,'permission');a.equal(oblige.polarity,'affirmative');a.equal(oblige.modality,'obligation');
a.deepEqual(kb.consumerManifest().mapping,S.contractInfo().mapping);a.equal(S.planEditorialHandoff(report,kb.consumerManifest(),{engineVersion:kb.VERSION,now:T,lesson:12}).reason,'invalid-handoff');
const opts={now:T,lesson:6,routes:['te-mu'],minimumHorizon:7},empty=S.emptyOutcomeLedger(),review=l=>P.review(l,opts).rows[0],r=review(empty);
function event(id,n,time,g,purpose='practice'){return {schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:6,purpose,event:{id:'47000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind:'answer',x:id,time,ok:g.correct,rate:g.rate,assisted:g.assisted}};}
function prep(id,n,time){const q=k.exam.item(id),g=k.exercises.grade(q,q.answers[0],{assisted:false});a.equal(g.correct,true);return event(id,n,time,g);}
const [p,q]=r.probes.map(x=>x.id),first=P.grade(p,'読んで',{assisted:false}),second=P.grade(q,'すすんで',{assisted:false});a.equal(first.correct,true);a.equal(second.correct,true);a.equal(P.grade(p,'よ、ん、で',{assisted:false}).correct,false);
const base=[prep(r.prerequisites.foundation,1,T-15*D),prep(r.prerequisites.context,2,T-14*D)],e1=event(p,3,T-7*D,first,'holdout'),e2=event(q,4,T,second,'holdout');
const prepared=S.reconcileOutcomeBatch(empty,base,{now:T}).ledger;a.equal(P.plan(prepared,opts).selected[0].id,p);
const one=S.reconcileOutcomeBatch(prepared,[e1],{now:T}).ledger;a.equal(review(one).status,'single-qualified');a.equal(P.plan(one,opts).selected[0].id,q);
const both=S.reconcileOutcomeBatch(one,[e2],{now:T}).ledger;a.equal(review(both).status,'paired-clean');a.deepEqual(P.plan(both,opts).selected,[]);a.equal(empty.outcomes.length,0);a.equal(both.outcomes.length,4);
a.equal(P.auditCatalogue().rows.find(x=>x.routeId==='te-mu').comparability,'same-class-different-lexeme');
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,semanticsNotHandoff:true,actualGradedPrerequisites:2,actualProductionProbes:2,pairedClean:true,fragmentedAnswerRejected:true,automaticCredit:false}));
