'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,P=k.productiveAssessment,E=k.cumulativeEvidence,D=86400000,T=100*D;
const gold=['たべません','かきません','おきませんでした','ききませんでした','よんで','すすんで','まっています','あびています'];
const kanji=['食べません','書きません','起きませんでした','聞きませんでした','読んで','進んで','待っています','浴びています'];
const bad=['たべます','かくません','おきません','ききました','よみて','すすむて','まちています','あびっていました'];
const good={ok:true,rate:'good',assisted:false},wrong={ok:false,rate:'again',assisted:false},help={ok:true,rate:'hard',assisted:true};
const evt=(id,n,time,g=good,kind='answer',purpose=id.startsWith('@kf:probe.')?'holdout':'practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'47000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind,x:id,time,...(kind==='answer'?g:{})}});
const ledger=(events,now=T)=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now}).ledger;
const review=(events,opts={})=>P.review(ledger(events,opts.now??T),{now:T,...opts});
const rows=review([]).rows;
const pair=(r,h=7)=>{const [p,q]=r.probes.map(x=>x.id),time=T-2*h*D;return {p,q,base:[evt(r.prerequisites.foundation,1,time-D),evt(r.prerequisites.context,2,time)],a:evt(p,3,time+h*D),b:evt(q,4,T)}};
t('0.47 eight authored independent production probes and explicit goldens, no bank/presentation leakage',()=>{
 const cat=P.catalogue();a.equal(cat.length,8);a.equal(new Set(cat.map(q=>q.id)).size,8);a.equal(k.novelAssessment.catalogue().length,8);a.equal(k.scenarioAssessment.catalogue().length,6);
 for(const [i,c] of cat.entries()){
  const q=P.question(c.id);a.equal(q.format,'text');a.equal(q.skill,'production');a.deepEqual(Object.keys(q),['id','lesson','skill','format','prompt']);a.ok(!q.prompt.includes(gold[i]));a.ok(!('answer' in c)&&!('verbClass' in c)&&!('foundation' in c));a.equal(k.exam.item(c.id),null);a.equal(k.novelAssessment.question(c.id),null);a.equal(k.scenarioAssessment.question(c.id),null);
  for(const answer of [gold[i],kanji[i]])a.equal(P.grade(c.id,answer,{assisted:false}).correct,true,c.id);
  a.equal(P.grade(c.id,bad[i],{assisted:false}).correct,false);a.equal(P.grade(c.id,gold[i],{assisted:true}).unassisted,false);
  a.throws(()=>P.grade(c.id,gold[i],{}),TypeError);a.throws(()=>S.validateOutcome(evt(c.id,1,T,good,'answer','practice'),{now:T}),TypeError);
  a.throws(()=>S.validateOutcome({...evt(c.id,1,T),lesson:c.lesson-1},{now:T}),TypeError);
 }
 a.equal(rows.length,4);a.equal(P.question('unknown'),null);a.throws(()=>P.grade('unknown','あ',{assisted:false}),TypeError);
});
t('0.47 independent first outcomes, exact horizons, no promotion of repeated answers',()=>{
 for(const r of rows)for(const h of [1,7,30]){
  const {p,q,base,a:x,b:y}=pair(r,h),opts={routes:[r.routeId],minimumHorizon:h},row=events=>review(events,opts).rows[0];
  a.equal(row([...base,x,y]).status,'paired-clean');a.equal(row([...base,evt(q,3,x.event.time),evt(p,4,T)]).status,'paired-clean');
  a.equal(row([...base,x,evt(q,4,T-1)]).probes[1].qualified,false);
  a.equal(row([...base,evt(p,3,x.event.time,wrong),evt(p,5,x.event.time+1),y]).probes[0].firstOutcome,'incorrect');
  a.equal(row([...base,evt(p,3,x.event.time,good,'skip'),y]).probes[0].qualified,false);
  a.equal(row([...base,x,evt(q,4,x.event.time)]).qualified,0);
  a.equal(row([...base,x,evt(r.prerequisites.foundation,5,T-h*D,wrong,'answer','exam'),y]).probes[1].qualified,false);
  const old=k.novelAssessment.catalogue().find(c=>c.routeId===r.routeId);
  a.equal(row([...base,x,evt(old.id,5,T-1,good,'exposure'),y]).probes[1].qualified,false);
 }
});
t('0.47 new exposure also contaminates old family intervals and reservations; no new planner denominators',()=>{
 for(const r of rows){const {p,q,base,a:x,b:y}=pair(r),old=k.novelAssessment.catalogue().find(c=>c.routeId===r.routeId),l=ledger([...base,evt(p,3,T-1,good,'exposure'),evt(old.id,4,T)]),history=S.historyFromLedger(l,{now:T});
  const oldrow=k.novelAssessment.profile(history,{now:T}).rows.find(c=>c.id===old.id);
  a.deepEqual(oldrow.qualifiedHorizons,[]);a.equal(oldrow.firstOutcome,'clean');
  const prepared=ledger(base),opts={now:T,routes:[r.routeId]};
  a.equal(P.plan(prepared,opts).selected[0].id,p);
  a.deepEqual(P.plan(prepared,{...opts,reserved:[old.id]}).selected,[]);
  a.ok(!k.novelAssessment.plan(S.historyFromLedger(prepared,{now:T}),{now:T,reserved:[p]}).selected.some(c=>c.family===r.family));
  const finished=ledger([...base,x,y]);a.deepEqual(P.plan(finished,opts).selected,[]);
  const before=JSON.stringify(finished);a.deepEqual(P.review({...finished,outcomes:[...finished.outcomes].reverse()},opts),P.review(finished,opts));a.equal(JSON.stringify(finished),before);
  a.equal(E.reviewConceptualRecovery(finished,{now:T,targets:[r.concept]}).rows[0].lastCueAt,T);
 }
 a.throws(()=>P.plan(S.emptyOutcomeLedger(),{now:T,limit:5}),TypeError);a.throws(()=>P.review(S.emptyOutcomeLedger(),{now:T,minimumHorizon:2}),TypeError);
});
module.exports={gold,kanji,bad,evt,ledger,review,rows,pair,T,D,good,wrong,help};
t('0.47.1 exact one-verb grading rejects internal separators and trailing punctuation; accepts NFC and outer whitespace',()=>{
 for(const [i,c] of P.catalogue().entries()){
  const form=gold[i];for(const response of [form.split('').join(' '),form.split('').join('、'),form+'。',form+'!',form.slice(0,1)+'\u200b'+form.slice(1),form+'です',null,[],form.repeat(513)])a.equal(P.grade(c.id,response,{assisted:false}).correct,false,c.id);
  for(const response of ['　'+form+' ',form.normalize('NFD'),kanji[i].normalize('NFD')])a.equal(P.grade(c.id,response,{assisted:false}).correct,true,c.id);
 }
});
t('0.47.1 editorial comparability and normalized answer overlap audit; no keys in report',()=>{
 const r=P.auditCatalogue();a.equal(r.rows.length,4);a.equal(r.rows.filter(q=>q.comparability==='cross-class-contrast').length,3);a.equal(r.rows.filter(q=>q.comparability==='same-class-different-lexeme').length,1);
 a.equal(r.rows.flatMap(q=>q.items).reduce((n,q)=>n+q.ordinaryAnswerOverlaps,0),8);
 a.equal(r.rows.flatMap(q=>q.items).reduce((n,q)=>n+q.olderProbeAnswerOverlaps,0),0);
 for(const q of r.rows){a.equal(q.difficulty,'editorial-only');a.ok(q.extendedCueCount>=q.mappedCueCount);a.equal(q.items.length,2);a.ok(q.items.every(x=>x.declaredDifficulty===2&&x.acceptedSpellings===2));}
 const string=JSON.stringify(r);for(const x of [...gold,...kanji])a.ok(!string.includes(x));a.deepEqual(P.auditCatalogue(),r);
 // A known ordinary answer overlap is a cue, not independent evidence.
 const target=rows.find(q=>q.routeId==='te-mu'),{p,q,base,a:x,b:y}=pair(target),overlap='@kf:verb.yomu.te',opts={now:T,routes:[target.routeId]};
 a.equal(k.exam.item(overlap).answers[0],'よんで');
 a.deepEqual(P.plan(ledger(base),{...opts,reserved:[overlap]}).selected,[]);
 a.equal(P.review(ledger([...base,x,evt(overlap,5,T-1),y]),opts).rows[0].probes[1].qualified,false);
});
