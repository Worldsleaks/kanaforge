'use strict';
// Local original synthetic source and simulated actual grades, never Studio data.
const a=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=40*D;
const kb=require(path.resolve(process.argv[2],'src','bridge.cjs')),old=require(path.resolve(process.argv[3],'src','bridge.cjs'));
a.equal(k.version,'0.49.0');a.equal(kb.VERSION,'0.14.1');a.equal(old.VERSION,'0.14.0');
const source={schemaVersion:'1.0.0',packId:'studio.'+'c'.repeat(48),lines:[{id:'line',text:'図書館はどこですか。'}]},p=kb.buildEditorialPacket(source),prior=old.buildEditorialPacket(source);
const hint=p.pack.lines[0].hints.find(h=>h.surface==='どこ'),selections=[{matchIndex:hint.index,candidateIndex:0}],c={schemaVersion:'1.0.0',packetDigest:p.packetDigest,selections,requestId:'00000000-0000-4000-8000-000000000001',createdAt:T};
const h=kb.editorialHandoff(source,c);a.deepEqual(h,old.editorialHandoff(source,{...c,packetDigest:prior.packetDigest}));a.throws(()=>kb.editorialHandoff(source,{...c,packetDigest:prior.packetDigest}),/stale/);
const manifest=kb.consumerManifest(),opts={engineVersion:kb.VERSION,now:T,lesson:3};
a.equal(S.planEditorialHandoff(h,old.consumerManifest(),opts).reason,'incompatible-manifest');
a.equal(S.planEditorialHandoff({...h,createdAt:T+1},manifest,opts).reason,'invalid-handoff');
const preview=S.planEditorialHandoff(h,manifest,opts);a.equal(preview.status,'ready');a.ok(preview.proposal.proposal.selected.length);a.ok(preview.proposal.proposal.selected.every(p=>p.concept==='g1.l02.location'&&p.reason==='unpracticed'));
const [first,other]=['distance','routine-nonpast'].map(route=>k.novelAssessment.catalogue().find(p=>p.routeId===route)),weak='@kf:g1.l02.location.1';
function grade(id,n,ok){
 const exercise=k.exam.item(id),g=k.exercises.grade(exercise,ok?exercise.answers[0]:'definitely-not-the-answer',{assisted:false});a.equal(g.correct,ok);
 return {schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:manifest.mapping.curriculum,curriculumVersion:'1.0.0',stage:'beginner',lesson:3,purpose:'practice',event:{id:'38100000-0000-4000-8000-'+String(n).padStart(12,'0'),kind:'answer',x:id,time:T-30*D,ok:g.correct,rate:g.rate,assisted:g.assisted}};
}
const events=[grade(first.foundation,1,true),grade(first.context,2,true),grade(other.foundation,3,true),grade(other.context,4,true),grade(weak,5,false)],empty=S.emptyOutcomeLedger(),ledger=S.reconcileOutcomeBatch(empty,events,{now:T}).ledger;
a.equal(empty.outcomes.length,0);a.equal(ledger.outcomes.length,5);
const settings={now:T,lesson:3,minimumHorizon:30,limit:2,assessmentLimit:1,newLimit:0,reviews:{[weak]:{due:T}}},plan=E.planProgression(ledger,settings);
a.equal(plan.assessment.length,1);a.equal(plan.assessment[0].horizon,30);a.deepEqual(plan.practice,[]);a.deepEqual(plan.waiting,[]);
const optOut=E.planProgression(ledger,{...settings,protectWaiting:false});a.deepEqual(optOut.practice.map(q=>q.id),[weak]);
const selected=plan.assessment[0],show={...events[0],purpose:selected.kind,event:{id:'38100000-0000-4000-8000-000000000006',kind:'exposure',x:selected.id,time:T}};
const next=S.reconcileOutcomeBatch(ledger,[show],{now:T}).ledger;
const followup=E.planProgression(next,settings);a.equal(followup.assessment.length,1);a.notEqual(followup.assessment[0].concept,selected.concept);a.equal(followup.assessment[0].horizon,30);
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,exactWireParity:true,oldPacketRejected:true,futureClockRejected:true,syntheticGrades:5,matureDeferralProtected:true,optOutPreserved:true,nextProbeAt30:true,automaticCredit:false}));
