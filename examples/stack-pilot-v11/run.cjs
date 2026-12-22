'use strict';
// Separate original synthetic source; no Studio project or learner data.
const a=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=40*D;
const kb=require(path.resolve(process.argv[2],'src','bridge.cjs')),old=require(path.resolve(process.argv[3],'src','bridge.cjs'));
a.equal(k.version,'0.38.1');a.equal(kb.VERSION,'0.14.0');a.equal(old.VERSION,'0.13.1');
const source={schemaVersion:'1.0.0',packId:'studio.'+'a'.repeat(48),lines:[{id:'line',text:'駅はどこですか。'}]},packet=kb.buildEditorialPacket(source);
const hint=packet.pack.lines[0].hints.find(h=>h.surface==='どこ'),selected=[{matchIndex:hint.index,candidateIndex:0}],confirmation={schemaVersion:'1.0.0',packetDigest:packet.packetDigest,selections:selected,requestId:'00000000-0000-4000-8000-000000000001',createdAt:T};
const h=kb.editorialHandoff(source,confirmation);a.deepEqual(h,old.contextHandoff(source.lines[0].text,selected,{requestId:confirmation.requestId,createdAt:T,source:'reader'}));
a.throws(()=>kb.editorialHandoff({...source,packId:'studio.'+'b'.repeat(48)},confirmation),/stale/);
a.throws(()=>kb.editorialHandoff({...source,lines:[{id:'line',text:'駅はここですか。'}]},confirmation),/stale/);
const manifest=kb.consumerManifest(),opts={engineVersion:kb.VERSION,now:T,lesson:3};
a.equal(S.planEditorialHandoff(h,old.consumerManifest(),opts).reason,'incompatible-manifest');
const preview=S.planEditorialHandoff(h,manifest,opts);a.equal(preview.status,'ready');a.ok(preview.proposal.proposal.selected.every(p=>p.concept==='g1.l02.location'&&p.reason==='unpracticed'));
const empty=S.emptyOutcomeLedger();a.equal(E.profile(empty,{now:T}).ledgerEvents,0);a.equal(E.planProgression(empty,{now:T}).assessment.length,0);
const first=k.novelAssessment.catalogue().find(p=>p.routeId==='distance'),other=k.novelAssessment.catalogue().find(p=>p.routeId==='routine-negative'),w=k.grammarAdaptive.catalogue()[0].items[0];
function event(id,n,time,ok){
 const exercise=k.exam.item(id),g=k.exercises.grade(exercise,ok?exercise.answers[0]:'definitely-not-the-answer',{assisted:false});a.equal(g.correct,ok);
 return {schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:manifest.mapping.curriculum,curriculumVersion:'1.0.0',stage:'beginner',lesson:3,purpose:'practice',event:{id:'38000000-0000-4000-8000-'+String(n).padStart(12,'0'),kind:'answer',x:id,time,ok:g.correct,rate:g.rate,assisted:g.assisted}};
}
const events=[event(first.foundation,1,T-6*D,true),event(first.context,2,T-6*D,true),event(other.foundation,3,T-30*D,true),event(other.context,4,T-30*D,true),event(w.id,5,T-1,false)];
const ledger=S.reconcileOutcomeBatch(empty,events,{now:T}).ledger,settings={now:T,lesson:3,minimumHorizon:7,limit:4,assessmentLimit:2,newLimit:0,reviews:{[w.id]:{due:T}}};
const plan=E.planProgression(ledger,settings);a.equal(plan.assessment.length,1);a.equal(plan.assessment[0].horizon,30);a.ok(plan.waiting.some(p=>p.id===first.id&&p.remainingMs===D&&p.protectedByPolicy));a.deepEqual(plan.practice.map(p=>p.id),[w.id]);
const next=E.planProgression(ledger,{...settings,now:T+D});a.ok(next.assessment.some(q=>q.concept==='g1.l02.location'&&q.horizon===7));
const show={schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:manifest.mapping.curriculum,curriculumVersion:'1.0.0',stage:'beginner',lesson:3,purpose:'holdout',event:{id:'38000000-0000-4000-8000-000000000006',kind:'exposure',x:plan.assessment[0].id,time:T}};
const exposed=S.reconcileOutcomeBatch(ledger,[show],{now:T}).ledger;a.ok(!E.planProgression(exposed,settings).assessment.some(p=>p.id===show.event.x));
a.equal(ledger.outcomes.length,5);a.equal(exposed.outcomes.length,6);a.deepEqual(S.reconcileOutcomeBatch(exposed,[show],{now:T}).ledger,exposed);
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,exactWireParity:true,staleSourceRefusal:true,historyFreePreview:true,syntheticGrades:5,readyAt30:true,waitingAt7:true,probeExposureConsumed:true,automaticCredit:false}));
