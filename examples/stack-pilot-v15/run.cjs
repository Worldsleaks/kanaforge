'use strict';
// Synthetic independent editor and learner contracts; neither creates activity in host.
const a=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
const kb=require(path.resolve(process.argv[2],'src','bridge.cjs'));a.equal(k.version,'0.41.1');a.equal(kb.VERSION,'0.17.0');
const source={schemaVersion:'1.0.0',corpusId:'example',entries:[{id:'e',lesson:2,expectedConceptIds:['g1.l02.location'],source:{schemaVersion:'1.0.0',passageId:'studio.'+'a'.repeat(48),turns:[{id:'q',speaker:'a',text:'駅はどこですか。'},{id:'r',speaker:'b',text:'駅はあそこです。'}]}}]};
const map=kb.mapCorpusCoverage(source);a.deepEqual(map.lessons.flatMap(l=>l.concepts.map(c=>c.conceptId)).sort(),S.contractInfo().mapping.conceptIds);
a.equal(map.lessons[1].concepts.find(q=>q.conceptId==='g1.l02.location').matchedExpectedEntries,1);
a.equal(S.planEditorialHandoff(map,kb.consumerManifest(),{engineVersion:kb.VERSION,now:T,lesson:2}).reason,'invalid-handoff');
const opts={now:T,lesson:2,limit:4,assessmentLimit:0,newLimit:3,weeklyGoal:{weekStart:T-6*D,recognition:2,production:2}},empty=S.emptyOutcomeLedger(),cold=E.planTutor(empty,opts);a.equal(cold.ledgerEvents,0);a.equal(cold.weekly.recognition.observed+cold.weekly.production.observed,0);
const first=cold.introductions[0],envelope={schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:map.curriculum,curriculumVersion:'1.0.0',stage:'beginner',lesson:2,purpose:'practice',event:{id:'42000000-0000-4000-8000-000000000001',kind:'exposure',x:first.id,time:T-D}};
const seen=S.reconcileOutcomeBatch(empty,[envelope],{now:T}).ledger,review=E.planTutor(seen,opts);a.ok(review.gaps.some(q=>q.id===first.id));a.equal(review.weekly[first.skill].observed,0);
const exercise=k.exam.item(first.id),grade=k.exercises.grade(exercise,exercise.answers[0],{assisted:false});a.equal(grade.correct,true);
const event={...envelope,event:{...envelope.event,id:'42000000-0000-4000-8000-000000000002',kind:'answer',time:T,ok:grade.correct,rate:grade.rate,assisted:grade.assisted}};
const after=S.reconcileOutcomeBatch(seen,[event],{now:T}).ledger,plan=E.planTutor(after,opts);a.equal(plan.weekly[first.skill].observed,1);a.ok(!plan.gaps.some(q=>q.id===first.id));a.equal(empty.outcomes.length,0);
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,sharedMapping:true,coverageNotHandoff:true,encounterNotObservation:true,actualSyntheticGrade:1,weeklyProgress:true,automaticCredit:false}));
