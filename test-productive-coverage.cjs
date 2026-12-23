'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,P=k.productiveCoverage,D=86400000,T=200*D;
const good={ok:true,rate:'good',assisted:false},wrong={ok:false,rate:'again',assisted:false},help={ok:true,rate:'hard',assisted:true};
const evt=(x,n,time,g=good,kind='answer',purpose=x.startsWith('@kf:probe.')?'holdout':'practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'49000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind,x,time,...(kind==='answer'?g:{})}});
const ledger=(events,now=T)=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now}).ledger;
const review=(events,opts={})=>P.review(ledger(events,opts.now??T),{now:T,...opts});
const rows=review([]).rows,newRows=rows.filter(q=>q.probes[0].generation==='p490');
const answers=[['かう','買う','かいます'],['おきる','起きる','おきます'],['する','する','します'],['よまない','読まない','よまなかった'],['あびない','浴びない','あびません'],['こない','来ない','きない'],['かいた','書いた','かいて'],['みた','見た','みて'],['いった','行った','いいた']];
const prepared=(r,at)=>[evt(r.prerequisites.foundation,1,at-D),evt(r.prerequisites.context,2,at)];
t('0.49 nine isolated authored productive goldens and lesson gates',()=>{
 a.equal(rows.length,7);a.equal(rows.flatMap(r=>r.probes).length,24);a.equal(newRows.length,3);a.equal(review([],{lesson:7}).rows.length,4);a.equal(review([],{lesson:8}).rows.length,6);
 a.equal(k.productiveAssessment.reviewLongitudinal(S.emptyOutcomeLedger(),{now:T}).rows.length,4);
 a.deepEqual([k.novelAssessment.catalogue().length,k.scenarioAssessment.catalogue().length,k.productiveAssessment.catalogue().length],[8,6,8]);
 for(const [i,p] of P.catalogue().entries()){
  const [kana,kanji,bad]=answers[i],q=P.question(p.id);a.equal(q.format,'text');a.deepEqual(Object.keys(q),['id','lesson','skill','format','prompt']);a.equal(k.exam.item(p.id),null);a.equal(k.productiveAssessment.question(p.id),null);a.equal(k.novelAssessment.question(p.id),null);a.equal(k.scenarioAssessment.question(p.id),null);
  for(const x of [kana,kanji,'　'+kana.normalize('NFD')+' '])a.equal(P.grade(p.id,x,{assisted:false}).correct,true,p.id);
  for(const x of [bad,kana.split('').join(' '),kana+'。',kana+'です',null,[],kana.repeat(513)])a.equal(P.grade(p.id,x,{assisted:false}).correct,false,p.id);
  a.equal(P.grade(p.id,kana,{assisted:true}).unassisted,false);a.throws(()=>P.grade(p.id,kana,{}));
  a.throws(()=>S.validateOutcome(evt(p.id,1,T,good,'answer','practice'),{now:T}));a.throws(()=>S.validateOutcome({...evt(p.id,1,T),lesson:p.lesson-1},{now:T}));
 }
 a.throws(()=>review([],{lesson:7,routes:['dictionary-form']}));a.throws(()=>review([],{routes:['unknown']}));
});
t('0.49 independent first encounters and all three horizon boundaries',()=>{
 for(const r of newRows)for(const d of [1,7,30]){
  const opts={routes:[r.routeId],minimumHorizon:d},ids=r.probes.map(p=>p.id),start=T-3*d*D,base=prepared(r,start),events=ids.map((x,i)=>evt(x,3+i,start+(i+1)*d*D));
  const l=ledger([...base,...events]),x=P.review(l,{now:T,...opts}).rows[0];a.equal(x.passed,3);a.equal(x.cleanSpanMs,2*d*D);a.deepEqual(x.horizons.map(h=>h.passed),[1,7,30].map(h=>h<=d?3:0));a.equal(x.status,'multiple-clean');
  const short=review([...base,evt(ids[0],3,start+d*D-1)],opts).rows[0];a.equal(short.qualified,0);
  a.deepEqual(P.review({...l,outcomes:l.outcomes.slice().reverse()},{now:T,...opts}),P.review(l,{now:T,...opts}));
 }
});
t('0.49 prior exposure, assistance, negative exam, simultaneous and duplicate replay',()=>{
 for(const r of newRows){const [p,q,z]=r.probes.map(x=>x.id),base=prepared(r,T-90*D),opts={routes:[r.routeId],minimumHorizon:30},row=events=>review([...base,...events],opts).rows[0];
  a.equal(row([evt(p,3,T-60*D,good,'exposure'),evt(p,4,T-30*D),evt(q,5,T,wrong)]).probes[0].firstOutcome,'exposure');
  a.equal(row([evt(p,3,T-60*D,help),evt(q,4,T-30*D),evt(z,5,T)]).passed,2);
  a.equal(row([evt(p,3,T-60*D,wrong),evt(p,4,T-30*D),evt(q,5,T)]).status,'mixed-qualified');
  a.equal(row([evt(p,3,T-60*D),evt(q,4,T-60*D),evt(z,5,T)]).passed,1);
  a.equal(row([evt(p,3,T-60*D),evt(r.prerequisites.foundation,4,T-30*D,wrong,'answer','exam'),evt(q,5,T)]).prerequisites.prepared,false);
  const event=evt(p,3,T-60*D),l=ledger([...base,event]);a.equal(S.reconcileOutcomeBatch(l,[event],{now:T}).duplicates,1);
 }
});
module.exports={evt,ledger,review,rows,newRows,prepared,T,D,good,wrong,help,answers};
