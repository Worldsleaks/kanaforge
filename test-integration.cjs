'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration;
const D=86400000,now=40*D,uuid=n=>'00000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),
 context=ids=>({schemaVersion:'1.0.0',mappingVersion:'1.0.0',selectionCount:ids.length,conceptIds:ids,
 limitations:['Explicit candidate associations only, not a diagnosis of a difficulty.','No text, candidate identity, spans, learner history or practice credit is included.']}),
 handoff=(ids=['g1.l02.location'],extra={})=>({schemaVersion:'1.0.0',kind:'practice-context',requestId:uuid(1),createdAt:0,source:'game',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',context:context(ids),...extra}),
 outcome=(x,n,extra={},top={})=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:uuid(n),kind:'answer',x,time:n,ok:true,rate:'good',assisted:false,...extra},...top});
const target='@kf:g1.l02.location.2',opts={now,lesson:2,limit:4,newLimit:2};
test('0.31 strict handoff validation, old planner parity, empty selection and no credit',()=>{
 const e=handoff(),h=[],r=S.planHandoff(h,e,opts);
 assert.deepEqual(r,{schemaVersion:'1.0.0',kind:'practice-proposal',requestId:e.requestId,proposal:k.interop.planContext(h,e.context,opts)});
 assert.ok(r.proposal.selected.length);assert.equal(r.proposal.newCount,2);assert.deepEqual(h,[]);
 assert.deepEqual(S.planHandoff(h,handoff([]),opts).proposal.selected,[]);
 assert.deepEqual(S.validateHandoff(handoff(['g1.l03.polite-verbs','g1.l02.location'])).context.conceptIds,['g1.l02.location','g1.l03.polite-verbs']);
 assert.deepEqual(S.planHandoff(h,handoff(undefined,{createdAt:Number.MAX_SAFE_INTEGER}),opts).proposal,r.proposal);
 for(const bad of [{...e,schemaVersion:'2.0.0'},{...e,source:'other'},{...e,requestId:'private-id'},{...e,createdAt:-1},{...e,history:[]},
    {...e,context:{...e.context,conceptIds:['g1.l99.fake']}},{...e,context:{...e.context,selectionCount:0}},{...e,curriculumVersion:'2.0.0'}])
   assert.throws(()=>S.validateHandoff(bad),TypeError);
 assert.equal(k.contextAssessment.profile(h,optsSubset()).contexts.observed,0);
 assert.equal(k.novelAssessment.profile(h,optsSubset()).totals.seen,0);
});
function optsSubset(){return {now,lesson:2};}
test('0.31 plan uses host time, review due and reservations; snapshots history without raw answer or review getters',()=>{
 const e=handoff(),event={id:'legacy',kind:'answer',x:target,time:D,ok:true,rate:'good',assisted:false},history=[event];
 let touched=0;Object.defineProperty(event,'response',{get(){touched++;throw Error('private');}});
 const reviews={[target]:{due:now}},o={...opts,reviews,reserved:[]};
 const p=S.planHandoff(history,e,o).proposal;
 assert.deepEqual(p,k.interop.planContext(history,e.context,o));assert.ok(p.selected.some(x=>x.id===target));assert.equal(touched,0);
 assert.ok(!S.planHandoff(history,e,{...o,reserved:[target]}).proposal.selected.some(x=>x.id===target));
 assert.ok(!S.planHandoff(history,e,{...o,reviews:new Map([[target,{due:now+1}]])}).proposal.selected.some(x=>x.id===target));
 assert.deepEqual(S.planHandoff([event,event],e,o).proposal,p);
 const bad={...event,ok:false,rate:'again'};assert.throws(()=>S.planHandoff([event,bad],e,o),/Conflicting/);
 assert.throws(()=>S.planHandoff([{...event,rate:'bad'}],e,o),/Unreconciled/);
 assert.throws(()=>S.planHandoff([{...event,time:now+1}],e,o),/Unreconciled/);
 const due={};Object.defineProperty(due,'due',{enumerable:true,get(){touched++;return now;}});
 assert.throws(()=>S.planHandoff(history,e,{...o,reviews:{[target]:due}}));assert.equal(touched,0);
 const m={...e};Object.defineProperty(m,'source',{enumerable:true,get(){touched++;return 'game';}});
 assert.throws(()=>S.validateHandoff(m));assert.equal(touched,0);
});
test('0.31 canonical practice, exam, holdout and exposure outcomes are purpose-bound',()=>{
 const probe=k.novelAssessment.catalogue()[0].id,a=outcome(target,1),b=outcome(target,2,{ok:false,rate:'again',assisted:true}),
  c=outcome(target,3,{}, {purpose:'exam'}),d=outcome(probe,4,{}, {purpose:'holdout'}),
  skip=outcome(target,5,{}, {event:{id:uuid(5),kind:'skip',x:target,time:5}});
 assert.deepEqual(S.validateOutcome(a,{now}),a);
 const batch=S.normalizeOutcomeBatch([skip,c,a,d,b,a],{now});assert.equal(batch.duplicates,1);assert.equal(batch.events.length,5);
 assert.equal(batch.events[0].method,'kf-recognition');assert.equal(batch.events[0].exam,false);
 assert.equal(batch.events[1].assisted,true);assert.equal(batch.events[2].exam,true);assert.equal(batch.events[3].x,probe);
 assert.deepEqual(batch.events[4],{id:uuid(5),kind:'exposure',x:target,time:5});
 assert.deepEqual(S.normalizeOutcomeBatch([a,b,c,d,skip,a],{now}),batch);
 assert.equal(k.contextAssessment.profile(batch.events,{now}).contexts.clean,0);
 assert.equal(k.novelAssessment.profile(batch.events,{now}).totals.seen,1);
});
test('0.31 rejects forged grades, out-of-scope targets, purpose mismatch and duplicate conflicts',()=>{
 const a=outcome(target,1),probe=k.novelAssessment.catalogue()[0].id;
 for(const bad of [
  outcome(target,1,{ok:false,rate:'good'}),outcome(target,1,{assisted:true,rate:'good'}),outcome(target,1,{rate:'hard'}),
  outcome(target,1,{time:now+1}),outcome(target,1,{id:'malformed'}),outcome(target,1,{}, {lesson:1}),
  outcome(probe,1),outcome(target,1,{}, {purpose:'holdout'}),outcome('@kf:nonexistent',1),outcome(target,1,{kind:'skip'}),
  {...a,kind:'practice-context'},{...a,event:{...a.event,response:'secret'}},{...a,history:[]}
 ])assert.throws(()=>S.validateOutcome(bad,{now}),TypeError,JSON.stringify(bad));
 assert.throws(()=>S.normalizeOutcomeBatch([a,outcome(target,1,{ok:false,rate:'again'})],{now}),/Conflicting/);
 assert.throws(()=>S.normalizeOutcomeBatch([a,{...a,purpose:'exam'}],{now}),/Conflicting/);
 assert.throws(()=>S.normalizeOutcomeBatch(Array(2049).fill(a),{now}));
 assert.equal(S.normalizeOutcomeBatch(Array(2048).fill(a),{now}).duplicates,2047);
});
test('0.31 actual cross-engine output can be converted only after an explicit grade',()=>{
 const hand=handoff(),p=S.planHandoff([],hand,opts).proposal;
 const chosen=p.selected[0],e=k.exam.item(chosen.id);
 assert.ok(e);const grade=k.exercises.grade(e,e.answers[0]);
 assert.equal(grade.correct,true);
 const answer=outcome(chosen.id,1,{ok:grade.correct,rate:grade.rate,assisted:grade.assisted});
 const batch=S.normalizeOutcomeBatch([answer],{now});
 const old=k.assessment.profile(batch.events,optsSubset());assert.equal(old.total.practiced,1);
 assert.equal(k.assessment.profile([],optsSubset()).total.practiced,0);
});
test('0.31 preserves frozen ordinary catalogue, exam, route, holdout and empty profiles',()=>{
 const old=require('./test-fixtures/quality-baseline-v8.json'),hash=x=>require('crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex');
 for(const stage of ['beginner','expanded']){
  assert.equal(hash([...k.exercises.starter(stage),...k.curriculum.catalogue({stage}),...k.advanced.catalogue({stage})]),old.exerciseCatalogues[stage]);
  assert.equal(hash(k.exam.catalogue({stage,bank:'cf-270'})),old.examCatalogues[stage]);
 }
 assert.equal(hash(k.reinforcement.catalogue()),old.routes);assert.equal(hash(k.novelAssessment.catalogue().map(r=>[r,k.novelAssessment.item(r.id)])),old.probes);
 assert.equal(hash(k.contextAssessment.profile([],{now:0})),old.assessment);assert.equal(hash(k.novelAssessment.profile([],{now:0})),old.novel);
});
test('0.31 all 27 actual indexed Godot 0.8.0 handoffs preserve exact proposal and separation of evidence',()=>{
 const f=require('./test-fixtures/kotobabridge-handoff-native-v1.json');
 assert.equal(f.engineVersion,'0.8.0');assert.equal(f.requests.length,27);
 assert.deepEqual(S.contractInfo().mapping,f.mapping);
 const ids=new Set(),h=[],o={now,lesson:12,limit:4,newLimit:2};
 for(const {handoff:e} of f.requests){
   assert.equal(e.source,'game');assert.ok(!ids.has(e.requestId));ids.add(e.requestId);
   assert.deepEqual(S.validateHandoff(e),e);
   const p=S.planHandoff(h,e,o);
   assert.equal(p.requestId,e.requestId);assert.deepEqual(p.proposal,k.interop.planContext(h,e.context,o));
   if(!e.context.conceptIds.length)assert.equal(p.proposal.selected.length,0);
   for(const q of p.proposal.selected)assert.ok(e.context.conceptIds.includes(q.concept));
 }
 assert.deepEqual(h,[]);assert.equal(k.assessment.profile(h,{now}).total.practiced,0);
});
test('0.31.1 durable replay ledger returns only new events, preserves purpose, and never mutates prior state',()=>{
 const first=outcome(target,1),later=outcome(target,2,{ok:false,rate:'again'}),skip=outcome(target,3,{}, {event:{id:uuid(3),kind:'skip',x:target,time:3}});
 const empty=S.emptyOutcomeLedger(),a=S.reconcileOutcomeBatch(empty,[later,first],{now});
 assert.deepEqual(empty,S.emptyOutcomeLedger());
 assert.deepEqual(a.events,S.normalizeOutcomeBatch([first,later],{now}).events);
 const snapshot=JSON.parse(JSON.stringify(a.ledger)),b=S.reconcileOutcomeBatch(snapshot,[skip,later,first,skip],{now});
 assert.equal(b.duplicates,3);assert.equal(b.events.length,1);assert.equal(b.events[0].kind,'exposure');
 assert.equal(b.ledger.outcomes[2].event.kind,'skip');assert.deepEqual(a.ledger,snapshot);
 const retry=S.reconcileOutcomeBatch(JSON.parse(JSON.stringify(b.ledger)),[first,later,skip],{now});
 assert.deepEqual(retry.events,[]);assert.equal(retry.duplicates,3);assert.deepEqual(retry.ledger,b.ledger);
 assert.deepEqual(S.reconcileOutcomeBatch(empty,[skip,later,first],{now}).ledger,b.ledger);
});
test('0.31.1 rejects cross-batch conflicts atomically, forged snapshots and inaccessible fields',()=>{
 const a=outcome(target,1),stored=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),[a],{now}).ledger,prior=JSON.stringify(stored);
 for(const changed of [{...a,purpose:'exam'},{...a,lesson:11},{...a,event:{...a.event,time:2}},
   {...a,event:{...a.event,ok:false,rate:'again'}}]){
   assert.throws(()=>S.reconcileOutcomeBatch(stored,[outcome(target,2),changed],{now}),/Conflicting/);
   assert.equal(JSON.stringify(stored),prior);
 }
 assert.throws(()=>S.reconcileOutcomeBatch({...stored,outcomes:[a,a]},[],{now}),/Duplicate identity/);
 assert.throws(()=>S.reconcileOutcomeBatch({...stored,learner:'private'},[],{now}),TypeError);
 assert.throws(()=>S.reconcileOutcomeBatch(stored,[],{now:0}),TypeError);
 let read=0;const bad={...stored};Object.defineProperty(bad,'outcomes',{enumerable:true,get(){read++;return [a]}});
 assert.throws(()=>S.reconcileOutcomeBatch(bad,[],{now}),TypeError);assert.equal(read,0);
});
test('0.31.1 ledger capacity is fail-closed and no older identity is evicted',()=>{
 const a=outcome(target,1),base={...S.emptyOutcomeLedger(),outcomes:Array.from({length:50000},(_,i)=>({...a,event:{...a.event,id:uuid(i+1)}}))};
 const r=S.reconcileOutcomeBatch(base,[a],{now});assert.equal(r.ledger.outcomes.length,50000);assert.equal(r.events.length,0);
 assert.throws(()=>S.reconcileOutcomeBatch(base,[outcome(target,50001)],{now}),RangeError);
 assert.throws(()=>S.reconcileOutcomeBatch({...base,outcomes:[...base.outcomes,a]},[],{now}));
});
test('0.32 competence topology covers 36 concepts and partitions existing distinct denominators',()=>{
 const C=k.competency,all=C.catalogue(),p=C.profile([],{now:0});
 assert.equal(all.length,36);assert.equal(p.concepts.length,36);
 const a=all.flatMap(x=>x.anchors),c=all.flatMap(x=>x.contexts),h=all.flatMap(x=>x.holdouts);
 assert.equal(a.length,144);assert.equal(c.length,12);assert.equal(h.length,8);
 assert.equal(new Set([...a,...c,...h].map(x=>x.id)).size,164);
 assert.equal(all.filter(x=>x.contexts.length).length,5);
 for(const skill of ['recognition','production']){
   for(const [name,rows] of [['foundation',a],['context',c],['holdout',h]]){
     assert.equal(p.skills[skill][name].available,rows.filter(r=>r.skill===skill).length);
     assert.equal(p.concepts.reduce((n,r)=>n+r.skills[skill][name].available,0),p.skills[skill][name].available);
   }
 }
 assert.equal(p.skills.recognition.foundation.available,72);assert.equal(p.skills.production.foundation.available,72);
 assert.equal(p.skills.recognition.context.available,8);assert.equal(p.skills.production.context.available,4);
 assert.equal(p.skills.recognition.holdout.available,4);assert.equal(p.skills.production.holdout.available,4);
 assert.equal(C.catalogue({lesson:1}).length,3);assert.equal(C.profile([],{lesson:1,now:0}).skills.recognition.context.available,0);
 assert.deepEqual(C.catalogue({stage:'expanded'}).map(x=>x.id),all.map(x=>x.id));
 assert.throws(()=>C.profile([],{lesson:13,now:0}),TypeError);
 assert.throws(()=>C.profile([],{now:0.1}),TypeError);
});
const C=k.competency,route=k.reinforcement.catalogue()[0],foundation=route.foundations[0],ctx=route.contexts[0],probe=k.novelAssessment.catalogue()[0].id;
const evt=(x,id,time,extra={})=>({id,x,time,kind:'answer',ok:true,rate:'good',assisted:false,...extra});
const get=(h)=>C.profile(h,{now,lesson:2}).concepts.find(x=>x.id==='g1.l02.location').skills.recognition;
test('0.32 foundation/context/held-out evidence cannot substitute for one another',()=>{
 const h=[evt(foundation,'f',0),evt(ctx,'c',D),evt(probe,'p',8*D)];
 const s=get(h);assert.equal(s.foundation.clean,1);assert.equal(s.context.clean,1);assert.equal(s.holdout.horizons[7].passed,1);
 assert.equal(get([evt(foundation,'f',0)]).context.clean,0);
 assert.equal(get([evt(foundation,'f',0)]).holdout.horizons[1].passed,0);
 assert.equal(get([evt(ctx,'c',0),evt(probe,'p',8*D)]).foundation.clean,0);
 const p=C.profile(h,{now,lesson:2});
 assert.deepEqual(p.skills.recognition.context,k.contextAssessment.profile(h,{now,lesson:2}).contextSkills.recognition);
 assert.deepEqual(p.skills.recognition.holdout,k.novelAssessment.profile(h,{now,lesson:2}).skills.recognition);
 assert.equal(p.skills.production.foundation.clean,0);
});
test('0.32 anchor delayed recall conservative across concept cues, malformed and exam outcomes',()=>{
 const f=evt(foundation,'f',0),again=evt(foundation,'r',7*D), cue=evt(ctx,'cue',6*D+1);
 assert.equal(get([f,again]).foundation.horizons[7].confirmed,1);
 assert.equal(get([f,cue,again]).foundation.horizons[7].confirmed,0);
 assert.equal(get([f,again,evt(ctx,'same',7*D)]).foundation.horizons[1].confirmed,0);
 const bad=evt(foundation,'bad',8*D,{rate:'bad'});
 assert.equal(get([f,again,bad]).foundation.clean,0);
 assert.equal(get([f,again,bad]).foundation.unconfirmed,1);
 assert.equal(get([f,again,evt(foundation,'exam',8*D,{exam:true,ok:false,rate:'again'})]).foundation.clean,0);
 assert.equal(get([evt(foundation,'legacy',0,{assisted:undefined})]).foundation.clean,0);
 assert.equal(get([f,evt(foundation,'bad',0,{ok:false,rate:'again'})]).foundation.unconfirmed,1);
 assert.equal(get([f,evt(foundation,'same-copy',0)]).foundation.practiced,1);
});
test('0.32 no raw responses are accessed; cross-dimension conflicts fail atomically and replay stable',()=>{
 const f=evt(foundation,'f',0),c=evt(ctx,'c',D),p=evt(probe,'p',8*D);let touched=0;
 Object.defineProperty(f,'response',{enumerable:true,get(){touched++;throw Error('private');}});
 assert.deepEqual(C.profile([f,c,p,f],{now}),C.profile([p,c,f],{now}));assert.equal(touched,0);
 assert.throws(()=>C.profile([f,{...c,id:'f'}],{now}),/Conflicting/);
 const outcomeEvent=outcome(foundation,1,{}, {lesson:2});
 const batch=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),[outcomeEvent],{now});
 assert.equal(get(batch.events).foundation.clean,1);
 const retry=S.reconcileOutcomeBatch(batch.ledger,[outcomeEvent],{now});
 assert.equal(retry.events.length,0);assert.deepEqual(get([...batch.events,...retry.events]),get(batch.events));
});
test('0.32 concept-wide 1/7/30-day boundaries and synchronized duplicates',()=>{
 for(const d of [1,7,30]){
   const f=evt(foundation,'f',0);const before=evt(foundation,'b',d*D-1),exact=evt(foundation,'e',d*D);
   assert.equal(get([f,before]).foundation.horizons[d].confirmed,0);
   assert.equal(get([f,exact]).foundation.horizons[d].confirmed,1);
 }
 const f=evt(foundation,'one',0);
 assert.deepEqual(C.profile(Array(50000).fill(f),{now}),C.profile([f],{now}));
 assert.throws(()=>C.profile(Array(50001).fill(f),{now}),TypeError);
});
test('0.32.1 unknown assistance cannot establish independent context or transfer prerequisites in the unified view',()=>{
 const f=evt(foundation,'f',0,{assisted:undefined}),c=evt(ctx,'c',D,{assisted:undefined}),p=evt(probe,'p',8*D);
 const h=[f,c,p]; const s=get(h);
 assert.equal(s.foundation.clean,0);assert.equal(s.context.clean,0);
 assert.equal(s.context.unconfirmed,1);assert.equal(s.holdout.seen,1);assert.equal(s.holdout.horizons[7].passed,0);
 // Standalone historical evaluators deliberately retain their old interpretation.
 assert.equal(k.contextAssessment.profile(h,{now}).contextSkills.recognition.clean,1);
 assert.equal(k.novelAssessment.profile(h,{now}).skills.recognition.horizons[7].passed,1);
 assert.equal(get([evt(foundation,'f',0),evt(ctx,'c',D),p]).holdout.horizons[7].passed,1);
 assert.equal(get([evt(foundation,'f',0),evt(ctx,'c',D,{assisted:true,rate:'hard'}),p]).context.weak,1);
 const first=evt(ctx,'first',0),unconfirmed=evt(ctx,'later',7*D,{assisted:undefined});
 assert.equal(get([first,unconfirmed]).context.horizons[7].confirmed,0);
 assert.equal(get([first,unconfirmed]).context.clean,0);
});
test('0.32.1 reconstructs all committed history and preserves grades, skip/holdout and exam semantics',()=>{
 const a=outcome(foundation,1,{}, {lesson:2}),b=outcome(ctx,2,{}, {lesson:2,purpose:'exam'}),
 c=outcome(probe,3,{}, {lesson:2,purpose:'holdout'}),skip=outcome(ctx,4,{}, {lesson:2,event:{id:uuid(4),kind:'skip',x:ctx,time:4}});
 const first=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),[b,a],{now}),second=S.reconcileOutcomeBatch(first.ledger,[c,b,skip],{now});
 const persisted=JSON.parse(JSON.stringify(second.ledger)),before=JSON.stringify(persisted);
 const history=S.historyFromLedger(persisted,{now});
 assert.deepEqual(history,[...first.events,...second.events]);assert.deepEqual(history,S.normalizeOutcomeBatch([skip,c,a,b],{now}).events);
 assert.equal(history[1].exam,true);assert.equal(history[3].kind,'exposure');
 assert.equal(JSON.stringify(persisted),before);
 assert.deepEqual(S.historyFromLedger({...persisted,outcomes:[...persisted.outcomes].reverse()},{now}),history);
 assert.deepEqual(S.historyFromLedger(S.emptyOutcomeLedger(),{now}),[]);
 assert.throws(()=>S.historyFromLedger({...persisted,outcomes:[...persisted.outcomes,a]},{now}),/Duplicate identity/);
 assert.throws(()=>S.historyFromLedger(persisted,{now:0}));
});
test('0.32.1 full-ledger projection is complete beyond the transport batch bound',()=>{
 const a=outcome(foundation,1,{}, {lesson:2}),rows=Array.from({length:2050},(_,i)=>({...a,event:{...a.event,id:uuid(i+1)}}));
 const first=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),rows.slice(0,2048),{now});
 const second=S.reconcileOutcomeBatch(first.ledger,rows.slice(2048),{now});
 assert.equal(S.historyFromLedger(second.ledger,{now}).length,2050);
 assert.equal(S.reconcileOutcomeBatch(second.ledger,[a],{now}).events.length,0);
});
test('0.36.1 compatible handoff guard fails closed before touching history and recovers without credit',()=>{
 const m={schemaVersion:'1.0.0',kind:'bridge-consumer-manifest',engine:'kotobabridge',engineVersion:'0.12.1',curriculumVersion:'1.0.0',mapping:S.contractInfo().mapping,contracts:{course:'1.0.0',contextRequest:'1.0.0',practiceHandoff:'1.0.0',reader:'1.0.0',gamePack:'1.0.0',grammarV1:'1.0.0',grammarV2:'2.0.0',dialogue:'1.0.0'},limits:{handoffBytes:4096}};
 const options={engineVersion:'0.12.1',transport:'game',practice:opts};let reads=0;
 const poison=new Proxy([], {get(){reads++;throw Error('history read');},ownKeys(){reads++;throw Error('history keys');}});
 const skip=new Proxy({}, {get(){reads++;throw Error('handoff read');},ownKeys(){reads++;throw Error('handoff keys');}});
 for(const [raw,manifest,reason] of [[skip,null,'invalid-manifest'],[skip,{...m,engineVersion:'0.12.0'},'incompatible-manifest'],[null,m,'invalid-handoff'],[handoff(undefined,{source:'reader'}),m,'transport-mismatch']]){
  const r=S.planCompatibleHandoff(poison,raw,manifest,options);assert.equal(r.status,'unavailable');assert.equal(r.reason,reason);assert.equal(r.proposal,null);assert.equal(reads,0);
 }
 for(const source of ['game','reader']){
  const e=handoff(undefined,{source}),h=[],before=JSON.stringify(h),r=S.planCompatibleHandoff(h,e,m,{...options,transport:source});
  assert.equal(r.status,'ready');assert.equal(r.reason,null);assert.equal(r.compatibility.compatible,true);assert.deepEqual(r.proposal,S.planHandoff(h,e,opts));assert.equal(JSON.stringify(h),before);
  assert.deepEqual(S.planCompatibleHandoff(h,handoff([],{source}),m,{...options,transport:source}).proposal.proposal.selected,[]);
 }
 assert.throws(()=>S.planCompatibleHandoff([],handoff(),m,{...options,engineVersion:'bad'}),TypeError);
 assert.throws(()=>S.planCompatibleHandoff({},handoff(),m,options),TypeError);
 assert.throws(()=>S.planCompatibleHandoff([],handoff(),m,{...options,practice:{now:-1}}),TypeError);
});
