'use strict';
// Offline negotiation/recovery across actual engine builds. Synthetic outcomes only.
const a=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),k=require('../../index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=40*D;
if(process.argv.length!==4)throw Error('Usage: node examples/stack-pilot-v8/run.cjs KB-0.12.0 KB-0.12.1');
const old=require(path.resolve(process.argv[2],'src','bridge.cjs')),kb=require(path.resolve(process.argv[3],'src','bridge.cjs'));
a.equal(k.version,'0.41.0');a.equal(old.VERSION,'0.12.0');a.equal(kb.VERSION,'0.12.1');
a.equal(fs.readFileSync(path.resolve(process.argv[3],'schemas/consumer-manifest-v1.schema.json'),'utf8'),fs.readFileSync(path.join(__dirname,'../../schemas/bridge-consumer-manifest-v1.schema.json'),'utf8'));
const manifest=kb.parseConsumerManifest(Buffer.from(JSON.stringify(kb.consumerManifest()))),oldManifest=kb.parseConsumerManifest(JSON.stringify(old.consumerManifest()));
a.throws(()=>kb.parseConsumerManifest(JSON.stringify(manifest).replace('"engine":','"engine":"kotobabridge","engine":')));
const text='駅はどこですか。',course=kb.analyzeCourse(text),selection=course.links.filter(l=>course.analysis.matches[l.matchIndex].surface==='どこ'&&l.conceptIds.includes('g1.l02.location')).map(({matchIndex,candidateIndex})=>({matchIndex,candidateIndex}));
a.equal(selection.length,1);
const native=require('./native-handoffs.json');a.equal(native.sourceCommit,'b63cd026e3c713713416fd8dfdfff53337babad0');a.equal(native.bridgeVersion,kb.VERSION);
const history=[],ledger=S.emptyOutcomeLedger();
for(const transport of ['game','reader']){
 const metadata={requestId:'00000000-0000-4000-8000-000000000001',createdAt:0,source:'reader'},reader=kb.contextHandoff(text,selection,metadata),request=transport==='reader'?reader:kb.parsePracticeHandoff(JSON.stringify(native.requests.find(r=>r.id==='station.question').handoff)),opts={engineVersion:kb.VERSION,transport,practice:{lesson:2,now:T}};
 a.deepEqual(reader,old.contextHandoff(text,selection,metadata));a.deepEqual(request.context,reader.context);a.equal(request.source,transport);
 const reject=S.planCompatibleHandoff(history,request,oldManifest,opts);
 a.equal(reject.reason,'incompatible-manifest');a.equal(reject.proposal,null);
 a.equal(S.planCompatibleHandoff(history,{...request,source:transport==='game'?'reader':'game'},manifest,opts).reason,'transport-mismatch');
 const ready=S.planCompatibleHandoff(history,request,manifest,opts);a.equal(ready.status,'ready');a.ok(ready.proposal.proposal.selected.length);
 a.deepEqual(ready.proposal,S.planHandoff(history,request,opts.practice));
}
a.deepEqual(history,[]);a.equal(E.profile(ledger,{now:T,lesson:2}).ledgerEvents,0);
const p=k.scenarioAssessment.catalogue().find(p=>p.routeId==='distance'),q=k.exam.item(p.foundation),r=k.exam.item(p.context),g1=k.exercises.grade(q,q.answers[0],{assisted:false}),g2=k.exercises.grade(r,r.answers[0],{assisted:false});
a.equal(g1.correct,true);a.equal(g2.correct,true);
const envelope=(id,n,time,g)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:manifest.mapping.curriculum,curriculumVersion:manifest.curriculumVersion,stage:'beginner',lesson:2,purpose:'practice',event:{id:'18000000-0000-4000-8000-'+String(n).padStart(12,'0'),kind:g?'answer':'exposure',x:id,time,...(g?{ok:g.correct,rate:g.rate,assisted:g.assisted}:{})}});
const base=[envelope(p.foundation,1,T-14*D,g1),envelope(p.context,2,T-14*D,g2),envelope(p.foundation,3,T-7*D),envelope(p.foundation,4,T-7*D)];
const canon=S.reconcileOutcomeBatch(ledger,base,{now:T}).ledger,row=(l,now)=>E.profile(l,{now,lesson:2}).rows.find(r=>r.concept===p.concept&&r.skill===p.skill);
a.equal(row(canon,T-1).scenario.horizons[7].eligible,0);a.equal(row(canon,T).scenario.horizons[7].eligible,1);a.equal(row(canon,T).scenario.horizons[7].passed,0);
a.deepEqual(S.reconcileOutcomeBatch(canon,base,{now:T}).ledger,canon);
console.log(JSON.stringify({version:k.version,bridge:kb.VERSION,transportChecks:2,refusedOldPins:2,refusedSourceMismatches:2,recoveredProposals:2,recordedEvents:4,automaticCredit:false}));
