'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
const kb=require(path.resolve(process.argv[2],'src','bridge.cjs'));a.equal(k.version,'0.46.1');a.equal(kb.VERSION,'0.22.1');
const source={schemaVersion:'1.0.0',passageId:'studio.'+'a'.repeat(48),turns:[{id:'a',speaker:'a',text:'手を洗ってから、ご飯を食べます。昨日買った本を読みます。'}]},report=kb.analyzeCompoundSyntax(source);
a.equal(report.turns[0].sentences[0].structure.relation,'after');a.equal(report.turns[0].sentences[1].structure.relation,'noun-modification');
a.deepEqual(kb.consumerManifest().mapping,S.contractInfo().mapping);a.equal(S.planEditorialHandoff(report,kb.consumerManifest(),{engineVersion:kb.VERSION,now:T,lesson:12}).reason,'invalid-handoff');
const opts={now:T,lesson:2,routes:['distance'],minimumHorizon:7},empty=S.emptyOutcomeLedger(),review=l=>E.reviewContextTransfer(l,opts).rows[0],r=review(empty);
a.equal(r.status,'unseen');
function event(id,n,time,g,purpose='practice'){return {schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:2,purpose,event:{id:'46000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind:'answer',x:id,time,ok:g.correct,rate:g.rate,assisted:g.assisted}};}
function prep(id,n,time){const q=k.exam.item(id),g=k.exercises.grade(q,q.answers[0],{assisted:false});a.equal(g.correct,true);return event(id,n,time,g);}
const [p,q]=r.probes.map(x=>x.id),first=k.novelAssessment.grade(p,'opt-0',{assisted:false}),second=k.scenarioAssessment.grade(q,'opt-1',{assisted:false});a.equal(first.correct,true);a.equal(second.correct,true);
const base=[prep(r.prerequisites.foundation,1,T-15*D),prep(r.prerequisites.context,2,T-14*D)],e1=event(p,3,T-7*D,first,'holdout'),e2=event(q,4,T,second,'holdout');
const prepared=S.reconcileOutcomeBatch(empty,base,{now:T}).ledger;a.equal(E.auditContextTransfer(prepared,opts).selected[0].id,p);
const one=S.reconcileOutcomeBatch(prepared,[e1],{now:T}).ledger;a.equal(review(one).status,'single-qualified');a.equal(E.auditContextTransfer(one,opts).selected[0].id,q);
const both=S.reconcileOutcomeBatch(one,[e2],{now:T}).ledger;a.equal(review(both).status,'paired-clean');const audit=E.auditContextTransfer(both,opts);a.equal(audit.rows[0].evidence,'paired-clean-shared-target');a.deepEqual(audit.selected,[]);a.equal(empty.outcomes.length,0);a.equal(both.outcomes.length,4);
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,syntaxReportNotHandoff:true,actualGradedPrerequisites:2,actualGradedDistinctProbes:2,pairedClean:true,sharedTargetLimit:true,automaticCredit:false}));
