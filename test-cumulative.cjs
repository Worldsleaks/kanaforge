'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=40*D;
const catalogue=k.grammarAdaptive.catalogue(),uuid=n=>'12000000-0000-4000-8000-'+n.toString(16).padStart(12,'0');
const outcome=(id,n,time,extra={},purpose='practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:uuid(n),kind:'answer',x:id,time,ok:true,rate:'good',assisted:false,...extra}});
const exposure=(id,n,time,purpose='practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:uuid(n),kind:'skip',x:id,time}});
const led=(events,now=T)=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now}).ledger;
const profile=(events,now=T,lesson=12)=>E.profile(led(events,now),{now,lesson});
const row=(p,c,skill)=>p.rows.find(r=>r.concept===c&&r.skill===skill);
const manifest=()=>({schemaVersion:'1.0.0',kind:'bridge-consumer-manifest',engine:'kotobabridge',engineVersion:'0.12.0',curriculumVersion:'1.0.0',mapping:S.contractInfo().mapping,contracts:{course:'1.0.0',contextRequest:'1.0.0',practiceHandoff:'1.0.0',reader:'1.0.0',gamePack:'1.0.0',grammarV1:'1.0.0',grammarV2:'2.0.0',dialogue:'1.0.0'},limits:{handoffBytes:4096}});
const check=(m,transport='reader',engineVersion='0.12.0')=>S.checkBridgeManifest(m,{transport,engineVersion});
t('0.36 bridge manifest checks exact engine, mapping, transport and wire versions without granting trust',()=>{
 const m=manifest();a.equal(check(m).compatible,true);a.equal(check(m,'game').compatible,true);
 a.deepEqual(check(m,'reader','0.11.1').issues,['engine-version']);
 for(const [edit,issue] of [[{curriculumVersion:'2.0.0'},'curriculum'],[{mapping:{...m.mapping,curriculum:'other'}},'curriculum'],[{mapping:{...m.mapping,mappingVersion:'2.0.0'}},'mapping-version'],[{mapping:{...m.mapping,conceptIds:m.mapping.conceptIds.slice(1)}},'mapping-membership'],[{contracts:{...m.contracts,contextRequest:'2.0.0'}},'context-request'],[{contracts:{...m.contracts,practiceHandoff:'2.0.0'}},'practice-handoff'],[{limits:{handoffBytes:4097}},'handoff-limit']]){
  for(const transport of ['reader','game']){const r=check({...m,...edit},transport);a.equal(r.compatible,false);a.deepEqual(r.issues,[issue]);}
 }
 a.deepEqual(check({...m,contracts:{...m.contracts,gamePack:'2.0.0'}},'game').issues,['game-pack']);
 a.equal(check({...m,contracts:{...m.contracts,gamePack:'2.0.0'}}).compatible,true);
 a.deepEqual(check({...m,contracts:{...m.contracts,reader:'2.0.0'}}).issues,['reader']);
 a.equal(check({...m,contracts:{...m.contracts,reader:'2.0.0'}},'game').compatible,true);
 a.equal(check({...m,mapping:{...m.mapping,conceptIds:[...m.mapping.conceptIds].reverse()}}).compatible,true);
 // Unused optional grammar/dialogue versions do not authorize or disable the
 // practice handoff; callers must negotiate those separate features themselves.
 a.equal(check({...m,contracts:{...m.contracts,dialogue:'9.0.0'}}).compatible,true);
 for(const invalid of [{...m,schemaVersion:'2.0.0'},{...m,engineVersion:'0.12.0\n'},{...m,mapping:{...m.mapping,conceptIds:Array(1)}},{...m,mapping:{...m.mapping,conceptIds:['g1.l01.identity','g1.l01.identity']}},{...m,history:[]},{...m,contracts:{...m.contracts,unknown:'1.0.0'}},{...m,limits:{handoffBytes:0}}])a.throws(()=>check(invalid),TypeError);
 a.throws(()=>S.checkBridgeManifest(m,{transport:'game'}),TypeError);a.throws(()=>check(m,'other'),TypeError);
 let read=0;const bad=manifest();Object.defineProperty(bad.mapping,'conceptIds',{enumerable:true,get(){read++;throw Error('getter');}});a.throws(()=>check(bad),TypeError);a.equal(read,0);
});
t('0.36 exact scoped denominators, separate dimensions and no synthetic score',()=>{
 const p=profile([]),sum=(name,field)=>p.rows.reduce((n,r)=>n+r[name][field],0);
 a.equal(p.rows.length,72);a.equal(sum('foundation','available'),144);a.equal(sum('context','available'),12);a.equal(sum('holdout','available'),8);a.equal(sum('scenario','available'),6);
 a.equal(p.rows.reduce((n,r)=>n+r.adaptive.counts.unseen,0),162);
 for(let lesson=1;lesson<=12;lesson++)for(const stage of ['beginner','expanded']){
  const r=E.profile(S.emptyOutcomeLedger(),{stage,lesson,now:T});a.equal(r.rows.length,catalogue.filter(c=>c.lesson<=lesson).length*2);a.ok(r.rows.every(x=>x.lesson<=lesson&&x.adaptive.status==='insufficient-evidence'));a.equal(r.ledgerEvents,0);
 }
 a.ok(p.rows.every(r=>r.foundation.clean===0&&r.holdout.seen===0&&r.scenario.seen===0));a.ok(!Object.hasOwn(p,'score'));a.ok(!JSON.stringify(p).includes('requestId'));
 p.rows[0].foundation.available=999;a.equal(profile([]).rows[0].foundation.available,2);
});
t('0.36 cumulative canonical ledger retains earlier events, exact replay and distinct same-time conflict',()=>{
 const c=catalogue[0],q=c.items.find(x=>x.skill==='recognition'),first=outcome(q.id,1,T-7*D),repeat=outcome(q.id,2,T),opts={now:T};
 let l=led([first,repeat]);const initial=E.profile(l,opts);a.equal(row(initial,c.concept,q.skill).foundation.horizons[7].confirmed,1);
 const replay=S.reconcileOutcomeBatch(l,[repeat],opts);a.deepEqual(replay.ledger,l);a.deepEqual(E.profile(replay.ledger,opts),initial);
 l=led([first,repeat,outcome(q.id,3,T)]);const r=row(E.profile(l,opts),c.concept,q.skill);
 a.equal(r.foundation.clean,0);a.equal(r.foundation.unconfirmed,1);a.equal(r.foundation.horizons[7].confirmed,0);a.equal(r.adaptive.status,'unconfirmed');
 a.deepEqual(E.profile(led([repeat,first,outcome(q.id,3,T)]),opts),E.profile(l,opts));
 a.throws(()=>E.profile({schemaVersion:'1.0.0',kind:'outcome-ledger',outcomes:[first,first]},opts),/Duplicate/);
 a.throws(()=>E.profile(led([first,repeat]),{now:T-1}),TypeError);
 a.throws(()=>E.profile([first,repeat],opts),TypeError);
});
t('0.36 all concept/skill foundation retention boundaries account for mapped concept exposure',()=>{
 for(const c of catalogue)for(const skill of ['recognition','production']){
  const q=c.items.find(x=>x.kind==='anchor'&&x.skill===skill),cue=c.items.find(x=>x.id!==q.id);
  const first=outcome(q.id,1,T-7*D),last=outcome(q.id,2,T),prior=outcome(q.id,2,T-1);
  a.equal(row(profile([first,prior],T-1),c.concept,skill).foundation.horizons[7].confirmed,0);
  a.equal(row(profile([first,last]),c.concept,skill).foundation.horizons[7].confirmed,1);
  a.equal(row(profile([first,exposure(cue.id,3,T-1),last]),c.concept,skill).foundation.horizons[7].confirmed,0);
 }
});
t('0.36 first held-out transfer is separate for both generations and concept cues prevent false delayed credit',()=>{
 const probeGroups=[['holdout',k.novelAssessment.catalogue()],['scenario',k.scenarioAssessment.catalogue()]],competence=k.competency.catalogue();
 for(const [dimension,probes] of probeGroups)for(const p of probes){
  const c=competence.find(x=>x.routeIds.includes(p.routeId)),concept=c.id,prep=[outcome(p.foundation,1,T-7*D),outcome(p.context,2,T-7*D)];
  const attempt=outcome(p.id,3,T,{},'holdout'),r=row(profile([...prep,attempt]),concept,p.skill);
  a.equal(r[dimension].horizons[7].passed,1,p.id);a.equal(r[dimension==='holdout'?'scenario':'holdout'].seen,0,p.id);
  const cue=c.anchors.find(x=>x.id!==p.foundation&&x.id!==p.context);
  const interrupted=row(profile([...prep,exposure(cue.id,4,T-1),attempt]),concept,p.skill);
  a.equal(interrupted[dimension].horizons[7].passed,0,p.id);a.equal(interrupted[dimension].seen,1);
  const retry=outcome(p.id,5,T,{},'holdout');a.equal(row(profile([...prep,attempt,retry]),concept,p.skill)[dimension].horizons[7].passed,0);
  const fail=outcome(p.id,3,T-1,{ok:false,rate:'again'},'holdout');a.equal(row(profile([...prep,fail,retry]),concept,p.skill)[dimension].horizons[7].passed,0);
 }
});
t('0.36 no history mutation, grade-free exposure and assistance do not manufacture clean evidence',()=>{
 const c=catalogue[0],q=c.items[0],h=[outcome(q.id,1,T-2*D,{ok:false,rate:'again'}),outcome(q.id,2,T-D,{rate:'hard',assisted:true}),exposure(q.id,3,T)],l=led(h),before=JSON.stringify(l),p=E.profile(l,{now:T});
 const r=row(p,c.concept,q.skill);a.equal(r.adaptive.status,'needs-reinforcement');a.equal(r.foundation.clean,0);a.equal(r.foundation.weak,1);a.equal(r.foundation.horizons[1].confirmed,0);
 a.equal(JSON.stringify(l),before);a.equal(p.ledgerEvents,3);a.ok(!JSON.stringify(p).includes(uuid(1)));
});
t('0.36 contextual retention uses all mapped concept cues, and distinct same-time answers abstain',()=>{
 for(const c of k.competency.catalogue())for(const target of c.contexts){
  const cue=c.anchors[0],first=outcome(target.id,1,T-7*D),repeat=outcome(target.id,2,T);
  a.equal(row(profile([first,repeat]),c.id,target.skill).context.horizons[7].confirmed,1,target.id);
  a.equal(row(profile([first,exposure(cue.id,3,T-1),repeat]),c.id,target.skill).context.horizons[7].confirmed,0,target.id);
  const conflict=row(profile([first,repeat,outcome(target.id,3,T)]),c.id,target.skill).context;
  a.equal(conflict.horizons[7].confirmed,0,target.id);a.equal(conflict.unconfirmed,1,target.id);
 }
});
t('0.36.1 simultaneous exposure-only records preserve assessed foundation and context grades but reset clocks',()=>{
 for(const c of k.competency.catalogue())for(const [dimension,targets] of [['foundation',c.anchors],['context',c.contexts]])for(const q of targets){
  const events=[outcome(q.id,1,0),outcome(q.id,2,7*D),exposure(q.id,3,8*D),exposure(q.id,4,8*D)];
  for(const days of [1,7,30]){
   const at=8*D+days*D,ready=row(profile(events,at),c.id,q.skill),before=row(profile(events,at-1),c.id,q.skill);
   a.equal(ready[dimension].clean,1,q.id);a.equal(ready[dimension].unconfirmed,0,q.id);
   a.equal(ready[dimension].horizons[7].confirmed,1,q.id);
   a.equal(before[dimension].horizons[days].eligible,0,q.id);a.equal(ready[dimension].horizons[days].eligible,1,q.id);
  }
  a.deepEqual(profile(events),profile([...events].reverse()));
  const conflict=row(profile([...events,outcome(q.id,5,8*D)]),c.id,q.skill);
  a.equal(conflict[dimension].unconfirmed,1,q.id);a.equal(conflict[dimension].horizons[7].confirmed,0,q.id);
 }
});
t('0.36.1 same-time exposures on prerequisite items preserve novel/scenario readiness only after full interval',()=>{
 for(const [dimension,probes] of [['holdout',k.novelAssessment.catalogue()],['scenario',k.scenarioAssessment.catalogue()]])for(const p of probes){
  const c=k.competency.catalogue().find(c=>c.routeIds.includes(p.routeId)),prep=[outcome(p.foundation,1,0),outcome(p.context,2,0),exposure(p.foundation,3,D),exposure(p.foundation,4,D)];
  for(const days of [1,7,30]){
   const at=D+days*D,r=row(profile(prep,at),c.id,p.skill),b=row(profile(prep,at-1),c.id,p.skill);
   a.equal(r[dimension].horizons[days].eligible,1,p.id);a.equal(b[dimension].horizons[days].eligible,0,p.id);
   const answer=outcome(p.id,5,at,{},'holdout');a.equal(row(profile([...prep,answer],at),c.id,p.skill)[dimension].horizons[days].passed,1,p.id);
  }
  const seen=[...prep,exposure(p.id,5,2*D,'holdout'),exposure(p.id,6,2*D,'holdout')];a.equal(row(profile(seen),c.id,p.skill)[dimension].seen,1);a.equal(row(profile(seen),c.id,p.skill)[dimension].horizons[7].eligible,0);
 }
});
t('0.36.1 zero and safe-integer clocks preserve exact exposure boundaries',()=>{
 const c=catalogue[0],q=c.items[0],max=Number.MAX_SAFE_INTEGER;
 a.equal(row(profile([exposure(q.id,1,0),exposure(q.id,2,0)],0),c.concept,q.skill).foundation.clean,0);
 const prep=[outcome(q.id,1,max-8*D),exposure(q.id,2,max-7*D),exposure(q.id,3,max-7*D)];
 a.equal(row(profile(prep,max-1),c.concept,q.skill).foundation.horizons[7].eligible,0);
 a.equal(row(profile(prep,max),c.concept,q.skill).foundation.horizons[7].eligible,1);
});
