'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,P=k.productiveAssessment,D=86400000,T=200*D;
const good={ok:true,rate:'good',assisted:false},wrong={ok:false,rate:'again',assisted:false},help={ok:true,rate:'hard',assisted:true};
const evt=(x,n,time,g=good,kind='answer',purpose=x.startsWith('@kf:probe.')?'holdout':'practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'48000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind,x,time,...(kind==='answer'?g:{})}});
const ledger=(events,now=T)=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now}).ledger;
const review=(events,opts={})=>P.reviewLongitudinal(ledger(events,opts.now??T),{now:T,...opts});
const rows=review([]).rows;
const prepared=(r,at)=>[evt(r.prerequisites.foundation,1,at-D),evt(r.prerequisites.context,2,at)];
t('0.48 fifteen distinct production probes across three generations, no catalogue changes',()=>{
 a.equal(rows.length,4);a.equal(rows.flatMap(r=>r.probes).length,15);a.deepEqual(rows.map(r=>r.probes.length).sort(),[3,4,4,4]);
 for(const r of rows){a.equal(r.status,'no-qualified');a.equal(r.observed,0);a.equal(r.cleanSpanMs,null);a.deepEqual(r.horizons.map(h=>h.days),[1,7,30]);a.ok(r.probes.every(q=>q.firstOutcome==='unseen'));a.ok(r.probes.some(q=>q.generation==='p300'));a.ok(r.probes.some(q=>q.generation==='p470'));}
 a.equal(P.catalogue().length,8);a.equal(k.novelAssessment.catalogue().length,8);a.equal(k.scenarioAssessment.catalogue().length,6);
 a.throws(()=>review([],{minimumHorizon:2}));a.throws(()=>review([],{routes:['unknown']}));a.throws(()=>review([],{routes:[]}));
});
t('0.48 exact horizon boundaries and elapsed time between independent first successes',()=>{
 for(const r of rows)for(const d of [1,7,30]){
  const opts={routes:[r.routeId],minimumHorizon:d},ids=r.probes.map(q=>q.id),start=T-ids.length*d*D,base=prepared(r,start),answers=ids.map((x,i)=>evt(x,3+i,start+(i+1)*d*D));
  const l=ledger([...base,...answers]),row=P.reviewLongitudinal(l,{now:T,...opts}).rows[0];
  a.equal(row.passed,ids.length);a.equal(row.cleanSpanMs,(ids.length-1)*d*D);a.deepEqual(row.horizons.map(h=>h.passed),[1,7,30].map(h=>h<=d?ids.length:0));a.equal(row.status,'multiple-clean');
  const short=review([...base,evt(ids[0],3,start+d*D-1)],opts).rows[0];a.equal(short.qualified,0);
  const immutable=JSON.stringify(l);a.deepEqual(P.reviewLongitudinal({...l,outcomes:l.outcomes.slice().reverse()},{now:T,...opts}),P.reviewLongitudinal(l,{now:T,...opts}));a.equal(JSON.stringify(l),immutable);
 }
});
t('0.48 exposure, incorrect, help, same time and repeated answers do not manufacture longitudinal credit',()=>{
 for(const r of rows){const [p,q,z]=r.probes.map(x=>x.id),base=prepared(r,T-90*D),opts={routes:[r.routeId],minimumHorizon:30},row=events=>review([...base,...events],opts).rows[0];
  let x=row([evt(p,3,T-60*D,good,'exposure'),evt(p,4,T-30*D),evt(q,5,T,wrong)]);
  a.equal(x.probes[0].firstOutcome,'exposure');a.equal(x.qualified,1);a.equal(x.passed,0);
  x=row([evt(p,3,T-60*D,help),evt(q,4,T-30*D),evt(z,5,T)]);a.equal(x.status,'multiple-clean');a.equal(x.passed,2);
  x=row([evt(p,3,T-60*D,wrong),evt(p,4,T-30*D),evt(q,5,T)]);a.equal(x.status,'mixed-qualified');a.equal(x.passed,1);a.equal(x.probes[0].firstOutcome,'incorrect');
  x=row([evt(p,3,T-60*D),evt(q,4,T-60*D),evt(z,5,T)]);a.equal(x.passed,1);a.equal(x.probes[0].reason,'simultaneous-related-cue');
  x=row([evt(p,3,T-60*D),evt(r.prerequisites.context,4,T-30*D,wrong,'answer','exam'),evt(q,5,T)]);a.equal(x.passed,1);a.equal(x.prerequisites.prepared,false);
 }
});
module.exports={evt,ledger,review,rows,prepared,T,D,good,wrong,help};
