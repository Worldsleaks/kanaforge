'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('./index.cjs'),old=require(path.resolve(process.argv[2],'index.cjs')),S=k.stackIntegration,D=86400000,T=60*D;
a.equal(k.version,'0.48.1');a.ok(['0.39.1','0.40.0','0.40.1','0.41.0','0.41.1','0.42.0','0.42.1','0.43.0','0.43.1','0.44.0','0.44.1','0.45.0'].includes(old.version));
const probes=[...k.novelAssessment.catalogue(),...k.scenarioAssessment.catalogue()],ordinary=k.grammarAdaptive.catalogue(),ids=[...new Set(probes.flatMap(p=>[p.foundation,p.context]))];
let state=0x539a7c33,introduced=0;const rand=n=>(state=(Math.imul(state,1664525)+1013904223)>>>0)%n;
const core=({kind,limitations,coverage,nextLesson,introductions,introductionLimit,totalNewCount,...p})=>p;
const longitudinal=({kind,limitations,...p})=>p;
for(let i=0;i<240;i++){
 const events=[],reviews={},reserved=[];
 function add(x,day,ok){events.push({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:'40000000-0000-4000-8000-'+(events.length+1).toString(16).padStart(12,'0'),kind:'answer',x,time:T-day*D,ok,rate:ok?'good':'again',assisted:false}});}
 for(const id of ids)if(rand(5))add(id,[1,7,30,31,40][rand(5)],true);
 for(let j=0;j<12;j++){const c=ordinary[rand(ordinary.length)],x=c.items[rand(c.items.length)].id;add(x,[1,7,30,31,40,59][rand(6)],Boolean(rand(3)));reviews[x]={due:T+rand(2)};if(rand(7)===0)reserved.push(x);}
 const ledger=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger,limit=1+rand(8),assessmentLimit=rand(Math.min(4,limit)+1),opts={lesson:1+rand(12),now:T,limit,assessmentLimit,newLimit:rand(limit+1),reviews,reserved,minimumHorizon:[1,7,30][rand(3)],protectWaiting:Boolean(rand(2))};
 const base=old.cumulativeEvidence.planLongitudinal(ledger,opts),current=k.cumulativeEvidence.planLongitudinal(ledger,opts),out=k.cumulativeEvidence.planItinerary(ledger,opts);
 a.deepEqual(current,base);if(old.cumulativeEvidence.planItinerary)a.deepEqual(out,old.cumulativeEvidence.planItinerary(ledger,opts));a.deepEqual(core(out),longitudinal(base));a.ok(out.assessment.length+out.practice.length+out.recovery.length+out.introductions.length<=limit);a.equal(out.totalNewCount,out.newCount+out.introductions.length);a.ok(out.totalNewCount<=opts.newLimit);
 const seen=new Set([...out.practice,...out.recovery].map(q=>q.concept+'|'+q.skill));for(const q of out.introductions){const group=q.concept+'|'+q.skill;a.ok(!seen.has(group));seen.add(group);a.equal(q.lesson,out.nextLesson);a.ok(!events.some(e=>e.event.x===q.id));a.ok(!reserved.includes(q.id));a.ok(!out.assessment.some(p=>p.concept===q.concept));if(opts.protectWaiting)a.ok(!out.waiting.some(p=>p.concept===q.concept));}
 const tutor=k.cumulativeEvidence.planTutor(ledger,{...opts,weeklyGoal:{weekStart:T-6*D,recognition:1,production:1},gapLimit:Math.min(2,limit)});
 if(old.cumulativeEvidence.planTutor)a.deepEqual(tutor,old.cumulativeEvidence.planTutor(ledger,{...opts,weeklyGoal:{weekStart:T-6*D,recognition:1,production:1},gapLimit:Math.min(2,limit)}));
 for(const key of ['assessment','practice','recovery','waiting','windows','coverage','nextLesson','newCount'])a.deepEqual(tutor[key],out[key]);
 const all=[...tutor.assessment,...tutor.practice,...tutor.recovery,...tutor.gaps,...tutor.introductions];a.ok(all.length<=limit);a.equal(new Set(all.map(q=>q.id)).size,all.length);
 const ordinaryPicks=all.filter(q=>!tutor.assessment.includes(q));a.equal(new Set(ordinaryPicks.map(q=>q.concept+'|'+q.skill)).size,ordinaryPicks.length);
 for(const q of tutor.gaps){a.ok(events.some(e=>e.event.x===q.id));a.ok(!reserved.includes(q.id));a.ok(!tutor.assessment.some(p=>p.concept===q.concept));if(opts.protectWaiting)a.ok(!tutor.waiting.some(p=>p.concept===q.concept));}
 a.ok(tutor.totalNewCount<=opts.newLimit);
 if(old.cumulativeEvidence.planStudyCycle){const cycleOpts={...opts,cycleGoal:{start:T-13*D,weeks:3,recognition:3,production:2,recognitionWeeklyCap:1,productionWeeklyCap:2}};a.deepEqual(k.cumulativeEvidence.planStudyCycle(ledger,cycleOpts),old.cumulativeEvidence.planStudyCycle(ledger,cycleOpts));}
 if(out.introductions.length)introduced++;
}
a.ok(introduced>0);console.log(JSON.stringify({histories:240,exactLongitudinalParity:true,tutorAllocationParity:true,plansWithIntroductions:introduced}));
