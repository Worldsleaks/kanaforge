'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('./index.cjs'),old=require(path.resolve(process.argv[2],'index.cjs'));
a.equal(k.version,'0.50.1');a.ok(['0.37.0','0.37.1','0.38.0','0.38.1','0.39.0','0.39.1'].includes(old.version));
const S=k.stackIntegration,D=86400000,T=40*D,concepts=k.grammarAdaptive.catalogue(),probes=[...k.novelAssessment.catalogue(),...k.scenarioAssessment.catalogue()];
const rank=p=>[p.assessment.length,Math.abs(2*p.assessment.filter(q=>q.skill==='recognition').length-p.assessment.length),Math.abs(2*p.assessment.filter(q=>q.kind==='holdout').length-p.assessment.length)];
let rng=0x5ca1ab1e,improved=0;const rand=n=>(rng=(Math.imul(rng,1664525)+1013904223)>>>0)%n;
const ids=[...new Set(probes.flatMap(p=>[p.foundation,p.context]))];
for(let i=0;i<288;i++){
 const events=[],reviews={},reserved=[];
 function event(id,day,ok){const n=events.length+1;events.push({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:'37100000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind:'answer',x:id,time:T-day*D,ok,assisted:false,rate:ok?'good':'again'}});}
 for(const id of ids)if(rand(5))event(id,7+rand(24),true);
 for(let j=0;j<12;j++){const c=concepts[rand(concepts.length)],item=c.items[rand(c.items.length)];event(item.id,rand(32),false);if(rand(2))reviews[item.id]={due:T+rand(2)};if(rand(4)===0)reserved.push(item.id);}
 const ledger=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger,h=S.historyFromLedger(ledger,{now:T});
 const scope={now:T,lesson:rand(12)+1},limit=rand(8)+1,newLimit=rand(limit+1),assessmentLimit=rand(Math.min(4,limit)+1),opts={...scope,limit,newLimit,assessmentLimit,reviews,reserved,horizon:[1,7,30][rand(3)]};
 const before=old.cumulativeEvidence.plan(ledger,opts),after=k.cumulativeEvidence.plan(ledger,opts);
 if(old.version!=='0.37.0')a.deepEqual(after,before);
 a.deepEqual(rank(after),rank(before));a.ok(after.practice.length>=before.practice.length);if(after.practice.length>before.practice.length)improved++;
 a.deepEqual(k.cumulativeEvidence.profile(ledger,scope),old.cumulativeEvidence.profile(ledger,scope));
 a.deepEqual(k.grammarAdaptive.plan(h,{...scope,limit,newLimit,reviews,reserved}),old.grammarAdaptive.plan(h,{...scope,limit,newLimit,reviews,reserved}));
 a.ok(after.practice.length+after.assessment.length<=limit);a.ok(after.newCount<=newLimit);
 for(const fn of ['profile'])a.deepEqual(k.grammarAdaptive[fn](h,scope),old.grammarAdaptive[fn](h,scope));
}
console.log(JSON.stringify({histories:288,nonRegression:true,improved}));
