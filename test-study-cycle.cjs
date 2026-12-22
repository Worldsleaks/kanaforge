'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,W=7*D,T=60*D;
const anchors=k.grammarAdaptive.catalogue().flatMap(c=>c.items.filter(q=>q.kind==='anchor')),r=anchors.filter(q=>q.lesson===1&&q.skill==='recognition'),p=anchors.filter(q=>q.lesson===1&&q.skill==='production');
const evt=(q,n,time,kind='answer',grade={ok:true,rate:'good',assisted:false})=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:'44000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind,x:q.id,time,...(kind==='answer'?grade:{})}});
const ledger=(events,now)=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now}).ledger;
const goal={start:T,weeks:4,recognition:6,production:6,recognitionWeeklyCap:2,productionWeeklyCap:1};
const base={lesson:1,limit:4,assessmentLimit:0,cycleGoal:goal};
t('0.42 cold start effort target, capacity shortfall, no future predictions or credit',()=>{
 const l=S.emptyOutcomeLedger(),q=E.planStudyCycle(l,{...base,now:T}),c=q.cycle;
 a.equal(c.currentWeek,1);a.equal(c.weeksRemaining,4);a.equal(c.weekStart,T);a.equal(c.elapsedWeeks.length,1);a.equal(c.recognition.weeklyTarget,2);a.equal(c.production.weeklyTarget,1);a.equal(c.production.unallocatedAtWeekStart,2);
 a.equal(c.recognition.observed,0);a.equal(q.session.weekly.recognition.observed,0);a.deepEqual(q.session,E.planTutor(l,{lesson:1,limit:4,assessmentLimit:0,now:T,weeklyGoal:{weekStart:T,recognition:2,production:1}}));
});
t('0.42 missed week and repeated anchors do not increase distinct cycle progress; stable target during week',()=>{
 const now=T+2*W+1,events=[evt(r[0],1,T-1),evt(r[1],2,T),evt(r[1],3,T+2*W),evt(r[2],4,T+2*W,'answer',{ok:false,rate:'again',assisted:false}),evt(r[3],5,T+2*W,'exposure'),evt(p[0],6,T+W,'answer'),evt(p[0],7,T+W,'answer',{ok:false,rate:'again',assisted:false})];
 const l=ledger(events,now),q=E.planStudyCycle(l,{...base,now}),c=q.cycle;
 a.equal(c.currentWeek,3);a.equal(c.recognition.observed,2);a.equal(c.recognition.observedBeforeWeek,1);a.equal(c.recognition.firstObservedThisWeek,1);a.equal(c.recognition.remaining,4);
 a.equal(c.recognition.weeklyTarget,2);a.equal(c.recognition.unallocatedAtWeekStart,1);
 a.deepEqual(c.elapsedWeeks.map(w=>w.recognition),[{observed:1,firstObserved:1},{observed:0,firstObserved:0},{observed:2,firstObserved:1}]);
 a.equal(c.production.observed,0);a.equal(c.production.unallocatedAtWeekStart,4);a.equal(q.session.weekly.recognition.observed,2);
 const later=ledger([...events,evt(r[4],8,now)],now);const next=E.planStudyCycle(later,{...base,now});
 a.equal(next.cycle.recognition.weeklyTarget,2);a.equal(next.cycle.recognition.observed,3);a.equal(next.cycle.recognition.unallocatedAtWeekStart,1);
 a.deepEqual(q,E.planStudyCycle(l,{...base,now}));a.equal(l.outcomes.length,events.length);
});
t('0.42 bounded explicit clock, cycle duration and weekly cap',()=>{
 const l=S.emptyOutcomeLedger();for(const cycleGoal of [null,{}, {...goal,weeks:1},{...goal,weeks:7},{...goal,start:T+1},{...goal,production:7},{...goal,recognitionWeeklyCap:-1},{...goal,extra:true}])a.throws(()=>E.planStudyCycle(l,{...base,now:T,cycleGoal}),TypeError);
 a.throws(()=>E.planStudyCycle(l,{...base,now:T+4*W}),TypeError);
 const q=E.planStudyCycle(l,{...base,now:T+4*W-1,cycleGoal:{...goal,recognitionWeeklyCap:0}});a.equal(q.cycle.currentWeek,4);a.equal(q.cycle.recognition.weeklyTarget,0);a.equal(q.cycle.recognition.unallocatedAtWeekStart,6);
 const max=Number.MAX_SAFE_INTEGER,start=max-2*W+1,edge=E.planStudyCycle(l,{...base,now:max,cycleGoal:{...goal,start,weeks:2}});a.equal(edge.cycle.currentWeek,2);a.equal(edge.cycle.weekStart,start+W);
});
