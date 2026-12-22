'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
const anchors=k.grammarAdaptive.catalogue().flatMap(c=>c.items.filter(q=>q.kind==='anchor'));
const evt=(q,n,time,kind='answer',grade={ok:true,rate:'good',assisted:false},purpose='practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'42000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind,x:q.id,time,...(kind==='answer'?grade:{})}});
const ledger=(events,now=T)=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now}).ledger;
const goal={weekStart:T-6*D,recognition:3,production:3},opts={now:T,lesson:3,weeklyGoal:goal,assessmentLimit:0,limit:6,newLimit:3};
const clean={ok:true,rate:'good',assisted:false},bad={ok:false,rate:'again',assisted:false},assisted={ok:true,rate:'hard',assisted:true};
t('0.41 weekly distinct actual unambiguous anchors, including wrong/assisted, no future or planned credit',()=>{
 const r=anchors.filter(q=>q.lesson===1&&q.skill==='recognition'),p=anchors.filter(q=>q.lesson===1&&q.skill==='production');
 const events=[evt(r[0],1,goal.weekStart),evt(r[0],2,T),evt(r[1],3,goal.weekStart-1),evt(r[2],4,T,'exposure'),evt(r[3],5,T,'answer',clean),evt(r[3],6,T,'answer',bad),evt(p[0],7,T,'answer',bad),evt(p[1],8,T,'answer',assisted),evt(p[2],9,T,'skip')];
 const l=ledger(events),plan=E.planTutor(l,opts);
 a.deepEqual(plan.weekly,{weekStart:goal.weekStart,recognition:{target:3,observed:1,remaining:2},production:{target:3,observed:2,remaining:1}});
 a.deepEqual(E.planTutor(l,opts),plan);a.equal(l.outcomes.length,events.length);
 a.ok(plan.gaps.every(q=>events.some(e=>e.event.x===q.id)));a.equal(plan.totalNewCount,plan.newCount+plan.introductions.length);
 a.equal(E.planTutor(S.emptyOutcomeLedger(),opts).weekly.recognition.observed,0);
 for(const weeklyGoal of [null,{}, {...goal,weekStart:T-7*D},{...goal,weekStart:T+1},{...goal,recognition:19},{...goal,production:-1},{...goal,extra:true}])a.throws(()=>E.planTutor(l,{...opts,weeklyGoal}),TypeError);
 a.throws(()=>E.planTutor(l,{...opts,now:undefined}));a.throws(()=>E.planTutor(l,{...opts,gapLimit:7}));
});
t('0.41 gap recovery fills spare slots before introductions; protects host due, reservations and group uniqueness',()=>{
 const r=anchors.find(q=>q.lesson===1&&q.skill==='recognition'),p=anchors.find(q=>q.lesson===1&&q.skill==='production'&&q.concept!==r.concept);
 const l=ledger([evt(r,1,T-40*D,'exposure'),evt(p,2,T-35*D),evt(p,3,T-35*D,'answer',bad)]);
 const plan=E.planTutor(l,{...opts,limit:2,newLimit:2,weeklyGoal:{...goal,production:4},reviews:{[p.id]:{due:T}}});
 a.deepEqual(plan.gaps.map(q=>[q.id,q.reason,q.review]),[[p.id,'unconfirmed-observation','due'],[r.id,'encounter-without-observation','untracked']]);a.deepEqual(plan.introductions,[]);
 const blocked=E.planTutor(l,{...opts,reserved:[r.id],reviews:{[p.id]:{due:T+1}}});a.deepEqual(blocked.gaps,[]);
 const unfilled=E.planTutor(l,{...opts,gapLimit:0});const {kind,limitations,gapLimit,gaps,weekly,...core}=unfilled;const {kind:ik,limitations:il,...base}=E.planItinerary(l,{now:T,lesson:3,assessmentLimit:0,limit:6,newLimit:3});a.deepEqual(core,base);
 a.equal(plan.weekly.production.observed,0); // stale conflicting answers never count as progress
 const withActual=ledger([...l.outcomes,evt(p,4,T)]);a.equal(E.planTutor(withActual,opts).weekly.production.observed,1);
});
t('0.41 tutor retains earlier allocations and protects waiting/reserved cue families',()=>{
 const probe=k.novelAssessment.catalogue().find(p=>p.routeId==='distance'),q=anchors.find(q=>q.concept==='g1.l02.location'),other=anchors.find(q=>q.lesson===1);
 const foundation={id:probe.foundation},context={id:probe.context};
 const l=ledger([evt(q,1,T-10*D,'exposure'),evt(other,2,T-1,'exposure'),evt(foundation,3,T-6*D),evt(context,4,T-6*D)]);
 const options={...opts,assessmentLimit:1,minimumHorizon:7},p=E.planTutor(l,options),{weeklyGoal,...o}=options,b=E.planItinerary(l,o);
 for(const key of ['assessment','practice','recovery','waiting','windows','coverage','nextLesson','newCount'])a.deepEqual(p[key],b[key]);
 a.ok(p.waiting.some(x=>x.id===probe.id));a.ok(!p.gaps.some(x=>x.concept==='g1.l02.location'));a.ok(p.gaps.some(x=>x.id===other.id));
 const held=E.planTutor(l,{...opts,reserved:[probe.id]});a.ok(!held.gaps.some(x=>x.concept==='g1.l02.location'));
 a.ok(p.assessment.length+p.practice.length+p.recovery.length+p.gaps.length+p.introductions.length<=p.limit);
});
t('0.41 exact safe-integer host boundary and same-time exposure cannot establish weekly evidence',()=>{
 const now=Number.MAX_SAFE_INTEGER,start=now-7*D+1,q=anchors[0];
 const l=ledger([evt(q,1,start,'answer'),evt(q,2,start,'exposure')],now),base={now,lesson:1,assessmentLimit:0,weeklyGoal:{weekStart:start,recognition:1,production:1}};
 const p=E.planTutor(l,base);a.equal(p.weekly[q.skill].observed,0);a.ok(p.gaps.some(x=>x.id===q.id));
 const next=ledger([...l.outcomes,evt(q,3,now)],now);a.equal(E.planTutor(next,base).weekly[q.skill].observed,1);
 a.throws(()=>E.planTutor(l,{...base,weeklyGoal:{...base.weeklyGoal,weekStart:start-1}}),TypeError);
 a.throws(()=>E.planTutor(next,{...base,now:now-1}),TypeError);
});
