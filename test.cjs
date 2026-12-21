'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm'),fs=require('node:fs');
const k=require('./index.cjs');
test('46 + 33 + 25 stable entries per script, unique keys',()=>{
 for(const script of ['hiragana','katakana']){
  const rows=k.catalogue(script);assert.equal(rows.length,104);assert.equal(new Set(rows.map(c=>c.glyph)).size,104);
  assert.deepEqual(rows.slice(0,46).map(x=>x.group),Array(46).fill('basic'));assert.equal(rows[46].group,'combination');assert.equal(rows[79].group,'marked');
 }
 assert.equal(k.catalogue('both').length,208);assert.equal(k.lookup('ぎょ').reading,'gyo');assert.equal(k.lookup('ギョ').reading,'gyo');
 assert.equal(k.lookup('ｼ').glyph,'シ');assert.equal(k.lookup('か\u3099').glyph,'が');assert.equal(k.lookup('猫'),null);
});
test('readings distinguish orthographic aliases; dictation allows homophones',()=>{
 for(const [glyph,input] of [['し',' SHI '],['シ','si'],['ち','ti'],['つ','tu'],['ふ','hu'],['ぢ','di'],['づ','du'],['じょ','jyo'],['チャ','tya'],['を','o']])assert.equal(k.checkAnswer(glyph,input),true,glyph);
 for(const [glyph,input] of [['じ','di'],['ず','du'],['ぬ','me'],['ぎょ','jo'],['お','wo'],['あ',''],['か','か']])assert.equal(k.checkAnswer(glyph,input),false,glyph);
 for(const [glyph,input] of [['ぢ','じ'],['ヂ','ジ'],['づ','ず'],['お','を'],['お','wo'],['オ','ｦ'],['ジ','di'],['ぎょ','ギョ']])assert.equal(k.checkAnswer(glyph,input,'dictation'),true,glyph);
 assert.equal(k.checkAnswer('ぎょ','じょ','dictation'),false);assert.throws(()=>k.checkAnswer('あ','a','invalid'));
});
test('planner respects eligibility, overdue priority, fresh cap and stable order; no mutation',()=>{
 const reviews={あ:{due:100,level:2},う:{due:70,level:0},い:{due:110,level:0,needsWork:true},お:{due:200,level:3}};
 const snapshot=JSON.stringify(reviews);
 const rows=k.plan({eligible:['あ','い','う','え','お','か','き'],reviews,now:100,limit:10,newLimit:1});
 assert.deepEqual(rows.map(x=>[x.glyph,x.reason]),[['う','due'],['あ','due'],['い','reinforce'],['え','new'],['お','review']]);
 assert.equal(JSON.stringify(reviews),snapshot);assert.equal(k.plan({reviews:new Map(),limit:10}).length,5);
 assert.equal(k.plan({script:'katakana',eligible:['あ']}).length,0);assert.throws(()=>k.plan({limit:0}));assert.throws(()=>k.catalogue('invalid'));
});
test('classic browser script works without Node, network or storage',()=>{
 const ctx=vm.createContext({}); vm.runInContext(fs.readFileSync(require.resolve('./index.cjs'),'utf8'),ctx);
 assert.equal(vm.runInContext("KanaForge.checkAnswer('ぬ','nu')",ctx),true);
 assert.equal(vm.runInContext('KanaForge.catalogue("both").length',ctx),208);
});


test('phonetics segments yoon, nasal, sokuon, long mark and extended kana without changing legacy catalogue',()=>{
 const p=k.phonetics;
 for(const [text,n,r] of [['きょう',2,'kyou'],['がっこう',4,'gakkou'],['コンピューター',6,'konpyuutaa'],['マッチ',3,'matchi'],['ファイル',3,'fairu'],['しんよう',4,"shin'you"],['ｺｰﾋｰ',4,'koohii'],['か\u3099',1,'ga'],['きゃ',1,'kya']]){
  const a=p.analyze(text);assert.equal(a.complete,true,text);assert.equal(a.moraCount,n,text);assert.equal(a.romanized,r,text);
 }
 assert.equal(p.analyze('わたしは',{particleIndices:[3]}).romanized,'watashiwa');assert.equal(p.analyze('は').romanized,'ha');
 assert.equal(p.analyze('おばあさん').tokens[2].longVowelCandidate,true);
 assert.equal(p.analyze('猫').moraCount,null);assert.equal(p.analyze('っあ').complete,false);assert.equal(p.analyze('ー').complete,false);
 assert.equal(p.analyze('あ',{particleIndices:[0]}).complete,false);assert.equal(p.analyze('にゃ',{particleIndices:[9]}).complete,false);
 assert.equal(k.catalogue('both').length,208);assert.ok(p.extendedCatalogue().some(x=>x.glyph==='ティ'));
});


test('original exercise corpus: stable unique IDs, all modes and stage separation',()=>{
 const rows=k.exercises.starter('expanded');assert.equal(rows.length,24);assert.equal(new Set(rows.map(e=>e.id)).size,rows.length);
 assert.equal(k.exercises.starter('beginner').length,20);assert.equal(new Set(rows.map(e=>e.type)).size,9);
 for(const row of rows){const a=k.exercises.grade(row,row.answers[0]);assert.equal(a.correct,true,row.id);assert.equal(a.unassisted,true);assert.equal(k.exercises.grade(row,row.answers[0],{assisted:true}).rate,'hard');}
 assert.throws(()=>k.exercises.starter('invalid'));
});
test('grading is explicit, Unicode aware and rejects malformed/incorrect answers',()=>{
 const rows=k.exercises.starter('expanded'),by=id=>rows.find(e=>e.id==='@kf:'+id);
 assert.equal(k.exercises.grade(by('mora.02'),'４').correct,true);assert.equal(k.exercises.grade(by('mora.02'),'4.0').correct,false);
 assert.equal(k.exercises.grade(by('translation.02'),' MI RELOJ. ').correct,true);assert.equal(k.exercises.grade(by('translation.01'),'がくせいです。').correct,true);
 assert.equal(k.exercises.grade(by('particle.01'),'の').correct,false);assert.equal(k.exercises.grade(by('order.01'),['t1','t4','t5','t3','t0','t2']).correct,true);
 assert.equal(k.exercises.grade(by('order.01'),['t1','t4','t5','t3','t0','t0']).correct,false);
 assert.equal(k.exercises.grade(by('dictation.02'),'がこう').correct,false);assert.equal(k.exercises.grade(by('dictation.02'),'がっこう').correct,true);
 assert.throws(()=>k.exercises.define({...by('particle.01'),answers:['unknown']}));assert.throws(()=>k.exercises.define({...by('dictation.01'),audioText:undefined}));
 assert.equal(k.exercises.grade(k.exercises.kana('ぢ'),'DI').correct,true);assert.equal(k.exercises.grade(k.exercises.kana('じ'),'di').correct,false);
 assert.equal(k.exercises.grade(k.exercises.kana('じ',{direction:'recall'}),'ぢ').correct,true);
});


test('compatible scheduler preserves waiting reviews, errors, assistance, growth and cap',()=>{
 const L=k.learning,t=86400000;
 const a=L.review(null,{correct:false,time:t});assert.equal(a.level,0);assert.equal(a.due,t+60000);
 const early=L.review(a,{correct:true,time:t+100,method:'kf-recognition'});assert.equal(early.due,a.due);assert.equal(early.needsWork,true);
 const b=L.review(a,{correct:true,time:a.due,method:'kf-recognition'});assert.equal(b.level,1);assert.equal(b.due,a.due+t);
 const c=L.review(b,{correct:true,time:b.due,method:'kf-recognition'});assert.equal(c.level,2);assert.equal(c.span,2);
 const d=L.review(c,{correct:true,assisted:true,time:c.due});assert.equal(d.needsWork,true);assert.equal(d.due,c.due+600000);
 assert.equal(L.review({level:8,span:180,due:t,promoted:0},{correct:true,time:t,rate:'easy'}).span,180);
 assert.throws(()=>L.review(null,{correct:true,time:NaN}));
});
test('learning diagnostics separate recognition, production and retention, replay idempotently',()=>{
 const L=k.learning,s=k.exercises.starter().slice(0,6),day=86400000;
 const event=(id,x,time,ok,rate='good')=>({kind:'answer',id,x,time,ok,rate});
 const a=event('a',s[0].id,0,true),b=event('b',s[0].id,day,true),c=event('c',s[0].id,8*day,true,'hard'),d=event('d',s[0].id,40*day,true),e=event('e',s[4].id,0,false);
 const history=[d,b,a,c,e,b,event('unknown','not-known',0,true),event('future',s[1].id,41*day,true)];
 const stats=L.summarize(s,history,{now:40*day});assert.equal(stats.total.attempts,5);assert.equal(stats.total.distinct,2);assert.equal(stats.total.production.attempts,4);assert.equal(stats.total.recognition.attempts,1);assert.equal(stats.total.assisted,1);assert.equal(stats.total.wrong,1);
 assert.deepEqual(stats.total.retention[24],{eligible:3,unassisted:2,accuracy:2/3});assert.deepEqual(stats.total.retention[168],{eligible:2,unassisted:1,accuracy:.5});assert.deepEqual(stats.total.retention[720],{eligible:1,unassisted:1,accuracy:1});
 assert.equal(L.summarize(s,[],{now:0}).total.accuracy,null);
 const replay=L.replay(s,history,{now:40*day});assert.equal(replay.get(s[0].id).attempts,4);assert.equal(replay.get(s[4].id).misses,1);
 const plan=L.plan(s,{reviews:replay,history,now:40*day,limit:10,newLimit:2});assert.equal(plan[0].id,s[4].id);assert.equal(plan.filter(e=>e.reason==='new').length,2);assert.ok(!plan.some(e=>e.id===s[0].id));
 assert.throws(()=>L.plan([s[0],s[0]]));assert.throws(()=>L.plan(s,{limit:0}));
});
test('final single kana never classified as yoon; final nasal and sokuon handled explicitly',()=>{
 const a=k.phonetics.analyze('がっこう');
 assert.equal(a.tokens.at(-1).kind,'kana');
 assert.equal(a.tokens.at(-1).longVowelCandidate,true);
 assert.equal(k.phonetics.analyze('ん').tokens[0].kind,'nasal');
 assert.equal(k.phonetics.analyze('っ').complete,false);
});
