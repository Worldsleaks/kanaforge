'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('./index.cjs'),old=require(path.resolve(process.argv[2],'index.cjs')),S=k.stackIntegration,D=86400000,T=40*D;
a.equal(k.version,'0.47.1');a.equal(old.version,'0.38.0');
const probes=[...k.novelAssessment.catalogue(),...k.scenarioAssessment.catalogue()],ordinary=k.grammarAdaptive.catalogue(),ids=[...new Set(probes.flatMap(p=>[p.foundation,p.context]))];
let state=0x5193a67e,changed=0;const rand=n=>(state=(Math.imul(state,1664525)+1013904223)>>>0)%n;
const normalize=({limitations,...p})=>p;
for(let i=0;i<240;i++){
 const events=[],reviews={},reserved=[];
 function add(x,day,ok){events.push({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:'38100000-0000-4000-8000-'+(events.length+1).toString(16).padStart(12,'0'),kind:'answer',x,time:T-day*D,ok,rate:ok?'good':'again',assisted:false}});}
 for(const id of ids)if(rand(5))add(id,[1,7,30,31][rand(4)],true);
 for(let j=0;j<8;j++){const c=ordinary[rand(ordinary.length)],x=c.items[rand(c.items.length)].id;add(x,[1,7,30,31][rand(4)],false);reviews[x]={due:T};if(rand(7)===0)reserved.push(x);}
 const ledger=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger,limit=1+rand(8),assessmentLimit=rand(Math.min(4,limit)+1),opts={lesson:12,now:T,limit,assessmentLimit,newLimit:rand(limit+1),reviews,reserved,minimumHorizon:[1,7,30][rand(3)]};
 const b=old.cumulativeEvidence.planProgression(ledger,{...opts,protectWaiting:false}),n=k.cumulativeEvidence.planProgression(ledger,{...opts,protectWaiting:false});
 a.deepEqual(normalize(n),normalize(b));
 const before=old.cumulativeEvidence.planProgression(ledger,opts),after=k.cumulativeEvidence.planProgression(ledger,opts);
 a.deepEqual(after.waiting,before.waiting);a.equal(after.assessment.length,before.assessment.length);
 const rank=p=>[p.assessment.length,Math.abs(2*p.assessment.filter(q=>q.skill==='recognition').length-p.assessment.length),Math.abs(2*p.assessment.filter(q=>q.kind==='holdout').length-p.assessment.length),p.assessment.map(q=>q.horizon).sort()];
 a.deepEqual(rank(after),rank(before));a.ok(after.practice.length<=before.practice.length);a.ok(after.practice.length+after.assessment.length<=limit);
 if(!assessmentLimit)a.deepEqual(normalize(after),normalize(before));
 if(JSON.stringify(normalize(after))!==JSON.stringify(normalize(before)))changed++;
}
console.log(JSON.stringify({histories:240,optOutParity:true,assessmentRankParity:true,changed}));
