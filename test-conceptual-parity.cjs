'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('./index.cjs'),old=require(path.resolve(process.argv[2],'index.cjs')),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
a.ok(['0.44.0','0.44.1','0.45.0'].includes(old.version));a.equal(k.version,'0.47.0');
const anchors=k.grammarAdaptive.catalogue().flatMap(c=>c.items.filter(q=>q.kind==='anchor')),scenario=k.scenarioAssessment.catalogue(),novel=k.novelAssessment.catalogue(),probeConcept=new Map([...scenario.map(p=>[p.id,p.concept]),...novel.map(p=>[p.id,scenario.find(s=>s.routeId===p.routeId)?.concept])]);
let seed=0x44a1;const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n;const pick=xs=>xs[rand(xs.length)];let included=0,deferred=0;
for(let i=0;i<240;i++){
 const events=[],lesson=1+rand(12),scoped=anchors.filter(q=>q.lesson<=lesson),q=pick(scoped),spec=k.exam.item(q.id),response=rand(4)===0?spec.answers[0]:spec.format==='choice'?pick(spec.options.filter(o=>!spec.answers.includes(o.id))).id:'違う答え',assisted=rand(4)===0;
 for(let j=0;j<40;j++){const x=pick(scoped),r=rand(5),kind=r===0?'exposure':r===1?'skip':'answer',grade=r===2?{ok:false,rate:'again',assisted:false}:r===3?{ok:true,rate:'hard',assisted:true}:{ok:true,rate:'good',assisted:false};events.push({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:'4a000000-0000-4000-8000-'+(j+1).toString(16).padStart(12,'0'),kind,x:x.id,time:T-rand(60)*D,...(kind==='answer'?grade:{})}});}
 const l=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger,opts={now:T,lesson,itemId:q.id,response,assisted,limit:1+rand(8)},before=JSON.stringify(l),prior=old.cumulativeEvidence.diagnoseConceptualResponse(l,opts);
 const limit=1+rand(8),reserved=[pick(scoped).id],sessionOptions={limit,assessmentLimit:rand(Math.min(4,limit)+1),newLimit:rand(limit+1),reviews:{[pick(scoped).id]:{due:T+1}},reserved,weeklyGoal:{weekStart:T-6*D,recognition:1,production:1}};
 const current=E.planConceptualReinforcement(l,{...opts,sessionOptions});a.deepEqual(current.review,prior);a.equal(JSON.stringify(l),before);a.equal(current.session.ledgerEvents,events.length);a.equal(current.session.protectWaiting,true);
 const ordinary=[...current.session.practice,...current.session.recovery,...current.session.gaps,...current.session.introductions],all=[...current.session.assessment,...ordinary];a.ok(all.length<=limit);a.equal(new Set(all.map(x=>x.id)).size,all.length);a.ok(!all.some(x=>x.id===q.id||reserved.includes(x.id)));a.ok(current.session.totalNewCount<=sessionOptions.newLimit);
 a.ok(current.session.assessment.every(x=>!current.protectedConcepts.includes(probeConcept.get(x.id))));a.equal(current.recommendations.length,prior.focus.length);
 for(const r of current.recommendations){a.deepEqual(r.plannedIds,ordinary.filter(x=>x.concept===r.id&&x.skill===r.skill).map(x=>x.id));a.equal(r.disposition,r.plannedIds.length?'included-by-tutor':'deferred-by-tutor');if(r.plannedIds.length)included++;else deferred++;}
 a.deepEqual(current,E.planConceptualReinforcement(l,{...opts,sessionOptions}));
 const baseline=old.cumulativeEvidence.planTutor(l,{...sessionOptions,now:T,lesson});a.deepEqual(E.planTutor(l,{...sessionOptions,now:T,lesson}),baseline);
}
a.ok(included&&deferred);console.log(JSON.stringify({histories:240,exactDiagnosisParity:true,exactUnmodifiedTutorParity:true,included,deferred}));
