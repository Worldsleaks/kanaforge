'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
const catalogue=k.grammarAdaptive.catalogue(),probes=[...k.novelAssessment.catalogue().map(p=>({...p,kind:'holdout'})),...k.scenarioAssessment.catalogue().map(p=>({...p,kind:'scenario'}))];
const event=(x,n,time,ok=true,purpose='practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'39000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind:'answer',x,time,ok,rate:ok?'good':'again',assisted:false}});
const exposure=(x,n,time,purpose='practice')=>{const e=event(x,n,time,true,purpose);e.event={id:e.event.id,kind:'exposure',x,time};return e;};
const ledger=(events,now=T)=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now}).ledger;
const plan=(events,opts={})=>E.planLongitudinal(ledger(events,opts.now??T),{now:T,...opts});
const prep=(p,time,n=1)=>[event(p.foundation,n,time),event(p.context,n+1,time)];
const shape=p=>{const {kind,recoveryLimit,recovery,windows,limitations,...v}=p;return v;};
const progressive=p=>{const {kind,limitations,...v}=p;return v;};
t('0.39 stale due recovery is explicit, exact boundary, no new items, grade or schedule writes',()=>{
 const x=catalogue[0].items[0].id,old=event(x,1,T-30*D-1),opts={lesson:1,limit:4,assessmentLimit:0,newLimit:0,reviews:{[x]:{due:T}}};
 const l=ledger([old]),before=JSON.stringify(l),reviews=JSON.stringify(opts.reviews),r=E.planLongitudinal(l,{now:T,...opts});
 a.deepEqual(r.recovery,[{id:x,concept:catalogue[0].concept,lesson:1,skill:catalogue[0].items[0].skill,reason:'stale-due',elapsedMs:30*D+1}]);
 a.equal(r.newCount,0);a.deepEqual(r.practice,[]);a.deepEqual(r.assessment,[]);a.deepEqual(r.windows,[]);
 a.equal(JSON.stringify(l),before);a.equal(JSON.stringify(opts.reviews),reviews);
 a.deepEqual(plan([event(x,1,T-30*D)],opts).recovery,[]);
 a.deepEqual(plan([old],{...opts,now:T-1}).recovery,[]);
 a.deepEqual(plan([old],{...opts,reviews:{[x]:{due:T+1}}}).recovery,[]);
 a.deepEqual(plan([old],{...opts,reviews:{}}).recovery,[]);
 a.deepEqual(plan([old],{...opts,reserved:[x]}).recovery,[]);
 a.deepEqual(plan([old],{...opts,recoveryLimit:0}).recovery,[]);
 a.deepEqual(plan([exposure(x,1,T-31*D)],opts).recovery,[]);
 a.deepEqual(plan([old,event(x,2,T,true)],opts).recovery,[]);
 const fresh=plan([old,event(x,2,T,false)],opts);a.deepEqual(fresh.recovery,[]);a.ok(fresh.practice.length);
});
t('0.39 recovery preserves active-difficulty allocation, fills shared slots and balances concepts',()=>{
 const [c,d,e]=catalogue,x=c.items[0].id,y=d.items[0].id,z=e.items[0].id,alternate=d.items.find(q=>q.id!==y&&q.skill===d.items[0].skill).id;
 const events=[event(x,1,T-1,false),event(y,2,T-35*D),event(alternate,3,T-40*D),event(z,4,T-31*D)];
 const opts={lesson:12,limit:3,assessmentLimit:0,newLimit:0,recoveryLimit:3,reviews:{[x]:{due:T},[y]:{due:T},[alternate]:{due:T-1},[z]:{due:T}}};
 const r=plan(events,opts);a.deepEqual(r.practice.map(q=>q.id),[x]);a.equal(r.recovery.length,2);
 a.equal(r.recovery[0].id,alternate);a.equal(r.recovery[1].id,z);a.equal(new Set(r.recovery.map(q=>q.concept)).size,2);
 const {recoveryLimit,...old}=opts;a.deepEqual(shape(r),progressive(E.planProgression(ledger(events),{now:T,...old})));
 a.deepEqual(plan([...events].reverse(),opts),r);
 a.equal(plan(events,{...opts,limit:1,recoveryLimit:1}).recovery.length,0);
});
t('0.39 conditional windows exact for every isolated probe and nested intervals',()=>{
 for(const p of probes){
  const events=prep(p,T-7*D),opts={minimumHorizon:7,limit:4,assessmentLimit:2,newLimit:0};
  const r=plan(events,opts),before=plan(events,{...opts,now:T-1});
  a.equal(r.windows.length,3);a.ok(r.windows[0].atOrAbove>=1);a.ok(r.windows[1].atOrAbove>=1);a.equal(r.windows[2].atOrAbove,0);a.equal(r.windows[2].nextInMs,23*D);
  a.equal(before.windows[1].nextInMs,1);a.equal(before.windows[1].atOrAbove,0);
  const consumed=plan([...events,exposure(p.id,3,T,'holdout')],opts);
  a.ok(consumed.windows[1].atOrAbove<r.windows[1].atOrAbove);
  a.ok(!consumed.assessment.some(q=>q.id===p.id));
 }
});
t('0.39 recovery cannot contaminate waiting or mature deferred opportunities and reservations',()=>{
 const [p,q]=['distance','routine-nonpast'].map(route=>probes.find(p=>p.kind==='holdout'&&p.routeId===route));
 const x='@kf:g1.l02.location.1',events=[...prep(p,T-30*D),...prep(q,T-30*D,3),event(x,5,T-40*D)],opts={minimumHorizon:30,limit:3,assessmentLimit:1,newLimit:0,reviews:{[x]:{due:T}}};
 const r=plan(events,opts);a.equal(r.assessment.length,1);a.deepEqual(r.recovery,[]);
 const noAssess=plan(events,{...opts,assessmentLimit:0});a.ok(noAssess.recovery.some(v=>v.id===x));
 const blocked=plan(events,{...opts,assessmentLimit:0,reserved:[p.id]});a.deepEqual(blocked.recovery,[]);
 const short=plan([...prep(p,T-6*D),event(x,5,T-40*D)],{...opts,minimumHorizon:7});
 a.ok(short.waiting.length);a.deepEqual(short.recovery,[]);
 a.ok(plan([...prep(p,T-6*D),event(x,5,T-40*D)],{...opts,minimumHorizon:7,protectWaiting:false}).recovery.some(v=>v.id===x));
});
t('0.39 explicit host time and bounded options; empty history never manufactures recovery',()=>{
 const l=S.emptyOutcomeLedger();
 for(const opts of [undefined,{}, {now:-1},{now:null},{now:0,recoveryLimit:9},{now:0,recoveryLimit:1.5},{now:0,recoveryLimit:-1},{now:0,limit:1,recoveryLimit:2},{now:0,horizon:7},{now:0,history:[]}])a.throws(()=>E.planLongitudinal(l,opts),TypeError);
 const empty=E.planLongitudinal(l,{now:0});a.deepEqual(empty.recovery,[]);a.deepEqual(empty.windows.map(x=>[x.horizon,x.atOrAbove,x.below,x.nextInMs]),[[1,0,0,null],[7,0,0,null],[30,0,0,null]]);
 const p=probes[0],M=Number.MAX_SAFE_INTEGER;
 const boundary=plan(prep(p,M),{now:M,minimumHorizon:30});a.equal(boundary.windows[2].nextInMs,30*D);
 const x=catalogue[0].items[0].id,far=plan([event(x,1,0)],{now:M,assessmentLimit:0,reviews:{[x]:{due:0}}});a.equal(far.recovery[0].elapsedMs,M);
});
t('0.39.1 temporal conflict never becomes eligible stale recovery merely through aging',()=>{
 const x=catalogue[0].items[0].id,y=catalogue[1].items[0].id,time=T-31*D,opts={lesson:12,limit:4,assessmentLimit:0,newLimit:0,reviews:{[x]:{due:T},[y]:{due:T}}};
 const events=[event(x,1,time,true),event(x,2,time,false),event(y,3,time,true)];
 const l=ledger(events),r=E.planLongitudinal(l,{now:T,...opts});
 a.deepEqual(r.recovery.map(q=>q.id),[y]);
 // Grade-free re-exposure and replay are not a repair.
 const repeated=S.reconcileOutcomeBatch(l,[exposure(x,4,T),events[0]],{now:T}).ledger;
 a.deepEqual(E.planLongitudinal(repeated,{now:T,...opts}).recovery.map(q=>q.id),[y]);
 // A fresh recorded grade can eventually become stale and due.
 const repaired=S.reconcileOutcomeBatch(repeated,[event(x,5,T+1,true)],{now:T+1}).ledger;
 a.ok(!E.planLongitudinal(repaired,{now:T+1,...opts}).recovery.some(q=>q.id===x));
 a.ok(E.planLongitudinal(repaired,{now:T+31*D,...opts}).recovery.some(q=>q.id===x));
});
t('0.39.1 deterministic 90-day simulated chronology preserves due quota, exposure and replay integrity',()=>{
 const x=catalogue[0].items[0].id,base=event(x,1,0);let l=ledger([base],0),next=2;
 for(let day=1;day<=90;day++){
  const now=day*D,options={now,lesson:1,assessmentLimit:0,limit:1,recoveryLimit:1,newLimit:0,reviews:{[x]:{due:now}}};
  const r=E.planLongitudinal(l,options);a.equal(r.ledgerEvents,l.outcomes.length);a.deepEqual(r,E.planLongitudinal(l,options));a.ok(r.recovery.length<=1);
  if(day===31||day===62){a.equal(r.recovery[0].id,x);const e=event(x,next++,now);l=S.reconcileOutcomeBatch(l,[e,e],{now}).ledger;a.deepEqual(E.planLongitudinal(l,options).recovery,[]);}
  else a.deepEqual(r.recovery,[]);
 }
});
