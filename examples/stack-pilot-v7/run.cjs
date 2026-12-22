'use strict';
// Technical acceptance only: synthetic grading, no app/storage/deployment.
const a=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),k=require('../../index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=40*D;
if(process.argv.length!==4)throw Error('Usage: node examples/stack-pilot-v7/run.cjs KB-0.11.1 KB-0.12.0');
const old=require(path.resolve(process.argv[2],'src','bridge.cjs')),kb=require(path.resolve(process.argv[3],'src','bridge.cjs'));
a.equal(k.version,'0.40.1');a.equal(old.VERSION,'0.11.1');a.equal(kb.VERSION,'0.12.0');
a.equal(fs.readFileSync(path.resolve(process.argv[3],'schemas/consumer-manifest-v1.schema.json'),'utf8'),fs.readFileSync(path.join(__dirname,'../../schemas/bridge-consumer-manifest-v1.schema.json'),'utf8'));
const manifest=kb.consumerManifest();
for(const transport of ['reader','game']){
 a.equal(S.checkBridgeManifest(manifest,{engineVersion:kb.VERSION,transport}).compatible,true);
 a.equal(S.checkBridgeManifest(manifest,{engineVersion:old.VERSION,transport}).compatible,false);
}
const text='駅はどこですか。',course=kb.analyzeCourse(text),links=course.links.filter(l=>course.analysis.matches[l.matchIndex].surface==='どこ'&&l.conceptIds.includes('g1.l02.location'));a.equal(links.length,1);
const selection=links.map(({matchIndex,candidateIndex})=>({matchIndex,candidateIndex})),metadata={requestId:'00000000-0000-4000-8000-000000000001',createdAt:T-7*D,source:'reader'};
const request=kb.contextHandoff(text,selection,metadata);a.deepEqual(request,old.contextHandoff(text,selection,metadata));
let ledger=S.emptyOutcomeLedger();
function offer(m){const check=S.checkBridgeManifest(m,{engineVersion:kb.VERSION,transport:'reader'});return check.compatible?S.planHandoff(S.historyFromLedger(ledger,{now:T}),request,{now:T,lesson:2}):null;}
a.equal(offer({...manifest,mapping:{...manifest.mapping,conceptIds:manifest.mapping.conceptIds.slice(1)}}),null);
a.ok(offer(manifest).proposal.selected.length);
a.equal(E.profile(ledger,{now:T}).ledgerEvents,0);
const p=k.scenarioAssessment.catalogue().find(p=>p.routeId==='distance'),foundation=k.exam.item(p.foundation),context=k.exam.item(p.context);
const g1=k.exercises.grade(foundation,foundation.answers[0],{assisted:false}),g2=k.exercises.grade(context,context.answers[0],{assisted:false}),g3=k.scenarioAssessment.grade(p.id,'opt-1',{assisted:false});
for(const g of [g1,g2,g3])a.equal(g.correct,true);
const envelope=(id,n,time,g,purpose='practice')=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:manifest.mapping.curriculum,curriculumVersion:manifest.curriculumVersion,stage:'beginner',lesson:2,purpose,event:{id:'17000000-0000-4000-8000-'+String(n).padStart(12,'0'),kind:'answer',x:id,time,ok:g.correct,rate:g.rate,assisted:g.assisted}});
const base=[envelope(p.foundation,1,T-7*D,g1),envelope(p.context,2,T-7*D,g2)],probe=envelope(p.id,3,T,g3,'holdout');
ledger=S.reconcileOutcomeBatch(ledger,base,{now:T}).ledger;
const row=l=>E.profile(l,{now:T,lesson:2}).rows.find(r=>r.concept===p.concept&&r.skill===p.skill);
a.equal(row(ledger).scenario.horizons[7].eligible,1);a.equal(row(ledger).scenario.horizons[7].passed,0);
const before=ledger;ledger=S.reconcileOutcomeBatch(ledger,[probe],{now:T}).ledger;
a.equal(row(ledger).scenario.horizons[7].passed,1);a.equal(row(ledger).holdout.horizons[7].passed,0);
a.deepEqual(S.reconcileOutcomeBatch(ledger,[probe],{now:T}).ledger,ledger);
const cueId=k.competency.catalogue().find(x=>x.id===p.concept).anchors.find(x=>x.id!==p.foundation).id;
const cue={...probe,purpose:'practice',event:{id:'17000000-0000-4000-8000-000000000004',kind:'exposure',x:cueId,time:T-1}};
const interrupted=S.reconcileOutcomeBatch(before,[cue,probe],{now:T}).ledger;
a.equal(row(interrupted).scenario.horizons[7].passed,0);a.equal(row(interrupted).scenario.seen,1);
a.equal(E.profile(ledger,{now:T}).ledgerEvents,3);a.ok(!JSON.stringify(ledger).includes('response'));
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,synthetic:true,consumerManifestParity:true,readerAndGameCompatibility:true,incompatibleOfferDenied:true,exactHandoffParity:true,actualSyntheticGrades:3,delayedScenarioPass:1,contaminatedScenarioPass:0,oldHoldoutPass:0,replayIdempotent:true,automaticCredit:false}));
