'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=40*D;
const uuid=n=>'37000000-0000-4000-8000-'+n.toString(16).padStart(12,'0');
const cat=k.competency.catalogue(),adaptive=k.grammarAdaptive.catalogue(),probes=[...k.novelAssessment.catalogue().map(p=>({...p,kind:'holdout'})),...k.scenarioAssessment.catalogue().map(p=>({...p,kind:'scenario'}))].map(p=>({...p,concept:cat.find(c=>c.routeIds.includes(p.routeId)).id}));
const envelope=(id,n,time,extra={},purpose='practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:uuid(n),kind:'answer',x:id,time,ok:true,rate:'good',assisted:false,...extra}});
const exposed=(id,n,time,purpose='practice')=>{const e=envelope(id,n,time,{},purpose);e.event={id:uuid(n),kind:'skip',x:id,time};return e;};
const led=(events,now=T)=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now}).ledger;
const plan=(events,opts={})=>E.plan(led(events,opts.now??T),{now:T,...opts});
const prep=p=>[envelope(p.foundation,1,T-7*D),envelope(p.context,2,T-7*D)];
t('0.37 assessment plan enforces exact canonical time, mapped cue reservations and novelty for all 14 probes',()=>{
 for(const p of probes){
  // Reserve competing probes by blocking their unrelated families only;
  // evaluate each target in a ledger with just its prerequisites.
  const pre=prep(p),c=cat.find(c=>c.id===p.concept),cue=c.anchors.find(x=>x.id!==p.foundation&&x.id!==p.context),group=probes.filter(q=>q.concept===p.concept);
  for(const days of [1,7,30]){
   const at=T-7*D+days*D,opts={horizon:days,now:at,assessmentLimit:4};
   const good=plan(pre,opts);a.ok(good.assessment.some(q=>group.some(x=>x.id===q.id)),p.id);
   a.equal(plan(pre,{...opts,now:at-1}).assessment.length,0,p.id);
   a.ok(!plan(pre,{...opts,reserved:[cue.id]}).assessment.some(x=>x.concept===p.concept),p.id);
   a.ok(!plan([...pre,exposed(cue.id,3,at-1)],opts).assessment.some(x=>x.concept===p.concept),p.id);
   const consumed=plan([...pre,exposed(p.id,4,at-1,'holdout')],opts);
   a.ok(!consumed.assessment.some(x=>x.id===p.id),p.id);
  }
  const a1=plan(pre),a2=plan([...pre].reverse());a.deepEqual(a1,a2);
  a.ok(!plan(pre,{reserved:[p.id]}).assessment.some(x=>x.concept===p.concept),p.id);
 }
});
t('0.37 coordinated allocation maximizes distinct concepts and balances both dimensions',()=>{
 const ids=[...new Set(probes.flatMap(p=>[p.foundation,p.context]))],events=ids.map((id,i)=>envelope(id,i+1,T-7*D)),ledger=led(events),before=JSON.stringify(ledger);
 for(let limit=1;limit<=8;limit++)for(let cap=0;cap<=Math.min(limit,4);cap++){
  const p=E.plan(ledger,{now:T,limit,assessmentLimit:cap});
  a.equal(p.assessment.length,cap);a.equal(new Set(p.assessment.map(q=>q.concept)).size,cap);
  const skills=p.assessment.filter(q=>q.skill==='recognition').length,kinds=p.assessment.filter(q=>q.kind==='holdout').length;
  a.ok(Math.abs(2*skills-cap)<=1);a.ok(Math.abs(2*kinds-cap)<=1);
  a.equal(p.practice.length,0);a.equal(p.newCount,0);a.equal(p.ledgerEvents,events.length);
  for(const q of p.assessment){a.equal(q.horizon,7);a.ok(!Object.hasOwn(q,'answers'));a.ok(!Object.hasOwn(q,'prompt'));}
 }
 a.equal(JSON.stringify(ledger),before);a.deepEqual(E.plan(ledger,{now:T}),plan([...events].reverse()));
 a.equal(E.plan(ledger,{now:T,lesson:1}).assessment.length,0);
});
t('0.37 protects assessment concepts from adaptive cues while still serving unrelated due reinforcement',()=>{
 const p=probes.find(x=>x.routeId==='distance'),c=adaptive.find(c=>c.concept===p.concept),related=c.items.find(q=>q.id!==p.foundation&&q.id!==p.context);
 const other=adaptive.find(c=>c.concept==='g1.l01.identity').items[0],weak={ok:false,rate:'again'};
 const events=[...prep(p),envelope(related.id,3,T-7*D,weak),envelope(other.id,4,T-1,weak)],ledger=led(events);
 const opts={now:T,limit:4,assessmentLimit:1,newLimit:0,reviews:new Map([[related.id,{due:T}],[other.id,{due:T}]])},before=JSON.stringify(ledger);
 const r=E.plan(ledger,opts);a.equal(r.assessment.length,1);a.equal(r.assessment[0].concept,p.concept);a.deepEqual(r.practice.map(q=>q.id),[other.id]);a.equal(r.newCount,0);
 const noAssessment=E.plan(ledger,{...opts,assessmentLimit:0});a.ok(noAssessment.practice.some(q=>q.id===related.id));
 const held=E.plan(ledger,{...opts,reserved:[p.id]});a.equal(held.assessment.length,0);a.ok(!held.practice.some(q=>q.concept===p.concept));
 const protect=E.plan(ledger,{...opts,reserved:[related.id]});a.equal(protect.assessment.length,0);
 a.equal(JSON.stringify(ledger),before);a.equal(E.profile(ledger,{now:T}).rows.find(q=>q.concept===p.concept&&q.skill===p.skill).scenario.horizons[7].passed,0);
});
t('0.37 cumulative session limits, strict ledger and empty snapshot, no new credit or disclosure',()=>{
 const empty=S.emptyOutcomeLedger(),p=E.plan(empty,{now:0});
 a.equal(p.ledgerEvents,0);a.deepEqual(p.assessment,[]);a.deepEqual(p.practice,[]);
 for(const opts of [{limit:0},{limit:9},{assessmentLimit:5},{assessmentLimit:2,limit:1},{newLimit:7,limit:6},{newLimit:-1},{horizon:2},{now:-1},{lesson:13},{reserved:['a\n']},{reserved:Array(1)},{reviews:[]},{extra:true}])a.throws(()=>E.plan(empty,{now:T,...opts}),TypeError);
 a.throws(()=>E.plan([],{now:T}),TypeError);
 const p0=probes[0],e=envelope(p0.foundation,1,T);a.throws(()=>E.plan({schemaVersion:'1.0.0',kind:'outcome-ledger',outcomes:[e,e]},{now:T}),TypeError);
 a.throws(()=>E.plan(led([e]),{now:T-1}),TypeError);
 const weak=adaptive[0].items[0],history=[envelope(weak.id,1,0,{ok:false,rate:'again'})];
 a.equal(E.plan(led(history,0),{now:0,limit:1,assessmentLimit:0,newLimit:1}).practice.length,1);
 const max=Number.MAX_SAFE_INTEGER;
 a.equal(E.plan(led([envelope(weak.id,1,max,{ok:false,rate:'again'})],max),{now:max,limit:1,assessmentLimit:0,reviews:new Map([[weak.id,{due:max}]]),newLimit:0}).practice.length,1);
});
t('0.37 actual exposure to other selected activities cannot contaminate the remaining selected probe',()=>{
 const ids=[...new Set(probes.flatMap(p=>[p.foundation,p.context]))],events=ids.map((id,i)=>envelope(id,i+1,T-7*D)),weak=adaptive[0].items[0];
 events.push(envelope(weak.id,100,T-1,{ok:false,rate:'again'}));
 const ledger=led(events),r=E.plan(ledger,{now:T,limit:8,assessmentLimit:4,newLimit:2});
 a.equal(r.assessment.length,4);a.ok(r.practice.length);
 for(const q of r.assessment){
  const next=[...events,...r.practice.map((x,i)=>exposed(x.id,200+i,T)),...r.assessment.filter(x=>x.id!==q.id).map((x,i)=>exposed(x.id,300+i,T,'holdout'))];
  const p=plan(next,{now:T+1,horizon:7,assessmentLimit:4});
  a.ok(p.assessment.some(x=>x.id===q.id)||p.assessment.some(x=>x.concept===q.concept),q.id);
  const c=E.profile(led(next,T+1),{now:T+1}).rows.find(x=>x.concept===q.concept&&x.skill===q.skill);
  a.ok(c[q.kind].horizons[7].eligible>=1,q.id);
 }
});
t('0.37.1 equally balanced assessment allocations do not unnecessarily consume due practice',()=>{
 const first=probes.find(p=>p.kind==='holdout'&&p.routeId==='distance'),other=probes.find(p=>p.kind==='holdout'&&p.routeId==='routine-nonpast');
 const weak=adaptive.find(c=>c.concept===first.concept).items.find(x=>x.id!==first.foundation&&x.id!==first.context);
 const events=[...prep(first),envelope(other.foundation,3,T-7*D),envelope(other.context,4,T-7*D),envelope(weak.id,5,T-7*D,{ok:false,rate:'again'})];
 const options={now:T,limit:2,assessmentLimit:1,newLimit:0,reviews:{[weak.id]:{due:T}}};
 const ledg=led(events),before=JSON.stringify(ledg),r=E.plan(ledg,options);
 a.equal(r.assessment.length,1);a.equal(r.assessment[0].concept,other.concept);a.deepEqual(r.practice.map(x=>x.id),[weak.id]);a.equal(r.newCount,0);
 a.deepEqual(E.plan(ledg,{...options,reviews:new Map([[weak.id,{due:T}]])}),r);
 a.deepEqual(plan([...events].reverse(),options),r);
 a.equal(JSON.stringify(ledg),before);
 // Blocking the alternative leaves the original assessment intact; no
 // quota filler, and its related ordinary practice remains protected.
 const reserved=E.plan(ledg,{...options,reserved:[other.id]});a.equal(reserved.assessment[0].concept,first.concept);a.equal(reserved.practice.length,0);
 const wait=E.plan(ledg,{...options,reviews:{[weak.id]:{due:T+1}}});a.equal(wait.assessment[0].concept,first.concept);a.equal(wait.practice.length,0);
});
