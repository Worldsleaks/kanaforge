'use strict';
// Original synthetic passage; only simulated explicit grades reach the ledger.
const a=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
const kb=require(path.resolve(process.argv[2],'src','bridge.cjs')),old=require(path.resolve(process.argv[3],'src','bridge.cjs'));
a.equal(k.version,'0.42.1');a.equal(kb.VERSION,'0.15.0');a.equal(old.VERSION,'0.14.1');
const source={schemaVersion:'1.0.0',passageId:'studio.'+'a'.repeat(48),turns:[{id:'q',speaker:'a',text:'駅はどこですか。'},{id:'r',speaker:'b',text:'駅はあそこです。'}]},p=kb.buildPassagePacket(source);
a.equal(p.dialogue.exchanges.length,1);
const selections=p.pack.lines.map((l,i)=>({lineId:l.id,matchIndex:l.hints.find(h=>h.surface===(i?'あそこ':'どこ')).index,candidateIndex:0}));
const c={schemaVersion:'1.0.0',packetDigest:p.packetDigest,selections,requestId:'00000000-0000-4000-8000-000000000001',createdAt:T};
const h=kb.passageHandoff(source,c);a.equal(h.context.selectionCount,2);a.deepEqual(h.context.conceptIds,['g1.l02.location']);
a.throws(()=>kb.passageHandoff({...source,turns:[source.turns[1],source.turns[0]]},c),/stale/);
a.throws(()=>kb.passageHandoff({...source,turns:[source.turns[0],{...source.turns[1],speaker:'a'}]},c),/stale/);
const manifest=kb.consumerManifest(),opts={engineVersion:kb.VERSION,now:T,lesson:3};
a.equal(S.planEditorialHandoff(h,old.consumerManifest(),opts).reason,'incompatible-manifest');
const preview=S.planEditorialHandoff(h,manifest,opts);a.equal(preview.status,'ready');a.ok(preview.proposal.proposal.selected.length);a.ok(preview.proposal.proposal.selected.every(p=>p.concept==='g1.l02.location'&&p.reason==='unpracticed'));
const empty=S.emptyOutcomeLedger();a.equal(E.planLongitudinal(empty,{now:T}).ledgerEvents,0);a.deepEqual(E.planLongitudinal(empty,{now:T}).recovery,[]);
const first=k.novelAssessment.catalogue().find(p=>p.routeId==='distance'),stale=k.grammarAdaptive.catalogue()[0].items[0].id;
function grade(id,n,when){
 const exercise=k.exam.item(id),g=k.exercises.grade(exercise,exercise.answers[0],{assisted:false});a.equal(g.correct,true);
 return {schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:manifest.mapping.curriculum,curriculumVersion:'1.0.0',stage:'beginner',lesson:3,purpose:'practice',event:{id:'39000000-0000-4000-8000-'+String(n).padStart(12,'0'),kind:'answer',x:id,time:when,ok:g.correct,rate:g.rate,assisted:g.assisted}};
}
const events=[grade(first.foundation,1,T-6*D),grade(first.context,2,T-6*D),grade(stale,3,T-31*D)],ledger=S.reconcileOutcomeBatch(empty,events,{now:T}).ledger,settings={now:T,lesson:3,minimumHorizon:7,limit:4,assessmentLimit:2,newLimit:0,reviews:{[stale]:{due:T}}};
const plan=E.planLongitudinal(ledger,settings);a.ok(plan.waiting.some(q=>q.id===first.id&&q.remainingMs===D));a.deepEqual(plan.recovery.map(q=>q.id),[stale]);a.equal(plan.windows[1].nextInMs,D);
const later=E.planLongitudinal(ledger,{...settings,now:T+D});a.ok(later.assessment.some(q=>q.concept==='g1.l02.location'&&q.horizon===7));
const fresh=S.reconcileOutcomeBatch(ledger,[grade(stale,4,T)],{now:T}).ledger;a.deepEqual(E.planLongitudinal(fresh,settings).recovery,[]);
a.equal(ledger.outcomes.length,3);a.equal(fresh.outcomes.length,4);a.equal(empty.outcomes.length,0);
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,passageTurns:2,explicitSelections:2,contextualExchange:1,staleSourceRefusal:true,previewWithoutHistory:true,syntheticGrades:4,recoveryResolvedByActualGrade:true,waitingWindowPreserved:true,automaticCredit:false}));
