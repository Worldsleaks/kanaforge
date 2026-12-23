'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration,P=k.productiveCoverage,D=86400000,T=150*D;
const kb=require(path.resolve(process.argv[2],'src','bridge.cjs'));a.equal(k.version,'0.51.0');a.equal(kb.VERSION,'0.25.1');
const source=(...turns)=>({schemaVersion:'1.0.0',passageId:'studio.'+'a'.repeat(48),turns:turns.map(([text,speaker],i)=>({id:'s'+i,speaker,text}))});
const report=kb.analyzeDiscourseContext(source(['昨日、田中さんと山田さんに会いました。その人は先生です。どこで晩ご飯を食べましたか？','a'],['家で食べました。','b']));
a.equal(report.pairs[0].status,'ambiguous');a.equal(report.pairs[0].candidates.length,2);a.equal(report.pairs.at(-1).relation,'omitted-object');
a.equal(kb.analyzeDiscourseContext(source(['何を飲みましたか？','a'],['？お茶です。','b'])).pairs[0].relation,null);
a.deepEqual(kb.consumerManifest().mapping,S.contractInfo().mapping);a.equal(S.planEditorialHandoff(report,kb.consumerManifest(),{engineVersion:kb.VERSION,now:T,lesson:12}).reason,'invalid-handoff');
const opts={now:T,lesson:9,routes:['dictionary-form'],minimumHorizon:30},empty=S.emptyOutcomeLedger(),r=P.review(empty,opts).rows[0];
function event(x,n,time,g,purpose='practice'){return {schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:9,purpose,event:{id:'49000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind:'answer',x,time,ok:g.correct,rate:g.rate,assisted:g.assisted}};}
function prep(id,n,time){const q=k.exam.item(id),g=k.exercises.grade(q,q.answers[0],{assisted:false});a.equal(g.correct,true);return event(id,n,time,g);}
const [p,q,z]=r.probes.map(x=>x.id),first=P.grade(p,'買う',{assisted:false}),second=P.grade(q,'おきる',{assisted:false}),third=P.grade(z,'する',{assisted:false});
for(const g of [first,second,third])a.equal(g.correct,true);
const base=[prep(r.prerequisites.foundation,1,T-121*D),prep(r.prerequisites.context,2,T-120*D)];
const events=[...base,event(p,3,T-90*D,first,'holdout'),event(q,4,T-60*D,second,'holdout'),event(z,5,T-30*D,third,'holdout')];
const l=S.reconcileOutcomeBatch(empty,events,{now:T}).ledger,stable=P.audit(l,{...opts,minimumSpanDays:30});a.equal(stable.rows[0].status,'spaced-clean-evidence');a.equal(stable.review.rows[0].passed,3);
const cross=event('@kf:g1.l08.short-negative.4',6,T-1,{},'practice');cross.event={id:cross.event.id,kind:'exposure',x:cross.event.x,time:cross.event.time};
const contaminated=S.reconcileOutcomeBatch(empty,[...base,cross,event(q,7,T,second,'holdout')],{now:T}).ledger;
a.equal(P.review(contaminated,opts).rows[0].probes[1].reason,'quiet-interval-too-short');
const wrong=P.grade(q,'おきます',{assisted:false});a.equal(wrong.correct,false);
const next=S.reconcileOutcomeBatch(l,[event(q,8,T,wrong,'holdout')],{now:T}).ledger,after=P.audit(next,{...opts,minimumSpanDays:30});a.equal(after.rows[0].status,'later-difficulty');a.equal(after.review.rows[0].passed,3);
a.equal(k.productiveAssessment.reviewLongitudinal(empty,{now:T}).rows.length,4);a.equal(empty.outcomes.length,0);
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,discourseNotHandoff:true,ambiguousAntecedents:2,actualGradedPrerequisites:2,actualNewProductionProbes:3,crossCompetencyCueBlocked:true,legacyDenominators:true,immutableFirstSuccesses:true,automaticCredit:false}));
