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
t('0.45.1 unrelated clean answer does not erase ambiguous anchor evidence',()=>{
 const both=[evt(r0,1,T-14*D),evt(r0,2,T-14*D,wrong),evt(r1,3,T-7*D)];
 a.equal(row(both).status,'unconfirmed');a.equal(row([...both,evt(r0,4,T)]).status,'no-difficulty-observed');
 const fail=evt(r0,1,T-40*D,wrong),correct=evt(r0,2,T-33*D),validation=evt(r1,3,T-26*D);
 const conflict=[fail,correct,validation,evt(r1,4,T-20*D),evt(r1,5,T-20*D,wrong),evt(r0,6,T-14*D)];
 a.equal(row(conflict).status,'unconfirmed');a.equal(row(conflict).validatedEpisodes,1);a.equal(row(conflict).relapses,0);
 const resolved=[...conflict,evt(r1,7,T-7*D)];a.equal(row(resolved).status,'needs-correction');
 const corrected=[...resolved,evt(r0,8,T)];a.equal(row(corrected).status,'waiting');a.equal(row(corrected).validatedEpisodes,1);
});
t('0.45.1 advisory separates quiet window from active correction and stale recheck',()=>{
 const fail=evt(r0,1,T-40*D,wrong),correct=evt(r0,2,T-39*D),validation=evt(r1,3,T-32*D);
 const opts={now:T,lesson:1,targets:[concept],limit:1},plan=events=>E.planConceptualRecoveryReview(ledger(events),opts);
 a.equal(plan([fail]).attention[0].action,'review-recorded-error');
 a.equal(plan([fail,correct]).attention[0].action,'delayed-independent-check');
 a.equal(plan([fail,correct,validation]).attention[0].action,'recheck-stale-validation');
 const recent=plan([fail,correct,validation,evt(p0,4,T-1)]);a.deepEqual(recent.attention,[]);a.equal(recent.waiting[0].action,'wait-before-retention-recheck');a.equal(recent.waiting[0].remainingMs,7*D-1);
 const relapse=plan([fail,correct,validation,evt(r1,4,T,wrong)]);a.equal(relapse.attention[0].action,'reinforce-renewed-difficulty');a.equal(relapse.attention[0].relapses,1);
 const assisted=plan([fail,correct,validation,evt(r1,4,T,help)]);a.equal(assisted.attention[0].action,'practice-without-help');
 const wait=plan([fail,evt(r0,2,T)]);a.equal(wait.waiting[0].action,'preserve-quiet-window');a.equal(wait.waiting[0].remainingMs,7*D);a.deepEqual(wait.attention,[]);
 a.throws(()=>E.planConceptualRecoveryReview(S.emptyOutcomeLedger(),{...opts,limit:13}),TypeError);
});
