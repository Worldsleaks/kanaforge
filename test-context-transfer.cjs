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
t('0.46.1 later exam failure or assistance revokes preparation; a clean exam cannot restore it',()=>{
 for(const r of rows){
  const {p,q,base,a:x,b:y}=pair(r),options={routes:[r.routeId]},id=r.prerequisites.foundation;
  for(const grade of [wrong,help]){
   const failure=evt(id,5,x.event.time,grade,'answer','exam'),r1=review([...base,failure,y],options).rows[0];a.equal(r1.prerequisites.prepared,false);a.equal(r1.probes[1].reason,'prerequisites-missing-or-unclean');
   const later=evt(id,6,x.event.time+D,good,'answer','exam'),r2=review([...base,failure,later,evt(q,7,T+D)],{...options,now:T+D}).rows[0];a.equal(r2.prerequisites.prepared,false);a.equal(r2.probes[1].qualified,false);
   const practice=evt(id,8,x.event.time+D),r3=review([...base,failure,practice,evt(q,7,T+D)],{...options,now:T+D}).rows[0];a.equal(r3.probes[1].qualified,true);
  }
  a.equal(review([...base,evt(id,5,x.event.time,good,'answer','exam'),y],options).rows[0].probes[1].qualified,true);
 }
});
t('0.46.1 audit never repeats a consumed probe, identifies shared cues and protects family reservations',()=>{
 for(const r of rows){
  const {p,q,base,a:x,b:y}=pair(r),opts={now:T,routes:[r.routeId]},audit=(events,other={})=>E.auditContextTransfer(ledger(events,other.now??T),{...opts,...other});
  const ready=audit(base);a.equal(ready.selected[0].id,p);
  const completed=audit([...base,x,y]);a.equal(completed.rows[0].action,'paired-evidence-observed');a.deepEqual(completed.selected,[]);
  a.ok(completed.rows[0].evidence.startsWith('paired-clean-'));
  if(['distance','past-affirmative'].includes(r.routeId))a.equal(completed.rows[0].evidence,'paired-clean-shared-target');else a.equal(completed.rows[0].evidence,'paired-clean-changed-target');
  const first=audit([...base,x]);a.equal(first.selected[0].id,q);a.equal(audit([...base,x],{reserved:[p]}).rows[0].action,'reserved-related-family');
  a.equal(audit([...base,x],{now:T-1}).rows[0].action,'preserve-quiet-window');
  const repeated=audit([...base,x,evt(p,8,x.event.time+D),y]);a.equal(repeated.rows[0].repeatObservations,1);a.deepEqual(repeated.selected,[]);a.equal(repeated.review.rows[0].probes[0].firstAt,x.event.time);
  a.equal(audit([...base,x,y],{now:T+30*D+1}).rows[0].action,'new-authored-context-needed');
  a.equal(audit([...base,x,y,evt(r.prerequisites.foundation,8,T,wrong,'answer','exam')]).rows[0].action,'refresh-prerequisites');
 }
 const allbase=rows.flatMap((r,i)=>[evt(r.prerequisites.foundation,i*2+1,T-14*D),evt(r.prerequisites.context,i*2+2,T-14*D)]);
 const all=E.auditContextTransfer(ledger(allbase),{now:T,limit:6});a.equal(all.selected.length,4);a.equal(new Set(all.selected.map(q=>q.family)).size,4);
 a.equal(E.auditContextTransfer(ledger(allbase),{now:T,limit:1}).selected.length,1);
 for(const other of [{limit:0},{limit:7},{reserved:[null]},{reserved:['']},{now:undefined}])a.throws(()=>E.auditContextTransfer(ledger(allbase),{now:T,...other}),TypeError);
});
