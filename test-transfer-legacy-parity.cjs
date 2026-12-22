'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('./index.cjs'),old=require(path.resolve(process.argv[2],'index.cjs')),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=100*D;
a.equal(old.version,'0.45.1');
let seed=460;const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>9)%n;
const rows=E.reviewContextTransfer(S.emptyOutcomeLedger(),{now:T}).rows;
for(let i=0;i<72;i++){
 const p=rows[i%rows.length],ids=[p.prerequisites.foundation,p.prerequisites.context,...p.probes.map(q=>q.id)],events=Array.from({length:rand(12)},(_,j)=>{const index=rand(4),ok=rand(4)>0,assisted=rand(4)===0;return {schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:index<2?'practice':'holdout',event:{id:'46000000-0000-4000-8000-'+(j+1).toString(16).padStart(12,'0'),kind:'answer',x:ids[index],time:T-rand(60)*D,ok,assisted,rate:ok?assisted?'hard':'good':'again'}}});
 const l=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger,opts={now:T,lesson:p.lesson,targets:[p.concept]};
 a.deepEqual(E.reviewConceptualRecovery(l,opts),old.cumulativeEvidence.reviewConceptualRecovery(l,opts));
 a.deepEqual(E.planConceptualRecoveryReview(l,opts),old.cumulativeEvidence.planConceptualRecoveryReview(l,opts));
 const history=S.historyFromLedger(l,{now:T});a.deepEqual(k.novelAssessment.profile(history,{now:T}),old.novelAssessment.profile(history,{now:T}));a.deepEqual(k.scenarioAssessment.profile(history,{now:T}),old.scenarioAssessment.profile(history,{now:T}));
}
console.log('72 exact legacy recovery and held-out differential histories');
