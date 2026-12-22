'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,W=7*D,T=60*D;
const catalogue=k.grammarAdaptive.catalogue(),anchors=catalogue.flatMap(c=>c.items.filter(q=>q.kind==='anchor')),by=new Map(anchors.map(q=>[q.id,q]));
const profiles=['exposure-only','weak-recognition','weak-production','interrupted','conflicting','repeated'];
const evt=(q,n,time,kind,grade)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:'45000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind,x:q.id,time,...(kind==='answer'?grade:{})}});
const good={ok:true,rate:'good',assisted:false},wrong={ok:false,rate:'again',assisted:false},help={ok:true,rate:'hard',assisted:true};
for(const profile of profiles)t('0.44.0 six-week bounded cycle '+profile,()=>{
 let ledger=S.emptyOutcomeLedger(),n=1,events=[],sessions=0,picked=0;
 const reviews={},cycleGoal={start:T,weeks:6,recognition:20,production:20,recognitionWeeklyCap:3,productionWeeklyCap:2};
 for(let day=0;day<42;day++){
  if((profile==='interrupted'&&day>=7&&day<28)||day%7===6)continue;
  const now=T+day*D,limit=1+day%8,opts={now,lesson:4,limit,assessmentLimit:0,newLimit:Math.min(3,limit),reviews,reserved:day%5===0?[anchors[0].id]:[],cycleGoal};
  const before=JSON.stringify(ledger),p=E.planStudyCycle(ledger,opts),c=p.cycle; a.deepEqual(p,E.planStudyCycle(ledger,opts));a.equal(JSON.stringify(ledger),before);sessions++;
  const week=Math.floor(day/7),all=[...p.session.practice,...p.session.recovery,...p.session.gaps,...p.session.introductions];picked+=all.length;
  a.ok(all.length<=limit);a.equal(new Set(all.map(q=>q.id)).size,all.length);a.ok(p.session.totalNewCount<=opts.newLimit);
  const known=events.filter(e=>by.has(e.event.x)),single=known.filter(e=>e.event.kind==='answer'&&known.filter(f=>f.event.x===e.event.x&&f.event.time===e.event.time).length===1);
  for(const skill of ['recognition','production']){
   const seen=new Set(),m=c[skill],cap=cycleGoal[skill+'WeeklyCap'];
   for(let j=0;j<=week;j++){
    const u=new Set(single.filter(e=>by.get(e.event.x).skill===skill&&Math.floor((e.event.time-T)/W)===j).map(e=>e.event.x)),first=[...u].filter(id=>!seen.has(id));for(const id of u)seen.add(id);
    a.deepEqual(c.elapsedWeeks[j][skill],{observed:u.size,firstObserved:first.length});if(j===week){a.equal(m.firstObservedThisWeek,first.length);a.equal(m.observedBeforeWeek,seen.size-first.length);a.equal(p.session.weekly[skill].observed,u.size);}
   }
   a.equal(m.observed,seen.size);a.equal(m.remaining,Math.max(0,cycleGoal[skill]-seen.size));a.equal(m.weeklyTarget,Math.min(cap,Math.ceil(Math.max(0,m.target-m.observedBeforeWeek)/(6-week))));a.ok(m.weeklyTarget<=cap);a.equal(m.unallocatedAtWeekStart,Math.max(0,m.target-m.observedBeforeWeek-cap*(6-week)));
  }
  const {cycleGoal:ignored,...rest}=opts;a.deepEqual(p.session,E.planTutor(ledger,{...rest,weeklyGoal:{weekStart:c.weekStart,recognition:c.recognition.weeklyTarget,production:c.production.weeklyTarget}}));
  const actual=[];
  for(const q of all){
   const grade=profile==='weak-'+q.skill?wrong:day%9===0?help:good;
   if(profile==='exposure-only'||day%11===0)actual.push(evt(q,n++,now,'exposure'));
   else if(day%13===0)actual.push(evt(q,n++,now,'skip'));
   else {actual.push(evt(q,n++,now,'answer',grade));if(profile==='conflicting'&&day%4===0)actual.push(evt(q,n++,now,'answer',wrong));}
   reviews[q.id]={due:now+7*D};
  }
  if(profile==='repeated'&&day%2===0)actual.push(evt(anchors[0],n++,now,'answer',good));
  ledger=S.reconcileOutcomeBatch(ledger,actual,{now}).ledger;events.push(...actual);a.deepEqual(S.reconcileOutcomeBatch(ledger,actual,{now}).ledger,ledger);
 }
 a.ok(sessions>=18&&picked>0);a.equal(events.length,ledger.outcomes.length);
});
