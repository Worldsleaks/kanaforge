'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('./index.cjs'),old=require(path.resolve(process.argv[2],'index.cjs')),S=k.stackIntegration,D=86400000,T=60*D;
a.equal(k.version,'0.46.0');a.equal(old.version,'0.38.1');
const probes=[...k.novelAssessment.catalogue(),...k.scenarioAssessment.catalogue()],ordinary=k.grammarAdaptive.catalogue(),ids=[...new Set(probes.flatMap(p=>[p.foundation,p.context]))];
let state=0x539a7c33,recovered=0;const rand=n=>(state=(Math.imul(state,1664525)+1013904223)>>>0)%n;
const normalize=({kind,limitations,recovery,recoveryLimit,windows,...p})=>p;
for(let i=0;i<240;i++){
 const events=[],reviews={},reserved=[];
 function add(x,day,ok){events.push({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:'39000000-0000-4000-8000-'+(events.length+1).toString(16).padStart(12,'0'),kind:'answer',x,time:T-day*D,ok,rate:ok?'good':'again',assisted:false}});}
 for(const id of ids)if(rand(5))add(id,[1,7,30,31,40][rand(5)],true);
 for(let j=0;j<12;j++){const c=ordinary[rand(ordinary.length)],x=c.items[rand(c.items.length)].id;add(x,[1,7,30,31,40,59][rand(6)],Boolean(rand(3)));reviews[x]={due:T+rand(2)};if(rand(7)===0)reserved.push(x);}
 const ledger=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger,limit=1+rand(8),assessmentLimit=rand(Math.min(4,limit)+1),opts={lesson:1+rand(12),now:T,limit,assessmentLimit,newLimit:rand(limit+1),reviews,reserved,minimumHorizon:[1,7,30][rand(3)],protectWaiting:Boolean(rand(2))};
 const base=old.cumulativeEvidence.planProgression(ledger,opts),current=k.cumulativeEvidence.planProgression(ledger,opts),out=k.cumulativeEvidence.planLongitudinal(ledger,{...opts,recoveryLimit:limit});
 a.deepEqual(current,base);a.deepEqual(normalize(out),normalize(base));a.ok(out.assessment.length+out.practice.length+out.recovery.length<=limit);
 const seen=new Set(out.practice.map(q=>q.concept+'|'+q.skill));for(const q of out.recovery){const group=q.concept+'|'+q.skill;a.ok(!seen.has(group));seen.add(group);a.equal(reviews[q.id].due<=T,true);a.ok(q.elapsedMs>30*D);a.ok(!reserved.includes(q.id));a.ok(!out.assessment.some(p=>p.concept===q.concept));if(opts.protectWaiting)a.ok(!out.waiting.some(p=>p.concept===q.concept));}
 if(out.recovery.length)recovered++;
 if(assessmentLimit){a.deepEqual(out.windows.map(w=>w.horizon),[1,7,30]);a.ok(out.windows.every(w=>w.atOrAbove+w.below===out.windows[0].atOrAbove+out.windows[0].below));a.ok(out.windows.every(w=>w.below===0?w.nextInMs===null:w.nextInMs>0&&w.nextInMs<=w.horizon*D));a.ok(out.windows[0].atOrAbove>=out.windows[1].atOrAbove&&out.windows[1].atOrAbove>=out.windows[2].atOrAbove);}else a.deepEqual(out.windows,[]);
}
a.ok(recovered>0);console.log(JSON.stringify({histories:240,exactProgressionParity:true,plansWithRecovery:recovered}));
