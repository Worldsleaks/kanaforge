'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,P=k.productiveCoverageV2,D=86400000,T=200*D;
const good={ok:true,rate:'good',assisted:false},wrong={ok:false,rate:'again',assisted:false},help={ok:true,rate:'hard',assisted:true};
const evt=(x,n,time,g=good,kind='answer',purpose=x.startsWith('@kf:probe.')?'holdout':'practice',lesson=12)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson,purpose,event:{id:'50000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind,x,time,...(kind==='answer'?g:{})}});
const ledger=(events,now=T)=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now}).ledger;
const review=(events,opts={})=>P.review(ledger(events,opts.now??T),{now:T,...opts});
const rows=review([]).rows,newRows=rows.filter(q=>q.probes[0].generation==='p500'),prepared=(r,at)=>[evt(r.prerequisites.foundation,1,at-D),evt(r.prerequisites.context,2,at)];
const answers=[['たかくない','高くない','たかいくない'],['さむくない','寒くない','さむくなかった'],['おいしかった','おいしかった','おいしいかった'],['よかった','良かった','いいかった'],
 ['ゆうめいなみせ','有名な店','ゆうめいみせ'],['しんせつなひと','親切な人','しんせつのひと'],['きれいでした','きれいでした','きれいなでした'],['にぎやかでした','にぎやかでした','にぎやかかった'],
 ['すしがすきです','寿司が好きです','すしをすきです'],['ねこがすきです','猫が好きです','ねこはすきです'],['おんがくがすきです','音楽が好きです','おんがくがすきでした'],['えいががすきです','映画が好きです','えいががきらいです'],
 ['バスよりでんしゃのほうがはやいです','バスより電車のほうが速いです','でんしゃよりバスのほうがはやいです'],['ふゆよりはるのほうがあたたかいです','冬より春のほうが暖かいです','はるよりふゆのほうがあたたかいです'],['うみよりやまのほうがすきです','海より山のほうが好きです','やまよりうみのほうがすきです'],['みずよりコーヒーのほうがすきです','水よりコーヒーのほうが好きです','コーヒーよりみずのほうがすきです']];
const manifest=version=>({schemaVersion:'1.0.0',kind:'bridge-consumer-manifest',engine:'kotobabridge',engineVersion:version,curriculumVersion:'1.0.0',mapping:S.contractInfo().mapping,contracts:{course:'1.0.0',contextRequest:'1.0.0',practiceHandoff:'1.0.0',reader:'1.0.0',gamePack:'1.0.0',grammarV1:'1.0.0',grammarV2:'2.0.0',dialogue:'1.0.0'},limits:{handoffBytes:4096}});
const hand=(concepts,at=T)=>({schemaVersion:'1.0.0',kind:'practice-context',requestId:'00000000-0000-4000-8000-000000000001',createdAt:at,source:'reader',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',context:{schemaVersion:'1.0.0',mappingVersion:'1.0.0',selectionCount:concepts.length,conceptIds:concepts,limitations:['Explicit candidate associations only, not a diagnosis of a difficulty.','No text, candidate identity, spans, learner history or practice credit is included.']}});
const journeyOptions=(now=T)=>({now,lesson:5,engineVersion:'0.26.0',eventIds:['50010000-0000-4000-8000-000000000001','50010000-0000-4000-8000-000000000002'],minimumHorizon:7,limit:4});
t('0.50 sixteen new grammar prompts, eleven routes, lesson gating and legacy isolation',()=>{
 a.equal(rows.length,11);a.equal(rows.flatMap(r=>r.probes).length,40);a.equal(newRows.length,4);a.equal(P.catalogue().length,25);a.equal(k.productiveCoverage.catalogue().length,9);a.equal(k.productiveCoverage.review(S.emptyOutcomeLedger(),{now:T}).rows.length,7);
 const cat=P.catalogue().filter(q=>q.id.includes('.p500.'));a.equal(cat.length,16);
 for(const [i,p] of cat.entries()){
  const [kana,kanji,bad]=answers[i],q=P.question(p.id);a.equal(q.format,'text');a.deepEqual(Object.keys(q),['id','lesson','skill','format','prompt']);a.equal(k.exam.item(p.id),null);a.equal(k.productiveCoverage.question(p.id),null);
  for(const x of [kana,kanji,'　'+kana.normalize('NFD')+' '])a.equal(P.grade(p.id,x,{assisted:false}).correct,true,p.id);
  for(const x of [bad,kana.split('').join(' '),kana+'。',null,[]])a.equal(P.grade(p.id,x,{assisted:false}).correct,false,p.id);
  a.throws(()=>P.grade(p.id,kana,{}));a.throws(()=>S.validateOutcome(evt(p.id,1,T,good,'answer','practice'),{now:T}));
  a.throws(()=>S.validateOutcome({...evt(p.id,1,T),lesson:p.lesson-1},{now:T}));
 }
 a.equal(review([],{lesson:5}).rows.length,5);a.equal(review([],{lesson:9}).rows.length,10);
});
t('0.50 exact independent horizons, holdout plan and later conflict',()=>{
 for(const r of newRows)for(const d of [1,7,30]){
  const opts={routes:[r.routeId],minimumHorizon:d},ids=r.probes.map(p=>p.id),start=T-4*d*D,base=prepared(r,start),events=ids.map((x,i)=>evt(x,3+i,start+(i+1)*d*D));
  const l=ledger([...base,...events]),x=P.review(l,{now:T,...opts}).rows[0];a.equal(x.passed,4);a.equal(x.cleanSpanMs,3*d*D);
  a.equal(P.plan(ledger(base),{now:start+d*D-1,...opts}).selected.length,0);a.equal(P.plan(ledger(base),{now:start+d*D,...opts}).selected[0].id,ids[0]);
  a.deepEqual(P.plan(ledger(base),{now:start+d*D,...opts,reserved:[ids[0]]}).selected,[]);
  a.equal(review([...base,evt(ids[0],3,start+d*D-1)],opts).rows[0].qualified,0);
 }
});
t('0.50 confirmed reading is explicit exposure only and blocks premature independent assessment',()=>{
 const concepts=['g1.l05.i-adjectives','g1.l05.na-adjectives'],h=hand(concepts),m=manifest('0.26.0'),o=journeyOptions(),i=newRows[0],n=newRows[1],base=[...prepared(i,T-30*D),evt(n.prerequisites.foundation,3,T-31*D),evt(n.prerequisites.context,4,T-30*D)],l=ledger(base);
 const proposal=P.planReadingJourney(l,h,m,o);a.equal(proposal.status,'record-exposure-first');a.equal(proposal.plan,null);a.equal(proposal.exposures.length,2);a.ok(proposal.exposures.every(x=>x.event.kind==='exposure'));
 const next=S.reconcileOutcomeBatch(l,proposal.exposures,{now:T}).ledger;const ready=P.planReadingJourney(next,h,m,o);a.equal(ready.status,'ready');a.deepEqual(ready.plan.selected,[]);a.ok(ready.plan.rows.every(x=>x.waitingMs===7*D));a.equal(l.outcomes.length,4);
 const later=P.planReadingJourney(next,h,m,{...o,now:T+7*D});a.equal(later.plan.selected.length,2);a.ok(later.plan.selected.every(x=>x.purpose==='holdout'));
 a.equal(S.reconcileOutcomeBatch(next,proposal.exposures,{now:T}).duplicates,2);
 const raw=proposal.exposures[0];a.throws(()=>S.validateOutcome({...raw,event:{...raw.event,kind:'answer',...good}},{now:T}));a.throws(()=>S.validateOutcome({...raw,purpose:'holdout'},{now:T}));
 a.equal(P.planReadingJourney(l,h,manifest('0.25.1'),o).reason,'incompatible-manifest');a.equal(P.planReadingJourney(l,{kind:'editorial-discourse-variants-review'},m,o).reason,'invalid-handoff');
 a.throws(()=>P.planReadingJourney(l,h,m,{...o,eventIds:[o.eventIds[0],o.eventIds[0]]}));
});
module.exports={evt,ledger,review,rows,newRows,prepared,T,D,good,wrong,help,answers,manifest,hand,journeyOptions};
t('0.50.1 focused plans protect out-of-scope quiet windows, reservations in both directions',()=>{
 const d=rows.find(r=>r.routeId==='dictionary-form'),n=rows.find(r=>r.routeId==='short-negative'),l=ledger(prepared(d,T-1)),opts={now:T,lesson:8,routes:[n.routeId]};
 const plan=P.plan(l,opts);a.ok(!plan.selected.some(q=>q.id===n.prerequisites.context));a.ok(plan.selected.some(q=>q.id===n.prerequisites.foundation));
 const reserved=P.plan(S.emptyOutcomeLedger(),{...opts,reserved:[d.probes[1].id]});a.deepEqual(reserved.selected,[]);
 const pref=newRows[2],comp=newRows[3],base=prepared(pref,T-1);
 const withComparison=ledger([...base,evt(comp.probes[2].id,3,T)]);a.equal(P.review(withComparison,{now:T,routes:[pref.routeId]}).rows[0].waitingMs,7*D);
 const cat=P.auditCatalogue();a.equal(cat.coveredConcepts.length,11);a.equal(cat.uncoveredConcepts.length,25);a.equal(cat.difficulty,'not-calibrated');a.equal(cat.routes.find(q=>q.routeId===pref.routeId).otherRouteCues.find(q=>q.routeId===comp.routeId).count,2);
 a.ok(!JSON.stringify(cat).includes('すきです'));
});
t('0.50.1 stable reader event IDs across host lesson progression and strict reservation input',()=>{
 const concepts=['g1.l05.i-adjectives','g1.l05.na-adjectives'],h=hand(concepts),m=manifest('0.26.0'),o=journeyOptions();
 const first=P.planReadingJourney(S.emptyOutcomeLedger(),h,m,{...o,lesson:7});a.ok(first.exposures.every(x=>x.lesson===5));
 const legacy=first.exposures.map(x=>({...x,lesson:7})),l=ledger(legacy);
 a.equal(P.planReadingJourney(l,h,m,{...o,lesson:8}).status,'ready');
 a.throws(()=>P.planReadingJourney(S.emptyOutcomeLedger(),h,m,{...o,reserved:['a','a']}),/reservations/);
 a.throws(()=>P.planReadingJourney(l,h,m,{...o,eventIds:[o.eventIds[1],o.eventIds[0]]}),/Conflicting/);
});
t('0.50.1 deterministic 240 histories of independent, early, assisted, exposed and repeated production',()=>{
 for(let i=0;i<240;i++){
  const r=newRows[i%4],d=[1,7,30][i%3],at=T-125*D,base=prepared(r,at),events=[...base];
  for(let j=0;j<4;j++){
   const mode=(i+j)%6,id=r.probes[j].id,time=at+(j+1)*d*D;
   events.push(evt(id,j+3,time-(mode===4?1:0),mode===1?wrong:mode===2?help:good,mode===3?'exposure':'answer'));
  }
  if(i%2)events.push(evt(r.probes[0].id,8,T,wrong));
  const l=ledger(events),opts={now:T,minimumHorizon:d,routes:[r.routeId]},fresh=P.review(l,opts),audit=P.audit(l,opts);
  a.deepEqual(audit.review,fresh);a.ok(fresh.rows[0].passed<=fresh.rows[0].qualified);a.ok(fresh.rows[0].qualified<=4);
  a.deepEqual(P.plan(l,opts).selected,[]);a.equal(fresh.rows[0].probes[0].firstAt,events[2].event.time);
 }
});
