'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration,P=k.productiveAssessment,D=86400000,T=150*D;
const kb=require(path.resolve(process.argv[2],'src','bridge.cjs'));a.equal(k.version,'0.51.0');a.equal(kb.VERSION,'0.24.1');
const source={schemaVersion:'1.0.0',passageId:'studio.'+'a'.repeat(48),turns:[{id:'a',speaker:'a',text:'昨日買った本を読みました。明日来る人に、今日電話します。先生が来ると母が言いました\n？'}]},report=kb.analyzePredicateHypotheses(source);
const [amb,control,question]=report.turns[0].sentences;a.equal(amb.status,'ambiguous');a.deepEqual(amb.hypotheses.map(q=>q.cueTarget),[0,1]);a.equal(control.hypotheses[0].cueTarget,1);a.equal(question.status,'unrecognized');
a.deepEqual(kb.consumerManifest().mapping,S.contractInfo().mapping);a.equal(S.planEditorialHandoff(report,kb.consumerManifest(),{engineVersion:kb.VERSION,now:T,lesson:12}).reason,'invalid-handoff');
const opts={now:T,lesson:3,routes:['routine-negative'],minimumHorizon:30,minimumSpanDays:30},empty=S.emptyOutcomeLedger(),reviewOpts={now:T,lesson:3,routes:opts.routes,minimumHorizon:30},r=P.reviewLongitudinal(empty,reviewOpts).rows[0];
function event(x,n,time,g,purpose='practice'){return {schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:3,purpose,event:{id:'48000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind:'answer',x,time,ok:g.correct,rate:g.rate,assisted:g.assisted}};}
function prep(id,n,time){const q=k.exam.item(id),g=k.exercises.grade(q,q.answers[0],{assisted:false});a.equal(g.correct,true);return event(id,n,time,g);}
const [p,q,z]=r.probes.map(x=>x.id),first=k.novelAssessment.grade(p,'みません',{assisted:false}),second=k.scenarioAssessment.grade(q,'のみません',{assisted:false}),third=P.grade(z,'たべません',{assisted:false});
for(const g of [first,second,third])a.equal(g.correct,true);
const events=[prep(r.prerequisites.foundation,1,T-121*D),prep(r.prerequisites.context,2,T-120*D),event(p,3,T-90*D,first,'holdout'),event(q,4,T-60*D,second,'holdout'),event(z,5,T-30*D,third,'holdout')];
const l=S.reconcileOutcomeBatch(empty,events,{now:T}).ledger,stable=P.auditLongitudinal(l,opts);a.equal(stable.rows[0].status,'spaced-clean-evidence');a.equal(stable.review.rows[0].passed,3);a.equal(stable.review.rows[0].cleanSpanMs,60*D);
const wrong=P.grade(z,'たべます',{assisted:false});a.equal(wrong.correct,false);
const next=S.reconcileOutcomeBatch(l,[event(z,6,T,wrong,'holdout')],{now:T}).ledger,after=P.auditLongitudinal(next,opts);a.equal(after.rows[0].status,'later-difficulty');a.equal(after.review.rows[0].passed,3);a.equal(empty.outcomes.length,0);
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,alternativesNotHandoff:true,actualGradedPrerequisites:2,actualProductionGenerations:3,spacedEvidence:true,laterDifficultyObserved:true,immutableFirstSuccesses:true,automaticCredit:false}));
