'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('./index.cjs'),old=require(path.resolve(process.argv[2],'index.cjs')),S=k.stackIntegration,P=k.productiveAssessment,D=86400000,T=200*D;
a.equal(old.version,'0.47.0');a.equal(k.version,'0.48.0');a.deepEqual(P.catalogue(),old.productiveAssessment.catalogue());for(const q of P.catalogue())a.deepEqual(P.question(q.id),old.productiveAssessment.question(q.id));
const rows=P.review(S.emptyOutcomeLedger(),{now:T}).rows,good={ok:true,rate:'good',assisted:false},wrong={ok:false,rate:'again',assisted:false},help={ok:true,rate:'hard',assisted:true};
let seed=471,both=0,one=0,none=0;const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n;
for(let i=0;i<240;i++){
 const r=rows[i%4],h=[1,7,30][rand(3)],start=T-(2*h+3)*D,at=start+h*D,next=at+h*D,events=[],[p,q]=rand(2)?r.probes:r.probes.slice().reverse();
 const add=(id,time,g=good,kind='answer',purpose=id.startsWith('@kf:probe.')?'holdout':'practice')=>events.push({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'47100000-0000-4000-8000-'+(events.length+1).toString(16).padStart(12,'0'),kind,x:id,time,...(kind==='answer'?g:{})}});
 add(r.prerequisites.foundation,start-D);add(r.prerequisites.context,start);
 const mode=i%8;let f=true,s=true,first=good,second=good;
 if(mode===1){add(p.id,at,wrong);first=wrong;}
 else if(mode===2){add(p.id,at,good,'skip');f=false;}
 else if(mode===3){add(p.id,at,help);f=false;}
 else if(mode===4){add(p.id,at-1);f=false;}
 else add(p.id,at);
 if(mode===5){add(r.prerequisites.foundation,at,wrong,'answer','exam');f=false;s=false;}
 if(mode===6){add(p.id,at+1);s=false;}
 if(mode===7)second=wrong;
 add(q.id,next,second);
 const opts={now:T,minimumHorizon:h,routes:[r.routeId]},l=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger,review=P.review(l,opts),row=review.rows[0],plan=P.plan(l,opts);
 a.equal(row.probes.find(x=>x.id===p.id).qualified,f);a.equal(row.probes.find(x=>x.id===q.id).qualified,s);a.equal(row.qualified,Number(f)+Number(s));a.equal(row.passed,Number(f&&first.ok)+Number(s&&second.ok));
 a.deepEqual(review,old.productiveAssessment.review(l,opts));a.deepEqual(plan,old.productiveAssessment.plan(l,opts));a.deepEqual(P.plan({...l,outcomes:[...l.outcomes].reverse()},opts),plan);a.deepEqual(plan.selected,[]);
 if(row.qualified===2)both++;else if(row.qualified===1)one++;else none++;
}
console.log(JSON.stringify({histories:240,exactEvidenceParity:true,independentTimeAndOutcomeOracle:true,bothQualified:both,oneQualified:one,noQualified:none}));
