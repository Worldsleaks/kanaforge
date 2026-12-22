'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('./index.cjs'),old=require(path.resolve(process.argv[2],'index.cjs')),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=100*D;
a.equal(old.version,'0.46.1');a.deepEqual(k.novelAssessment.catalogue(),old.novelAssessment.catalogue());a.deepEqual(k.scenarioAssessment.catalogue(),old.scenarioAssessment.catalogue());a.deepEqual(S.contractInfo(),old.stackIntegration.contractInfo());
// New IDs require an upgraded consumer; a legacy validator fails closed.
for(const q of k.productiveAssessment.catalogue()){
 const e={schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'holdout',event:{id:'47000000-0000-4000-8000-000000000001',kind:'exposure',x:q.id,time:T}};
 a.deepEqual(S.validateOutcome(e,{now:T}),e);a.throws(()=>old.stackIntegration.validateOutcome(e,{now:T}),TypeError);
}
let seed=470;const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>9)%n;
const rows=E.reviewContextTransfer(S.emptyOutcomeLedger(),{now:T}).rows;
for(let i=0;i<96;i++){
 const p=rows[i%rows.length],ids=[p.prerequisites.foundation,p.prerequisites.context,...p.probes.map(q=>q.id)],events=Array.from({length:rand(12)},(_,j)=>{const index=rand(4),ok=rand(4)>0,assisted=rand(4)===0;return {schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:index<2?'practice':'holdout',event:{id:'47000000-0000-4000-8000-'+(j+1).toString(16).padStart(12,'0'),kind:'answer',x:ids[index],time:T-rand(60)*D,ok,assisted,rate:ok?assisted?'hard':'good':'again'}}});
 const l=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger,opts={now:T,lesson:p.lesson,targets:[p.concept]},transferOpts={now:T,lesson:p.lesson};
 a.deepEqual(E.reviewConceptualRecovery(l,opts),old.cumulativeEvidence.reviewConceptualRecovery(l,opts));
 a.deepEqual(E.planConceptualRecoveryReview(l,opts),old.cumulativeEvidence.planConceptualRecoveryReview(l,opts));
 a.deepEqual(E.reviewContextTransfer(l,transferOpts),old.cumulativeEvidence.reviewContextTransfer(l,transferOpts));
 a.deepEqual(E.auditContextTransfer(l,transferOpts),old.cumulativeEvidence.auditContextTransfer(l,transferOpts));
 const history=S.historyFromLedger(l,{now:T});a.deepEqual(k.novelAssessment.profile(history,{now:T}),old.novelAssessment.profile(history,{now:T}));a.deepEqual(k.scenarioAssessment.profile(history,{now:T}),old.scenarioAssessment.profile(history,{now:T}));
}
console.log('96 exact legacy paired-transfer, recovery and held-out differential histories; unchanged mapping and catalogues');
