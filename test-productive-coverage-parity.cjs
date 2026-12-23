'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('./index.cjs'),old=require(path.resolve(process.argv[2],'index.cjs')),S=k.stackIntegration,P=k.productiveCoverage,D=86400000,T=200*D;
a.equal(old.version,'0.49.0');a.equal(k.version,'0.51.0');a.deepEqual(P.catalogue(),old.productiveCoverage.catalogue());
const rows=P.review(S.emptyOutcomeLedger(),{now:T}).rows,good={ok:true,rate:'good',assisted:false},wrong={ok:false,rate:'again',assisted:false},help={ok:true,rate:'hard',assisted:true};
for(let i=0;i<240;i++){
 const r=rows[i%7],d=[1,7,30][i%3],opts={now:T,minimumHorizon:d,routes:[r.routeId]},start=T-150*D,events=[],ids=r.probes.map(p=>p.id),seq=i%2?ids:ids.slice().reverse();
 const add=(x,time,g=good,kind='answer',purpose=x.startsWith('@kf:probe.')?'holdout':'practice')=>events.push({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'49100000-0000-4000-8000-'+(events.length+1).toString(16).padStart(12,'0'),kind,x,time,...(kind==='answer'?g:{})}});
 add(r.prerequisites.foundation,start-D);add(r.prerequisites.context,start);
 for(let j=0;j<seq.length;j++){const mode=(i+j)%5;add(seq[j],start+(j+1)*d*D,mode===1?wrong:mode===2?help:good,mode===3?'exposure':'answer');}
 const l=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger;
 // Exact existing evidence unchanged when no newly detected visible cue occurs.
 const {limitations:nowLimits,...review}=P.review(l,opts),{limitations:oldLimits,...prior}=old.productiveCoverage.review(l,opts);a.deepEqual(review,prior);
 for(const fn of ['review','plan','reviewLongitudinal','auditLongitudinal'])a.deepEqual(k.productiveAssessment[fn](l,{now:T,minimumHorizon:d}),old.productiveAssessment[fn](l,{now:T,minimumHorizon:d}));
}
console.log('240 exact differential histories preserving legacy and uncontaminated coverage evidence');
