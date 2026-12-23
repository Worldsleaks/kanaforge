'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
const kb=require(path.resolve(process.argv[2],'src','bridge.cjs'));a.equal(k.version,'0.50.1');a.equal(kb.VERSION,'0.21.1');
const source={schemaVersion:'1.0.0',passageId:'studio.'+'a'.repeat(48),turns:[{id:'a',speaker:'a',text:'学生だ。 学生です。 学生ですか。'}]},report=kb.analyzeGrammarRegister(source);
a.equal(report.turns[0].sentences[0].form.register,'plain');a.equal(report.turns[0].sentences[1].form.register,'polite');a.deepEqual(report.turns[0].sentences[2].alternatives,[]);
a.deepEqual(kb.consumerManifest().mapping,S.contractInfo().mapping);a.equal(S.planEditorialHandoff(report,kb.consumerManifest(),{engineVersion:kb.VERSION,now:T,lesson:12}).reason,'invalid-handoff');
const opts={now:T,lesson:1,targets:['g1.l01.identity'],minimumHorizon:7},empty=S.emptyOutcomeLedger(),review=l=>E.reviewConceptualRecovery(l,opts).rows[0];
a.equal(review(empty).status,'no-difficulty-observed');
function outcome(itemId,n,time,correct){const q=k.exam.item(itemId),response=correct?q.answers[0]:q.options.find(x=>!q.answers.includes(x.id)).id,g=k.exercises.grade(q,response,{assisted:false});a.equal(g.correct,correct);return {schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:1,purpose:'practice',event:{id:'4f000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind:'answer',x:itemId,time,ok:g.correct,rate:g.rate,assisted:g.assisted}};}
const a0='@kf:g1.l01.identity.1',a1='@kf:g1.l01.identity.2',fail=outcome(a0,1,T-14*D,false),correction=outcome(a0,2,T-7*D,true),delayed=outcome(a1,3,T,true);
const damaged=S.reconcileOutcomeBatch(empty,[fail],{now:T}).ledger,corrected=S.reconcileOutcomeBatch(damaged,[correction],{now:T}).ledger;
a.equal(review(damaged).status,'needs-correction');a.equal(review(corrected).status,'eligible-for-check');a.equal(review(corrected).validatedEpisodes,0);
const checked=S.reconcileOutcomeBatch(corrected,[delayed],{now:T}).ledger;a.equal(review(checked).status,'validated');a.equal(review(checked).validatedEpisodes,1);a.equal(review(checked).validation.itemId,a1);a.equal(empty.outcomes.length,0);
const after=S.reconcileOutcomeBatch(checked,[outcome(a1,4,T+1,false)],{now:T+1}).ledger,plan=E.planConceptualRecoveryReview(after,{...opts,now:T+1});
a.equal(plan.review.rows[0].relapses,1);a.equal(plan.attention[0].action,'reinforce-renewed-difficulty');
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,registerReportNotHandoff:true,actualCorrectionRequired:true,delayedDistinctAnchorRequired:true,recordedRelapse:1,automaticCredit:false}));
