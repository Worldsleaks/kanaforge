'use strict';
// Synthetic reviewed corpus: report alone is not a handoff, grade or learner data.
const a=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
const kb=require(path.resolve(process.argv[2],'src','bridge.cjs')),old=require(path.resolve(process.argv[3],'src','bridge.cjs'));
a.equal(k.version,'0.50.0');a.equal(kb.VERSION,'0.16.0');a.equal(old.VERSION,'0.15.1');
const source={schemaVersion:'1.0.0',passageId:'studio.'+'a'.repeat(48),turns:[{id:'q',speaker:'a',text:'駅はどこですか。'},{id:'r',speaker:'b',text:'駅はあそこです。'}]},c={schemaVersion:'1.0.0',corpusId:'example',entries:[{id:'e',lesson:2,expectedConceptIds:['g1.l02.location'],source}]};
const audit=kb.auditCorpus(c);a.equal(audit.totals.entries,1);a.deepEqual(audit.entries[0].absentExpectedConceptIds,[]);a.equal(audit.totals.exchanges,1);
a.equal(S.planEditorialHandoff(audit,kb.consumerManifest(),{engineVersion:kb.VERSION,now:T,lesson:2}).reason,'invalid-handoff');
const p=kb.buildPassagePacket(source),before=old.buildPassagePacket(source);a.notEqual(p.packetDigest,before.packetDigest);
const hint=p.pack.lines[0].hints.find(h=>h.surface==='どこ'),confirmation={schemaVersion:'1.0.0',packetDigest:p.packetDigest,selections:[{lineId:'q',matchIndex:hint.index,candidateIndex:0}],requestId:'00000000-0000-4000-8000-000000000001',createdAt:T};
const h=kb.passageHandoff(source,confirmation);a.deepEqual(h.context.conceptIds,['g1.l02.location']);
const review=S.planEditorialHandoff(h,kb.consumerManifest(),{engineVersion:kb.VERSION,now:T,lesson:2});a.equal(review.status,'ready');
const empty=S.emptyOutcomeLedger(),opts={now:T,lesson:2,limit:4,assessmentLimit:0,newLimit:3},plan=E.planItinerary(empty,opts);a.equal(plan.ledgerEvents,0);a.equal(plan.nextLesson,1);a.equal(plan.introductions.length,3);a.ok(plan.introductions.every(q=>q.lesson===1));
const first=plan.introductions[0],exercise=k.exam.item(first.id),g=k.exercises.grade(exercise,exercise.answers[0],{assisted:false});a.equal(g.correct,true);
const event={schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:kb.consumerManifest().mapping.curriculum,curriculumVersion:'1.0.0',stage:'beginner',lesson:2,purpose:'practice',event:{id:'40000000-0000-4000-8000-000000000001',kind:'answer',x:first.id,time:T,ok:g.correct,rate:g.rate,assisted:g.assisted}};
const after=S.reconcileOutcomeBatch(empty,[event],{now:T}).ledger,next=E.planItinerary(after,opts);
a.equal(next.ledgerEvents,1);a.ok(!next.introductions.some(q=>q.id===first.id));a.equal(next.coverage[0][first.skill].observed,1);a.equal(next.coverage[0][first.skill].encountered,1);a.equal(empty.outcomes.length,0);
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,corpusAuditNotHandoff:true,explicitContext:true,independentColdStart:true,actualSyntheticGrade:1,coverageAdvanced:true,automaticCredit:false}));
