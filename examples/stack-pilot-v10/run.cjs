'use strict';
// Offline integration acceptance only; synthetic learner, no external state.
const a=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=40*D;
const old=require(path.resolve(process.argv[2],'src','bridge.cjs')),kb=require(path.resolve(process.argv[3],'src','bridge.cjs'));
a.equal(k.version,'0.44.1');a.equal(old.VERSION,'0.13.0');a.equal(kb.VERSION,'0.13.1');
const text='駅はどこですか。',s=kb.createReaderSession(text),o=old.createReaderSession(text),pick=s.choices.find(c=>c.surface==='どこ'),previous=o.choices.find(c=>c.surface==='どこ');
const metadata={requestId:'00000000-0000-4000-8000-000000000001',createdAt:T,source:'reader'},callback=s.handoff,h=callback([pick],metadata);
a.deepEqual(h,o.handoff([previous],metadata));a.equal(s.annotate([pick]).course,s.view.course);s.close();s.close();
for(const handles of [[],[pick]])a.throws(()=>callback(handles,metadata),/closed/);
const manifest=kb.parseConsumerManifest(JSON.stringify(kb.consumerManifest())),opts={engineVersion:kb.VERSION,transport:'reader',practice:{now:T,lesson:3}};
a.equal(S.planCompatibleHandoff([],h,old.consumerManifest(),opts).reason,'incompatible-manifest');
a.equal(S.planCompatibleHandoff([],h,manifest,opts).status,'ready');
const empty=S.emptyOutcomeLedger();a.equal(E.profile(empty,{now:T}).ledgerEvents,0);a.equal(E.plan(empty,{now:T}).assessment.length,0);
const first=k.novelAssessment.catalogue().find(p=>p.routeId==='distance'),other=k.novelAssessment.catalogue().find(p=>p.routeId==='routine-nonpast');
const concept=k.competency.catalogue().find(c=>c.routeIds.includes(first.routeId)).id,otherConcept=k.competency.catalogue().find(c=>c.routeIds.includes(other.routeId)).id;
const weak=k.grammarAdaptive.catalogue().find(c=>c.concept===concept).items.find(x=>x.id!==first.foundation&&x.id!==first.context);
function outcome(id,n,ok){
 const exercise=k.exam.item(id),grade=k.exercises.grade(exercise,ok?exercise.answers[0]:'definitely-not-the-answer',{assisted:false});
 a.equal(grade.correct,ok);
 return {schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:manifest.mapping.curriculum,curriculumVersion:manifest.curriculumVersion,stage:'beginner',lesson:3,purpose:'practice',event:{id:'37100000-0000-4000-8000-'+String(n).padStart(12,'0'),kind:'answer',x:id,time:T-7*D,ok:grade.correct,rate:grade.rate,assisted:grade.assisted}};
}
const events=[outcome(first.foundation,1,true),outcome(first.context,2,true),outcome(other.foundation,3,true),outcome(other.context,4,true),outcome(weak.id,5,false)];
const ledger=S.reconcileOutcomeBatch(empty,events,{now:T}).ledger,settings={now:T,lesson:3,limit:2,assessmentLimit:1,newLimit:0,reviews:{[weak.id]:{due:T}}};
const plan=E.plan(ledger,settings);a.equal(plan.assessment[0].concept,otherConcept);a.deepEqual(plan.practice.map(p=>p.id),[weak.id]);a.equal(plan.newCount,0);
const reserved=E.plan(ledger,{...settings,reserved:[other.id]});a.equal(reserved.assessment[0].concept,concept);a.equal(reserved.practice.length,0);
a.equal(ledger.outcomes.length,5);a.deepEqual(S.reconcileOutcomeBatch(ledger,events,{now:T}).ledger,ledger);
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,cancelledCallbackRejected:true,wireParity:true,syntheticGrades:5,assessmentSlots:plan.assessment.length,practiceSlots:plan.practice.length,automaticCredit:false}));
