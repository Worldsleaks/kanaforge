'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
const concept='g1.l01.identity',anchors=k.grammarAdaptive.catalogue().find(c=>c.concept===concept).items.filter(q=>q.kind==='anchor'),[r0,r1]=anchors.filter(q=>q.skill==='recognition'),[p0]=anchors.filter(q=>q.skill==='production');
const good={ok:true,rate:'good',assisted:false},wrong={ok:false,rate:'again',assisted:false},help={ok:true,rate:'hard',assisted:true};
const evt=(q,n,time,grade=good,kind='answer',purpose='practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'4c000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind,x:q.id,time,...(kind==='answer'?grade:{})}});
const ledger=(events,now=T)=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now}).ledger;
const row=(events,now=T,h=7)=>E.reviewConceptualRecovery(ledger(events,now),{now,lesson:1,targets:[concept],minimumHorizon:h}).rows[0];
t('0.45 correction and delayed different anchor require exact quiet interval, same skill, no new credit',()=>{
 const failure=evt(r0,1,T-14*D,wrong),correction=evt(r0,2,T-7*D),other=evt(r1,3,T);
 a.equal(row([]).status,'no-difficulty-observed');a.equal(row([failure]).status,'needs-correction');a.equal(row([failure,evt(r1,2,T-7*D)]).status,'needs-correction');
 const ready=row([failure,correction]);a.equal(ready.status,'eligible-for-check');a.equal(ready.remainingMs,0);
 const waiting=row([failure,correction],T-1);a.equal(waiting.status,'waiting');a.equal(waiting.remainingMs,1);
 a.equal(row([failure,correction,evt(r1,3,T-1)]).status,'waiting');a.equal(row([failure,correction,evt(r0,3,T)]).status,'waiting');
 const ok=row([failure,correction,other]);a.equal(ok.status,'validated');a.equal(ok.validation.itemId,r1.id);a.equal(ok.correctionAt,correction.event.time);a.equal(ok.validatedEpisodes,1);
 a.equal(row([failure,correction,evt(p0,4,T-1),other]).status,'waiting');
 const l=ledger([failure,correction,other]),before=JSON.stringify(l);a.deepEqual(E.reviewConceptualRecovery(l,{now:T,targets:[concept]}),E.reviewConceptualRecovery(l,{now:T,targets:[concept]}));a.equal(JSON.stringify(l),before);
});
t('0.45 contradictory attempts, exposure, exam and assistance do not validate; relapse starts new episode',()=>{
 const fail=evt(r0,1,T-35*D,wrong),correct=evt(r0,2,T-28*D),validate=evt(r1,3,T-21*D),relapse=evt(r1,4,T-14*D,help),redo=evt(r1,5,T-7*D);
 const initial=[fail,correct,validate];a.equal(row(initial).status,'validated');a.equal(row([...initial,relapse]).relapses,1);a.equal(row([...initial,relapse]).status,'needs-correction');
 const done=row([...initial,relapse,redo,evt(r0,6,T)]);a.equal(done.status,'validated');a.equal(done.episodes,2);a.equal(done.validatedEpisodes,2);a.equal(done.relapses,1);
 const conflict=row([...initial,evt(r0,4,T),evt(r0,5,T,wrong)]);a.equal(conflict.status,'unconfirmed');a.equal(conflict.validation,null);a.equal(conflict.relapses,0);a.equal(conflict.validatedEpisodes,1);
 const ready=[fail,correct];a.equal(row([...ready,evt(r1,3,T,good,'answer','exam')]).status,'waiting');a.equal(row([...ready,evt(r1,3,T,good,'exposure')]).status,'waiting');
 a.equal(row([...ready,evt(r1,3,T),evt(p0,4,T)]).status,'waiting');
 a.equal(row([fail,correct,validate],T+9*D).status,'validated');a.equal(row([fail,correct,validate],T+9*D+1).status,'stale-validation');
});
t('0.45 strict scoped clock, targets and integer horizons',()=>{
 const empty=S.emptyOutcomeLedger(),opts={now:T,lesson:1,targets:[concept]};
 for(const p of [{now:NaN},{now:undefined},{lesson:0},{targets:[]},{targets:[concept,concept]},{targets:['g1.l12.advice']},{minimumHorizon:2},{extra:true}])a.throws(()=>E.reviewConceptualRecovery(empty,{...opts,...p}),TypeError);
 a.equal(E.reviewConceptualRecovery(empty,{now:T}).rows.length,72);
 for(const horizon of [1,7,30]){const failure=evt(r0,1,T-(horizon+1)*D,wrong),correction=evt(r0,2,T-horizon*D),other=evt(r1,3,T);a.equal(row([failure,correction,other],T,horizon).status,'validated');}
});
