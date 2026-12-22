'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=100*D;
const good={ok:true,rate:'good',assisted:false},wrong={ok:false,rate:'again',assisted:false},help={ok:true,rate:'hard',assisted:true};
const evt=(id,n,time,grade=good,kind='answer',purpose=id.startsWith('@kf:probe.')?'holdout':'practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'46000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind,x:id,time,...(kind==='answer'?grade:{})}});
const ledger=(events,now=T)=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now}).ledger;
const review=(events,opts={})=>E.reviewContextTransfer(ledger(events,opts.now??T),{now:T,...opts});
const rows=review([]).rows;
const pair=(r,h=7)=>{const [p,q]=r.probes.map(x=>x.id),time=T-2*h*D;return {p,q,base:[evt(r.prerequisites.foundation,1,time-D),evt(r.prerequisites.context,2,time)],a:evt(p,3,time+h*D),b:evt(q,4,T)}};
t('0.46 six paired existing contexts, both orders and exact time boundaries',()=>{
 a.equal(rows.length,6);a.equal(review([]).unpairedRoutes.length,2);
 for(const r of rows)for(const h of [1,7,30]){
  const {p,q,base,a:x,b:y}=pair(r,h),opts={routes:[r.routeId],minimumHorizon:h};const report=review([...base,x,y],opts),row=report.rows[0];
  a.equal(row.status,'paired-clean');a.equal(row.qualified,2);a.equal(row.passed,2);
  a.equal(review([...base,evt(q,3,x.event.time),evt(p,4,T)],opts).rows[0].status,'paired-clean');
  const early=review([...base,x,evt(q,4,T-1)],{...opts,now:T-1}).rows[0];a.equal(early.qualified,1);a.equal(early.probes[1].reason,'quiet-interval-too-short');
  a.equal(review([...base,evt(p,3,x.event.time,wrong),y],opts).rows[0].status,'mixed-first-outcomes');
 }
});
t('0.46 first encounters, prerequisites and cues conservative; repeat never upgrades evidence',()=>{
 for(const r of rows){const {p,q,base,a:x,b:y}=pair(r),opts={routes:[r.routeId]},row=events=>review(events,opts).rows[0];
  a.equal(row([x,y]).qualified,0);
  a.equal(row([...base,evt(p,3,x.event.time,good,'exposure'),evt(p,5,x.event.time+D),y]).probes[0].firstOutcome,'exposure');
  a.equal(row([...base,evt(p,3,x.event.time,wrong),evt(p,5,x.event.time+D),y]).probes[0].firstOutcome,'incorrect');
  a.equal(row([...base,evt(p,3,x.event.time,help),y]).probes[0].qualified,false);
  a.equal(row([...base,x,evt(q,4,x.event.time)]).qualified,0);
  a.equal(row([...base,x,evt(r.prerequisites.context,5,T-1,good,'skip'),y]).probes[1].qualified,false);
  a.equal(row([...base,x,evt(r.prerequisites.foundation,5,T-7*D),evt(r.prerequisites.foundation,6,T-7*D,wrong),y]).probes[1].qualified,false);
 }
});
t('0.46 validated ledger, no mutations or raw responses; strict options',()=>{
 const {base,a:x,b:y}=pair(rows[0]),l=ledger([...base,x,y]),before=JSON.stringify(l),options={now:T};const r=E.reviewContextTransfer(l,options);
 a.deepEqual(E.reviewContextTransfer({...l,outcomes:[...l.outcomes].reverse()},options),r);a.equal(JSON.stringify(l),before);
 a.throws(()=>E.reviewContextTransfer({...l,outcomes:[...l.outcomes,l.outcomes[0]]},options),/Duplicate/);
 for(const opts of [{now:undefined},{minimumHorizon:2},{routes:[]},{routes:['unknown']},{routes:[rows[0].routeId,rows[0].routeId]},{lesson:1,routes:[rows[0].routeId]},{extra:1}])a.throws(()=>E.reviewContextTransfer(l,{...options,...opts}),TypeError);
 a.equal(review([],{lesson:1}).rows.length,0);
});
module.exports={evt,ledger,review,rows,pair,T,D,good,wrong,help};
