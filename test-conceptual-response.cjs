'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
const catalogue=k.grammarAdaptive.catalogue(),anchors=catalogue.flatMap(c=>c.items.filter(q=>q.kind==='anchor'));
const item=id=>k.exam.item(id);
const evt=(q,n,time,grade={ok:true,rate:'good',assisted:false},kind='answer',purpose='practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'49000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind,x:q.id,time,...(kind==='answer'?grade:{})}});
const ledger=events=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger;
const base={now:T,lesson:12,itemId:'@kf:g1.l11.desire.1',response:'c1'};
t('0.44 canonical response, reviewed contrast and independent prerequisite evidence without credit',()=>{
 const empty=S.emptyOutcomeLedger(),cold=E.diagnoseConceptualResponse(empty,base);a.equal(cold.result,'incorrect');a.equal(cold.contrast.relatedPrerequisite,'g1.l03.polite-verbs');a.equal(cold.ledgerEvents,0);a.equal(cold.focus[1].reason,'check-prerequisite-evidence');
 const [r0,r1]=anchors.filter(q=>q.concept==='g1.l03.polite-verbs'&&q.skill==='recognition'),[p0]=anchors.filter(q=>q.concept==='g1.l03.polite-verbs'&&q.skill==='production');
 const l=ledger([evt(r0,1,T,{ok:false,rate:'again',assisted:false}),evt(r1,2,T),evt(p0,3,T)]),before=JSON.stringify(l),actual=E.diagnoseConceptualResponse(l,base);
 a.equal(actual.focus[1].reason,'prior-observed-difficulty');a.equal(actual.focus[1].skill,'recognition');a.equal(actual.prerequisites.find(r=>r.skill==='production').counts.clean,1);a.equal(JSON.stringify(l),before);a.equal(actual.ledgerEvents,3);a.equal(empty.outcomes.length,0);
 const grade=k.exercises.grade(item(base.itemId),'c0',{assisted:false});a.equal(grade.correct,true);
 const good=E.diagnoseConceptualResponse(l,{...base,response:'c0'});a.equal(good.result,'correct');a.equal(good.contrast,null);a.deepEqual(good.focus,[]);
 const helped=E.diagnoseConceptualResponse(l,{...base,response:'c0',assisted:true});a.equal(helped.result,'assisted-correct');a.equal(helped.focus[0].reason,'current-assisted');
 const helpedBad=E.diagnoseConceptualResponse(l,{...base,assisted:true});a.equal(helpedBad.result,'assisted-incorrect');
});
t('0.44 every canonical anchor agrees with existing grading and rejects invented identifiers',()=>{
 for(const q of anchors){const spec=item(q.id),wrong=spec.format==='choice'?spec.options.find(o=>!spec.answers.includes(o.id)).id:'違う答え',raw={now:T,lesson:q.lesson,itemId:q.id,response:spec.answers[0]};
  for(const [response,assisted] of [[spec.answers[0],false],[spec.answers[0],true],[wrong,false],[wrong,true]]){
   const grade=k.exercises.grade(spec,response,{assisted}),r=E.diagnoseConceptualResponse(S.emptyOutcomeLedger(),{...raw,response,assisted});
   a.equal(r.result,grade.correct?(assisted?'assisted-correct':'correct'):(assisted?'assisted-incorrect':'incorrect'));a.equal(r.item.concept,q.concept);a.equal(r.item.skill,q.skill);a.equal(r.ledgerEvents,0);a.ok(r.focus.every(f=>f.skill===q.skill));a.ok(r.focus.length<=4);
   if(spec.format==='text')a.equal(r.contrast,null);a.ok(!Object.hasOwn(r,'response'));a.ok(!Object.hasOwn(r,'expected'));
  }
  a.throws(()=>E.diagnoseConceptualResponse(S.emptyOutcomeLedger(),{...raw,response:spec.format==='choice'?'not-a-choice':'　。'}),TypeError);
 }
 for(const opts of [{itemId:'unknown'},{lesson:2},{now:NaN},{limit:0},{limit:9},{assisted:1},{response:{id:'c1'}},{extra:1}])a.throws(()=>E.diagnoseConceptualResponse(S.emptyOutcomeLedger(),{...base,...opts}),TypeError);
 const obj={...base};Object.defineProperty(obj,'response',{enumerable:true,get(){throw Error('getter executed')}});a.throws(()=>E.diagnoseConceptualResponse(S.emptyOutcomeLedger(),obj),TypeError);
});
t('0.44.1 follow-up uses protected tutor, reserves just-reviewed anchor, and never selects a forced exercise',()=>{
 const empty=S.emptyOutcomeLedger(),sessionOptions={limit:4,weeklyGoal:{weekStart:T,recognition:1,production:1}},raw={...base,itemId:'@kf:g1.l01.identity.1',sessionOptions},p=E.planConceptualReinforcement(empty,raw);
 a.equal(p.session.protectWaiting,true);a.equal(p.review.result,'incorrect');a.equal(p.recommendations[0].action,'review-current-contrast');a.equal(p.recommendations[0].disposition,'included-by-tutor');a.ok(p.recommendations[0].plannedIds.length>0);
 const all=[...p.session.assessment,...p.session.practice,...p.session.recovery,...p.session.gaps,...p.session.introductions];a.ok(all.length<=4);a.ok(!all.some(x=>x.id===raw.itemId));a.ok(p.recommendations[0].plannedIds.every(id=>all.some(q=>q.id===id)));
 a.deepEqual(p,E.planConceptualReinforcement(empty,raw));a.equal(empty.outcomes.length,0);
 const wrong=E.planConceptualReinforcement(empty,{...raw,itemId:'@kf:g1.l01.identity.3',response:'違う答え'});a.equal(wrong.recommendations[0].action,'review-current-response');a.equal(wrong.review.contrast,null);
 const correct=E.planConceptualReinforcement(empty,{...raw,response:'c0'});a.deepEqual(correct.recommendations,[]);
 for(const sessionOptions of [null,{}, {...raw.sessionOptions,protectWaiting:false},{...raw.sessionOptions,reserved:null},{...raw.sessionOptions,now:T-1},{...raw.sessionOptions,lesson:1},{...raw.sessionOptions,reserved:[{}]}])a.throws(()=>E.planConceptualReinforcement(empty,{...raw,sessionOptions}),TypeError);
});
t('0.44.1 observed earlier weakness, conflicts, stale and missing evidence lead to different advisory actions',()=>{
 const r=anchors.filter(q=>q.concept==='g1.l03.polite-verbs'&&q.skill==='recognition'),sessionOptions={limit:4,weeklyGoal:{weekStart:T,recognition:1,production:1}};
 const plan=events=>E.planConceptualReinforcement(ledger(events),{...base,sessionOptions}),get=p=>p.recommendations.find(x=>x.id==='g1.l03.polite-verbs');
 a.equal(get(plan([])).action,'check-missing-evidence');
 a.equal(get(plan([evt(r[0],1,T,{ok:false,rate:'again',assisted:false})])).action,'reinforce-observed-prerequisite');
 a.equal(get(plan([evt(r[0],1,T),evt(r[0],2,T,{ok:false,rate:'again',assisted:false}),evt(r[1],3,T)])).action,'clarify-conflicting-evidence');
 a.equal(get(plan([evt(r[0],1,T-31*D),evt(r[1],2,T)])).action,'refresh-stale-evidence');
 const correct=plan([evt(r[0],1,T),evt(r[1],2,T)]);a.ok(!get(correct));a.ok(correct.protectedConcepts.includes('g1.l03.polite-verbs'));
});
t('0.44.1 current feedback excludes even eligible independent probes in the reviewed concept',()=>{
 const probe=k.novelAssessment.catalogue().find(p=>p.routeId==='distance'),scenario=k.scenarioAssessment.catalogue().find(p=>p.routeId==='distance'),q=anchors.find(q=>q.concept==='g1.l02.location'&&q.skill==='recognition'),spec=item(q.id);
 const l=ledger([evt({id:probe.foundation},1,T-9*D),evt({id:probe.context},2,T-9*D)]),sessionOptions={limit:4,assessmentLimit:2,minimumHorizon:7,weeklyGoal:{weekStart:T-6*D,recognition:1,production:1}};
 const baseline=E.planTutor(l,{...sessionOptions,now:T,lesson:2});a.ok(baseline.assessment.some(x=>x.id===probe.id||x.id===scenario.id));
 const out=E.planConceptualReinforcement(l,{now:T,lesson:2,itemId:q.id,response:spec.options.find(o=>!spec.answers.includes(o.id)).id,sessionOptions});
 a.ok(!out.session.assessment.some(x=>x.id===probe.id||x.id===scenario.id));a.ok(![...out.session.practice,...out.session.recovery,...out.session.gaps,...out.session.introductions].some(x=>x.concept==='g1.l02.location'));a.equal(out.recommendations[0].disposition,'deferred-by-tutor');a.equal(out.review.ledgerEvents,2);a.equal(l.outcomes.length,2);
});
