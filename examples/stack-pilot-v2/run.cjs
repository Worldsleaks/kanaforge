'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const k=require('../../index.cjs'),S=k.stackIntegration,store=require('./snapshot.cjs');
const rows=require('./scenarios.json'),native=require('./native-handoffs.json');
const root=path.resolve(process.argv[2]??'');
if(process.argv.length!==3)throw Error('Usage: node examples/stack-pilot-v2/run.cjs PATH-TO-KOTOBA-BRIDGE-0.9.2');
const kb=require(path.join(root,'src','bridge.cjs')),commit='3c4e7e073787928355e863358d1d13a4db7f03e6';
assert.equal(k.version,'0.33.0');assert.equal(kb.VERSION,'0.9.2');assert.equal(native.sourceCommit,commit);assert.equal(native.bridgeVersion,kb.VERSION);
assert.deepEqual(S.contractInfo().mapping,kb.courseMapping());
assert.equal(rows.length,native.requests.length);
const T=1700000000000,D=86400000,uuid=n=>'00000000-0000-4000-8000-'+n.toString(16).padStart(12,'0');
const batch=[],proposals=[],idSet=new Set(),prohibited=new Set(['response','sourceText','text','prompt','answers','expected','learnerId','history','token','selections']);
function privacy(x){if(x&&typeof x==='object')for(const [key,value] of Object.entries(x)){assert.ok(!prohibited.has(key),key);privacy(value);}}
function graded(id,n,time,lesson,response,assisted=false){
 const grade=k.exercises.grade(k.exam.item(id),response,{assisted});
 return S.validateOutcome({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson,purpose:'practice',event:{id:uuid(n),kind:'answer',x:id,time,ok:grade.correct,rate:grade.rate,assisted:grade.assisted}},{now:time});
}
for(const [n,row] of rows.entries()){
 const grammar=kb.analyzeGrammar(row.text).sentences;
 if(row.frame)assert.ok(grammar.some(x=>x.frame?.id===row.frame),row.id);
 else assert.ok(grammar.every(x=>x.frame===null),row.id);
 const a=kb.analyzeCourse(row.text),matches=row.surface===null?[]:a.links.filter(l=>a.analysis.matches[l.matchIndex].surface===row.surface&&JSON.stringify(l.conceptIds)===JSON.stringify(row.concepts));
 if(row.surface!==null)assert.equal(matches.length,1,row.id);
 const reader=kb.parsePracticeHandoff(JSON.stringify(kb.contextHandoff(row.text,matches.map(({matchIndex,candidateIndex})=>({matchIndex,candidateIndex})),{requestId:uuid(n+200),createdAt:T,source:'reader'})));
 const g=native.requests[n];assert.equal(g.id,row.id);const game=kb.parsePracticeHandoff(JSON.stringify(g.handoff));
 assert.equal(game.source,'game');assert.notEqual(game.requestId,reader.requestId);
 for(const e of [reader,game]){assert.ok(!idSet.has(e.requestId));idSet.add(e.requestId);assert.deepEqual(S.validateHandoff(e),e);privacy(e);}
 assert.deepEqual(reader.context,game.context,row.id);assert.deepEqual(reader.context.conceptIds,row.concepts,row.id);
 const options={stage:'beginner',lesson:row.lesson,now:T,limit:4,newLimit:2};
 const read=S.planHandoff([],reader,options),nativePlan=S.planHandoff([],game,options);
 assert.deepEqual(read.proposal,nativePlan.proposal,row.id);privacy(read);
 assert.ok(read.proposal.selected.every(q=>row.concepts.includes(q.concept)),row.id);
 if(row.concepts.length){
  assert.ok(read.proposal.selected.length,row.id);
  const ids=read.proposal.selected.map(q=>q.id);
  assert.ok(!S.planHandoff([],reader,{...options,reserved:ids}).proposal.selected.some(q=>ids.includes(q.id)));
  const selected=read.proposal.selected.at(-1),question=k.exam.item(selected.id);
  assert.ok(question?.answers.length);
  const event=graded(selected.id,1000+n,T,row.lesson,question.answers[0]);
  assert.equal(event.event.ok,true);batch.push(event);
 }else assert.deepEqual(read.proposal.selected,[],row.id);
 proposals.push(read.proposal);
}
assert.equal(batch.length,7);
assert.equal(S.historyFromLedger(S.emptyOutcomeLedger(),{now:T}).length,0);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kf-pilot-v2-')),file=path.join(dir,'ledger.json'),worker=path.join(__dirname,'snapshot.cjs');
function interrupted(items,now,phase,status){
 const r=spawnSync(process.execPath,[worker,file,phase,String(now)],{input:JSON.stringify({batch:items}),encoding:'utf8',timeout:15000});
 assert.ifError(r.error);assert.equal(r.status,status,r.stderr);assert.equal(r.signal,null);
}
const bytes=()=>fs.readFileSync(file);
const history=(now)=>S.historyFromLedger(store.read(file,now),{now});
try{
 store.save(file,S.emptyOutcomeLedger());const blank=bytes();
 // Real separate processes exit at exact boundaries, not simulated power loss.
 interrupted(batch,T,'before-write',71);assert.deepEqual(bytes(),blank);assert.equal(fs.existsSync(file+'.new'),false);
 interrupted(batch,T,'before-rename',72);assert.deepEqual(bytes(),blank);assert.ok(fs.existsSync(file+'.new'));
 // Discard only the known uncommitted synthetic staging file after verifying
 // the committed snapshot. Never adopt or reset missing/corrupt state.
 assert.equal(history(T).length,0);fs.unlinkSync(file+'.new');
 interrupted(batch,T,'after-rename',73);assert.equal(history(T).length,7);assert.equal(fs.existsSync(file+'.new'),false);
 const committed=bytes();const replay=store.deliver(file,[...batch].reverse(),T,'normal');
 assert.equal(replay.events.length,0);assert.equal(replay.duplicates,7);assert.deepEqual(bytes(),committed);
 const first=batch[0],item=k.exam.item(first.event.x);
 const later=graded(first.event.x,2000,T+7*D,first.lesson,item.answers[0]);
 const conflict={...first,event:{...first.event,ok:false,rate:'again'}};
 assert.throws(()=>store.deliver(file,[later,conflict],T+7*D,'normal'),/Conflicting/);assert.deepEqual(bytes(),committed);
 const accepted=store.deliver(file,[later],T+7*D,'normal');assert.equal(accepted.events.length,1);
 const now=T+7*D,h=history(now);assert.equal(h.length,8);
 const profile=k.competency.profile(h,{stage:'beginner',lesson:5,now});
 const recognition=profile.concepts.find(c=>c.id==='g1.l02.location').skills;
 assert.equal(recognition.production.foundation.horizons[7].confirmed,1);
 const final=bytes();
 // Truncated bytes, duplicated decoded key, duplicate outcome identity,
 // missing committed snapshot and future-time read must all fail closed.
 for(const corrupt of [Buffer.from('{"schemaVersion":'),Buffer.from(final.toString().replace('"kind":','"kind":"outcome-ledger","kind":')),
  Buffer.from(JSON.stringify({...store.read(file,now),outcomes:[...store.read(file,now).outcomes,first]})),Buffer.from([0xff,0xff])]){
  fs.writeFileSync(file,corrupt);assert.throws(()=>store.deliver(file,[],now,'normal'));assert.deepEqual(bytes(),corrupt);fs.writeFileSync(file,final);
 }
 fs.renameSync(file,file+'.held');assert.throws(()=>store.deliver(file,[],now,'normal'));assert.equal(fs.existsSync(file),false);fs.renameSync(file+'.held',file);
 assert.throws(()=>store.read(file,T));assert.deepEqual(bytes(),final);
 privacy(store.read(file,now));
 console.log(JSON.stringify({synthetic:true,bridge:kb.VERSION,kanaforge:k.version,scenarios:rows.length,validatedHandoffs:20,matchingContextPairs:10,matchingProposals:10,linked:7,empty:3,committedEvents:8,replayedEvents:7,interruptedProcesses:3,conflictingBatchRejected:true,corruptionAndMissingStateRejected:true,productionRecall7d:1,rawResponsesPersisted:false},null,2));
}finally{fs.rmSync(dir,{recursive:true,force:true});}
