'use strict';
// Offline integration acceptance test with synthetic, reviewed answers.
// No network, accounts, production data, or cross-host writes.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const k=require('../../index.cjs'),S=k.stackIntegration,fixture=require('./native-handoff.json');
const bridgeRoot=path.resolve(process.argv[2]??'');
if(process.argv.length!==3)throw new Error('Usage: node examples/stack-pilot/run.cjs PATH-TO-KOTOBA-BRIDGE-0.9.1');
const kb=require(path.join(bridgeRoot,'src','bridge.cjs'));
assert.equal(kb.VERSION,'0.9.1');assert.equal(k.version,'0.37.0');
assert.equal(fixture.sourceCommit,'52704f441340204cceac709a89407bc1499c872c');
assert.deepEqual(S.contractInfo().mapping,kb.courseMapping());
const T=1700000000000,D=86400000,uuid=n=>'00000000-0000-4000-8000-'+n.toString(16).padStart(12,'0');
const text='すみません。駅はどこですか。',analysis=kb.analyzeCourse(text);
const link=analysis.links.find(l=>analysis.analysis.matches[l.matchIndex].surface==='どこ'&&l.conceptIds.includes('g1.l02.location'));
assert.ok(link); assert.ok(kb.analyzeGrammar(text).sentences.some(s=>s.frame?.id==='location-question'));
const reader=kb.parsePracticeHandoff(JSON.stringify(kb.contextHandoff(text,[{matchIndex:link.matchIndex,candidateIndex:link.candidateIndex}],{requestId:uuid(1),createdAt:T,source:'reader'})));
const game=kb.parsePracticeHandoff(JSON.stringify(fixture.handoff));
assert.equal(game.source,'game');assert.notEqual(reader.requestId,game.requestId);
assert.deepEqual(reader.context,game.context);
assert.deepEqual(S.validateHandoff(game),game);
const options={stage:'beginner',lesson:2,now:T,limit:4,newLimit:2};
const readProposal=S.planHandoff([],reader,options),gameProposal=S.planHandoff([],game,options);
assert.deepEqual(readProposal.proposal,gameProposal.proposal);
assert.equal(gameProposal.requestId,game.requestId);
assert.deepEqual(readProposal.proposal.selected.map(q=>q.id),['@kf:g1.l02.location.1','@kf:g1.l02.location.3']);
const [rec,prod]=readProposal.proposal.selected.map(q=>q.id);
assert.ok(!S.planHandoff([],reader,{...options,reserved:[rec]}).proposal.selected.some(q=>q.id===rec));
const empty=kb.contextHandoff('ありがとうございます。',[],{requestId:uuid(3),createdAt:T,source:'reader'});
assert.deepEqual(S.planHandoff([],empty,options).proposal.selected,[]);
assert.throws(()=>kb.parsePracticeHandoff(JSON.stringify({...reader,history:[]})));
assert.throws(()=>S.validateHandoff({...reader,context:{...reader.context,conceptIds:['g1.l99.fake']}}));
const view=(history,now)=>k.competency.profile(history,{stage:'beginner',lesson:2,now}).concepts.find(c=>c.id==='g1.l02.location').skills;
assert.equal(view([],T).recognition.foundation.clean,0);
assert.equal(view([],T).production.foundation.clean,0);
const route=k.novelAssessment.catalogue().find(p=>p.routeId==='distance');
assert.ok(route);
function terminal(id,n,time,response,{purpose='practice',assisted=false}={}){
  const grade=purpose==='holdout'?k.novelAssessment.grade(id,response,{assisted}):k.exercises.grade(k.exam.item(id),response,{assisted});
  return S.validateOutcome({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:2,purpose,event:{id:uuid(n),kind:'answer',x:id,time,ok:grade.correct,rate:grade.rate,assisted:grade.assisted}},{now:time});
}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'kanaforge-stack-pilot-')),file=path.join(tmp,'synthetic-ledger.json');
let writes=0,accepted=0,replayed=0;
function save(ledger){
  // Single-process fixture: same-directory rename makes this test's
  // snapshot replacement atomic. Not a multi-writer production database.
  const next=file+'.new';fs.writeFileSync(next,JSON.stringify(ledger),{mode:0o600,flag:'wx'});
  fs.renameSync(next,file);writes++;
}
function load(){return JSON.parse(fs.readFileSync(file,'utf8'));}
function deliver(batch,now){
  const result=S.reconcileOutcomeBatch(load(),batch,{now});
  if(result.events.length)save(result.ledger);
  accepted+=result.events.length;replayed+=result.duplicates;
  return result;
}
function history(now){return S.historyFromLedger(load(),{now});}
try{
 save(S.emptyOutcomeLedger());
 assert.equal(history(T).length,0);
 // Fixed answers are reviewed synthetic test vectors, not student activity.
 const r=terminal(rec,10,T,'c0'),a=terminal(prod,11,T,'どこ',{assisted:true});
 assert.equal(r.event.ok,true);assert.equal(a.event.rate,'hard');
 deliver([r,a],T);let v=view(history(T),T);
 assert.equal(v.recognition.foundation.clean,1);assert.equal(v.production.foundation.clean,0);
 assert.equal(v.production.foundation.weak,1);
 const before=fs.readFileSync(file,'utf8'),replay=deliver([a,r,a],T);
 assert.equal(replay.events.length,0);assert.equal(replay.duplicates,3);assert.equal(fs.readFileSync(file,'utf8'),before);
 assert.throws(()=>deliver([terminal(prod,12,T,'どこ'),{...a,event:{...a.event,ok:false,rate:'again'}}],T),/Conflicting/);
 assert.equal(fs.readFileSync(file,'utf8'),before);
 const clean=terminal(prod,12,T+D,'どこ');deliver([clean],T+D);
 const due=T+8*D,delayed=terminal(prod,13,due,'どこ');deliver([delayed],due);
 v=view(history(due),due);assert.equal(v.production.foundation.horizons[7].confirmed,1);
 assert.equal(v.recognition.context.clean,0);assert.equal(v.recognition.holdout.seen,0);
 // Another explicit host-chosen exercise and curated context, not an
 // automatically awarded grade or part of the original proposal.
 const prep=T+9*D;
 const f=terminal(route.foundation,14,prep,'c0'),c=terminal(route.context,15,prep,'o0');
 assert.equal(f.event.ok,true);assert.equal(c.event.ok,true);deliver([f,c],prep);
 const probeAt=prep+7*D;
 const plan=k.novelAssessment.plan(history(probeAt),{stage:'beginner',lesson:2,now:probeAt,horizon:7});
 assert.ok(plan.selected.some(q=>q.id===route.id));
 assert.equal(view(history(probeAt),probeAt).recognition.holdout.horizons[7].eligible,1);
 assert.equal(view(history(probeAt),probeAt).recognition.holdout.horizons[7].passed,0);
 const p=terminal(route.id,16,probeAt,'opt-0',{purpose:'holdout'});assert.equal(p.event.ok,true);deliver([p],probeAt);
 v=view(history(probeAt),probeAt);assert.equal(v.recognition.holdout.horizons[7].passed,1);
 // A later failure stays weak and a skip never becomes a marked answer.
 const last=probeAt+D,wrong=terminal(rec,17,last,'invalid');
 assert.equal(wrong.event.ok,false);deliver([wrong],last);
 const skip={schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:2,purpose:'practice',event:{id:uuid(18),kind:'skip',x:'@kf:g1.l02.location.4',time:last}};
 deliver([skip],last);
 const h=history(last),final=view(h,last);
 assert.equal(final.recognition.foundation.weak,1);
 assert.equal(final.production.foundation.practiced,1);
 assert.equal(final.recognition.holdout.horizons[7].passed,1);
 assert.equal(h.find(e=>e.id===uuid(18)).kind,'exposure');
 assert.equal(h.length,9);assert.equal(accepted,9);assert.equal(replayed,3);
 const prohibited=new Set(['response','sourceText','text','prompt','answers','expected','learnerId','history','token','selections']);
 function inspect(x){if(x&&typeof x==='object')for(const [key,value] of Object.entries(x)){assert.ok(!prohibited.has(key),key);inspect(value);}}
 inspect(load());inspect(reader);inspect(game);inspect(readProposal);
 console.log(JSON.stringify({synthetic:true,bridge:kb.VERSION,kanaforge:k.version,nativeFixtureCommit:fixture.sourceCommit,proposals:2,
  proposalsEqual:true,emptyNoCredit:true,acceptedEvents:accepted,ignoredReplayEvents:replayed,conflictingBatchRejected:true,
  snapshotWrites:writes,productionRecall7d:final.production.foundation.horizons[7].confirmed,
  holdoutTransfer7d:final.recognition.holdout.horizons[7].passed,rawResponsesPersisted:false},null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
