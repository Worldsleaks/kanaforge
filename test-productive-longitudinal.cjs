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
const audit=(events,opts={})=>P.auditLongitudinal(ledger(events,opts.now??T),{now:T,...opts});
t('0.48.1 independent span/freshness, later difficulty and conflict cannot be erased by repetition',()=>{
 for(const r of rows){
  const [p,q,z]=r.probes.map(x=>x.id),base=prepared(r,T-120*D),opts={routes:[r.routeId],minimumHorizon:30,minimumSpanDays:30},at=T-60*D,last=T-30*D;
  const firsts=[...base,evt(p,3,at),evt(q,4,last)],row=(events,override={})=>audit(events,{...opts,...override}).rows[0];
  a.equal(row(firsts).status,'spaced-clean-evidence');a.equal(row(firsts,{now:T+1}).status,'stale-evidence');
  a.equal(row(firsts,{minimumSpanDays:90}).status,'short-span');a.equal(row(firsts,{minimumSpanDays:90}).action,'eligible-unseen-context');
  a.equal(row([...firsts,evt(p,5,T,good)],{now:T+1}).status,'stale-evidence');
  let x=row([...firsts,evt(p,5,last+1,wrong),evt(p,6,T)]);a.equal(x.status,'later-difficulty');a.equal(x.laterDifficultyObservations,1);a.equal(x.repeatObservations,2);
  x=row([...firsts,evt(p,5,last+1,help),evt(p,6,T)]);a.equal(x.status,'later-difficulty');
  x=row([...firsts,evt(p,5,T),evt(q,6,T)]);a.equal(x.status,'later-conflict');a.equal(x.laterConflictGroups,1);
  x=row([...firsts,evt(z,5,T,wrong)]);a.equal(x.status,'later-difficulty');a.equal(x.action,'review-recorded-difficulty');
  x=row([...firsts,evt(r.prerequisites.foundation,5,T,wrong,'answer','exam')]);a.equal(x.status,'prerequisite-refresh');a.equal(x.action,'refresh-prerequisites');
  x=row([...firsts,evt(z,5,T,good,'exposure')],{minimumSpanDays:90});a.equal(x.status,'short-span');a.equal(x.unseen,r.probes.length-3);a.equal(x.action,x.unseen?'preserve-quiet-window':'new-authored-context-needed');
 }
 a.throws(()=>audit([],{minimumSpanDays:31}));a.throws(()=>audit([],{freshnessDays:60}));
});
t('0.48.1 240 synthetic longitudinal histories, independent oracle and order invariance',()=>{
 let seed=4801;const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n;
 for(let i=0;i<240;i++){
  const r=rows[i%4],ids=r.probes.map(p=>p.id),[p,q]=rand(2)?ids:ids.slice().reverse(),d=[1,7,30][rand(3)],start=T-100*D,first=start+d*D,last=first+30*D,now=last+[0,30*D,30*D+1][rand(3)],opts={now,routes:[r.routeId],minimumHorizon:d,minimumSpanDays:30};
  const base=prepared(r,start),events=[...base,evt(p,3,first),evt(q,4,last)],mode=i%6;let expected=now-last>30*D?'stale-evidence':'spaced-clean-evidence';
  if(mode===1&&now>last){events.push(evt(p,5,last+1,wrong));expected='later-difficulty';}
  if(mode===2&&now>last){events.push(evt(p,5,last+1,help));expected='later-difficulty';}
  if(mode===3&&now>last){events.push(evt(p,5,last+1),evt(q,6,last+1));expected='later-conflict';}
  if(mode===4){events[2]=evt(p,3,first,wrong);expected='mixed-first-outcomes';}
  if(mode===5){events[2]=evt(p,3,first,good,'exposure');expected='insufficient-independent-evidence';}
  const l=ledger(events,now),report=P.auditLongitudinal(l,opts);a.equal(report.rows[0].status,expected,JSON.stringify({i,mode,now,last,d}));a.deepEqual(report.review,P.reviewLongitudinal(l,{now,routes:opts.routes,minimumHorizon:d}));
  a.deepEqual(report,P.auditLongitudinal({...l,outcomes:l.outcomes.slice().reverse()},opts));
 }
});
