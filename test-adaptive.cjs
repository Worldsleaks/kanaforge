'use strict';
const test=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),G=k.grammarAdaptive;
const D=86400000,T=40*D,C=G.catalogue(),all=C.flatMap(c=>c.items),e=(q,id,time=T,extra={})=>({id,x:typeof q==='string'?q:q.id,time,kind:'answer',ok:false,rate:'again',assisted:false,...extra}),clean={ok:true,rate:'good',assisted:false};
const focus=(h,q,now=T)=>G.profile(h,{now}).rows.find(r=>r.concept===q.concept&&r.skill===q.skill);
const item=(h,q,now=T)=>focus(h,q,now).items.find(x=>x.id===q.id);
const sample=C[0].items.find(q=>q.skill==='recognition'),other=C[0].items.find(q=>q.id!==sample.id&&q.skill===sample.skill);
test('0.35: all 36 stable concepts, 162 active existing targets, independent grammar skills',()=>{
 a.equal(C.length,36);a.equal(all.length,162);a.equal(new Set(all.map(q=>q.id)).size,162);a.equal(all.filter(q=>q.kind==='anchor').length,144);
 for(const c of C){a.ok(c.items.some(q=>q.skill==='recognition')&&c.items.some(q=>q.skill==='production'));for(const q of c.items){const ex=k.exam.item(q.id);a.ok(ex,q.id);a.equal(ex.lesson,c.lesson);a.equal(ex.skill,q.skill);a.equal(k.content.isRetired(q.id),false);a.ok(!q.id.startsWith('@kf:probe.'));}}
 const empty=G.profile([],{now:T});a.equal(empty.rows.length,72);a.ok(empty.rows.every(r=>r.status==='insufficient-evidence'));a.equal(G.plan([],{now:T}).selected.length,0);
 const copy=G.catalogue();copy[0].items[0].id='changed';a.equal(G.catalogue()[0].items[0].id,C[0].items[0].id);a.equal(G.catalogue({lesson:1}).length,3);a.equal(G.profile([],{lesson:1,now:T}).rows.length,6);
});
test('0.35: every mapped target drives same-concept same-skill suggestions, no ordinary or holdout changes',()=>{
 for(const q of all){const history=[e(q,'bad')],row=focus(history,q),plan=G.plan(history,{now:T,limit:8});
  a.equal(row.status,'needs-reinforcement',q.id);a.equal(row.counts.incorrect,1);a.ok(plan.selected.length,q.id);a.ok(plan.selected.every(p=>p.concept===q.concept&&p.skill===q.skill&&p.sourceId===q.id&&p.id!==q.id&&C.find(c=>c.concept===q.concept).items.some(u=>u.id===p.id)),q.id);
  a.equal(G.profile(history,{now:T}).rows.filter(r=>r.status==='needs-reinforcement').length,1);
  a.equal(G.plan([e(q,'bad'),e(q,'good',T+1,clean)],{now:T+1}).selected.length,0,q.id);
 }
 for(const q of [...k.novelAssessment.catalogue(),...k.scenarioAssessment.catalogue()])a.equal(G.plan([e(q,'holdout')],{now:T}).selected.length,0);
});
test('0.35: normalized outcomes, time boundary, exams and exposures cannot clear difficulty',()=>{
 const t=T-30*D,weak=e(sample,'weak',t);a.equal(item([weak],sample).state,'incorrect');a.equal(item([weak],sample,T+1).state,'stale');
 const cases=[[{ok:true,rate:'good',assisted:false},'clean'],[{ok:true,rate:'easy',assisted:false},'clean'],[{ok:true,rate:'hard',assisted:true},'assisted'],[{ok:false,rate:'again',assisted:true},'assisted'],[{ok:false,rate:'again',assisted:false},'incorrect'],[{ok:true,rate:'good',assisted:undefined},'unconfirmed'],[{ok:true,rate:'hard',assisted:false},'unconfirmed'],[{ok:false,rate:'good',assisted:false},'unconfirmed'],[{ok:true,rate:'good',assisted:true},'unconfirmed'],[{ok:'yes'},'unconfirmed'],[{method:'wrong'},'unconfirmed'],[{exam:'false'},'unconfirmed'],[{exam:true},'exposure-only'],[{kind:'skip'},'exposure-only']];
 for(const [extra,state] of cases)a.equal(item([e(sample,'id',T,extra)],sample).state,state,JSON.stringify(extra));
 for(const extra of [{kind:'skip'},{kind:'exposure'},{exam:true,...clean},{exam:true}]){const r=item([weak,e(sample,'later',T,extra)],sample);a.equal(r.state,'incorrect');a.equal(r.lastObservationAt,t);a.equal(r.lastExposureAt,T);}
 a.equal(item([weak,e(other,'later',T,clean)],sample).state,'incorrect');
 a.equal(item([weak,e(sample,'malformed',T,{rate:'bad'})],sample).state,'unconfirmed');a.equal(G.plan([weak,e(sample,'malformed',T,{rate:'bad'})],{now:T}).selected.length,0);
});
test('0.35: conflicts, same-time multiple events and replay cannot fabricate independent grade',()=>{
 const first=e(sample,'bad',T-1),later=e(sample,'clean',T,clean),h=[first,later];a.equal(item(h,sample).state,'clean');a.deepEqual(G.profile([...h,later],{now:T}),G.profile(h,{now:T}));
 for(const event of [{...later,id:'another'},{...later,id:'other',kind:'exposure'}])a.equal(item([...h,event],sample).state,'unconfirmed');
 a.deepEqual(G.profile([...h].reverse(),{now:T}),G.profile(h,{now:T}));
 a.throws(()=>G.profile([...h,{...later,rate:'again'}],{now:T}),/Conflicting/);a.throws(()=>G.profile([first,e('unknown','bad',T-1)],{now:T}),/Conflicting/);
 for(const raw of [{...first,time:T+1},{...first,id:'bad\n'},{...first,kind:'invented'},{...first,time:1.2}])a.throws(()=>G.profile([raw],{now:T}),/Unreconciled/);
 let touched=0;const privateRecord={...first};Object.defineProperty(privateRecord,'response',{enumerable:true,get(){touched++;throw Error('response read');}});a.equal(item([privateRecord],sample).state,'incorrect');a.equal(touched,0);
 a.deepEqual(G.profile(Array(50000).fill(first),{now:T}),G.profile([first],{now:T}));a.throws(()=>G.profile(Array(50001).fill(first),{now:T}));
});
test('0.35: deterministic host due/new, reservation, recovered target and skill constraints',()=>{
 const h=[e(sample,'bad',T-1)],opts={now:T,lesson:1};a.equal(G.plan(h,opts).selected[0].id,other.id);a.equal(G.plan(h,{...opts,newLimit:0}).selected.length,0);
 a.equal(G.plan(h,{...opts,reserved:[other.id]}).selected.length,0);a.equal(G.plan(h,{...opts,reviews:{[other.id]:{due:T+1}}}).selected.length,0);
 a.equal(G.plan(h,{...opts,reviews:new Map([[other.id,{due:T}]])}).selected[0].reason,'due');
 const same=G.plan(h,{...opts,reserved:[other.id],reviews:{[sample.id]:{due:T}}});a.equal(same.selected[0].id,sample.id);
 a.equal(G.plan([...h,e(other,'recovered',T,clean)],{...opts,reviews:{[other.id]:{due:T}}}).selected.length,0);
 a.equal(G.plan([...h,e(other,'seen',T,{kind:'exposure'})],opts).selected.length,0);
 let touched=0;const dangerous={};Object.defineProperty(dangerous,other.id,{enumerable:true,get(){touched++;throw Error('review read');}});a.equal(G.plan(h,{...opts,reviews:dangerous}).selected.length,0);a.equal(touched,0);
 const scope=C.find(c=>c.concept==='g1.l04.past-polite'),target=scope.items[0],probe=k.scenarioAssessment.catalogue().find(p=>p.concept===scope.concept);a.ok(G.plan([e(target,'weak')],{now:T}).selected.length);a.ok(!G.plan([e(target,'weak')],{now:T,reserved:[probe.id]}).selected.some(p=>p.concept===scope.concept));
 const full=C.flatMap(c=>['recognition','production'].map(skill=>c.items.find(q=>q.skill===skill))).map((q,i)=>e(q,'weak-'+i,T-i));const plan=G.plan(full,{now:T,limit:8,newLimit:8});a.equal(plan.selected.length,8);a.equal(new Set(plan.selected.map(x=>x.id)).size,8);a.equal(new Set(plan.selected.map(x=>x.concept)).size,8);a.deepEqual(G.plan([...full].reverse(),{now:T,limit:8,newLimit:8}),plan);
 for(const opt of [{limit:9},{newLimit:9},{reserved:['a\n']},{now:-1},{lesson:13},{reviews:[]}])a.throws(()=>G.plan(h,{...opts,...opt}));
});
test('0.35: actual canonical portable practice outcome triggers adaptive selection after committed history only',()=>{
 const W=k.stackIntegration,uuid='00000000-0000-4000-8000-000000000001',event=e(sample,uuid,T),env={schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:1,purpose:'practice',event};
 a.equal(G.plan([],{now:T}).selected.length,0);const merged=W.reconcileOutcomeBatch(W.emptyOutcomeLedger(),[env],{now:T});const history=W.historyFromLedger(merged.ledger,{now:T});a.equal(history.length,1);a.equal(G.plan(history,{now:T}).selected[0].sourceId,sample.id);
 const before=JSON.stringify(history);G.profile(history,{now:T});G.plan(history,{now:T});a.equal(JSON.stringify(history),before);
});
test('0.35: browser VM parity and frozen previous content where adaptive signals are not used',()=>{
 const vm=require('node:vm'),fs=require('node:fs'),ctx=vm.createContext({});vm.runInContext(fs.readFileSync(require.resolve('./index.cjs'),'utf8'),ctx);
 const h=[e(sample,'bad')],o={now:T,lesson:1};const json=fn=>JSON.parse(vm.runInContext(`JSON.stringify(KanaForge.grammarAdaptive.${fn}(${JSON.stringify(h)},${JSON.stringify(o)}))`,ctx));
 a.deepEqual(json('profile'),G.profile(h,o));a.deepEqual(json('plan'),G.plan(h,o));
});
test('0.35.1: simultaneous clean alternatives cannot be immediately recycled as remediation',()=>{
 const h=[e(sample,'bad'),e(other,'good',T,clean)],reviews={[other.id]:{due:T}};
 a.equal(item(h,sample).state,'incorrect');a.equal(item(h,other).state,'clean');
 a.equal(G.plan(h,{now:T,lesson:1,reviews}).selected.length,0);
 a.equal(G.plan([e(sample,'bad'),e(other,'good',T-1,clean)],{now:T,lesson:1,reviews}).selected[0].id,other.id);
 a.deepEqual(G.plan([...h].reverse(),{now:T,lesson:1,reviews}),G.plan(h,{now:T,lesson:1,reviews}));
});
test('0.35.1: a due equivalent preserves the scarce new quota for a different weak concept',()=>{
 const second=C[1].items.find(q=>q.skill==='recognition'),h=[e(sample,'bad',T),e(second,'bad2',T-1)],reviews={[sample.id]:{due:T}},opts={now:T,lesson:1,limit:2,newLimit:1,reviews};
 const p=G.plan(h,opts);a.equal(p.selected.length,2);a.equal(p.selected[0].id,sample.id);a.equal(p.selected[0].reason,'due');a.equal(p.selected[1].concept,second.concept);a.equal(p.newCount,1);
 a.deepEqual(G.plan([...h].reverse(),opts),p);
 a.equal(G.plan(h,{...opts,limit:1}).selected[0].reason,'new');
 a.equal(G.plan(h,{...opts,reviews:{[sample.id]:{due:T+1}}}).selected.length,1);
 a.equal(G.plan(h,{...opts,reserved:[sample.id]}).selected.length,1);
});
test('0.35.1: recovery, exposure, aging and replay remain separate across every concept/skill',()=>{
 for(const c of C)for(const skill of ['recognition','production']){
  const [q,alternate]=c.items.filter(x=>x.skill===skill),t=T-30*D;
  const weak=e(q,'weak',t),exposure=e(q,'exposed',T,{kind:'skip'}),resolved=e(q,'recovered',T+1,clean);
  a.equal(item([weak,exposure],q,T).state,'incorrect');
  a.equal(item([weak,exposure],q,T+1).state,'stale');
  a.equal(item([weak,resolved,exposure],q,T+1).state,'clean');
  a.deepEqual(G.profile([weak,exposure,weak],{now:T}),G.profile([exposure,weak],{now:T}));
  if(alternate)a.equal(item([weak,e(alternate,'other-clean',T,clean)],q).state,'incorrect');
  a.equal(G.plan([weak,resolved],{now:T+1}).selected.length,0);
 }
});
