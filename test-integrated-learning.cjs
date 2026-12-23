'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),P=k.integratedLearning,S=k.stackIntegration,D=86400000,T=200*D,vm=require('node:vm'),fs=require('node:fs');
const newCat=P.catalogue().filter(q=>q.generation==='p510');
const expected=[
 'いしゃですか','にほんじんですか','これはなんですか','あのひとはだれですか',
 'わたしのほん','たなかさんのとけい','ははのくるま','せんせいのかばん',
 'がっこうではありません','いしゃじゃないです','わたしもがくせいです','これもほんです',
 'すわってもいいですか','とってもいいですか','しめてください','かいてください',
 'いちばんやすいです','いちばんはやいです','さむくなりました','しずかになりました',
 'りょこうするつもりです','かえるつもりです','かわないつもりです','はたらかないつもりです',
 'のみたいです','ききたいです','おきたくないです','いきたかったです',
 'よんだりかいたりします','およいだりはしったりします','かったりとったりしました','やすんだりねたりしました',
 'りょこうしたことがあります','およいだことがあります','うたったことがありません','りょうりしたことがありません',
 'さむいんです','べんきょうするんです','しずかなんです','にちようびなんです',
 'やすんだほうがいいです','はしらないほうがいいです','たべすぎました','たかすぎます',
 'かかなければなりません','べんきょうしなくてはいけません','かわなくてもいいです','こなくてもいいです'
];
const bad=[
 'いしゃです','にほんじんだか','これがなんですか','あのひとはだれです',
 'わたしをほん','たなかさんがとけい','はははくるま','せんせいかばん',
 'がっこうではあります','いしゃです','わたしはがくせいです','これはほんです',
 'すわるもいいですか','とるもいいですか','しめるください','かくください',
 'いちばんやすかったです','いちばんはやくです','さむいになりました','しずかくなりました',
 'りょこうしますつもりです','かえりますつもりです','かうつもりです','はたらくつもりです',
 'のむたいです','きくたいです','おきたいです','いきたいです',
 'よんでかいてします','およいだりはしったりしました','かったりとったりします','やすむたりねるたりしました',
 'りょこうすることがあります','およぐことがあります','うたったことがあります','りょうりしたことがあります',
 'さむいなんです','べんきょうしますんです','しずかんです','にちようびんです',
 'やすむほうがいいです','はしるほうがいいです','たべるすぎました','たかいすぎます',
 'かくなければなりません','べんきょうするなくてはいけません','かわなければなりません','こなければなりません'
];
const keys=new Map(newCat.map((p,i)=>[p.id,expected[i]])),uuid=n=>'51000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),
 opts=(now=T)=>({now,lesson:12,engineVersion:'0.27.0',minimumHorizon:7,limit:12}),manifest=()=>({schemaVersion:'1.0.0',kind:'integrated-learning-manifest',engine:'kotobabridge',engineVersion:'0.27.0',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',mappingVersion:'3.0.0',conceptIds:P.contractInfo().conceptIds,limits:{selections:12,handoffBytes:4096}}),
 hand=(focus,exposed=focus,n=1,at=T)=>({schemaVersion:'1.0.0',kind:'integrated-reading-context',engineVersion:'0.27.0',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',mappingVersion:'3.0.0',requestId:uuid(n),createdAt:at,focusConceptIds:focus.slice().sort(),exposedConceptIds:exposed.slice().sort()});
const empty=()=>S.emptyOutcomeLedger(),commit=(l,events,now=T)=>S.reconcileOutcomeBatch(l,events,{now}).ledger;
const answer=(id,text,n,time,assisted=false)=>P.answerOutcome(id,text,{eventId:uuid(n),time,now:time,assisted}).outcome,
 prep=(id,n,time)=>answer(id,k.exam.item(id).answers[0],n,time);
const rows=P.review(empty(),{now:T}).rows,newRows=rows.filter(q=>q.probes[0].generation==='p510');
t('0.51 entire catalogue, 48 new strict authored answers and wrong grammatical contrasts, all old presentations',()=>{
 a.equal(P.catalogue().length,88);a.equal(newCat.length,48);a.equal(rows.length,23);a.equal(newRows.length,12);a.equal(k.productiveCoverageV2.review(empty(),{now:T}).rows.length,11);
 const audit=P.auditCatalogue();a.equal(audit.coveredConcepts.length,23);a.equal(audit.uncoveredConcepts.length,13);a.equal(audit.mappedConceptIds.length,29);a.equal(audit.difficulty,'not-calibrated');
 for(const p of P.catalogue()){const q=P.question(p.id);a.equal(q.id,p.id);a.equal(q.format,'text');a.ok(!Object.hasOwn(q,'answers')&&!Object.hasOwn(q,'hint')&&!Object.hasOwn(q,'explanation'));a.equal(k.exam.item(p.id),null);}
 for(const [i,p] of newCat.entries()){
  const id=p.id,g=P.answerOutcome(id,expected[i],{eventId:uuid(i+2),time:T,now:T,assisted:false});
  a.equal(g.grade.correct,true,id);a.equal(g.outcome.event.ok,true);a.equal(g.outcome.purpose,'holdout');a.equal(g.outcome.lesson,p.lesson);
  a.equal(P.grade(id,'　'+expected[i]+' ',{assisted:false}).correct,true);
  for(const x of [bad[i],expected[i].split('').join(' '),expected[i]+'。',null,[]])a.equal(P.grade(id,x,{assisted:false}).correct,false,id+':'+x);
  a.equal(P.answerOutcome(id,expected[i],{eventId:uuid(i+2),time:T,now:T,assisted:true}).outcome.event.rate,'hard');
  a.throws(()=>P.grade(id,expected[i],{}));a.throws(()=>S.validateOutcome({...g.outcome,purpose:'practice'},{now:T}));
 }
 a.throws(()=>P.answerOutcome('unknown','a',{eventId:uuid(999),time:T,now:T,assisted:false}));
});
t('0.51 single canonical reading receipt, focus/exposure separation, replay and collision guards',()=>{
 const i='g1.l05.i-adjectives',n='g1.l05.na-adjectives',future='g1.l12.obligation',h=hand([i],[i,n,future]),m=manifest(),o={...opts(),lesson:5},a0=P.journey(empty(),h,m,o);
 a.equal(a0.status,'record-exposure-first');a.equal(a0.exposure.event.id,h.requestId);a.equal(a0.exposure.lesson,12);a.equal(a0.exposure.event.kind,'exposure');a.equal(a0.plan,null);a.equal(a0.exposedConceptIds.length,3);
 const l=commit(empty(),[a0.exposure]),b=P.journey(l,h,m,o);a.equal(b.status,'ready');a.equal(b.exposure,null);a.equal(l.outcomes.length,1);a.equal(b.plan.rows.length,1);a.equal(b.plan.rows[0].routeId,'i-adjective-inflection');
 a.deepEqual(P.journey(l,h,m,{...o,lesson:8}).focusConceptIds,[i]);
 a.equal(S.reconcileOutcomeBatch(l,[a0.exposure],{now:T}).duplicates,1);
 for(const altered of [hand([n],[i,n,future]),hand([i],[i,n]),{...h,createdAt:T-1}])a.throws(()=>P.journey(l,altered,m,o),/Conflicting integrated reading identity/);
 for(const altered of [{...a0.exposure,lesson:5},{...a0.exposure,purpose:'exam'},{...a0.exposure,event:{...a0.exposure.event,kind:'answer',ok:true,rate:'good',assisted:false}},{...a0.exposure,event:{...a0.exposure.event,x:'@kf:cue.bundle.v1.00000000.00000001'}},{...a0.exposure,event:{...a0.exposure.event,x:a0.exposure.event.x+'\n'}}])a.throws(()=>S.validateOutcome(altered,{now:T}));
 a.equal(P.journey(empty(),h,{...m,conceptIds:m.conceptIds.slice(1)},o).status,'unavailable');
 a.equal(P.journey(empty(),{...h,createdAt:T+1},m,o).reason,'invalid-handoff');
 a.equal(P.journey(empty(),hand([future]),m,o).reason,'concept-outside-lesson');
 a.throws(()=>P.journey(empty(),h,m,{...o,reserved:['a','a']}));
 const no=hand(['g1.l02.location'],undefined,88);const rec=P.journey(empty(),no,m,o);a.equal(P.journey(commit(empty(),[rec.exposure]),no,m,o).status,'no-covered-route');
});
t('0.51 exposure of an unselected concept resets quiet windows, not prerequisites; V2 remains compatible',()=>{
 const i=rows.find(r=>r.routeId==='i-adjective-inflection'),n=rows.find(r=>r.routeId==='na-adjective-use'),l=commit(empty(),[prep(i.prerequisites.foundation,11,T-31*D),prep(i.prerequisites.context,12,T-30*D),prep(n.prerequisites.foundation,13,T-31*D+1),prep(n.prerequisites.context,14,T-30*D+1)]);
 const h=hand([i.concept],[i.concept,n.concept],100),p=P.journey(l,h,manifest(),opts()),next=commit(l,[p.exposure]),r=P.review(next,{now:T,routes:[i.routeId,n.routeId]});
 a.ok(r.rows.every(q=>q.waitingMs===7*D&&q.prerequisites.prepared));a.equal(P.journey(next,h,manifest(),opts()).plan.selected.length,0);
 a.ok(k.productiveCoverageV2.review(next,{now:T,routes:[i.routeId,n.routeId]}).rows.every(q=>q.waitingMs===7*D));
 const fresh=P.review(commit(empty(),[p.exposure]),{now:T,routes:[i.routeId,n.routeId]});a.ok(fresh.rows.every(q=>!q.prerequisites.prepared&&q.passed===0));
 const early=answer(n.probes[0].id,'ゆうめいなみせ',15,T+7*D-1),earlyLedger=commit(next,[early],T+7*D-1);a.equal(P.review(earlyLedger,{now:T+7*D-1,routes:[n.routeId]}).rows[0].probes[0].reason,'quiet-interval-too-short');
});
t('0.51 exact 1/7/30-day horizons, immutable first encounters and scoped reservations across 12 routes',()=>{
 for(const r of newRows)for(const d of [1,7,30]){
  const at=T-4*d*D,base=[prep(r.prerequisites.foundation,2,at-D),prep(r.prerequisites.context,3,at)],o={now:T,routes:[r.routeId],minimumHorizon:d},ids=r.probes.map(p=>p.id),l=commit(empty(),base);
  a.equal(P.plan(l,{...o,now:at+d*D-1}).selected.length,0);a.equal(P.plan(l,{...o,now:at+d*D}).selected[0].id,ids[0]);a.deepEqual(P.plan(l,{...o,reserved:[ids[0]]}).selected,[]);
  const events=ids.map((id,j)=>answer(id,keys.get(id),j+4,at+(j+1)*d*D)),r2=P.review(commit(l,events),o).rows[0];a.equal(r2.passed,4);a.equal(r2.cleanSpanMs,3*d*D);
  const exp=P.exposureOutcome(ids[0],{eventId:uuid(20),time:at+d*D-1,now:at+d*D-1}),contam=commit(l,[exp,events[0]],T),r3=P.review(contam,o).rows[0];a.equal(r3.probes[0].firstOutcome,'exposure');a.equal(r3.qualified,0);
 }
});
t('0.51 360 adversarial ledger histories; pinned browser parity without Node APIs',()=>{
 for(let i=0;i<360;i++){
  const r=newRows[i%12],d=[1,7,30][i%3],at=T-125*D,events=[prep(r.prerequisites.foundation,2,at-D),prep(r.prerequisites.context,3,at)],o={now:T,routes:[r.routeId],minimumHorizon:d};
  for(const [j,p] of r.probes.entries()){const mode=(i+j)%6,time=at+(j+1)*d*D-(mode===4?1:0);events.push(mode===3?P.exposureOutcome(p.id,{eventId:uuid(j+4),time,now:time}):answer(p.id,mode===1?'誤答':keys.get(p.id),j+4,time,mode===2));}
  if(i%2)events.push(answer(r.probes[0].id,'誤答',9,T));
  const l=commit(empty(),events),review=P.review(l,o),audit=P.audit(l,o);
  a.deepEqual(audit.review,review);a.ok(review.rows[0].passed<=review.rows[0].qualified);a.ok(review.rows[0].qualified<=4);a.equal(review.rows[0].probes[0].firstAt,events[2].event.time);
 }
 const browser=vm.runInNewContext(fs.readFileSync(require.resolve('./index.cjs'),'utf8')+'\nKanaForge;',{}),json=x=>JSON.parse(JSON.stringify(x));
 a.deepEqual(json(browser.integratedLearning.catalogue()),P.catalogue());a.deepEqual(json(browser.integratedLearning.auditCatalogue()),P.auditCatalogue());
 const h=hand(['g1.l11.desire']),m=manifest(); // Clone inputs into browser realm.
 const out=vm.runInNewContext(fs.readFileSync(require.resolve('./index.cjs'),'utf8')+'\nKanaForge.integratedLearning.journey(KanaForge.stackIntegration.emptyOutcomeLedger(),JSON.parse(h),JSON.parse(m),JSON.parse(o));',{h:JSON.stringify(h),m:JSON.stringify(m),o:JSON.stringify(opts())});
 a.deepEqual(json(out),P.journey(empty(),h,m,opts()));
});
module.exports={expected,bad,keys,uuid,opts,manifest,hand,empty,commit,answer,prep,T,D,rows,newRows};
t('0.51 directed cross-construction guard outside focus and reservations, old V2 sees new cues',()=>{
 const d=rows.find(r=>r.routeId==='dictionary-form'),i=rows.find(r=>r.routeId==='intention-tsumori'),l=commit(empty(),[prep(d.prerequisites.foundation,11,T-8*D),prep(d.prerequisites.context,12,T-7*D+1)]);
 const plan=P.plan(l,{now:T,routes:[i.routeId]});a.equal(plan.rows[0].action,'protected-other-quiet-window');a.deepEqual(plan.selected,[]);
 const reserved=P.plan(empty(),{now:T,routes:[d.routeId],reserved:[i.probes[0].id]});a.deepEqual(reserved.selected,[]);
 const exposure=P.exposureOutcome(i.probes[0].id,{eventId:uuid(20),time:T,now:T}),next=commit(l,[exposure]);a.equal(P.review(next,{now:T,routes:[d.routeId]}).rows[0].waitingMs,7*D);a.equal(k.productiveCoverageV2.review(next,{now:T,routes:[d.routeId]}).rows[0].waitingMs,7*D);
 const h=hand([i.concept]),pending=P.journey(l,h,manifest(),opts()),read=commit(l,[pending.exposure]);a.equal(P.review(read,{now:T,routes:[d.routeId]}).rows[0].waitingMs,7*D);
 let invoked=0;const trap={toString(){invoked++;throw Error('must not coerce')}};a.equal(P.grade(i.probes[0].id,trap,{assisted:false}).correct,false);a.equal(invoked,0);
});
t('0.51 full batch of 2,048 broad reading receipts: no implicit preparation or grade',()=>{
 const h=hand(['g1.l11.desire'],P.contractInfo().conceptIds),p=P.journey(empty(),h,manifest(),opts()),events=Array.from({length:2048},(_,i)=>({...p.exposure,event:{...p.exposure.event,id:uuid(i+1),time:T-2047+i}})),l=commit(empty(),events);
 const review=P.review(l,{now:T});a.equal(review.ledgerEvents,2048);a.ok(review.rows.every(r=>r.lastCueAt===T&&!r.prerequisites.prepared&&r.passed===0));
 a.equal(S.reconcileOutcomeBatch(l,events,{now:T}).duplicates,2048);
});
