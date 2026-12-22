'use strict';
// Deterministic stress of scheduling/ledger invariants, not a model of real learning.
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000;
const profiles=['exposure-only','recognition-difficulty','production-difficulty','mixed-assistance','interrupted','conflicting'];
const anchors=k.grammarAdaptive.catalogue().flatMap(c=>c.items.filter(q=>q.kind==='anchor')),byId=new Map(k.grammarAdaptive.catalogue().flatMap(c=>c.items.map(q=>[q.id,q])));
const envelope=(q,i,time,kind,grade)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:'41000000-0000-4000-8000-'+i.toString(16).padStart(12,'0'),kind,x:q.id,time,...(kind==='answer'?grade:{})}});
const good={ok:true,rate:'good',assisted:false},wrong={ok:false,rate:'again',assisted:false},help={ok:true,rate:'hard',assisted:true};
for(const profile of profiles)t('0.44.1 synthetic 84-day itinerary: '+profile,()=>{
 let ledger=S.emptyOutcomeLedger(),n=1,events=[],sessions=0,proposed=0;
 const reviews={};
 for(let day=0;day<84;day++){
  if(profile==='interrupted'&&day>=21&&day<56||day%7===6)continue;
  const now=day*D,limit=1+day%8,opts={now,lesson:4,limit,assessmentLimit:0,newLimit:Math.min(3,limit),reviews,reserved:day%5===0?[anchors[0].id]:[]};
  const before=JSON.stringify(ledger),p=E.planItinerary(ledger,opts),p2=E.planItinerary(ledger,opts);
  a.deepEqual(p,p2);a.equal(JSON.stringify(ledger),before);sessions++;
  const picks=[...p.practice,...p.recovery,...p.introductions];proposed+=picks.length;
  a.ok(picks.length<=limit);a.equal(new Set(picks.map(q=>q.id)).size,picks.length);a.equal(new Set(picks.map(q=>q.concept+'|'+q.skill)).size,picks.length);
  a.ok(p.totalNewCount<=opts.newLimit);a.ok(picks.every(q=>!opts.reserved.includes(q.id)));
  for(const row of p.coverage)for(const skill of ['recognition','production']){
   const known=anchors.filter(q=>q.lesson===row.lesson&&q.skill===skill),seen=known.filter(q=>events.some(e=>e.event.x===q.id)),observed=known.filter(q=>events.some(e=>e.event.x===q.id&&e.event.kind==='answer'));
   a.equal(row[skill].encountered,seen.length);a.equal(row[skill].observed,observed.length);a.equal(row[skill].unseen,known.length-seen.length);
  }
  const actual=[];
  for(const q of picks){
   const item=byId.get(q.id);a.ok(item);const grade=profile==='mixed-assistance'&&day%3===0?help:profile===q.skill+'-difficulty'?wrong:good;
   if(profile==='exposure-only'||day%11===0)actual.push(envelope(q,n++,now,'exposure'));
   else if(day%13===0)actual.push(envelope(q,n++,now,'skip'));
   else{actual.push(envelope(q,n++,now,'answer',grade));if(profile==='conflicting'&&day%4===0)actual.push(envelope(q,n++,now,'answer',wrong));}
   reviews[q.id]={due:now+7*D};
  }
  ledger=S.reconcileOutcomeBatch(ledger,actual,{now}).ledger;events.push(...actual);
  a.deepEqual(S.reconcileOutcomeBatch(ledger,actual,{now}).ledger,ledger);
 }
 a.ok(sessions>=40&&proposed>0);a.equal(ledger.outcomes.length,events.length);
 if(profile==='exposure-only')a.ok(E.planItinerary(ledger,{now:84*D,lesson:4}).coverage.every(r=>r.recognition.observed+r.production.observed===0));
});
