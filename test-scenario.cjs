'use strict';
const test=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.scenarioAssessment,W=k.stackIntegration;
const D=86400000,T=40*D,rows=S.catalogue(),p=rows[0],answers=['opt-1','opt-0','のみません','opt-2','かいませんでした','よんでいます'];
const e=(x,id,time,extra={})=>({id,x,time,kind:'answer',ok:true,rate:'good',assisted:false,...extra});
const prereq=q=>[e(q.foundation,'f-'+q.id,0),e(q.context,'c-'+q.id,D)];
const row=(h,now=T,q=p)=>S.profile(h,{now}).rows.find(r=>r.id===q.id);
const uuid=n=>'00000000-0000-4000-8000-'+n.toString(16).padStart(12,'0');
test('scenario: six detached everyday probes remain outside all ordinary and old holdout banks',()=>{
 a.equal(rows.length,6);a.equal(new Set(rows.map(r=>r.id)).size,6);a.equal(rows.filter(r=>r.skill==='production').length,3);
 for(const [i,q] of rows.entries()){
  const question=S.question(q.id);a.equal(k.exam.item(q.id),null);a.equal(k.novelAssessment.question(q.id),null);
  for(const key of ['answers','hint','explanation','correct'])a.ok(!Object.hasOwn(question,key));
  a.equal(S.grade(q.id,answers[i],{assisted:false}).correct,true);a.equal(S.grade(q.id,answers[i],{assisted:true}).assisted,true);
  a.equal(S.grade(q.id,i===0?'opt-0':i===1?'opt-1':i===3?'opt-1':'わかりません',{assisted:false}).correct,false);
  a.throws(()=>S.grade(q.id,answers[i]),TypeError);
 }
 const copy=S.catalogue();copy[0].scene='tampered';a.equal(S.catalogue()[0].scene,p.scene);
 const question=S.question(p.id);question.options[0].label='tampered';a.notEqual(S.question(p.id).options[0].label,'tampered');
 a.equal(S.question('unknown'),null);a.throws(()=>S.grade('unknown','x',{assisted:false}),TypeError);
 a.equal(k.novelAssessment.profile([],{now:T}).totals.available,8);
 a.equal(S.profile([],{now:T,lesson:2}).rows.length,1);a.equal(S.profile([],{now:T,lesson:1}).rows.length,0);
});
test('scenario: exact independent intervals, same-skill prerequisites and outcomes for every probe',()=>{
 for(const q of rows)for(const d of [1,7,30]){
  const h=prereq(q),at=D+d*D;
  a.ok(!row(h,at-1,q).eligibleHorizons.includes(d));a.ok(row(h,at,q).eligibleHorizons.includes(d));
  a.ok(!row([h[0]],at,q).eligibleHorizons.includes(d));
  for(const [grade,qualified] of [[{},true],[{ok:false,rate:'again'},true],[{assisted:true},false],[{assisted:undefined},false],[{rate:'hard'},false],[{ok:'yes'},false]]){
   const first=e(q.id,'probe',at,grade),r=row([...h,first],at,q);
   a.equal(r.qualifiedHorizons.includes(d),qualified,JSON.stringify({q:q.id,d,grade,r}));a.equal(r.eligibleHorizons.length,0);
   const repeated=row([...h,first,e(q.id,'repeat',at+D)],at+D,q);a.equal(repeated.firstOutcome,r.firstOutcome);a.deepEqual(repeated.qualifiedHorizons,r.qualifiedHorizons);
  }
 }
});
test('scenario: recorded exposure, conservative resets, simultaneous and contradictory history',()=>{
 const h=prereq(p),at=8*D,good=e(p.id,'attempt',at);
 for(const cue of [p.foundation,p.context,...k.novelAssessment.catalogue().filter(r=>r.family===p.family).map(r=>r.id)]){
  const later=e(cue,'cue',at-1,{kind:'exposure'});a.deepEqual(row([...h,later],at).eligibleHorizons,[]);
 }
 const prev=e(p.id,'seen',2*D,{kind:'skip'});a.equal(row([...h,prev,good],at).firstOutcome,'exposure');a.deepEqual(row([...h,prev,good],at).qualifiedHorizons,[]);
 a.deepEqual(row([h[0],{...h[1],assisted:true}],at).eligibleHorizons,[]);
 a.deepEqual(row([...h,e(p.context,'fail',2*D,{ok:false,rate:'again'})],at).eligibleHorizons,[]);
 a.deepEqual(row([...h,good,e(p.context,'same-time',at)],at).qualifiedHorizons,[]);
 a.equal(row([...h,good,{...good,id:'same-other'}],at).firstOutcome,'unconfirmed');
 a.deepEqual(row([...h,good,good],at),row([...h,good],at));
 a.throws(()=>row([...h,good,{...good,ok:false,rate:'again'}],at),/Conflicting/);
 a.throws(()=>row([...h,{id:'unknown',x:'other',kind:'exposure',time:0},{id:'unknown',x:'third',kind:'exposure',time:0}],at),/Conflicting/);
 a.throws(()=>row([...h,{...good,time:at+1}],at),/Unreconciled/);
 a.throws(()=>row([...h,{...good,kind:'invented'}],at),/Unreconciled/);
 const privateEvent={...good};Object.defineProperty(privateEvent,'response',{enumerable:true,get(){throw Error('private data read');}});a.equal(row([...h,privateEvent],at).firstOutcome,'clean');
});
test('scenario: plan separates skills, one per family, interoperable reservations and ledger without credit',()=>{
 const h=rows.flatMap(prereq),opts={now:T,horizon:7,limit:6},plan=S.plan(h,opts);
 a.equal(plan.eligible,6);a.equal(plan.selected.length,4);a.equal(new Set(plan.selected.map(q=>q.family)).size,4);a.equal(plan.skills.recognition+plan.skills.production,4);
 const old=k.novelAssessment.catalogue().find(q=>q.family===p.family);
 for(const reserved of [p.id,p.context,p.foundation,old.id])a.ok(!S.plan(h,{...opts,reserved:[reserved]}).selected.some(q=>q.family===p.family));
 a.ok(!k.novelAssessment.plan(h,{now:T,reserved:[p.id]}).selected.some(q=>q.family===p.family));
 a.equal(S.profile(h,{now:T}).totals.seen,0);
 const envelope={schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:p.lesson,purpose:'holdout',event:e(p.id,uuid(1),T)};
 a.deepEqual(W.validateOutcome(envelope,{now:T}),envelope);
 for(const purpose of ['practice','exam'])a.throws(()=>W.validateOutcome({...envelope,purpose},{now:T}),TypeError);
 const merged=W.reconcileOutcomeBatch(W.emptyOutcomeLedger(),[envelope],{now:T});
 const history=W.historyFromLedger(merged.ledger,{now:T});a.equal(history.length,1);a.equal(row(history).firstOutcome,'clean');a.deepEqual(row(history).qualifiedHorizons,[]);
 a.equal(k.novelAssessment.profile(history,{now:T}).totals.available,8);
 a.deepEqual(S.plan(h,opts),plan);a.throws(()=>S.plan(h,{...opts,horizon:2}),TypeError);
});
test('scenario: concept-wide cues, failed exams, invalid methods, stress and replay',()=>{
 const h=prereq(p),at=8*D,other=k.competency.catalogue().find(c=>c.id===p.concept).anchors.find(q=>q.id!==p.foundation).id;
 a.deepEqual(row([...h,e(other,'ordinary-cue',at-1)],at).eligibleHorizons,[]);
 a.deepEqual(row([...h,e(p.foundation,'failed-exam',2*D,{exam:true,ok:false,rate:'again'})],at).eligibleHorizons,[]);
 for(const extra of [{method:'kf-production'},{exam:true},{exam:'bad'}])a.deepEqual(row([...h,e(p.id,'attempt',at,extra)],at).qualifiedHorizons,[]);
 a.deepEqual(row([...h,...Array(49998).fill(h[0])],at),row(h,at));
 a.throws(()=>row([...h,...Array(49999).fill(h[0])],at),TypeError);
 const old=k.novelAssessment.catalogue().find(q=>q.family===p.family);
 a.ok(k.novelAssessment.profile(h,{now:at}).rows.find(q=>q.id===old.id).eligibleHorizons.includes(7));
 a.deepEqual(k.novelAssessment.profile([...h,e(p.id,'scenario',at-1,{kind:'exposure'})],{now:at}).rows.find(q=>q.id===old.id).eligibleHorizons,[]);
});
test('0.34.1 scenario selection is globally balanced for every eligible subset, limit and family reservation',()=>{
 // Independent oracle enumerates subsets by bitmask rather than planner recursion.
 function oracle(candidates,limit){let count=0,delta=0;for(let mask=0;mask<2**candidates.length;mask++){
  const subset=candidates.filter((_,i)=>mask>>i&1);if(subset.length>limit||new Set(subset.map(x=>x.family)).size!==subset.length)continue;
  const d=Math.abs(2*subset.filter(x=>x.skill==='recognition').length-subset.length);
  if(subset.length>count||subset.length===count&&d<delta){count=subset.length;delta=d;}
 }return {count,delta};}
 const families=[...new Set(rows.map(q=>q.family))];
 let checked=0;for(let mask=0;mask<2**rows.length;mask++){
  const candidates=rows.filter((_,i)=>mask>>i&1),h=candidates.flatMap(prereq);
  const eligible=S.profile(h,{now:T}).rows.filter(q=>q.eligibleHorizons.includes(7));a.deepEqual(eligible.map(q=>q.id),candidates.map(q=>q.id));
  for(const family of [null,...families])for(let limit=1;limit<=6;limit++){
   const reserved=family?[rows.find(q=>q.family===family).id]:[],opts={now:T,limit,horizon:7,reserved};
   const plan=S.plan(h,opts),pool=eligible.filter(q=>q.family!==family),best=oracle(pool,limit);
   a.equal(plan.selected.length,best.count);a.equal(Math.abs(plan.skills.recognition-plan.skills.production),best.delta);
   a.equal(plan.available,pool.length);a.equal(plan.reservedCount,eligible.length-pool.length);
   a.equal(new Set(plan.selected.map(q=>q.family)).size,plan.selected.length);
   a.ok(plan.selected.every(q=>pool.some(p=>p.id===q.id)));checked++;
   if(limit===6)a.deepEqual(S.plan([...h].reverse(),opts),plan);
  }
 }a.equal(checked,1920);
});
test('0.34.1 older holdouts: family reservations from both generations and mapped ordinary practice',()=>{
 const old=k.novelAssessment.catalogue(),h=old.flatMap(prereq),opts={now:T,limit:8,horizon:7};
 a.equal(k.novelAssessment.profile(h,{now:T}).totals.available,8);
 for(const q of old){
  const canonical=k.competency.catalogue().find(c=>c.routeIds.includes(q.routeId));
  for(const id of [q.id,q.foundation,q.context,canonical.anchors[0].id,...rows.filter(p=>p.family===q.family).map(p=>p.id)]){
   const plan=k.novelAssessment.plan(h,{...opts,reserved:[id]});a.ok(!plan.selected.some(p=>p.family===q.family),id);
  }
 }
});
test('0.34.1 older holdouts: distinct identities at an identical target/time cannot establish first evidence',()=>{
 const old=k.novelAssessment.catalogue(),at=8*D;
 for(const q of old){const h=prereq(q),first=e(q.id,'probe',at),r=history=>k.novelAssessment.profile(history,{now:at}).rows.find(x=>x.id===q.id);
  a.ok(r([...h,first]).qualifiedHorizons.includes(7));a.deepEqual(r([...h,first,first]),r([...h,first]));
  const second={...first,id:'distinct'};a.equal(r([...h,first,second]).firstOutcome,'unconfirmed');a.deepEqual(r([...h,first,second]).qualifiedHorizons,[]);
  const dup={...h[1],id:'distinct-prereq'};a.deepEqual(r([...h,dup]).eligibleHorizons,[]);
  const late=e(q.context,'recovered',2*D);a.ok(r([...h,dup,late]).eligibleHorizons.includes(1));
 }
});
