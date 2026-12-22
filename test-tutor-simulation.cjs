'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000;
const profiles=['exposure-only','recognition-difficulty','production-difficulty','mixed-assistance','interrupted','conflicting'];
const anchors=k.grammarAdaptive.catalogue().flatMap(c=>c.items.filter(q=>q.kind==='anchor')),ids=new Set(anchors.map(q=>q.id)),by=new Map(anchors.map(q=>[q.id,q]));
const envelope=(q,i,time,kind,grade)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:'43000000-0000-4000-8000-'+i.toString(16).padStart(12,'0'),kind,x:q.id,time,...(kind==='answer'?grade:{})}});
const good={ok:true,rate:'good',assisted:false},wrong={ok:false,rate:'again',assisted:false},help={ok:true,rate:'hard',assisted:true};
for(const profile of profiles)t('0.45.1 84-day tutor simulation '+profile,()=>{
 let ledger=S.emptyOutcomeLedger(),n=1,events=[],sessions=0,picked=0,weeklyGaps=0;
 const reviews={};
 for(let day=0;day<84;day++){
  if((profile==='interrupted'&&day>=21&&day<56)||day%7===6)continue;
  const now=day*D,weekStart=Math.floor(day/7)*7*D,limit=1+day%8,opts={now,lesson:4,limit,assessmentLimit:0,newLimit:Math.min(3,limit),reviews,reserved:day%5===0?[anchors[0].id]:[],weeklyGoal:{weekStart,recognition:3,production:3}};
  const before=JSON.stringify(ledger),p=E.planTutor(ledger,opts);a.deepEqual(p,E.planTutor(ledger,opts));a.equal(JSON.stringify(ledger),before);sessions++;
  const all=[...p.practice,...p.recovery,...p.gaps,...p.introductions];picked+=all.length;weeklyGaps+=p.gaps.length;
  a.ok(all.length<=limit);a.equal(new Set(all.map(q=>q.id)).size,all.length);a.equal(new Set(all.map(q=>q.concept+'|'+q.skill)).size,all.length);a.ok(p.totalNewCount<=opts.newLimit);
  const weekly=events.filter(e=>e.event.time>=weekStart&&ids.has(e.event.x)),single=weekly.filter(e=>e.event.kind==='answer'&&weekly.filter(f=>f.event.x===e.event.x&&f.event.time===e.event.time).length===1);
  for(const skill of ['recognition','production']){const observed=new Set(single.filter(e=>by.get(e.event.x).skill===skill).map(e=>e.event.x)).size;a.equal(p.weekly[skill].observed,observed);a.equal(p.weekly[skill].remaining,Math.max(0,3-observed));}
  for(const q of p.gaps){a.ok(events.some(e=>e.event.x===q.id));a.ok(!opts.reserved.includes(q.id));if(reviews[q.id])a.ok(reviews[q.id].due<=now);}
  const actual=[];
  for(const q of all){
   const grade=profile==='mixed-assistance'&&day%3===0?help:profile===q.skill+'-difficulty'?wrong:good;
   if(profile==='exposure-only'||day%11===0)actual.push(envelope(q,n++,now,'exposure'));
   else if(day%13===0)actual.push(envelope(q,n++,now,'skip'));
   else{actual.push(envelope(q,n++,now,'answer',grade));if(profile==='conflicting'&&day%4===0)actual.push(envelope(q,n++,now,'answer',wrong));}
   reviews[q.id]={due:now+7*D};
  }
  ledger=S.reconcileOutcomeBatch(ledger,actual,{now}).ledger;events.push(...actual);a.deepEqual(S.reconcileOutcomeBatch(ledger,actual,{now}).ledger,ledger);
 }
 a.ok(sessions>=40&&picked>0);a.equal(events.length,ledger.outcomes.length);if(profile==='exposure-only')a.ok(weeklyGaps>0);
});
