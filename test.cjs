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
