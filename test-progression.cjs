'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=40*D;
const catalogue=k.competency.catalogue(),adaptive=k.grammarAdaptive.catalogue(),probes=[...k.novelAssessment.catalogue().map(p=>({...p,kind:'holdout'})),...k.scenarioAssessment.catalogue().map(p=>({...p,kind:'scenario'}))].map(p=>({...p,concept:catalogue.find(c=>c.routeIds.includes(p.routeId)).id}));
const event=(x,n,time,ok=true,purpose='practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'38000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind:'answer',x,time,ok,rate:ok?'good':'again',assisted:false}});
const show=(x,n,time,purpose='practice')=>{const e=event(x,n,time,true,purpose);e.event={id:e.event.id,kind:'exposure',x,time};return e;};
const led=(events,now=T)=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now}).ledger;
const plan=(events,opts={})=>E.planProgression(led(events,opts.now??T),{now:T,...opts});
const prep=(p,time,n=1)=>[event(p.foundation,n,time),event(p.context,n+1,time)];
t('0.38 all 14 isolated probes: waiting, exact 1/7/30-day thresholds, novelty consumption',()=>{
 for(const p of probes)for(const d of [1,7,30]){
  const events=prep(p,T-d*D),opts={minimumHorizon:d,assessmentLimit:4};
  const before=plan(events,{...opts,now:T-1});
  a.equal(before.assessment.length,0,p.id);const w=before.waiting.find(q=>q.id===p.id);a.equal(w.remainingMs,1,p.id);a.equal(w.protectedByPolicy,true);
  const ready=plan(events,opts);a.ok(ready.assessment.some(q=>q.concept===p.concept&&q.horizon===d),p.id);a.ok(!ready.waiting.some(q=>q.id===p.id));
  const consumed=plan([...events,show(p.id,3,T,'holdout')],opts);a.ok(!consumed.assessment.some(q=>q.id===p.id));a.ok(!consumed.waiting.some(q=>q.id===p.id));
  const cue=catalogue.find(c=>c.id===p.concept).anchors.find(q=>q.id!==p.foundation&&q.id!==p.context);
  const reset=plan([...events,show(cue.id,3,T-1)],opts),rw=reset.waiting.find(q=>q.id===p.id);a.equal(rw.remainingMs,d*D-1,p.id);
 }
});
t('0.38 per-probe longest eligible horizon, balance and separate independent opportunity',()=>{
 const ps=['distance','routine-negative','past-affirmative'].map(route=>probes.find(p=>p.kind==='holdout'&&p.routeId===route));
 const events=ps.flatMap((p,i)=>prep(p,T-[1,7,30][i]*D,1+2*i));
 const options={minimumHorizon:1,limit:3,assessmentLimit:3},p=plan(events,options);
 a.equal(p.assessment.length,3);a.deepEqual(p.assessment.map(q=>q.horizon).sort((a,b)=>a-b),[1,7,30]);
 a.equal(new Set(p.assessment.map(q=>q.concept)).size,3);a.equal(p.practice.length,0);
 a.deepEqual(plan([...events].reverse(),options),p);
 const longer=plan(events,{...options,assessmentLimit:1});a.equal(longer.assessment[0].horizon,30);
 const min7=plan(events,{...options,minimumHorizon:7});a.equal(min7.assessment.length,2);a.ok(min7.assessment.every(q=>q.horizon>=7));
 const min30=plan(events,{...options,minimumHorizon:30});a.equal(min30.assessment.length,1);a.equal(min30.assessment[0].horizon,30);
});
t('0.38 prepared waiting protection is opt-in policy for practice, reserved cues stay protected',()=>{
 const p=probes.find(q=>q.routeId==='distance'),c=adaptive.find(q=>q.concept===p.concept),weak=c.items.find(q=>q.id!==p.foundation&&q.id!==p.context),other=adaptive[0].items[0];
 const events=[...prep(p,T-6*D),event(weak.id,3,T-6*D,false),event(other.id,4,T-1,false)],opts={minimumHorizon:7,limit:4,assessmentLimit:2,newLimit:0,reviews:{[weak.id]:{due:T},[other.id]:{due:T}}};
 const ledger=led(events),copy=JSON.stringify(ledger),r=E.planProgression(ledger,{now:T,...opts});
 a.ok(r.waiting.some(q=>q.id===p.id&&q.remainingMs===D));a.deepEqual(r.practice.map(q=>q.id),[other.id]);
 const encountered=plan([...events,...r.practice.map((q,i)=>show(q.id,20+i,T))],opts);a.equal(encountered.waiting.find(q=>q.id===p.id).remainingMs,D);
 const unprotected=E.planProgression(ledger,{now:T,...opts,protectWaiting:false});a.ok(unprotected.practice.some(q=>q.id===weak.id));a.ok(unprotected.waiting.every(q=>!q.protectedByPolicy));
 const declined=E.planProgression(ledger,{now:T,...opts,assessmentLimit:0});a.deepEqual(declined.waiting,[]);a.ok(declined.practice.some(q=>q.id===weak.id));
 const reserved=E.planProgression(ledger,{now:T,...opts,protectWaiting:false,reserved:[p.id]});a.ok(!reserved.practice.some(q=>q.concept===p.concept));
 a.equal(JSON.stringify(ledger),copy);
 const failed=plan([...events,event(p.foundation,5,T-1,false)],opts);a.ok(!failed.waiting.some(q=>q.id===p.id));
});
t('0.38 bounds and MAX_SAFE_INTEGER without overflow, empty ledger no credit',()=>{
 const p=probes[0],M=Number.MAX_SAFE_INTEGER;
 const r=plan(prep(p,M),{now:M,minimumHorizon:30});a.equal(r.waiting.find(q=>q.id===p.id).remainingMs,30*D);
 const empty=plan([],{now:0});a.deepEqual(empty.assessment,[]);a.deepEqual(empty.practice,[]);a.deepEqual(empty.waiting,[]);a.equal(empty.ledgerEvents,0);
 for(const opts of [{minimumHorizon:2},{protectWaiting:1},{horizon:7},{minimumHorizon:null},{limit:9},{assessmentLimit:5},{now:-1},{reserved:Array(1)},{newLimit:7,limit:6},{reviews:[]}])a.throws(()=>E.planProgression(S.emptyOutcomeLedger(),{now:T,...opts}),TypeError);
 a.throws(()=>E.planProgression([], {now:T}),TypeError);
});
t('0.38 editorial planner has no learner input and reuses v1 compatibility refusal',()=>{
 const mapping=S.contractInfo().mapping,manifest={schemaVersion:'1.0.0',kind:'bridge-consumer-manifest',engine:'kotobabridge',engineVersion:'0.14.0',curriculumVersion:'1.0.0',mapping,contracts:{course:'1.0.0',contextRequest:'1.0.0',practiceHandoff:'1.0.0',reader:'1.0.0',gamePack:'1.0.0',grammarV1:'1.0.0',grammarV2:'2.0.0',dialogue:'1.0.0'},limits:{handoffBytes:4096}};
 const h={schemaVersion:'1.0.0',kind:'practice-context',requestId:'00000000-0000-4000-8000-000000000001',createdAt:T,source:'reader',curriculum:mapping.curriculum,curriculumVersion:'1.0.0',context:{schemaVersion:'1.0.0',mappingVersion:'1.0.0',selectionCount:1,conceptIds:['g1.l02.location'],limitations:['Explicit candidate associations only, not a diagnosis of a difficulty.','No text, candidate identity, spans, learner history or practice credit is included.']}};
 const opts={engineVersion:'0.14.0',now:T,lesson:2,limit:4},p=S.planEditorialHandoff(h,manifest,opts);
 a.equal(p.status,'ready');a.ok(p.proposal.proposal.selected.length);a.ok(p.proposal.proposal.selected.every(q=>q.reason==='unpracticed'&&q.concept==='g1.l02.location'));
 a.deepEqual(p,S.planCompatibleHandoff([],h,manifest,{engineVersion:opts.engineVersion,transport:'reader',practice:{now:T,lesson:2,limit:4,newLimit:4}}));
 a.equal(S.planEditorialHandoff({...h,source:'game'},manifest,opts).reason,'transport-mismatch');
 a.equal(S.planEditorialHandoff(h,{...manifest,engineVersion:'0.13.1'},opts).reason,'incompatible-manifest');
 a.equal(S.planEditorialHandoff({...h,createdAt:T+1},manifest,opts).reason,'invalid-handoff');
 a.equal(S.planEditorialHandoff({...h,createdAt:T+1},{...manifest,engineVersion:'0.13.1'},opts).reason,'incompatible-manifest');
 a.equal(S.planEditorialHandoff({...h,createdAt:0},manifest,{...opts,now:0}).status,'ready');
 a.equal(S.planEditorialHandoff({...h,createdAt:1},manifest,{...opts,now:0}).reason,'invalid-handoff');
 a.equal(S.planCompatibleHandoff([],{...h,createdAt:T+1},manifest,{engineVersion:opts.engineVersion,transport:'reader',practice:{now:T,lesson:2,limit:4,newLimit:4}}).status,'ready');
 a.deepEqual(S.planEditorialHandoff({...h,context:{...h.context,selectionCount:0,conceptIds:[]}},manifest,opts).proposal.proposal.selected,[]);
 for(const o of [{...opts,history:[]},{...opts,review:{}},{...opts,now:undefined},{...opts,limit:7}])a.throws(()=>S.planEditorialHandoff(h,manifest,o),TypeError);
});
t('0.38 capacity ledger of 50,000 logged exposures cannot manufacture grades or prepared probes',()=>{
 const x=adaptive[0].items[0].id,ledger={...S.emptyOutcomeLedger(),outcomes:Array.from({length:50000},(_,i)=>show(x,i,i))};
 const r=E.planProgression(ledger,{now:T,minimumHorizon:30});
 a.deepEqual([r.ledgerEvents,r.assessment.length,r.practice.length,r.waiting.length,r.newCount],[50000,0,0,0,0]);
});
t('0.38.1 mature opportunities deferred by quota are protected from related practice',()=>{
 const [distance,routine]=['distance','routine-nonpast'].map(route=>probes.find(p=>p.kind==='holdout'&&p.routeId===route));
 const weak=adaptive.find(c=>c.concept===distance.concept).items.find(q=>q.id==='@kf:g1.l02.location.1');
 a.ok(weak);const other=adaptive.find(c=>c.concept!==distance.concept&&c.concept!==routine.concept).items[0];
 const events=[...prep(distance,T-30*D),...prep(routine,T-30*D,3),event(weak.id,5,T-30*D,false)];
 const opts={minimumHorizon:30,limit:2,assessmentLimit:1,newLimit:0,reviews:{[weak.id]:{due:T}}};
 const p=plan(events,opts);a.equal(p.assessment.length,1);a.equal(p.assessment[0].horizon,30);a.deepEqual(p.waiting,[]);a.deepEqual(p.practice,[]);
 const unprotected=plan(events,{...opts,protectWaiting:false});a.equal(unprotected.assessment[0].concept,routine.concept);a.deepEqual(unprotected.practice.map(q=>q.id),[weak.id]);
 const withOther=[...events,event(other.id,6,T-1,false)],more={...opts,reviews:{...opts.reviews,[other.id]:{due:T}}};
 const r=plan(withOther,more);a.deepEqual(r.practice.map(q=>q.id),[other.id]);const picked=r.assessment[0],next=plan([...withOther,show(picked.id,7,T,picked.kind==='scenario'?'scenario':'holdout'),show(other.id,8,T)],more);
 a.equal(next.assessment.length,1);a.notEqual(next.assessment[0].concept,picked.concept);a.equal(next.assessment[0].horizon,30);
 const disabled=plan(events,{...opts,assessmentLimit:0});a.ok(disabled.practice.some(q=>q.id===weak.id));
 a.deepEqual(plan(events,{...opts,now:T-1}).assessment,[]);a.ok(plan(events,{...opts,now:T-1}).waiting.every(q=>q.remainingMs===1));
});
