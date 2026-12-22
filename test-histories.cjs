'use strict';
// Deterministic synthetic histories; independently specified outcome and
// boundary expectations. No real learner data or efficacy claims.
const test=require('node:test'),assert=require('node:assert/strict'),k=require('./index.cjs');
const D=86400000,H=[1,7,30],routes=k.reinforcement.catalogue(),probes=k.novelAssessment.catalogue();
const event=(x,id,time,extra={})=>({id,x,kind:'answer',time,ok:true,rate:'good',assisted:false,...extra});
const threshold=ms=>H.filter(d=>d*D<=ms);
const row=(p,id)=>p.rows.find(r=>r.id===id);
const opts=now=>({now,lesson:12,stage:'beginner'});
const variants=[
 {name:'correct',extra:{},state:'clean',practice:1,independent:1,pass:1,first:'clean'},
 {name:'wrong',extra:{ok:false,rate:'again'},state:'incorrect',practice:1,independent:1,pass:0,first:'incorrect'},
 {name:'assisted-correct',extra:{assisted:true,rate:'hard'},state:'assisted',practice:1,independent:0,pass:0,first:'assisted'},
 {name:'assisted-wrong',extra:{assisted:true,ok:false,rate:'again'},state:'assisted',practice:1,independent:0,pass:0,first:'assisted'},
 {name:'contradictory',extra:{ok:true,rate:'again'},state:'unconfirmed',practice:0,independent:0,pass:0,first:'unconfirmed'},
 {name:'bad-rate',extra:{rate:'invalid'},state:'unconfirmed',practice:0,independent:0,pass:0,first:'unconfirmed'},
 {name:'bad-method',extra:{method:'wrong'},state:'unconfirmed',practice:0,independent:0,pass:0,first:'unconfirmed'},
 {name:'exam-correct',extra:{exam:true},state:'clean',practice:0,independent:0,pass:0,first:'exposure'},
 {name:'exam-wrong',extra:{exam:true,ok:false,rate:'again'},state:'unconfirmed',practice:0,independent:0,pass:0,first:'exposure'},
 {name:'skip',extra:{kind:'skip'},state:'clean',practice:0,independent:0,pass:0,first:'exposure'},
 {name:'exposure',extra:{kind:'exposure'},state:'clean',practice:0,independent:0,pass:0,first:'exposure'}
];
test('0.30.1 exhaustive contextual boundary/outcome matrix',()=>{
 let cases=0;
 for(const r of routes)for(const id of r.contexts)for(const d of H)for(const delta of [-1,0,1])for(const v of variants){
  const t=d*D+delta,h=[event(id,'base',0),event(id,'next',t,v.extra)],o=opts(t),p=k.contextAssessment.profile(h,o),q=row(p,id);
  const msg=[r.id,id,d,delta,v.name].join('/');
  assert.equal(q.state,v.state,msg);assert.equal(q.attempts,1+v.practice,msg);assert.equal(q.observations,2,msg);
  for(const period of H){const hit=threshold(t).includes(period);assert.equal(q.horizons[period].attempts,hit?v.independent:0,msg);
   assert.equal(q.horizons[period].successes,hit?v.pass:0,msg);assert.equal(q.horizons[period].current,Boolean(hit&&v.pass),msg);}
  assert.deepEqual(k.contextAssessment.profile([h[1],h[0],h[1]],o),p,msg);cases++;
 }
 assert.equal(cases,1188);console.log('context outcome/boundary histories:',cases);
});
test('0.30.1 exhaustive first-encounter outcome/threshold matrix; repeats never rescue',()=>{
 let cases=0;
 for(const r of probes)for(const d of H)for(const delta of [-1,0,1])for(const v of variants){
  const t=d*D+delta,base=[event(r.foundation,'f',0),event(r.context,'c',0)];
  const first=event(r.id,'first',t,v.extra),retry=event(r.id,'retry',t+31*D),h=[...base,first,retry],o=opts(t+31*D);
  const p=k.novelAssessment.profile(h,o),q=row(p,r.id),msg=[r.id,d,delta,v.name].join('/');
  assert.equal(q.firstOutcome,v.first,msg);assert.equal(q.observations,2,msg);
  assert.deepEqual(q.qualifiedHorizons,v.independent?threshold(t):[],msg);assert.deepEqual(q.eligibleHorizons,[],msg);
  for(const period of H){const hit=threshold(t).includes(period);assert.equal(p.totals.horizons[period].attempted,hit?v.independent:0,msg);
   assert.equal(p.totals.horizons[period].passed,hit?v.pass:0,msg);}
  assert.deepEqual(k.novelAssessment.profile([retry,first,base[1],base[0],first],o),p,msg);
  assert.ok(!k.novelAssessment.plan(h,{...o,horizon:d}).selected.some(x=>x.id===r.id),msg);cases++;
 }
 assert.equal(cases,792);console.log('novel outcome/boundary histories:',cases);
});
test('0.30.1 malformed grade revokes current evidence and breaks related interval without awarding an attempt',()=>{
 for(const r of routes){
  const id=r.contexts[0],f=r.foundations[0],base=[event(id,'a',0),event(id,'b',7*D)];
  for(const malformed of [{method:'unexpected'},{rate:123},{ok:'true'},{assisted:'false'},{exam:'false'}]){
   const h=[...base,event(id,'bad',14*D,malformed)],q=row(k.contextAssessment.profile(h,opts(40*D)),id);
   assert.equal(q.state,'unconfirmed');assert.equal(q.attempts,2);assert.equal(q.observations,3);
   assert.deepEqual(q.horizons[7],{attempts:1,successes:1,current:false,eligible:false});
   const recovered=row(k.contextAssessment.profile([...h,event(id,'fresh',30*D)],opts(40*D)),id);
   assert.equal(recovered.horizons[7].successes,1);assert.equal(recovered.horizons[7].current,false);
   const related=row(k.contextAssessment.profile([event(id,'a',0),event(f,'bad',7*D-1,malformed),event(id,'b',7*D)],opts(7*D)),id);
   assert.equal(related.horizons[7].attempts,0);
  }
  let touched=0;const bad=event(id,'getter',14*D);Object.defineProperty(bad,'rate',{enumerable:true,get(){touched++;throw Error('getter');}});
  assert.equal(row(k.contextAssessment.profile([...base,bad],opts(40*D)),id).state,'unconfirmed');assert.equal(touched,0);
 }
});
test('0.30.1 family cue timing, absent assistance and cross-scope conflicts',()=>{
 for(const r of probes){
  const base=[event(r.foundation,'f',0),event(r.context,'c',0)];
  const sibling=probes.find(p=>p.family===r.family&&p.id!==r.id);
  const cue=sibling?.foundation??r.foundation;
  for(const d of H){
   const t=d*D,o=opts(t),first=event(r.id,'p',t);
   const timed=[...base,event(cue,'cue',t-1,{kind:'exposure'}),first];
   assert.deepEqual(row(k.novelAssessment.profile(timed,o),r.id).qualifiedHorizons,[]);
   assert.deepEqual(row(k.novelAssessment.profile([...base,event(cue,'cue',t,{kind:'exposure'}),first],o),r.id).qualifiedHorizons,[]);
   const unknown={...first};delete unknown.assisted;
   assert.equal(row(k.novelAssessment.profile([...base,unknown],o),r.id).firstOutcome,'unconfirmed');
   const conflict=[...base,first,{...first,x:probes.find(p=>p.id!==r.id).foundation}];
   assert.equal(row(k.novelAssessment.profile(conflict,o),r.id).firstOutcome,'unconfirmed');
  }
 }
});
function rng(seed){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x;};}
function shuffled(a,next){a=a.slice();for(let i=a.length-1;i>0;i--){const j=next()%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
test('0.30.1 128 seeded mixed histories preserve permutation, duplicate, scope and aggregate invariants',()=>{
 const next=rng(0x71a1b0),ids=[...routes.flatMap(r=>[...r.foundations,...r.contexts]),...probes.map(p=>p.id)];
 for(let n=0;n<128;n++){
  const h=Array.from({length:64},(_,i)=>event(ids[next()%ids.length],'event-'+(next()%40),((next()%41)*D)+(next()%2),variants[next()%variants.length].extra));
  const o=opts(42*D),copies=shuffled([...h,...h.slice(0,8)],next),p=k.contextAssessment.profile(h,o),q=k.novelAssessment.profile(h,o);
  assert.deepEqual(k.contextAssessment.profile(copies,o),p);assert.deepEqual(k.novelAssessment.profile(copies,o),q);
  for(const r of p.rows){assert.ok(r.observations>=r.attempts);for(const d of H){const t=r.horizons[d];assert.ok(t.attempts>=t.successes);if(t.current)assert.ok(t.successes>0);}
   assert.ok(r.horizons[1].successes>=r.horizons[7].successes&&r.horizons[7].successes>=r.horizons[30].successes);}
  for(const d of H){const t=q.totals.horizons[d];assert.ok(t.passed<=t.attempted&&t.attempted<=q.totals.seen&&t.eligible<=q.totals.available-q.totals.seen);
   assert.equal(t.passed,q.skills.recognition.horizons[d].passed+q.skills.production.horizons[d].passed);}
  for(const r of q.rows)if(r.observations>0)assert.deepEqual(r.eligibleHorizons,[]);
  const plan=k.novelAssessment.plan(h,{...o,limit:8});assert.equal(new Set(plan.selected.map(x=>x.family)).size,plan.selected.length);
  for(const x of plan.selected)assert.ok(row(q,x.id).eligibleHorizons.includes(plan.horizon));
  assert.ok(!JSON.stringify(p).includes('event-'));assert.ok(!JSON.stringify(q).includes('event-'));
 }
});
test('0.30.1 50,000 synchronized copies do not multiply evidence, strict upper limit',()=>{
 const id=routes[0].contexts[0],a=event(id,'a',0),b=event(id,'b',7*D),h=Array.from({length:50000},(_,i)=>i%2?a:b),o=opts(40*D);
 assert.deepEqual(k.contextAssessment.profile(h,o),k.contextAssessment.profile([a,b],o));
 assert.deepEqual(k.novelAssessment.profile(h,o),k.novelAssessment.profile([a,b],o));
 assert.throws(()=>k.contextAssessment.profile([...h,a],o));assert.throws(()=>k.novelAssessment.profile([...h,a],o));
});
test('0.30.1 freeze catalogues, bank, routes, probes and empty payload contracts',()=>{
 const old=require('./test-fixtures/quality-baseline-v7.json'),hash=x=>require('crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex');
 for(const stage of ['beginner','expanded']){
  assert.equal(hash([...k.exercises.starter(stage),...k.curriculum.catalogue({stage}),...k.advanced.catalogue({stage})]),old.exerciseCatalogues[stage]);
  assert.equal(hash(k.exam.catalogue({stage,bank:'cf-270'})),old.examCatalogues[stage]);
 }
 assert.equal(hash(routes),old.routes);assert.equal(hash(probes.map(r=>[r,k.novelAssessment.item(r.id)])),old.probes);
 assert.equal(hash(k.contextAssessment.profile([],{now:0})),old.assessment);assert.equal(hash(k.novelAssessment.profile([],{now:0})),old.novel);
});
test('0.30.1 actual indexed KotobaBridge 0.7.2 requests remain byte-shape compatible and read-only',()=>{
 const fixture=require('./test-fixtures/kotobabridge-indexed-native-v1.json'),old=require('./test-fixtures/kotobabridge-native-game-v1.json');
 assert.equal(fixture.engineVersion,'0.7.2');assert.deepEqual(fixture.requests,old.requests);
 const history=[],options={now:40*D,lesson:3};
 for(const {request} of fixture.requests){
  assert.deepEqual(k.interop.validateContextRequest(request),request);
  assert.deepEqual(k.interop.planContext(history,request,options),k.readingBridge.plan(history,{...options,concepts:request.conceptIds}));
  assert.equal(k.contextAssessment.profile(history,options).contexts.observed,0);
  assert.equal(k.novelAssessment.profile(history,options).totals.seen,0);
 }
 assert.deepEqual(history,[]);
});
