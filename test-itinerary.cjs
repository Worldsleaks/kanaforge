'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
const catalogue=k.grammarAdaptive.catalogue(),anchors=catalogue.flatMap(c=>c.items.filter(q=>q.kind==='anchor'));
const evt=(x,n,time,ok=true,purpose='practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'40000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind:'answer',x,time,ok,rate:ok?'good':'again',assisted:false}});
const show=(x,n,time,purpose='practice')=>{const e=evt(x,n,time,true,purpose);e.event={id:e.event.id,kind:'exposure',x,time};return e;};
const led=(e,now=T)=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),e,{now}).ledger;
const plan=(e,o={})=>E.planItinerary(led(e,o.now??T),{now:T,...o});
const core=({kind,limitations,coverage,nextLesson,introductions,introductionLimit,totalNewCount,...p})=>p;
const longitudinal=({kind,limitations,...p})=>p;
t('0.40 cold start proposes bounded unseen anchors, not practice credit or future mastery',()=>{
 const l=S.emptyOutcomeLedger(),opts={now:0,lesson:3,limit:6,assessmentLimit:2,newLimit:3},p=E.planItinerary(l,opts);
 a.equal(p.nextLesson,1);a.equal(p.introductions.length,3);a.equal(p.totalNewCount,3);a.equal(p.newCount,0);a.equal(p.ledgerEvents,0);a.deepEqual(p.assessment,[]);a.deepEqual(p.practice,[]);a.deepEqual(p.recovery,[]);
 a.ok(p.introductions.every(q=>q.lesson===1&&anchors.some(x=>x.id===q.id)));a.equal(new Set(p.introductions.map(x=>x.concept)).size,3);
 a.ok(p.introductions.some(x=>x.skill==='recognition')&&p.introductions.some(x=>x.skill==='production'));
 a.ok(p.coverage.every(r=>r.recognition.encountered===0&&r.production.encountered===0&&r.recognition.available===6&&r.production.available===6));
 a.deepEqual(core(p),longitudinal(E.planLongitudinal(l,opts)));a.deepEqual(l,S.emptyOutcomeLedger());a.deepEqual(E.planItinerary(l,opts),p);
});
t('0.40 real exposures advance encounter coverage without grade; no next lesson before all earlier anchors encountered',()=>{
 const first=anchors.filter(q=>q.lesson===1),events=first.map((q,i)=>show(q.id,i+1,T-1)),p=plan(events,{lesson:3,newLimit:4,introductionLimit:4});
 a.equal(p.nextLesson,2);a.ok(p.introductions.length);a.ok(p.introductions.every(x=>x.lesson===2));a.equal(p.coverage[0].recognition.observed,0);a.equal(p.coverage[0].recognition.encountered,6);
 const earlier=plan(events.slice(0,-1),{lesson:3});a.equal(earlier.nextLesson,1);a.ok(earlier.introductions.every(q=>q.lesson===1));a.ok(!earlier.introductions.some(q=>events.slice(0,-1).some(e=>e.event.x===q.id)));
 const scoped=plan(events,{lesson:1});a.equal(scoped.nextLesson,null);a.deepEqual(scoped.introductions,[]);
 const all=anchors.map((q,i)=>show(q.id,i+1,T-1));a.equal(plan(all).nextLesson,null);
});
t('0.40 retains longitudinal quotas and protects prepared probes, reserves unseen targets, avoids weak groups',()=>{
 const first=anchors.find(q=>q.lesson===1),x=anchors.find(q=>q.lesson===1&&q.concept!==first.concept),p=k.novelAssessment.catalogue().find(p=>p.routeId==='distance'),events=[evt(first.id,1,T-31*D),evt(x.id,2,T-1,false),evt(p.foundation,3,T-6*D),evt(p.context,4,T-6*D)];
 const opts={lesson:3,minimumHorizon:7,limit:5,assessmentLimit:1,newLimit:2,reviews:{[first.id]:{due:T},[x.id]:{due:T}}};
 const r=plan(events,opts);a.deepEqual(core(r),longitudinal(E.planLongitudinal(led(events),{now:T,...opts})));
 a.ok(r.practice.length);a.ok(r.waiting.some(q=>q.id===p.id));a.ok(r.totalNewCount<=opts.newLimit);a.ok(r.assessment.length+r.practice.length+r.recovery.length+r.introductions.length<=opts.limit);
 const reserved=anchors.filter(q=>q.lesson===1).map(q=>q.id);const no=plan([], {...opts,reserved});a.equal(no.nextLesson,1);a.deepEqual(no.introductions,[]);
 const reviewed=plan([], {...opts,reviews:Object.fromEntries(reserved.map(id=>[id,{due:T}]))});a.deepEqual(reviewed.introductions,[]);
 const noNew=plan([], {...opts,newLimit:0});a.deepEqual(noNew.introductions,[]);
 const protectedPlan=plan([...anchors.filter(q=>q.lesson===1).map((q,i)=>show(q.id,i+10,T-1)),...events.slice(2)],{...opts,lesson:3,newLimit:4});
 a.ok(protectedPlan.introductions.every(q=>q.concept!=='g1.l02.location'));
});
t('0.40 explicit clock, quotas and immutable ledger/reviews; replan simulated complete 12-lesson path',()=>{
 let l=S.emptyOutcomeLedger(),n=1,now=0,sessions=0;const reviews={};
 for(;sessions<100;sessions++){
  const p=E.planItinerary(l,{now,lesson:12,limit:4,assessmentLimit:0,newLimit:4,introductionLimit:4,reviews});
  a.equal(p.ledgerEvents,l.outcomes.length);if(p.nextLesson===null)break;
  a.ok(p.introductions.length);a.ok(p.introductions.every(q=>q.lesson===p.nextLesson));a.ok(p.totalNewCount<=4);
  l=S.reconcileOutcomeBatch(l,p.introductions.map(q=>show(q.id,n++,now)),{now}).ledger;now+=D;
 }
 a.equal(l.outcomes.length,144);a.ok(sessions<100);a.equal(E.planItinerary(l,{now}).nextLesson,null);
 for(const opts of [{},{now:0,newLimit:0,introductionLimit:1},{now:0,introductionLimit:-1},{now:0,introductionLimit:1.5},{now:0,unknown:true}])a.throws(()=>E.planItinerary(l,opts),TypeError);
 a.deepEqual(reviews,{});
});
