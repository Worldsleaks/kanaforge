'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('./index.cjs'),old=require(path.resolve(process.argv[2],'index.cjs')),S=k.stackIntegration,P=k.productiveCoverageV2,D=86400000,T=200*D;
a.equal(k.version,'0.51.0');a.equal(old.version,'0.50.1');a.deepEqual(P.catalogue(),old.productiveCoverageV2.catalogue());a.deepEqual(P.auditCatalogue(),old.productiveCoverageV2.auditCatalogue());a.deepEqual(S.contractInfo(),old.stackIntegration.contractInfo());
const rows=P.review(S.emptyOutcomeLedger(),{now:T}).rows,good={ok:true,rate:'good',assisted:false},wrong={ok:false,rate:'again',assisted:false},help={ok:true,rate:'hard',assisted:true};
for(let i=0;i<360;i++){
 const r=rows[i%11],d=[1,7,30][i%3],opts={now:T,minimumHorizon:d,routes:[r.routeId]},start=T-150*D,events=[];
 const add=(x,time,g=good,kind='answer',purpose=x.startsWith('@kf:probe.')?'holdout':'practice')=>events.push({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'51010000-0000-4000-8000-'+(events.length+1).toString(16).padStart(12,'0'),kind,x,time,...(kind==='answer'?g:{})}});
 add(r.prerequisites.foundation,start-D);add(r.prerequisites.context,start);
 for(const [j,p] of r.probes.entries()){if(i%3===0&&j>1)break;const mode=(i+j)%5;add(p.id,start+(j+1)*d*D,mode===1?wrong:mode===2?help:good,mode===3?'exposure':'answer');}
 const l=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger;
 for(const fn of ['review','audit','plan'])a.deepEqual(P[fn](l,opts),old.productiveCoverageV2[fn](l,opts));
}
console.log('360 exact differential V2 histories; old catalogue and contract preserved');
