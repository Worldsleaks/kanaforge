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
test('curriculum: exact coverage, compatible legacy IDs, staged catalogue and constrained scoring',()=>{
 const rows=k.curriculum.catalogue(),lessons=k.curriculum.lessons(),all=k.exercises.starter('expanded').concat(rows);
 assert.equal(rows.length,144);assert.equal(all.length,168);assert.equal(new Set(all.map(e=>e.id)).size,168);
 assert.equal(lessons.length,12);assert.equal(lessons.flatMap(l=>l.concepts).length,36);
 for(const l of lessons){
  assert.equal(k.curriculum.catalogue({lesson:l.lesson}).length,12);
  for(const c of l.concepts){
   const subset=k.curriculum.catalogue({concept:c.id});assert.equal(subset.length,4);
   assert.equal(subset.filter(e=>e.skill==='recognition').length,2);
   assert.equal(subset.filter(e=>e.skill==='production').length,2);
   for(const e of subset){
    assert.equal(e.lesson,l.lesson);assert.equal(k.exercises.define(e).lesson,l.lesson);
    assert.ok(!/[ァ-ヺ一-龯]/u.test(JSON.stringify(e)),e.id);
    for(const answer of e.answers)assert.ok(k.exercises.grade(e,answer).correct,e.id);
    assert.equal(k.exercises.grade(e,e.answers[0],{assisted:true}).unassisted,false);
    assert.equal(k.exercises.grade(e,'∅').correct,false);
    if(e.options)for(const o of e.options.filter(o=>!e.answers.includes(o.id)))assert.equal(k.exercises.grade(e,o.id).correct,false);
   }
  }
 }
 assert.throws(()=>k.curriculum.catalogue({lesson:13}));assert.throws(()=>k.curriculum.catalogue({concept:'__proto__'}));
 assert.throws(()=>k.exercises.define({...rows[0],lesson:0}));
});
test('mastery requires distinct evidence in both skills; delay, duplicate, error and recovery',()=>{
 const t=1000,d=86400000,c=k.curriculum.lessons()[0].concepts[0].id,rows=k.curriculum.catalogue({concept:c});
 const ev=(id,e,time,ok=true,rate='good')=>({kind:'answer',id,x:e.id,time,ok,rate});
 const read=(history,now)=>k.curriculum.diagnose(history,{now}).concepts.find(x=>x.id===c);
 assert.equal(read([],t).status,'unseen');
 const same=Array.from({length:20},(_,i)=>ev('r'+i,rows[0],t+i));
 assert.equal(read(same,t+30).status,'learning');
 const base=rows.map((e,i)=>ev('a'+i,e,t+i));
 assert.equal(read(base,t+10).status,'ready');
 const delayed=base.concat(ev('b1',rows[0],t+d),ev('b2',rows[2],t+d+2));
 assert.equal(read(delayed,t+d+10).status,'retained');
 assert.equal(read(delayed.concat(ev('next',rows[0],t+d+3)),t+d+10).status,'retained');
 assert.equal(read(delayed.concat(ev('err',rows[2],t+d+4,false)),t+d+10).status,'review');
 assert.equal(read(delayed.concat(ev('hint',rows[3],t+d+4,true,'hard')),t+d+10).status,'review');
 assert.deepEqual(read(delayed.concat(delayed),t+d+10),read(delayed,t+d+10));
 assert.equal(read(base.concat(ev('future',rows[0],t+d,false)),t+10).status,'ready');
});
test('curriculum planner recommends first unfinished lesson, admits due advanced items, honors explicit filters',()=>{
 const t=1000,all=k.curriculum.catalogue(),L1=k.curriculum.catalogue({lesson:1}),L2=k.curriculum.catalogue({lesson:2});
 const history=L1.map((e,i)=>({kind:'answer',id:'ok'+i,x:e.id,time:t,ok:true,rate:'good'}));
 const reviews=k.learning.replay(all,history,{now:t});
 assert.equal(k.curriculum.diagnose(history,{now:t}).recommendedLesson,2);
 assert.ok(k.curriculum.plan(history,{reviews,now:t}).every(p=>L2.some(e=>e.id===p.id)));
 const advanced=all.at(-1);reviews.set(advanced.id,{due:0,level:0});
 assert.equal(k.curriculum.plan(history,{reviews,now:t})[0].id,advanced.id);
 const targeted=k.curriculum.plan(history,{reviews,now:t,lesson:10,skill:'production',newLimit:3});
 assert.equal(targeted.length,3);assert.ok(targeted.every(p=>p.skill==='production'&&p.id.includes('l10')));
 assert.equal(k.curriculum.plan([], {now:t,concept:L1[0].concept,newLimit:2}).length,2);
});
test('conjugation golden forms: 24 verbs, eight forms, explicit classes and exceptions',()=>{
 const expected={
  kaku:['かきます','かきません','かきました','かきませんでした','かいて','かかない','かいた','かかなかった'],
  iku:['いきます','いきません','いきました','いきませんでした','いって','いかない','いった','いかなかった'],
  oyogu:['およぎます','およぎません','およぎました','およぎませんでした','およいで','およがない','およいだ','およがなかった'],
  hanasu:['はなします','はなしません','はなしました','はなしませんでした','はなして','はなさない','はなした','はなさなかった'],
  matsu:['まちます','まちません','まちました','まちませんでした','まって','またない','まった','またなかった'],
  shinu:['しにます','しにません','しにました','しにませんでした','しんで','しなない','しんだ','しななかった'],
  yomu:['よみます','よみません','よみました','よみませんでした','よんで','よまない','よんだ','よまなかった'],
  asobu:['あそびます','あそびません','あそびました','あそびませんでした','あそんで','あそばない','あそんだ','あそばなかった'],
  kau:['かいます','かいません','かいました','かいませんでした','かって','かわない','かった','かわなかった'],
  kaeru:['かえります','かえりません','かえりました','かえりませんでした','かえって','かえらない','かえった','かえらなかった'],
  hairu:['はいります','はいりません','はいりました','はいりませんでした','はいって','はいらない','はいった','はいらなかった'],
  aru:['あります','ありません','ありました','ありませんでした','あって','ない','あった','なかった'],
  taberu:['たべます','たべません','たべました','たべませんでした','たべて','たべない','たべた','たべなかった'],
  kiku:['ききます','ききません','ききました','ききませんでした','きいて','きかない','きいた','きかなかった'],
  motsu:['もちます','もちません','もちました','もちませんでした','もって','もたない','もった','もたなかった'],
  nomu:['のみます','のみません','のみました','のみませんでした','のんで','のまない','のんだ','のまなかった'],
  au:['あいます','あいません','あいました','あいませんでした','あって','あわない','あった','あわなかった'],
  toru:['とります','とりません','とりました','とりませんでした','とって','とらない','とった','とらなかった'],
  miru:['みます','みません','みました','みませんでした','みて','みない','みた','みなかった'],
  okiru:['おきます','おきません','おきました','おきませんでした','おきて','おきない','おきた','おきなかった'],
  neru:['ねます','ねません','ねました','ねませんでした','ねて','ねない','ねた','ねなかった'],
  deru:['でます','でません','でました','でませんでした','でて','でない','でた','でなかった'],
  suru:['します','しません','しました','しませんでした','して','しない','した','しなかった'],
  kuru:['きます','きません','きました','きませんでした','きて','こない','きた','こなかった']
 };
 const forms=k.conjugation.forms();
 assert.equal(k.conjugation.verbs().length,24);assert.equal(forms.length,8);
 assert.equal(k.conjugation.catalogue().length,192);
 assert.deepEqual(new Set(Object.keys(expected)),new Set(k.conjugation.verbs().map(v=>v.id)));
 for(const [id,answers] of Object.entries(expected))assert.deepEqual(forms.map(f=>k.conjugation.conjugate(id,f.id)),answers,id);
 for(const row of k.conjugation.catalogue()){assert.equal(row.skill,'production');assert.equal(k.exercises.grade(row,row.answers[0]).correct,true);assert.equal(k.exercises.grade(row,'∅').correct,false);}
 assert.throws(()=>k.conjugation.conjugate('unknown','te'));assert.throws(()=>k.conjugation.conjugate('iku','bad'));assert.equal(k.conjugation.catalogue({form:'te'}).length,24);
});
test('new bank: 276 unique original targets; stage protection and twelve audio prompts',()=>{
 const beginner=k.advanced.catalogue(),expanded=k.advanced.catalogue({stage:'expanded'}),all=k.exercises.starter('expanded').concat(k.curriculum.catalogue(),expanded);
 assert.equal(beginner.length,624+k.content.catalogue().length);assert.equal(expanded.length,636+k.content.catalogue({stage:'expanded'}).length);assert.equal(all.length,804+k.content.catalogue({stage:'expanded'}).length);assert.equal(new Set(all.map(e=>e.id)).size,all.length);
 assert.equal(k.listening.catalogue().length,24);assert.equal(new Set(k.listening.catalogue().map(e=>e.audioText)).size,12);
 assert.equal(k.exam.catalogue({stage:'expanded',bank:'g1-060'}).length,420);assert.equal(k.exam.catalogue({bank:'g1-060'}).length,408);assert.equal(k.exam.catalogue({bank:"g1-070"}).length,768);
 for(const e of expanded){assert.equal(k.exercises.grade(e,e.answers[0]).correct,true,e.id);assert.equal(k.exercises.grade(e,'∅').correct,false,e.id);assert.equal(k.exercises.grade(e,e.answers[0],{assisted:true}).unassisted,false);if(e.options)for(const o of e.options.filter(o=>!e.answers.includes(o.id)))assert.equal(k.exercises.grade(e,o.id).correct,false);}
 assert.throws(()=>k.exercises.define({...k.listening.catalogue()[0],audioText:undefined}));assert.throws(()=>k.advanced.catalogue({lesson:13}));
});
test('adaptive replay, quotas, scope, skip, deterministic response-dependent difficulty and history estimates',()=>{
 const config=k.exam.create([],{seed:123,lesson:12,length:20,now:1000}),run=(c,outcome)=>{
  let a=[],s=k.exam.replay(c);while(!s.complete){a.push({id:s.next.id,outcome});s=k.exam.replay(c,a);}return {a,s};
 };
 const correct=run(config,'correct'),wrong=run(config,'incorrect'),skip=run(config,'skipped');
 assert.equal(correct.s.correct,20);assert.equal(wrong.s.correct,0);assert.equal(skip.s.skipped,20);
 for(const d of k.exam.domains()){assert.equal(correct.s.domains[d].target,4);assert.equal(correct.s.domains[d].answered,4);assert.equal(correct.s.domains[d].nextLevel,3);assert.equal(wrong.s.domains[d].nextLevel,1);}
 assert.notDeepEqual(correct.a.map(a=>a.id),wrong.a.map(a=>a.id));assert.deepEqual(run(config,'correct'),correct);
 assert.equal(new Set(correct.a.map(a=>a.id)).size,20);assert.equal(new Set(correct.s.detail.filter(e=>e.domain==='listening').map(e=>k.exam.item(e.id).audioText)).size,4);
 assert.throws(()=>k.exam.replay(config,[{id:'bogus',outcome:'correct'}]));assert.throws(()=>k.exam.replay(config,[{id:correct.a[0].id,outcome:'unknown'}]));
 const short=run({...k.exam.create([],{lesson:1,length:30,seed:1,now:1000}),bank:'g1-060'},'correct');
 assert.ok(short.s.total<30);assert.ok(short.a.every(a=>k.exam.item(a.id).lesson===1));assert.equal(short.s.domains.conjugation.answered,0);
 const history=correct.s.detail.filter(a=>a.domain==='grammar').map((a,i)=>({kind:'answer',id:'h'+i,x:a.id,ok:false,time:100}));
 assert.equal(k.exam.create(history,{now:200}).levels.grammar,1);
});
test('personalized practice prioritizes actual errors, fresh related variants, crosswalk signals and caps',()=>{
 const item=k.conjugation.catalogue({form:'te'})[0],t=10000,history=[{kind:'answer',id:'bad',x:item.id,time:t,ok:false,rate:'again'}];
 const reviews=k.learning.replay(k.conjugation.catalogue(),history,{now:t});
 const p=k.personalized.plan(history,{reviews,now:t,lesson:12,limit:10,newLimit:3});
 assert.equal(p[0].id,item.id);assert.equal(p[0].reason,'error');assert.ok(p.some(x=>x.reason==='variant'&&x.concept===item.concept));assert.ok(p.filter(x=>x.reason==='variant'||x.reason==='new').length<=3);
 const signals=[{id:'n5:1',concept:'g1.l06.te-form',form:'te',time:t,ok:false,assisted:false}];
 const signalPlan=k.personalized.plan([],{now:t,lesson:6,signals,newLimit:2});
 assert.ok(signalPlan.some(e=>e.reason==='variant'&&e.concept==='g1.l06.te-form'));
 assert.equal(k.curriculum.diagnose([],{now:t}).ready,0);assert.throws(()=>k.personalized.plan([],{limit:0}));
});
test('versioned exam bank and branch reconciliation: confirmed prefix, incompatible suffix, recovery',()=>{
 const v1={...k.exam.create([],{seed:123,lesson:12,length:20}),version:1};delete v1.bank;
 const v2=k.exam.create([],{seed:123,lesson:12,length:20});
 assert.equal(v2.bank,'cf-270');assert.deepEqual(k.exam.replay(v1),k.exam.replay({...v2,bank:'g1-060'}));
 const branch=(outcome,n)=>{let a=[],p='';for(let i=0;i<n;i++){let q=k.exam.replay(v1,a).next; a.push({id:q.id,outcome,step:i,path:p,key:outcome+i});p+=outcome==='correct'?'c':'i';}return a};
 const win=branch('correct',3),lose=branch('incorrect',10);
 let r=k.exam.reconcile(v1,[...win,...lose]);assert.equal(r.state.completed,3);assert.equal(r.path,'ccc');assert.equal(r.discarded,10);
 const repair={key:'repair',step:3,path:r.path,id:r.state.next.id,outcome:'skipped'};
 r=k.exam.reconcile(v1,[...win,...lose,repair]);assert.equal(r.path,'cccs');assert.equal(r.state.completed,4);
 const legacy=win.map(({path,...a})=>a);assert.equal(k.exam.reconcile(v1,legacy).state.completed,3);
 assert.throws(()=>k.exam.validate({...v2,bank:'missing'}));
});
test('recovered year-old mistakes do not trigger fresh variants',()=>{
 const q=k.conjugation.catalogue({form:'te'})[0],now=Date.now(),day=86400000;
 const h=[{kind:'answer',id:'old',x:q.id,time:now-365*day,ok:false},{kind:'answer',id:'recovered',x:q.id,time:now-364*day,ok:true}];
 const reviews=k.learning.replay(k.conjugation.catalogue(),h,{now});
 const plan=k.personalized.plan(h,{reviews,now});
 assert.ok(plan.every(x=>x.reason!=='variant'));assert.ok(plan.some(x=>x.id===q.id&&x.reason==='due'));
});
test('Genki companion extension: 360 unique, original targets, correct constrained alternatives and prerequisite outline',()=>{
 const rows=k.coursePath.catalogue();
 assert.equal(rows.length,360);
 assert.equal(rows.filter(e=>e.domain==='vocabulary').length,240);
 assert.equal(rows.filter(e=>e.domain==='reading').length,48);
 assert.equal(rows.filter(e=>e.domain==='grammar').length,72);
 for(const e of rows){assert.equal(k.exercises.grade(e,e.answers[0]).correct,true,e.id);assert.equal(k.exercises.grade(e,'∅').correct,false,e.id);assert.ok(!/[\p{Script=Han}\p{Script=Katakana}]/u.test(e.prompt),e.id);}
 for(const l of k.coursePath.outline()){assert.equal(rows.filter(e=>e.lesson===l.lesson).length,30);assert.equal(l.prerequisite,l.lesson===1?null:l.lesson-1);assert.equal(l.concepts.length,3);assert.equal(l.unlocked,l.lesson===1);}
 assert.equal(k.exam.catalogue({bank:'g1-060'}).length,408);
 assert.equal(k.exam.catalogue({bank:'g1-070'}).length,768);
});
test('memory model: spaced success, same-day repeats, loss, stable legacy dates and period denominators',()=>{
 const q=k.coursePath.catalogue().find(e=>e.skill==='production'),day=86400000,t=100*day;
 const h=[{kind:'answer',id:'a',x:q.id,time:t-10*day,ok:true},{kind:'answer',id:'b',x:q.id,time:t-7*day,ok:true},{kind:'answer',id:'c',x:q.id,time:t-7*day+100,ok:true}];
 const seen=k.memory.profile(h,{now:t}).items[0];assert.equal(seen.delayedSuccesses,1);assert.equal(seen.stability,2.5);assert.ok(seen.risk>0&&seen.risk<1);
 assert.equal(k.memory.profile(h,{now:t}).periods[30].attempts,3);
 assert.equal(k.memory.profile(h,{now:t}).periods[7].attempts,1);
 const loss=k.memory.profile([...h,{kind:'answer',id:'loss',x:q.id,time:t,ok:false}],{now:t}).items[0];
 assert.equal(loss.risk,1);assert.equal(loss.stability,.25);
 assert.equal(k.memory.profile([],{now:t}).periods[90].accuracy,null);
 const contrast=k.memory.profile([{kind:'answer',id:'nu',x:'ぬ',time:t,ok:false}],{now:t}).contrastGroups;
 assert.deepEqual(contrast[0].weak,['ぬ']);assert.equal(contrast[0].id,'nu-me');
});
test('memory plans bounded by duration, scope, new cap and stable IDs; no response data',()=>{
 const now=100000;
 for(const minutes of [5,10,15,30]){
  const p=k.memory.plan([],{now,lesson:2,minutes});
  assert.ok(p.estimatedMinutes<=minutes);assert.ok(p.items.length<=minutes);
  assert.ok(p.items.filter(x=>['new','variant'].includes(x.reason)).length<=5);
  assert.ok(p.items.every(x=>x.lesson<=2));assert.equal(new Set(p.items.map(e=>e.id)).size,p.items.length);
  assert.deepEqual(k.memory.plan([],{now,lesson:2,minutes}),p);
 }
 assert.throws(()=>k.memory.plan([],{minutes:8}));
});

test('Content Factory compiles deterministic original exercises, immutable records and bounded filters',()=>{
 const c=k.content,all=c.activeCatalogue({stage:'expanded'});assert.ok(all.length>=27);
 assert.equal(new Set(all.map(e=>e.id)).size,all.length);assert.equal(new Set(all.map(e=>e.prompt)).size,all.length);
 for(const e of all){assert.ok(c.origin(e.id));assert.ok(c.record(c.origin(e.id)));assert.ok(Object.isFrozen(e));assert.equal(k.exercises.grade(e,e.answers[0]).correct,true,e.id);assert.equal(k.exercises.grade(e,e.answers[0],{assisted:true}).unassisted,false);assert.equal(k.exercises.grade(e,'∅').correct,false);if(e.options)for(const o of e.options.filter(o=>!e.answers.includes(o.id)))assert.equal(k.exercises.grade(e,o.id).correct,false);}
 assert.equal(c.coverage().reduce((n,r)=>n+r.exercises,0),all.length);
 assert.equal(c.words({stage:'expanded'}).length*2,all.filter(e=>c.record(c.origin(e.id))?.id.includes('.word.')).length);
 assert.ok(c.catalogue().every(e=>e.stage==='beginner'&&!/[\p{Script=Han}\p{Script=Katakana}]/u.test(e.prompt)));
 assert.throws(()=>c.words({lesson:13}));assert.throws(()=>c.coverage({stage:'bogus'}));
 assert.ok(Object.isFrozen(c.words()[0]));assert.ok(Object.isFrozen(c.words()[0].alternatives));
 const word=c.words()[0],target=c.catalogue({concept:word.id});assert.deepEqual(target.map(e=>e.skill),['recognition','production']);
 const t=1000,h=[{kind:'answer',id:'factory-test',x:target[0].id,time:t,ok:false,rate:'again'}];const reviews=k.learning.replay(all,h,{now:t});
 assert.equal(k.personalized.plan(h,{reviews,now:t,lesson:1,limit:5})[0].id,target[0].id);assert.ok(k.memory.profile(h,{now:t,lesson:1}).items.some(e=>e.id===target[0].id));
});
test('Content Factory rejects duplicates, ambiguous bare readings, unsafe stage and invalid prerequisites; input not mutated',()=>{
 const make=()=>({schema:1,id:'fixture',title:'Fixture',words:[{id:'one',lesson:1,reading:'いぬ',meaning:'perro',category:'animals'},{id:'two',lesson:1,reading:'ねこ',meaning:'gato',category:'animals'},{id:'three',lesson:1,reading:'とり',meaning:'pájaro',category:'animals'}]});
 const source=make(),before=JSON.stringify(source);const a=k.content.compile([source]),b=k.content.compile([make()]);assert.deepEqual(a.catalogue(),b.catalogue());assert.equal(JSON.stringify(source),before);source.title='changed';assert.equal(a.packs()[0].title,'Fixture');
 for(const edit of [p=>p.words.push({...p.words[0]}),p=>p.words[1].reading='いぬ',p=>p.words[1].meaning='PERRO',p=>p.words[0].lesson=13,p=>p.words[0].reading='犬',p=>p.words[0].foo=true,p=>p.words[1].alternatives=['いぬ'],p=>p.words[0].reading='ネコ']){const p=make();edit(p);assert.throws(()=>k.content.compile([p]));}
 assert.throws(()=>k.content.compile([make(),make()]));
 const grammar=(id,prerequisites)=>({id,lesson:1,title:id,explanation:'の señala posesión.',prerequisites,recognition:[{id:'r',prompt:'Completa '+id+': わたし __ いぬ',correct:'の',distractors:['に','を'],hint:'Posesión'}],production:[{id:'p',prompt:'Escribe la partícula de posesión '+id,answers:['の'],hint:'Posesión'}]});
 const p=make();p.concepts=[grammar('a',['cf.fixture.grammar.b']),grammar('b',['cf.fixture.grammar.a'])];assert.throws(()=>k.content.compile([p]),/cyclic/);
 p.concepts=[grammar('a',['g1.l12.advice'])];assert.throws(()=>k.content.compile([p]),/prerequisite/);
});


test('historical exam banks remain byte-for-byte unchanged across releases',()=>{
 const hash=a=>require('node:crypto').createHash('sha256').update(JSON.stringify(a)).digest('hex');
 const expected={'g1-060':'8822b3e300146522b4af80290f13443b325e57066f1cce6589ae9aa807df8064','g1-070':'ebb7e0f89bf71aab81c42f92e5ce71c60e8a50b5f92a5414e166bbb7af73768a','cf-090':'44a540a0bda398237b78fecd228046b46b49f36a1bbfbb541c2147351fed2afa','cf-100':'689cc62fb15e7f8335c53f58485990015ff201981b65ed9125de5a12d589284e','cf-110':'7714dbe36a2664609cd2c2e34f8aad07b3d39180a0a59f71044158f1153f19f9','cf-130':'ab3b3772cb06a9523b01e462b9ffd9023e08888f37ba60b9f1a7a2b88ff16d2d','cf-131':'554cfc44e0b12232484d93ac2e7a32eb527048dc3be2f8fb84a4ffdedb77cbd6','cf-140':'41de186c57a8261ba0013bb368afca079be9bb524a44d99c999207b2ebc2134d','cf-160':'57437fd51dbc1c0b3583f671a01c0b1be4ddd5bdccce44d2cf4b6b70a6e3ae7e','cf-170':'d17993855cb9e04fa991b4bb540b301a374918b1fcc04ca8ac2c7b204a20af7f','cf-180':'e8113acae23c3c8ee5512412ce301b5bfe64a43cdcbd9e73e209ffade1ef2109'};
 for(const [bank,digest] of Object.entries(expected))assert.equal(hash(k.exam.catalogue({stage:'expanded',bank})),digest,bank);
});


test('N5 expansion covers all 12 lessons and keeps mastery anchors separate',()=>{
 const c=k.content;const coverage=c.coverage();assert.equal(c.words({stage:'expanded'}).length,544);assert.equal(c.concepts({stage:'expanded'}).length,77);assert.equal(c.passages({stage:'expanded'}).length,37);assert.equal(c.catalogue({stage:'expanded'}).filter(e=>['p090','p100'].some(p=>e.id.startsWith('@kf:cf.'+p+'.'))).length,1235);
 assert.ok(coverage.every(l=>l.words>=35&&l.concepts>=4&&l.passages>=2&&l.recognition&&l.production));
 assert.equal(k.curriculum.lessons().flatMap(l=>l.concepts).length,36);
 assert.equal(k.exam.catalogue({bank:'cf-090',stage:'expanded'}).length,807);
 assert.equal(k.exam.catalogue({bank:'cf-100',stage:'expanded'}).length,2015);
});


test('original dialogue library: 29 scenarios, two reading targets, exact translations available separately',()=>{
 const c=k.content,dialogs=c.dialogues({stage:'expanded'});assert.equal(dialogs.length,29);assert.equal(c.coverage().reduce((n,r)=>n+r.dialogues,0),29);
 for(const d of dialogs){assert.ok(d.turns.length>=2);assert.ok(d.turns.every(t=>t.japanese&&t.translation));assert.equal(c.catalogue({stage:'expanded',concept:d.id}).length,2);assert.ok(c.catalogue({stage:'expanded',concept:d.id}).every(e=>e.prompt.includes(d.japanese)&&!e.prompt.includes(d.translation)));}
 assert.equal(k.exam.catalogue({bank:'cf-110',stage:'expanded'}).length,2063);
});

test('optimized exam selection reproduces historical mixed-outcome question sequences',()=>{
 const rows=[];for(const bank of ['g1-060','g1-070'])for(const stage of ['beginner','expanded'])for(const seed of [0,42,1234567]){const cfg={...k.exam.create([],{stage,seed,lesson:12,length:20,now:1000}),bank};let a=[];for(let i=0;i<20;i++){const q=k.exam.replay(cfg,a).next;if(!q)break;a.push({id:q.id,outcome:['correct','incorrect','skipped'][i%3]})}rows.push([bank,stage,seed,a]);}
 assert.equal(require('node:crypto').createHash('sha256').update(JSON.stringify(rows)).digest('hex'),'37a0ccffc00be55aabc0a81487c30bb8a23893e569c79b41cd3d95fb53fb1fa1');
});


test('optional listening and sound contrasts: explicit transcripts, host manifest, correct mora counts, no exam or automatic audio dependency',()=>{
 const c=k.content,records=c.audio({stage:'expanded'}),sounds=c.sounds({stage:'expanded'});assert.equal(records.length,36);assert.equal(sounds.length,24);assert.equal(c.audioManifest({stage:'expanded'}).length,36);
 for(const a of records){const [e]=c.catalogue({stage:'expanded',concept:a.id});assert.equal(e.type,'listening');assert.equal(e.audioText,a.japanese);assert.ok(!e.prompt.includes(a.japanese));assert.ok(e.hint.includes(a.japanese));assert.equal(k.exam.item(e.id),null);assert.ok(k.memory.profile([{kind:'answer',id:'audio-check',x:e.id,time:1000,ok:true,rate:'hard'}],{stage:'expanded',now:1000}).items.some(i=>i.id===e.id));}
 for(const s of sounds){const rows=c.catalogue({stage:'expanded',concept:s.id});assert.equal(rows.length,2);assert.equal(rows.find(e=>e.type==='mora').answers[0],String(k.phonetics.analyze(s.reading).moraCount));}
 const a=records[0],e=c.catalogue({concept:a.id})[0];assert.ok(!k.personalized.plan([{kind:'answer',id:'audio',x:e.id,time:1000,ok:false}],{now:1000}).some(p=>p.id===e.id));
});


test('kanji in context: 114 unique characters, separate example words, expanded only, stable exam configurations',()=>{
 const c=k.content,kanji=c.kanji({stage:'expanded'});assert.equal(kanji.length,114);assert.equal(new Set(kanji.map(k=>k.glyph)).size,114);assert.equal(c.kanji().length,0);
 for(const row of kanji){const [a,b]=row.examples,targets=c.catalogue({stage:'expanded',concept:row.id}).filter(e=>e.id.startsWith('@kf:cf.p130.'));assert.ok(a.written.includes(row.glyph)&&b.written.includes(row.glyph));assert.notEqual(a.written,b.written);assert.equal(targets.length,2);assert.ok(targets.every(e=>e.stage==='expanded'&&k.exam.item(e.id)));assert.equal(k.exercises.grade(targets[1],b.reading).correct,true);assert.equal(k.exercises.grade(targets[1],b.written).correct,false);}
 assert.equal(k.exam.catalogue({stage:'expanded',bank:'cf-130'}).length,2291);assert.equal(k.exam.catalogue({stage:'beginner',bank:'cf-130'}).length,k.exam.catalogue({stage:'beginner',bank:'cf-110'}).length);
 assert.equal(c.activeCatalogue({stage:'expanded'}).length,1757);assert.equal(c.activeCatalogue().length,1403);assert.equal(c.catalogue({stage:'expanded'}).length,1793);
});

test('editorial revisions preserve all historical IDs and rule them out of new practice',()=>{
 const c=k.content,active=c.activeCatalogue({stage:'expanded'}),archived=c.revisions(),bank=k.exam.catalogue({stage:'expanded'});
 assert.equal(archived.length,36);assert.equal(bank.length,2453);
 const legacy=[...k.exercises.starter('expanded'),...k.curriculum.catalogue({stage:'expanded'}),...k.advanced.catalogue({stage:'expanded'}).filter(e=>!e.id.startsWith('@kf:cf.'))];
 const legacyPrompts=new Set(legacy.map(e=>e.prompt));assert.ok(active.every(e=>!legacyPrompts.has(e.prompt)));
 const script=/[\p{Script=Han}\p{Script=Katakana}ー]/u;
 assert.ok(c.activeCatalogue().every(e=>!script.test([e.prompt,e.explanation,e.hint,...e.answers,...(e.options||[]).map(o=>o.label)].join(' '))));
 for(const {from,to} of archived){
  assert.equal(c.isRetired(from),true);assert.equal(c.origin(from),c.origin(to));
  assert.ok(k.exam.item(from));assert.ok(k.exam.item(to));assert.ok(!bank.some(e=>e.id===from));assert.ok(bank.some(e=>e.id===to));
  const history=[{kind:'answer',id:'old',x:from,time:1000,ok:false,rate:'again'}];
  assert.ok(k.memory.profile(history,{now:1000,stage:'expanded'}).items.some(e=>e.id===from));
  assert.ok(!k.personalized.plan(history,{now:1000,stage:'expanded',limit:30}).some(e=>e.id===from));
 }
});

test('Genki I reinforcement: original scoped targets, valid grading, independent evidence and optional listening',()=>{
 const c=k.content,source=require('./content/packs/140.json'),rows=c.catalogue({stage:'expanded'}).filter(e=>e.id.startsWith('@kf:cf.p140.'));
 assert.equal(rows.length,132);assert.equal(rows.filter(e=>e.domain==='grammar').length,96);
 assert.equal(rows.filter(e=>e.domain==='reading').length,24);assert.equal(rows.filter(e=>e.type==='listening').length,12);
 const bank=k.exam.catalogue({stage:'expanded',bank:'cf-140'}),ids=new Set(bank.map(e=>e.id));
 for(const e of rows){assert.equal(e.stage,'beginner',e.id);assert.equal(k.exercises.grade(e,e.answers[0]).correct,true,e.id);assert.equal(ids.has(e.id),e.type!=='listening',e.id);for(const a of e.answers)assert.equal(k.exercises.grade(e,a).correct,true,e.id);}
 for(let lesson=1;lesson<=12;lesson++){
  const grammar=c.concepts({lesson,stage:'beginner'}).filter(r=>r.pack==='p140');
  assert.ok(grammar.length>=1);
  assert.equal(c.passages({lesson}).filter(r=>r.pack==='p140').length,1);
  assert.equal(c.audio({lesson}).filter(r=>r.pack==='p140').length,1);
  for(const g of grammar){const items=rows.filter(e=>e.concept===g.id);assert.equal(items.filter(e=>e.skill==='recognition').length,2);assert.equal(items.filter(e=>e.skill==='production').length,2);}
  assert.ok(k.exam.catalogue({lesson,stage:'beginner',bank:'cf-140'}).every(e=>e.lesson<=lesson));
 }
 for(const r of [...source.passages,...source.audio])for(const q of r.questions){assert.ok(r.japanese.includes(q.evidence));assert.equal(new Set([q.correct,...q.distractors]).size,3);}
 const scripts=c.audio({stage:'expanded'});assert.equal(new Set(scripts.map(r=>r.japanese)).size,scripts.length);
 const audio=rows.filter(e=>e.type==='listening');
 for(const e of audio){assert.ok(!e.prompt.includes(e.audioText));assert.ok(e.hint.includes(e.audioText));assert.equal(k.exam.item(e.id),null);}
 assert.ok(!k.personalized.plan(audio.map((e,i)=>({kind:'answer',id:'optional-'+i,x:e.id,time:1000,ok:false,rate:'again'})),{now:1000,lesson:12,limit:30}).some(e=>audio.some(a=>a.id===e.id)));
});

test('guided lessons: 36 immutable anchor-linked study records, 72 examples and zero new targets',()=>{
 const c=k.content,source=require('./content/packs/150.json'),all=c.guides({stage:'expanded'});
 assert.equal(all.length,36);assert.deepEqual(c.guides(),all);
 assert.equal(new Set(all.map(g=>g.id)).size,36);assert.equal(new Set(all.map(g=>g.concept)).size,36);
 assert.equal(new Set(all.flatMap(g=>g.examples.map(e=>e.japanese))).size,72);
 assert.equal(c.catalogue({stage:'expanded'}).filter(e=>e.id.startsWith('@kf:cf.p150.')).length,0);
 assert.equal(c.coverage().reduce((n,r)=>n+r.guides,0),36);
 for(const l of k.curriculum.lessons()){
  const gs=c.guides({lesson:l.lesson});
  assert.deepEqual(gs.map(g=>g.concept),l.concepts.map(x=>x.id));
  for(const g of gs){
   assert.equal(g.stage,'beginner');assert.equal(g.pack,'p150');assert.equal(c.record(g.id),g);assert.deepEqual(c.guides({concept:g.concept}),[g]);
   assert.ok(Object.isFrozen(g)&&Object.isFrozen(g.examples)&&g.examples.every(Object.isFrozen));
   assert.equal(c.origin(g.id),null);
   assert.ok(!/[\p{Script=Han}\p{Script=Katakana}ー]/u.test([g.title,g.goal,g.pattern,g.explanation,g.pitfall,...g.examples.flatMap(e=>Object.values(e))].join(' ')));
   assert.ok(g.examples.every(e=>e.japanese.includes(e.focus)&&e.translation&&e.note));
   const targets=k.curriculum.catalogue({concept:g.concept,stage:'beginner'});assert.equal(targets.length,4);assert.equal(targets.filter(e=>e.skill==='recognition').length,2);assert.equal(targets.filter(e=>e.skill==='production').length,2);
  }
 }
 const before=JSON.stringify(source);const compiled=c.compile([source]);assert.equal(JSON.stringify(source),before);assert.deepEqual(compiled.guides(),all);assert.equal(compiled.catalogue({stage:'expanded'}).length,0);
 assert.throws(()=>c.guides({lesson:0}));assert.throws(()=>c.guides({stage:'unknown'}));
});

test('guided study compilation rejects invalid references, duplicates, unsafe scripts and false emphasis',()=>{
 const make=()=>JSON.parse(JSON.stringify(require('./content/packs/150.json')));
 for(const mutate of [
  p=>p.guides[0].concept='g1.l02.negation',p=>p.guides[0].concept='cf.p140.grammar.whose',
  p=>p.guides.push({...p.guides[0],id:'duplicate-anchor'}),
  p=>p.guides[1].examples[0]={...p.guides[0].examples[0]},
  p=>p.guides[0].examples[0].focus='みず',p=>p.guides[0].examples.pop(),
  p=>p.guides[0].goal='漢字',p=>p.guides[0].examples[1].note='コーヒー',
  p=>p.guides[0].pitfall=' ',p=>p.guides[0].extra='unknown'
 ]){const p=make();mutate(p);assert.throws(()=>k.content.compile([p]),/Content Factory/);}
});

test('study-only release preserves every published exercise and curriculum byte-for-byte',()=>{
 const hash=a=>require('crypto').createHash('sha256').update(JSON.stringify(a)).digest('hex');
 const expected={
  beginner:['b34cf757785466e1e770d809e1db7d6663c2a0f64fa7c35351274be9862b076e','01065d1cd713554af160e8e27100c3c4c4b4bffb45a8a8f4d18d11213d948960'],
  expanded:['3ce370462318ff3319e7507efb316f4859d296584a43a7d14957d2e8cb0cc8bc','2e5212f8dec3fb1bb6f679d9306aef73da60e27c25d335c117d9d3024f3f574d']
 };
 for(const stage of Object.keys(expected)){assert.equal(hash(k.content.catalogue({stage}).filter(e=>!/^@kf:cf\.p(?:160|170|180|250|260|270)\./.test(e.id))),expected[stage][0]);assert.equal(hash(k.advanced.catalogue({stage}).filter(e=>!/^@kf:cf\.p(?:160|170|180|250|260|270)\./.test(e.id))),expected[stage][1]);assert.equal(hash(k.curriculum.catalogue({stage})),'337a575558b03d4109618bfc20e6d9be3c93e80adb3896189b876158feab0525');}
});

test('editorial stage guard includes secondary learner-facing fields and keeps retired targets replayable',()=>{
 const words=()=>({schema:1,id:'fixture',title:'Fixture',words:[{id:'one',lesson:1,reading:'いぬ',meaning:'perro',category:'animals'},{id:'two',lesson:1,reading:'ねこ',meaning:'gato',category:'animals'},{id:'three',lesson:1,reading:'とり',meaning:'pájaro',category:'animals'}]});
 for(const field of ['note','meaning']){const p=words();p.words[0][field]='犬';assert.throws(()=>k.content.compile([p]),/content exceeds declared stage/);}
 const make=()=>structuredClone(require('./content/packs/140.json'));
 for(const mutate of [p=>p.concepts[0].title='漢字',p=>p.concepts[0].recognition[0].hint='漢字',p=>p.concepts[0].production[0].hint='コーヒー',p=>p.passages[0].title='漢字',p=>p.passages[0].translation='漢字',p=>p.passages[0].questions[0].evidence='漢字',p=>p.audio[0].title='漢字',p=>p.audio[0].translation='漢字',p=>p.audio[0].questions[0].evidence='漢字']){const p=make();mutate(p);assert.throws(()=>k.content.compile([p]),/content exceeds declared stage/);}
 const dialogue=()=>({schema:1,id:'fixture',title:'Fixture',dialogues:[structuredClone(require('./content/packs/110.json').dialogues.find(r=>!/[\p{Script=Han}\p{Script=Katakana}ー]/u.test(JSON.stringify(r))))]});
 for(const field of ['title','translation','evidence','turn']){const p=dialogue();if(field==='evidence')p.dialogues[0].questions[0].evidence='漢字';else if(field==='turn')p.dialogues[0].turns[0].translation='漢字';else p.dialogues[0][field]='漢字';assert.throws(()=>k.content.compile([p]),/content exceeds declared stage/);}
 const sound=()=>({schema:1,id:'fixture',title:'Fixture',sounds:[{id:'one',lesson:1,reading:'おばさん',contrast:'おばあさん',meaning:'tía',contrastMeaning:'abuela'}]});
 for(const field of ['meaning','contrastMeaning']){const p=sound();p.sounds[0][field]='漢字';assert.throws(()=>k.content.compile([p]),/content exceeds declared stage/);}
 const historic=k.content.catalogue({stage:'expanded',concept:'cf.p100.word.suit'});
 assert.equal(historic.filter(e=>k.content.isRetired(e.id)).length,2);
 assert.ok(historic.filter(e=>!k.content.isRetired(e.id)).every(e=>!/[\p{Script=Han}\p{Script=Katakana}ー]/u.test(e.explanation)));
});

test('curated alternative answers and local explanatory feedback preserve the grading contract',()=>{
 const byId=id=>k.content.activeCatalogue({stage:'expanded'}).find(e=>e.id==='@kf:cf.p160.revision.'+id);
 const q=byId('small-quantity'),neg=byId('polite-na-negative'),f=k.exercises.feedback;
 assert.equal(f(q,'すこし').match,'canonical');assert.equal(f(q,'　すこし。').normalized,true);
 assert.equal(f(q,'ちょっと').match,'alternative');assert.equal(f(q,'ちょっと').correct,true);
 assert.equal(f(q,'ちょと').correct,false);assert.equal(f(q,'チョット').correct,false);assert.equal(f(q,'').match,'empty');
 assert.equal(f(q,'ちょっと',{assisted:true}).unassisted,false);assert.equal(f(q,'ちょっと',{assisted:true}).rate,'hard');
 for(const a of neg.answers){const original=k.exercises.grade(neg,a),{match,normalized,message,...rest}=f(neg,a);assert.deepEqual(rest,original);assert.ok(message);assert.equal(rest.correct,true);}
 for(const incorrect of ['じゃない','べんりじゃないです','なじゃないです','くないです'])assert.equal(f(neg,incorrect).correct,false);
 // The old answer key deliberately remains unchanged; historic exams can replay it.
 const old=k.exam.item('@kf:cf.p140.grammar.quantity-existence.p2');assert.equal(k.exercises.grade(old,'ちょっと').correct,false);
 const choice=byId('nothing-to-eat');const good=choice.options.find(o=>o.label==='No como nada');assert.equal(f(choice,good.id).match,'correct');assert.equal(f(choice,'No como nada').correct,false);
 const ordered=k.exercises.starter().find(e=>e.format==='order');assert.ok(ordered);assert.equal(f(ordered,ordered.answers[0]).correct,true);
 const privateResponse='unrecognized-personal-text';assert.ok(!JSON.stringify(f(q,privateResponse)).includes(privateResponse));
 const historic=k.exam.catalogue({stage:'expanded',bank:'cf-140'}),current=k.exam.catalogue({stage:'expanded',bank:'cf-160'}),revisions=k.content.revisions().filter(r=>r.to.startsWith('@kf:cf.p160.'));
 assert.equal(historic.length,current.length);for(const r of revisions){assert.ok(historic.some(e=>e.id===r.from));assert.ok(!current.some(e=>e.id===r.from));assert.ok(current.some(e=>e.id===r.to));}
 assert.equal(k.exam.catalogue({stage:'expanded',bank:'cf-160'}).length,2411);
});

test('original contextual variants cover each lesson without replacing sources or changing historic grading',()=>{
 const c=k.content,variants=c.variants(),historical=(stage)=>c.catalogue({stage}).filter(e=>!/^@kf:cf\.p(?:170|180|250|260|270)\./.test(e.id));
 assert.equal(variants.length,24);assert.equal(c.variants({stage:'expanded'}).length,24);assert.equal(new Set(variants.map(v=>v.id)).size,24);
 const hash=a=>require('crypto').createHash('sha256').update(JSON.stringify(a)).digest('hex');
 assert.equal(hash(historical('beginner')),'05fae8237799990ebc37919bbd105a097c85735c0f23b930364da6e81e65d343');
 assert.equal(hash(historical('expanded')),'9b324701146d3ab3985a13e592539186aa493aeb6a8837e767f27e4722bfa179');
 const prev=k.exam.catalogue({stage:'expanded',bank:'cf-160'}),next=k.exam.catalogue({stage:'expanded',bank:'cf-170'}),ids=new Set(prev.map(e=>e.id));
 assert.deepEqual(next.slice(0,prev.length),prev);assert.equal(next.length,prev.length+24);
 for(let lesson=1;lesson<=12;lesson++)assert.deepEqual(c.variants({lesson}).map(v=>v.skill).sort(),['production','recognition']);
 for(const v of variants){
  const source=k.exam.item(v.of),e=k.exam.item(v.id);
  assert.ok(Object.isFrozen(v));assert.equal(c.variantOf(v.id),v);assert.equal(c.variantOf(v.of),null);
  assert.ok(ids.has(v.of));assert.ok(!c.isRetired(v.of));assert.equal(c.origin(v.id),c.origin(v.of));
  assert.equal(e.concept,source.concept);assert.equal(e.format,source.format);assert.equal(e.skill,source.skill);assert.equal(e.lesson,source.lesson);assert.equal(e.stage,source.stage);assert.notEqual(e.prompt,source.prompt);
  assert.equal(k.exercises.grade(e,e.answers[0]).correct,true);assert.ok(e.answers.every(a=>k.exercises.grade(e,a).correct));assert.equal(k.exercises.grade(e,'∅').correct,false);
  if(e.options)for(const o of e.options.filter(o=>!e.answers.includes(o.id)))assert.equal(k.exercises.grade(e,o.id).correct,false);
 }
 const v=variants.find(v=>v.id.endsWith('quantity-tea')),t=1000,history=[{kind:'answer',id:'source',x:v.of,time:t,ok:false,rate:'again'}];
 const plan=k.personalized.plan(history,{now:t,lesson:4,limit:30,newLimit:10});assert.ok(plan.some(p=>p.id===v.id&&p.reason==='variant'));assert.ok(!k.memory.profile(history,{now:t}).items.some(e=>e.id===v.id));
 assert.ok(k.memory.plan(history,{now:t,lesson:4,minutes:5}).items.some(p=>p.id===v.id&&p.reason==='variant'));
 const recovered=[...history,{kind:'answer',id:'recovered',x:v.of,time:t+1,ok:true,rate:'good'}];assert.ok(!k.personalized.plan(recovered,{now:t+1,lesson:4,limit:30,newLimit:10}).some(p=>p.id===v.id&&p.reason==='variant'));
 const exercise=k.exam.item(v.id);assert.equal(k.exercises.grade(exercise,'ちょっと').correct,true);assert.equal(k.exercises.grade(exercise,'ちょと').correct,false);
 assert.equal(k.curriculum.diagnose(history,{now:t}).ready,0);
});

test('context variant compiler rejects invalid source, lesson, chain, script, duplicate prompt and answer schema',()=>{
 const packs=()=>require('node:fs').readdirSync(require('node:path').join(__dirname,'content/packs')).filter(f=>f.endsWith('.json')).sort().map(f=>structuredClone(require('./content/packs/'+f)));
 for(const edit of [
  p=>p.variants[0].of='@kf:unknown',p=>p.variants[0].lesson=2,
  p=>p.variants[0].of='@kf:cf.p100.word.suit.meaning',
  p=>p.variants[1].of='@kf:cf.p170.variant.age-profile',
  p=>p.variants[0].hint='漢字',p=>p.variants[0].prompt=p.variants[1].prompt,
  p=>p.variants[0].answers=['ろくさい'],p=>p.variants[1].answers=['wrong'],
  p=>p.variants[1].answers=['いっさい','いっさい'],p=>p.variants[0].unexpected=true,
 ]){const all=packs();edit(all.find(p=>p.id==='p170'));assert.throws(()=>k.content.compile(all),/Content Factory/);}
});

test('structural audit checks the complete active and historical catalogue without overstating linguistic validation',()=>{
 const {runAudit,auditRows}=require('./scripts/audit.cjs'),report=runAudit();
 assert.equal(report.ok,true);assert.equal(report.kind,'structural-not-linguistic-certification');assert.equal(report.reinforcementRoutes,8);assert.equal(report.reinforcementTargets,k.reinforcement.catalogue().flatMap(r=>[...r.foundations,...r.contexts]).length);assert.deepEqual(report.errors,[]);
 assert.equal(report.scopes.beginner.active,2191);assert.equal(report.scopes.beginner.historical,34);assert.equal(report.scopes.expanded.active,2561);assert.equal(report.scopes.expanded.historical,36);
 assert.equal(report.answerChecks,2615);assert.equal(report.negativeChecks,5819);assert.equal(report.lessons.length,12);
 assert.deepEqual(report.sharedPrompts.map(r=>r.reason).sort(),['distinct-audio','distinct-skill']);
 const e=k.exercises.starter().find(e=>e.format==='text'&&e.normalizer==='ja'),dup={...e,id:'different-id'};
 assert.ok(auditRows([e,e]).errors.some(e=>e.code==='duplicate-id'));
 assert.ok(auditRows([e,dup]).errors.some(e=>e.code==='duplicate-prompt'));
 assert.ok(auditRows([{...e,hint:'漢字'}]).errors.some(e=>e.code==='script-stage'));
 assert.ok(auditRows([{...e,answers:['あ','あ。']}]).errors.some(e=>e.code==='normalized-collision'));
 assert.ok(auditRows([{...e,answers:[]}]).errors.some(e=>e.code==='invalid-spec'));
});

test('learner-facing cue revisions leave the prior bank and active count intact',()=>{
 const prior=k.exam.catalogue({stage:'expanded',bank:'cf-170'}),next=k.exam.catalogue({stage:'expanded',bank:'cf-180'}),revs=k.content.revisions().filter(r=>r.to.startsWith('@kf:cf.p180.'));
 assert.equal(revs.length,3);assert.equal(prior.length,next.length);
 for(const r of revs){const a=k.exam.item(r.from),b=k.exam.item(r.to);assert.deepEqual(a.answers,b.answers);assert.ok(prior.some(e=>e.id===a.id));assert.ok(!next.some(e=>e.id===a.id));assert.ok(next.some(e=>e.id===b.id));}
 assert.ok(k.exam.item('@kf:cf.p180.revision.closed-noun-list').prompt.includes('cerrada'));
});

test('kana contrast diagnostics canonicalize glyphs, deduplicate sync events and count explicit assistance',()=>{
 const t=1000,e=(id,x,time,ok,extra={})=>({kind:'answer',id,x,time,ok,...extra});
 const hist=[e('a','ぬ',100,true),e('a','ぬ',200,false),e('b','め',300,true,{assisted:true}),e('c','き\u3099ょ',400,false),e('d','ｼ',500,false),e('e','る',-10,false),e('f','れ',t+1,false),e('','ろ',500,false)];
 const initial=k.memory.profile(hist,{now:t,stage:'beginner'}).contrastGroups,expanded=k.memory.profile(hist,{now:t,stage:'expanded'}).contrastGroups;
 assert.deepEqual(initial.find(g=>g.id==='nu-me').weak,['め']);assert.deepEqual(initial.find(g=>g.id==='voiced').weak,['ぎょ']);assert.ok(!initial.some(g=>g.id==='shi-tsu'||g.id==='ru-ro'||g.id==='ne-re-wa'));
 assert.deepEqual(expanded.find(g=>g.id==='shi-tsu').weak,['シ']);assert.equal(hist.length,8);
});

test('context transfer profile separates first recorded context, delayed recall, exam exposure and recovery',()=>{
 const T=k.transfer,day=86400000,v=k.content.variants().find(v=>v.id.endsWith('quantity-tea'));
 const e=(id,x,time,ok=true,extra={})=>({kind:'answer',id,x,time,ok,rate:ok?'good':'again',...extra});
 const src=e('src',v.of,0),first=e('first',v.id,day),opts={lesson:4,now:day};
 const row=(events,now=day)=>T.profile(events,{...opts,now}).rows.find(r=>r.id===v.id);
 assert.equal(T.profile([],{lesson:4,now:0}).totals.available,8);
 assert.equal(row([src],day-1).readyForFirst,false);assert.equal(row([src]).readyForFirst,true);
 assert.equal(T.profile([src],opts).candidates.some(r=>r.id===v.id),true);
 assert.equal(row([src,e('early',v.id,day-1)]).firstDelayedAt,null);
 const a=row([first,src]);assert.equal(a.state,'both-clean');assert.equal(a.firstDelayedAt,day);assert.equal(a.delayedCurrent,true);assert.equal(a.variantAttempts,1);
 assert.equal(row([src,first,first]).variantAttempts,1);
 const exp={kind:'exposure',id:'skip',x:v.id,time:day-1};assert.equal(row([src,exp,first]).firstDelayedAt,null);assert.equal(row([src,exp],day).readyForFirst,false);
 const exam=e('exam',v.id,day,true,{exam:true});assert.equal(row([src,exam]).state,'source-only');assert.equal(row([src,exam]).variantAttempts,0);
 const other=e('exam-source',v.of,day-1,true,{exam:true});assert.equal(row([src,other,first]).firstDelayedAt,null);
 const aided=e('aided',v.id,day,true,{rate:'hard'});assert.equal(row([src,aided]).state,'reinforce');assert.equal(row([src,aided]).firstDelayedAt,null);
 const recovery=e('recovery',v.id,2*day);assert.equal(row([src,aided,recovery],2*day).state,'both-clean');assert.equal(row([src,aided,recovery],2*day).delayedCurrent,true);assert.equal(row([src,aided,recovery],2*day).firstDelayedAt,null);
 const loss=e('loss',v.of,day+1,false),quick=e('quick',v.of,day+2);assert.equal(row([src,first,loss,quick],day+2).delayedCurrent,false);assert.equal(row([src,first,loss,quick],day+2).firstDelayedAt,day);
 assert.equal(row([first,src],day).sourceAttempts,1);
 const reverse=[e('v-first',v.id,0),e('s-later',v.of,day)];assert.equal(row(reverse).firstDelayedAt,null);
 const unknown=e('unknown',v.of,0,true,{rate:undefined});assert.equal(row([unknown]).state,'unconfirmed');assert.equal(row([unknown]).readyForFirst,false);
 const explicit=e('explicit',v.of,0,true,{rate:undefined,assisted:false});assert.equal(row([explicit]).readyForFirst,true);
 const badMethod=e('badmethod',v.of,0,true,{method:'n5grammar'});assert.equal(row([badMethod]).state,'unseen');
 assert.equal(row([e('future',v.of,day+1),e('negative',v.id,-1)]).state,'unseen');
 assert.ok(!JSON.stringify(T.profile([{...src,response:'PRIVATE'}],opts)).includes('PRIVATE'));
 assert.equal(T.profile([src,first],{lesson:3,now:day}).rows.some(r=>r.id===v.id),false);
 assert.throws(()=>T.profile([],{lesson:0}));assert.throws(()=>T.profile([],{now:NaN}));
});

test('transfer observations remain opt-in and do not alter grades, bank selection, mastery or scheduler',()=>{
 const v=k.content.variants()[0],day=86400000,h=[{kind:'answer',id:'source',x:v.of,time:0,ok:true,rate:'good'},{kind:'answer',id:'variant',x:v.id,time:day,ok:true,rate:'good'}];
 const before=JSON.stringify(h),d=k.curriculum.diagnose(h,{now:day}),p=k.memory.plan(h,{now:day,minutes:5});
 const result=k.transfer.profile(h,{now:day});assert.equal(result.totals.firstDelayed,1);assert.equal(result.totals.delayedCurrent,1);
 assert.equal(k.exam.create(h,{now:day}).bank,'cf-270');assert.deepEqual(k.curriculum.diagnose(h,{now:day}),d);assert.deepEqual(k.memory.plan(h,{now:day,minutes:5}),p);assert.equal(JSON.stringify(h),before);
});

test('editorially mapped choice distractors offer explicit distinct same-concept practice without leaking responses',()=>{
 const d=k.diagnostics,rows=d.catalogue(),pool=new Map([...k.curriculum.catalogue(),...k.advanced.catalogue()].map(e=>[e.id,e]));
 assert.equal(rows.length,24);assert.equal(new Set(rows.map(r=>r.lesson)).size,12);
 let cases=0;
 for(const row of rows){
  const q=pool.get(row.id);assert.ok(row.targets.length>0);
  for(const id of row.targets){const target=pool.get(id);assert.notEqual(id,row.id);assert.equal(target.concept,q.concept);assert.equal(target.lesson,q.lesson);assert.equal(target.skill,'production');assert.equal(k.content.isRetired(id),false)}
  for(const o of q.options){const found=d.explain(row.id,o.id);
   if(q.answers.includes(o.id))assert.equal(found,null);
   else{assert.equal(found.evidence,'selected-distractor');assert.ok(found.message);assert.deepEqual(found.targets,row.targets);assert.equal('response' in found,false);assert.equal('option' in found,false);cases++}
  }
 }
 assert.equal(cases,48);assert.equal(d.explain(rows[0].id,'unrecognized private answer'),null);assert.equal(d.explain('@kf:unknown','c1'),null);
 const mutated=rows[0];mutated.targets.length=0;assert.ok(d.catalogue()[0].targets.length);
});
test('historical conceptual difficulty is outcome-only, scope-bound, deduplicated and offers at most one eligible target per focus',()=>{
 const d=k.diagnostics,day=86400000,t=1700000000000;
 const source='@kf:g1.l01.identity.1',target='@kf:g1.l01.identity.3',other='@kf:g1.l02.negation.1';
 const answer=(id,x,time,ok,rate,extra={})=>({kind:'answer',id,x,time,ok,rate,method:x===target?'kf-production':'kf-recognition',...extra});
 const fail=answer('a',source,t-day,false,'again',{response:'PRIVATE'});
 const base=[fail,fail,answer('b',other,t-100,true,'hard'),answer('exam',source,t-1,true,'good',{exam:true}),answer('future',source,t+1,true,'good'),answer('wrong',source,t-1,true,'good',{method:'n5grammar'})];
 const r=d.profile(base,{lesson:1,now:t});assert.equal(r.rows.length,1);assert.equal(r.rows[0].attempts,1);assert.equal(r.rows[0].outcome,'incorrect');assert.equal(r.selected[0].id,target);assert.equal(JSON.stringify(r).includes('PRIVATE'),false);
 assert.equal(d.profile(base,{lesson:2,now:t}).rows.length,2);
 assert.equal(d.profile(base,{lesson:1,now:t,reserved:[target]}).selected.length,0);
 assert.equal(d.profile(base,{lesson:1,now:t,reviews:new Map([[target,{due:t+1}]])}).selected.length,0);
 assert.equal(d.profile(base,{lesson:1,now:t,reviews:new Map([[target,{due:t-1}]])}).selected[0].id,target);
 assert.equal(d.profile([...base,answer('new',target,t,true,'good')],{lesson:1,now:t,reviews:new Map([[target,{due:t-1}]])}).selected.length,0);
 assert.equal(d.profile([...base,answer('recovery',source,t,true,'good')],{lesson:1,now:t}).rows.length,0);
 assert.equal(d.profile([answer('old',source,t-31*day,false,'again')],{lesson:1,now:t}).rows.length,0);
 assert.equal(d.profile([answer('exam-only',source,t,false,'again',{exam:true})],{lesson:1,now:t}).rows.length,0);
 assert.equal(d.profile([answer('legacy',source,t,true,undefined)],{lesson:1,now:t}).rows.length,0);
 assert.equal(d.profile(base,{lesson:2,now:t,limit:1}).selected.length,1);
});

test('cumulative assessment covers immutable anchors, reports distinct denominators and separate horizons',()=>{
 const A=k.assessment,day=86400000,t=1700000000000;
 const source='@kf:g1.l01.identity.1',target='@kf:g1.l01.identity.3';
 const answer=(id,x,time,ok=true,rate='good',extra={})=>({kind:'answer',id,x,time,ok,rate,method:x===target?'kf-production':'kf-recognition',...extra});
 const a=answer('a',source,t-31*day),b=answer('b',source,t-day),c=answer('c',source,t);
 const r=A.profile([a,b,c,c,answer('target',target,t-8*day)],{now:t});
 assert.equal(r.total.available,144);assert.equal(r.lessons.length,12);assert.equal(r.concepts.length,36);assert.ok(r.lessons.every(l=>l.available===12));
 assert.equal(r.total.practiced,2);assert.equal(r.total.clean,2);assert.equal(r.skills.recognition.available,72);assert.equal(r.skills.production.available,72);assert.equal(r.skills.recognition.horizons[30].confirmed,1);assert.equal(r.skills.production.horizons[30].confirmed,0);assert.equal(r.total.horizons[30].confirmed,1);
 assert.equal(r.total.horizons[30].attempts,1);assert.equal(r.total.horizons[7].confirmed,1);assert.equal(r.total.horizons[1].attempts,2);
 assert.equal(r.total.horizons[7].eligible,1);assert.equal(r.total.horizons[30].eligible,0);
 assert.equal(A.profile([],{stage:'expanded',lesson:2,now:t}).total.available,24);
 assert.equal(A.profile([],{now:t}).total.horizons[30].confirmed,0);
 const failure=answer('fail',source,t+day,false,'again');
 assert.equal(A.profile([a,b,c,failure],{now:t+day}).total.horizons[30].confirmed,0);
 assert.equal(A.profile([a,b,c,failure,answer('recover',source,t+2*day)],{now:t+2*day}).total.horizons[30].confirmed,0);
 assert.equal(A.profile([a,b,c,failure,answer('recover',source,t+2*day),answer('delayed',source,t+32*day)],{now:t+32*day}).total.horizons[30].confirmed,1);
});
test('exam exposure, skips, assisted/legacy, future and method mismatches cannot inflate cumulative evidence',()=>{
 const A=k.assessment,d=86400000,t=1700000000000,id='@kf:g1.l01.identity.1';
 const a=(key,time,extra={})=>({id:key,kind:'answer',x:id,time,ok:true,rate:'good',method:'kf-recognition',...extra});
 const early=a('early',t-40*d),last=a('last',t);
 const r=h=>A.profile(h,{now:t}).total;
 assert.equal(r([early,last]).horizons[30].confirmed,1);
 assert.equal(r([early,a('exam',t-d,{exam:true}),last]).horizons[30].confirmed,0);
 assert.equal(r([early,{id:'skip',kind:'exposure',x:id,time:t-2*d},last]).horizons[7].confirmed,0);
 assert.equal(r([early,a('exam',t,{exam:true})]).horizons[30].confirmed,0);
 assert.equal(r([early,a('assisted',t,{rate:'hard'})]).horizons[30].confirmed,0);
 assert.equal(r([early,a('legacy',t,{rate:undefined})]).horizons[30].confirmed,0);
 assert.equal(r([early,a('wrongmethod',t,{method:'n5grammar'}),a('future',t+1),a('negative',-1)]).practiced,1);
 assert.equal(r([a('only-exam',t-40*d,{exam:true}),last]).horizons[30].confirmed,0);
 assert.equal(r([early,a('confirmed',t-d),a('exam-fail',t,{exam:true,ok:false,rate:'again'})]).horizons[30].confirmed,0);
});
test('cumulative recall plan spreads across lessons and skills, respects due, scope and reservation; deterministic no phantom evidence',()=>{
 const A=k.assessment,t=1700000000000,d=86400000,pool=k.curriculum.catalogue();
 const history=pool.map((q,i)=>({kind:'answer',id:'s'+i,x:q.id,time:t-31*d+i,ok:true,rate:'good',method:'kf-'+q.skill}));
 const snapshot=JSON.stringify(history),p=A.plan(history,{now:t,horizon:30,limit:12});
 assert.equal(p.selected.length,12);assert.equal(p.coveredLessons.length,12);assert.equal(p.skills.recognition,6);assert.equal(p.skills.production,6);
 assert.deepEqual(p,A.plan([...history].reverse(),{now:t,horizon:30,limit:12}));
 const reserved=p.selected.map(q=>q.id),reviews=new Map([[pool[0].id,{due:t+1}]]);
 const q=A.plan(history,{lesson:2,now:t,horizon:7,limit:30,reserved,reviews});
 assert.ok(q.selected.every(r=>r.lesson<=2&&!reserved.includes(r.id)&&r.id!==pool[0].id));
 assert.equal(new Set(q.selected.map(r=>r.id)).size,q.selected.length);
 assert.equal(A.plan([],{now:t}).selected.length,0);assert.equal(JSON.stringify(history),snapshot);
 assert.equal(A.profile(history,{now:t}).total.horizons[30].confirmed,0);
 assert.throws(()=>A.plan(history,{now:t,horizon:14}));
});

test('reading bridge: canonical read-only concept evidence and explicit scope',()=>{
 const id='g1.l03.polite-verbs', later='g1.l08.dictionary';
 const at=10*86400000;
 const blank=k.readingBridge.profile([],{concepts:[id,later],lesson:3,now:at});
 assert.equal(blank.schemaVersion,'1.0.0');
 assert.equal(blank.concepts[0].clean,0);
 assert.equal(blank.concepts[0].practiced,0);
 assert.equal(blank.concepts[1].status,'out-of-scope');
 const anchor=k.assessment.profile([],{now:at}).rows.find(r=>r.concept===id&&r.skill==='recognition');
 const history=[{id:'reader-test-01',kind:'exposure',x:anchor.id,time:0},{id:'reader-test-02',kind:'answer',x:anchor.id,time:1,ok:true,assisted:false,rate:'good',method:'kf-recognition'},{id:'reader-test-03',kind:'answer',x:anchor.id,time:at,ok:true,assisted:false,rate:'good',method:'kf-recognition'}];
 const before=JSON.stringify(history);
 const row=k.readingBridge.profile(history,{concepts:[id],now:at}).concepts[0];
 assert.equal(row.clean,1);assert.equal(row.recognitionClean,1);assert.equal(row.productionClean,0);
 assert.equal(row.delayed7Confirmed,1);
 assert.equal(JSON.stringify(history),before);
 assert.ok(!JSON.stringify(row).includes(anchor.id));
 assert.throws(()=>k.readingBridge.profile([],{concepts:[id,id]}),TypeError);
 assert.throws(()=>k.readingBridge.profile([],{concepts:Array(1)}),TypeError);
 assert.throws(()=>k.readingBridge.profile([],{concepts:['__proto__']}),TypeError);
 assert.throws(()=>k.readingBridge.profile([],{concepts:[id],now:NaN}),TypeError);
 assert.deepEqual(k.readingBridge.profile([],{concepts:[],now:at}).concepts,[]);
 row.clean=99;assert.equal(k.readingBridge.profile(history,{concepts:[id],now:at}).concepts[0].clean,1);
});

test('reading practice proposes only explicit canonical due/new anchors and preserves learner state',()=>{
 const topic='g1.l02.demonstratives',other='g1.l01.identity',at=10000;
 const keys=k.assessment.profile([],{now:at}).rows.filter(r=>r.concept===topic);
 const [a,b,c,d]=keys;
 const history=[{id:'context-001',kind:'answer',x:a.id,time:100,ok:false,assisted:false,method:'kf-'+a.skill},
 {id:'context-002',kind:'answer',x:b.id,time:101,ok:true,assisted:false,rate:'good',method:'kf-'+b.skill}];
 const reviews=new Map([[a.id,{due:at}],[b.id,{due:at+1}]]),reserved=[c.id];
 const before=JSON.stringify({history,reviews:[...reviews],reserved});
 const p=k.readingBridge.plan(history,{concepts:[topic],reviews,reserved,now:at});
 assert.deepEqual(p.selected.map(q=>q.id),[a.id,d.id]);
 assert.deepEqual(p.selected.map(q=>q.reason),['weak-due','unpracticed']);
 assert.equal(p.waitingCount,1);assert.equal(p.reservedCount,1);assert.equal(p.newCount,1);
 assert.equal(JSON.stringify({history,reviews:[...reviews],reserved}),before);
 assert.ok(p.selected.every(q=>q.concept===topic));
 assert.equal(k.readingBridge.plan(history,{concepts:[other],reviews,reserved,now:at,newLimit:1}).selected.length,1);
 assert.equal(k.readingBridge.plan(history,{concepts:[topic],reviews:new Map(),reserved,now:at,newLimit:0}).selected.length,0);
 assert.equal(k.readingBridge.plan(history,{concepts:[topic],now:at,lesson:1}).outOfScope[0],topic);
});
test('reading practice rejects malformed requests and snapshots cannot bypass a schedule change',()=>{
 const concept='g1.l02.demonstratives',at=10000,opts={concepts:[concept],now:at};
 const p=k.readingBridge.plan([],opts);
 assert.equal(p.selected.length,3);assert.equal(new Set(p.selected.map(q=>q.id)).size,3);
 assert.equal(new Set(p.selected.map(q=>q.skill)).size,2);
 const reserved=p.selected.map(q=>q.id);
 const next=k.readingBridge.plan([],{...opts,reserved});
 assert.ok(next.selected.every(q=>!reserved.includes(q.id)));
 const reviews=Object.fromEntries(p.selected.map(q=>[q.id,{due:at+1}]));
 assert.ok(k.readingBridge.plan([],{...opts,reviews}).selected.every(q=>!reserved.includes(q.id)));
 assert.throws(()=>k.readingBridge.plan([],{...opts,concepts:Array(1)}),TypeError);
 assert.throws(()=>k.readingBridge.plan([],{...opts,reserved:Array(1)}),TypeError);
 assert.throws(()=>k.readingBridge.plan([],{...opts,limit:7}),TypeError);
 assert.throws(()=>k.readingBridge.plan([],{...opts,limit:3,newLimit:4}),TypeError);
 const corrupted=Object.fromEntries(p.selected.map(q=>[q.id,{due:NaN}]));
 assert.ok(k.readingBridge.plan([],{...opts,reviews:corrupted}).selected.every(q=>!reserved.includes(q.id)));
 assert.equal(k.readingBridge.plan([],{...opts,concepts:[]}).selected.length,0);
});

test('interop export is deterministic, canonical, scoped and free of learner/answer data',()=>{
 const fixture=require('./test-fixtures/interop-baseline-v1.json'),hash=x=>require('node:crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex');
 assert.equal(k.version,'0.41.0');
 for(const stage of ['beginner','expanded'])for(let maxLesson=1;maxLesson<=12;maxLesson++){
  const r=k.interop.exportCurriculum({stage,maxLesson});assert.deepEqual(r,k.interop.exportCurriculum({stage,maxLesson}));
  assert.deepEqual(r.counts,{lessons:maxLesson,concepts:maxLesson*3,anchors:maxLesson*12});
  assert.equal(r.curriculum,'kanaforge-genki-aligned-g1');assert.equal(r.curriculumVersion,'1.0.0');assert.equal(r.schemaVersion,'1.0.0');assert.equal(r.engineVersion,'0.41.0');assert.equal(r.stage,stage);
  assert.deepEqual(r.lessons.map(l=>l.lesson),Array.from({length:maxLesson},(_,i)=>i+1));
  const anchors=r.lessons.flatMap(l=>l.concepts.flatMap(c=>{assert.equal(c.anchors.length,4);assert.deepEqual(c.anchors.map(a=>a.skill),['recognition','recognition','production','production']);return c.anchors.map(a=>{assert.deepEqual(Object.keys(a),['id','skill','stage','format']);return a.id;});}));
  assert.equal(new Set(anchors).size,anchors.length);assert.deepEqual(anchors,k.curriculum.catalogue({stage}).filter(x=>x.lesson<=maxLesson&&!k.content.isRetired(x.id)).map(x=>x.id));
  assert.ok(!/"(?:answers|prompt|history|events|due|reviews|mastery)"/.test(JSON.stringify(r)));
  const golden=fixture.manifestLessons[stage+':'+maxLesson];if(golden)assert.equal(hash(r.lessons),golden);
 }
 const r=k.interop.exportCurriculum(),next=k.interop.exportCurriculum();r.lessons[0].concepts[0].anchors.length=0;assert.equal(next.lessons[0].concepts[0].anchors.length,4);assert.deepEqual(next,k.interop.exportCurriculum());
 for(const bad of [null,[],new Date(),{stage:'both'},{stage:'N5'},{maxLesson:0},{maxLesson:13},{maxLesson:1.5},{maxLesson:'1'},{history:[]},{lesson:1}])assert.throws(()=>k.interop.exportCurriculum(bad),TypeError);
});
test('interop release preserves every previous exercise and active exam bank hash',()=>{
 const fixture=require('./test-fixtures/interop-baseline-v1.json'),hash=x=>require('node:crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex');
 for(const stage of ['beginner','expanded']){
  const rows=[...k.exercises.starter(stage),...k.curriculum.catalogue({stage}),...k.advanced.catalogue({stage})];assert.equal(hash(rows.filter(e=>!/^@kf:cf\.p(?:250|260|270)\./.test(e.id))),fixture.exerciseCatalogues[stage]);assert.equal(hash(k.exam.catalogue({stage,bank:'cf-180'})),fixture.examCatalogues[stage]);
 }
});
test('interop accepts real KotobaBridge 0.5.0 fixtures and plans exactly through readingBridge',()=>{
 const fixture=require('./test-fixtures/kotobabridge-context-v1.json');assert.deepEqual(k.interop.contextMapping(),fixture.mapping);
 for(const {request} of fixture.requests){
  const before=JSON.stringify(request),validated=k.interop.validateContextRequest(request);assert.deepEqual(validated,request);assert.equal(JSON.stringify(request),before);assert.notEqual(validated.conceptIds,request.conceptIds);
  for(const stage of ['beginner','expanded'])for(const lesson of [1,6,12]){
   const opts={now:100,stage,lesson};const actual=k.interop.planContext([],request,opts);assert.deepEqual(actual,k.readingBridge.plan([],{...opts,concepts:request.conceptIds}));assert.ok(actual.selected.every(x=>request.conceptIds.includes(x.concept)&&x.lesson<=lesson));
  }
 }
 const a=k.interop.contextMapping();a.conceptIds.splice(0);assert.deepEqual(k.interop.contextMapping(),fixture.mapping);
});
test('interop rejects untrusted, incomplete, sparse, overbroad or stale-mapping context requests',()=>{
 const fixture=require('./test-fixtures/kotobabridge-context-v1.json'),valid=fixture.requests.find(x=>x.name==='one').request;
 const topic=valid.conceptIds[0],cases=[null,[],{},new Date(),{...valid,schemaVersion:'2.0.0'},{...valid,mappingVersion:'2.0.0'},
  {...valid,sourceText:'not allowed'},{...valid,history:[]},{...valid,conceptIds:['g1.l01.questions']},{...valid,conceptIds:['unknown']},
  {...valid,conceptIds:[topic,topic]},{...valid,conceptIds:Array(1)},{...valid,conceptIds:[]},{...valid,selectionCount:0},
  {...valid,conceptIds:fixture.mapping.conceptIds.slice(0,3)},{...valid,selectionCount:13},{...valid,selectionCount:NaN},{...valid,selectionCount:1.5},{...valid,selectionCount:'1'},
  {...valid,limitations:['untrusted source',valid.limitations[1]]},{...valid,limitations:Array(2)},{...valid,limitations:[...valid.limitations,'extra']},
  {...valid,conceptIds:Object.assign([topic],{sourceText:'not allowed'})}];
 const inherited=Object.create(valid);cases.push(inherited);
 const hidden={...valid};Object.defineProperty(hidden,'conceptIds',{value:[topic],enumerable:false});cases.push(hidden);
 const iterator=[topic];iterator[Symbol.iterator]=()=>{throw Error('must not invoke arbitrary iterator');};cases.push({...valid,conceptIds:iterator});
 let invoked=false;const getter={...valid};Object.defineProperty(getter,'selectionCount',{enumerable:true,get(){invoked=true;return 1;}});cases.push(getter);
 const accessor=[];Object.defineProperty(accessor,'0',{enumerable:true,get(){invoked=true;return topic;}});cases.push({...valid,conceptIds:accessor});
 for(const req of cases){assert.throws(()=>k.interop.validateContextRequest(req),TypeError);assert.throws(()=>k.interop.planContext([],req,{now:0}),TypeError);}assert.equal(invoked,false);
});
test('interop revalidates current schedule and reservations; no new evidence, mutation, override or raw response',()=>{
 const request=require('./test-fixtures/kotobabridge-context-v1.json').requests.find(x=>x.name==='one').request,concept=request.conceptIds[0];
 const [a,b,c,d]=k.curriculum.catalogue({concept}),now=50000;
 const history=[{kind:'answer',id:'synth-1',x:a.id,time:now-5,ok:false,rate:'again',method:'kf-recognition',rawAnswer:'private-fixture'},{kind:'exposure',id:'synth-2',x:b.id,time:now-3}];
 const reviews=new Map([[a.id,{due:now}],[b.id,{due:now+1}]]),reserved=[c.id],opts={now,reviews,reserved};
 const snapshot=JSON.stringify([history,[...reviews],reserved,request]);const plan=k.interop.planContext(history,request,opts);
 assert.deepEqual(plan,k.readingBridge.plan(history,{...opts,concepts:[concept]}));assert.deepEqual(plan.selected.map(x=>x.id),[a.id,d.id]);assert.equal(JSON.stringify([history,[...reviews],reserved,request]),snapshot);
 for(const p of plan.selected){assert.equal(p.concept,concept);assert.ok(!reserved.includes(p.id));assert.ok(!reviews.has(p.id)||reviews.get(p.id).due<=now);}
 assert.ok(!JSON.stringify(plan).includes('private-fixture'));assert.ok(!JSON.stringify(plan).includes('synth-1'));
 reviews.set(a.id,{due:now+1000});reserved.push(d.id);assert.equal(k.interop.planContext(history,request,opts).selected.length,0);
 for(const opt of [{...opts,concepts:['g1.l01.identity']},{...opts,sourceText:'private'},{...opts,stage:'invalid'},{...opts,limit:10}])assert.throws(()=>k.interop.planContext(history,request,opt),TypeError);
});
test('interop CLI and browser-style script work without network or module dependencies',()=>{
 const {spawnSync}=require('node:child_process'),path=require('node:path');const cli=(...args)=>spawnSync(process.execPath,[path.join(__dirname,'cli.cjs'),'export-curriculum',...args],{encoding:'utf8'});
 const resp=cli('2','expanded');assert.equal(resp.status,0,resp.stderr);assert.deepEqual(JSON.parse(resp.stdout),k.interop.exportCurriculum({maxLesson:2,stage:'expanded'}));
 for(const args of [['0'],['13'],['1.5'],['01'],['5','wrong'],['5','beginner','extra']])assert.equal(cli(...args).status,2);
 const context=vm.createContext({});vm.runInContext(fs.readFileSync(require.resolve('./index.cjs'),'utf8'),context,{timeout:10000});
 const cross=JSON.parse(vm.runInContext('JSON.stringify(KanaForge.interop.exportCurriculum({maxLesson:2,stage:"expanded"}))',context));assert.deepEqual(cross,k.interop.exportCurriculum({maxLesson:2,stage:'expanded'}));
 const req=require('./test-fixtures/kotobabridge-context-v1.json').requests[1].request;
 const remote=JSON.parse(vm.runInContext('JSON.stringify(KanaForge.interop.planContext([],'+JSON.stringify(req)+',{now:0}))',context));assert.deepEqual(remote,k.interop.planContext([],req,{now:0}));
});

test('0.25 editorial revision bank replaces exactly ten prompts; historic catalogue remains addressable',()=>{
 const rows=require('./content/packs/250.json').revisions,revs=k.content.revisions().filter(r=>r.to.startsWith('@kf:cf.p250.'));
 assert.equal(rows.length,10);assert.equal(revs.length,10);
 for(const stage of ['beginner','expanded']){
  const old=k.exam.catalogue({stage,bank:'cf-180'}),active=k.exam.catalogue({stage,bank:'cf-250'});
  assert.equal(old.length,active.length);
  const oldIds=new Set(old.map(e=>e.id)),newIds=new Set(active.map(e=>e.id));
  assert.deepEqual(new Set([...oldIds].filter(id=>!newIds.has(id))),new Set(revs.map(r=>r.from)));
  assert.deepEqual(new Set([...newIds].filter(id=>!oldIds.has(id))),new Set(revs.map(r=>r.to)));
  for(const r of revs){
   const a=k.exam.item(r.from),b=k.exam.item(r.to);
   for(const prop of ['concept','skill','stage','difficulty','lesson','normalizer','format','type','domain'])assert.equal(a[prop],b[prop],prop);
   assert.ok(k.content.isRetired(r.from));assert.ok(!k.content.isRetired(r.to));
   assert.ok(k.exercises.grade(a,a.answers[0]).correct);
  }
 }
});
test('0.25 targeted valid Japanese alternatives and explicit teaching boundaries',()=>{
 const cases=[
  ['location-register',['どこ','どちら'],['どれ','どんな','ここ']],
  ['which-bag',['どの'],['どれ','どんな']],
  ['exist-new-information',['が'],['は','も','を']],
  ['exist-negative-register',['いません'],['ありません','いない','います']],
  ['skill-neutral',['が'],['は','も','を']],
  ['permission-variants',['もいいですか','いいですか'],['はいけません','ください']],
  ['not-yet-reading',['よんでいません'],['よみません','よみました','よんでいます']]
 ];
 for(const [suffix,accepted,rejected] of cases){
  const e=k.exam.item('@kf:cf.p250.revision.'+suffix);
  assert.deepEqual(new Set(e.answers),new Set(accepted),suffix);
  for(const a of accepted){assert.equal(k.exercises.grade(e,a).correct,true,suffix+' '+a);assert.equal(k.exercises.grade(e,a+'。').correct,true);}
  for(const a of rejected)assert.equal(k.exercises.grade(e,a).correct,false,suffix+' '+a);
 }
 for(const [suffix,correct] of [['which-book','どのほん'],['weather-change','Empezó a hacer frío'],['price-excess','Es demasiado caro']]){
   const e=k.exam.item('@kf:cf.p250.revision.'+suffix);
   assert.equal(e.options.find(o=>e.answers.includes(o.id)).label,correct);
   for(const o of e.options)assert.equal(k.exercises.grade(e,o.id).correct,o.label===correct);
 }
 // Historical scoring is intentionally not rewritten.
 assert.equal(k.exercises.grade(k.exam.item('@kf:cf.p100.grammar.this-place.p'),'どちら').correct,false);
 assert.equal(k.exercises.grade(k.exam.item('@kf:cf.p100.grammar.te-may.p'),'いいですか').correct,false);
});

test('0.26 previous complete catalogues and cf-250 banks are byte-for-byte unchanged; only thirteen substitutions',()=>{
 const old=require('./test-fixtures/quality-baseline-v2.json'),hash=x=>require('node:crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex');
 const revs=k.content.revisions().filter(r=>r.to.startsWith('@kf:cf.p260.'));
 assert.equal(revs.length,13);
 for(const stage of ['beginner','expanded']){
  const rows=[...k.exercises.starter(stage),...k.curriculum.catalogue({stage}),...k.advanced.catalogue({stage})];
  assert.equal(hash(rows.filter(e=>!/^@kf:cf\.p(?:260|270)\./.test(e.id))),old.exerciseCatalogues[stage]);
  const prior=k.exam.catalogue({stage,bank:'cf-250'}),active=k.exam.catalogue({stage,bank:'cf-260'});
  assert.equal(hash(prior),old.examCatalogues[stage]);
  assert.equal(prior.length,active.length);
  const a=new Set(prior.map(e=>e.id)),b=new Set(active.map(e=>e.id));
  assert.deepEqual(new Set([...a].filter(id=>!b.has(id))),new Set(revs.map(r=>r.from)));
  assert.deepEqual(new Set([...b].filter(id=>!a.has(id))),new Set(revs.map(r=>r.to)));
  for(const r of revs){
   const from=k.exam.item(r.from),to=k.exam.item(r.to);
   for(const prop of ['concept','skill','stage','lesson','difficulty','format','type','domain','normalizer'])assert.equal(from[prop],to[prop],prop);
   assert.ok(k.content.isRetired(r.from));assert.ok(!k.content.isRetired(r.to));
   assert.ok(k.exercises.grade(from,from.answers[0]).correct);
  }
 }
});
test('0.26 real alternate forms, constrained grammar and contextual vocabulary contrasts',()=>{
 const answers=[
  ['know-lemma',['しる'],['しっている','しります','わかる']],
  ['nominalizer-running',['の','こと'],['が','を','に']],
  ['nominalizer-cooking',['のが','ことが'],['の','こと','のを','ことを']],
  ['explanatory-variants',['なんです','なのです'],['です','のです','んです']],
  ['occupation-reading',['なん'],['なに','だれ','どこ']],
  ['prohibition-target',['はいけません'],['もいいです','ください','はだめです']]
 ];
 for(const [id,good,bad] of answers){
  const e=k.exam.item('@kf:cf.p260.revision.'+id);
  assert.deepEqual(new Set(e.answers),new Set(good));
  for(const a of good)assert.ok(k.exercises.grade(e,a).correct,id+' '+a);
  for(const a of bad)assert.equal(k.exercises.grade(e,a).correct,false,id+' '+a);
 }
 const choice=[
  ['return-context','Volver a casa'],
  ['listen-ask-context','Escuchar música y preguntar al profesor'],
  ['photo-context','Sacar una foto de la montaña'],
  ['wear-context','Ponerse una chaqueta'],
  ['lend-direction','El amigo recibe el libro prestado'],
  ['borrow-direction','El hablante recibe el libro de su amigo'],
  ['know-state','Sí, la conozco']
 ];
 for(const [id,correct] of choice){
  const e=k.exam.item('@kf:cf.p260.revision.'+id);
  assert.equal(e.options.find(o=>e.answers.includes(o.id)).label,correct);
  for(const o of e.options)assert.equal(k.exercises.grade(e,o.id).correct,o.label===correct);
 }
 // Old scores stay replayable without retroactively applying new alternatives.
 assert.equal(k.exercises.grade(k.exam.item('@kf:cf.p140.grammar.nominalized-activity.p1'),'こと').correct,false);
 assert.equal(k.exercises.grade(k.exam.item('@kf:cf.p100.grammar.n-desu-question.p'),'なのです').correct,false);
});
test('0.26 cross-engine conjugation contract reproduces 184 shared KotobaBridge 0.5.2 forms',()=>{
 const fixture=require('./test-fixtures/kotobabridge-conjugations-v1.json');
 assert.equal(fixture.engineVersion,'0.5.2');assert.equal(fixture.rows.length,23);
 assert.deepEqual(new Set(fixture.rows.map(r=>r.id).concat(fixture.excluded)),new Set(k.conjugation.verbs().map(v=>v.id)));
 for(const row of fixture.rows){
  assert.deepEqual(Object.keys(row.readings),k.conjugation.forms().map(f=>f.id));
  for(const [form,reading] of Object.entries(row.readings))assert.equal(k.conjugation.conjugate(row.id,form),reading,row.kbId+' '+form);
 }
});
test('deep scan: content revisions cannot retire a contextual variant or its source without explicit migration',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const packs=()=>fs.readdirSync(path.join(__dirname,'content/packs')).filter(f=>f.endsWith('.json')).sort().map(f=>JSON.parse(fs.readFileSync(path.join(__dirname,'content/packs',f),'utf8')));
 const v=k.content.variants().find(v=>k.exam.item(v.id).format==='text');
 for(const id of [v.id,v.of]){
  const e=k.exam.item(id),p={schema:1,id:'p999',title:'Fixture revision',revisions:[{id:'retire-linked',lesson:e.lesson,replaces:id,reason:'Attempt to retire linked target',prompt:'Nuevo texto de prueba: ___',hint:'Prueba',explanation:'Prueba',answers:e.answers}]};
  assert.throws(()=>k.content.compile([...packs(),p]),/invalid revision or target/);
 }
 assert.ok(k.content.variants({stage:'expanded'}).every(v=>!k.content.isRetired(v.id)&&!k.content.isRetired(v.of)));
});

test('0.27 append-only contextual expansion preserves full 0.26 catalogue and exam banks',()=>{
 const old=require('./test-fixtures/quality-baseline-v3.json'),hash=x=>require('node:crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex');
 const isNew=e=>e.id.startsWith('@kf:cf.p270.');
 for(const stage of ['beginner','expanded']){
  const rows=[...k.exercises.starter(stage),...k.curriculum.catalogue({stage}),...k.advanced.catalogue({stage})];
  assert.equal(hash(rows.filter(e=>!isNew(e))),old.exerciseCatalogues[stage]);
  const prior=k.exam.catalogue({stage,bank:'cf-260'}),current=k.exam.catalogue({stage,bank:'cf-270'});
  assert.equal(hash(prior),old.examCatalogues[stage]);
  assert.deepEqual(current.filter(e=>!isNew(e)),prior);
  assert.equal(current.filter(isNew).length,18);
 }
 assert.equal(k.content.variants().length,24);
 assert.equal(k.content.revisions().length,36);
 assert.equal(k.interop.exportCurriculum().counts.anchors,144);
});

test('0.27 five original scenarios have exact evidence, separate translations and fair distractors',()=>{
 const p=require('./content/packs/270.json');
 assert.equal(p.dialogues.length,5);assert.equal(p.concepts.length,4);assert.equal(p.readingEvidence,'verbatim');
 const c=k.content,records=c.dialogues().filter(d=>d.pack==='p270');
 assert.equal(records.length,5);
 for(const d of p.dialogues){
  assert.equal(d.translation,d.turns.map(t=>t.speaker+': '+t.translation).join('\n'));
  for(const q of d.questions){
   assert.ok(d.turns.some(t=>t.japanese.includes(q.evidence)));
   const e=k.exam.item('@kf:cf.p270.dialogue.'+d.id+'.'+q.id);
   assert.ok(e);assert.equal(e.stage,'beginner');assert.equal(e.lesson,d.lesson);assert.equal(e.explanation,q.evidence);
   assert.ok(!e.prompt.includes(d.translation));assert.equal(e.options.find(o=>e.answers.includes(o.id)).label,q.correct);
   for(const o of e.options)assert.equal(k.exercises.grade(e,o.id).correct,o.label===q.correct);
  }
 }
 const targets=[
 ['school-routine','いきません',['いきます','いきませんでした','いかない']],
 ['library-past','よみませんでした',['よみました','よみません','よまなかった']],
 ['cafe-request','よんで',['よみて','よみます','よんでください']],
 ['home-progressive','たべています',['たべます','たべて','たべていません']]
 ];
 for(const [id,answer,wrong] of targets){
  const item=k.exam.item('@kf:cf.p270.grammar.'+id+'.p1');
  assert.deepEqual(item.answers,[answer]);
  assert.ok(k.exercises.grade(item,answer).correct);assert.ok(k.exercises.grade(item,answer+'。').correct);
  for(const a of wrong)assert.equal(k.exercises.grade(item,a).correct,false,id+' '+a);
 }
});

test('deep scan: opt-in strict reading evidence rejects fabricated quotes and inconsistent translations',()=>{
 const pack=()=>structuredClone(require('./content/packs/270.json'));
 const bad=pack();bad.dialogues[0].questions[0].evidence='これは ほんです。';
 assert.throws(()=>k.content.compile([bad]),/reading evidence must quote exact source text/);
 const punctuation=pack();punctuation.dialogues[0].questions[0].evidence='。';
 assert.throws(()=>k.content.compile([punctuation]),/reading evidence must quote exact source text/);
 const translation=pack();translation.dialogues[0].turns[0].translation='Otra traducción.';
 assert.throws(()=>k.content.compile([translation]),/dialogue translation must agree with turns/);
 const mode=pack();mode.readingEvidence='guess';
 assert.throws(()=>k.content.compile([mode]),/invalid reading evidence mode/);
 const split=pack();split.dialogues[0].questions[0].evidence=split.dialogues[0].turns.slice(0,2).map(t=>t.japanese).join('\n');
 assert.throws(()=>k.content.compile([split]),/reading evidence must quote exact source text/);
});

test('0.27 KotobaBridge 0.6.0 subtitle context envelopes interoperate without learner evidence or source text',()=>{
 const f=require('./test-fixtures/kotobabridge-subtitles-v1.json');assert.equal(f.engineVersion,'0.6.0');assert.equal(f.requests.length,3);
 const history=[],before=JSON.stringify(history);
 for(const {request} of f.requests){
  assert.deepEqual(k.interop.validateContextRequest(request),request);
  assert.deepEqual(Object.keys(request).sort(),['conceptIds','limitations','mappingVersion','schemaVersion','selectionCount'].sort());
  const options={now:1000,lesson:6,stage:'beginner'};
  const plan=k.interop.planContext(history,request,options);
  assert.deepEqual(plan,k.readingBridge.plan(history,{...options,concepts:request.conceptIds}));
  assert.ok(plan.selected.length);assert.ok(plan.selected.every(e=>request.conceptIds.includes(e.concept)));
 }
 assert.equal(JSON.stringify(history),before);assert.equal(k.curriculum.diagnose(history,{now:1000}).ready,0);
});

test('0.28 preserves entire 0.27 catalogue and exam bank; adaptive routing is opt-in only',()=>{
 const old=require('./test-fixtures/quality-baseline-v4.json'),hash=x=>require('node:crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex');
 for(const stage of ['beginner','expanded']){
  const rows=[...k.exercises.starter(stage),...k.curriculum.catalogue({stage}),...k.advanced.catalogue({stage})];
  assert.equal(hash(rows),old.exerciseCatalogues[stage]);
  const bank=k.exam.catalogue({stage,bank:'cf-270'});assert.equal(hash(bank),old.examCatalogues[stage]);assert.deepEqual(k.exam.catalogue({stage}),bank);
 }
 assert.equal(k.exam.create([],{now:1000}).bank,'cf-270');
 assert.equal(k.content.variants().length,24);assert.equal(k.interop.exportCurriculum().counts.anchors,144);
});
const reinforceDay=86400000,reinforceNow=40*reinforceDay;
const reinforceEvent=(id,x,time,ok,extra={})=>({id,kind:'answer',x,time,ok,rate:ok?'good':'again',...extra});
const rr=()=>k.reinforcement.catalogue();
const rplan=(history,options={})=>k.reinforcement.plan(history,{now:reinforceNow,...options});
test('0.28 eight explicit contextual routes cover both directions with exact in-scope distinct active targets',()=>{
 const routes=rr();assert.equal(routes.length,8);assert.equal(new Set(routes.map(r=>r.id)).size,8);const ids=routes.flatMap(r=>[...r.foundations,...r.contexts]);
 assert.equal(new Set(ids).size,ids.length);
 for(const r of routes){
  for(const [from,to,kind] of [[r.foundations,r.contexts,'context'],[r.contexts,r.foundations,'foundation']]){
   for(const source of from){
    const e=k.exam.item(source);assert.ok(e&&!k.content.isRetired(source));assert.equal(e.lesson,r.lesson);
    const history=[reinforceEvent('source',source,reinforceNow-1,false,{method:'kf-'+e.skill})];
    const plan=rplan(history,{lesson:r.lesson});
    assert.equal(plan.openRoutes,1);assert.equal(plan.selected.length,1);assert.equal(plan.selected[0].targetKind,kind);
    const target=plan.selected[0].id;assert.ok(to.includes(target)&&target!==source);assert.equal(k.exam.item(target).lesson,r.lesson);
    assert.deepEqual(rplan(history,{lesson:r.lesson-1}).selected,[]);
   }
  }
 }
 routes[0].contexts.length=0;assert.ok(rr()[0].contexts.length);
});
test('0.28 only recent explicit practice difficulty triggers; no exam, skipped, wrong-method, stale or contradictory evidence',()=>{
 const r=rr()[0],source=r.foundations[0],now=reinforceNow;
 for(const e of [
  reinforceEvent('old',source,now-30*reinforceDay-1,false),
  reinforceEvent('exam',source,now-1,false,{exam:true}),
  reinforceEvent('method',source,now-1,false,{method:'kf-production'}),
  reinforceEvent('future',source,now+1,false),
  reinforceEvent('negative',source,-1,false),
  reinforceEvent('contradiction',source,now-1,false,{rate:'good'}),
  reinforceEvent('contradictory-help',source,now-1,true,{rate:'again',assisted:true}),
  reinforceEvent('correct',source,now-1,true),
  reinforceEvent('legacy',source,now-1,true,{rate:undefined}),
  {id:'exposure',kind:'exposure',x:source,time:now-1},
  {id:'skip',kind:'skip',x:source,time:now-1},
  reinforceEvent('unknown','not-a-route',now-1,false)
 ])assert.deepEqual(rplan([e]).selected,[],e.id);
 assert.equal(rplan([reinforceEvent('boundary',source,now-30*reinforceDay,false)]).selected.length,1);
 assert.equal(rplan([reinforceEvent('help',source,now-1,true,{rate:'hard'})]).selected[0].outcome,'assisted');
 const error=reinforceEvent('wrong',source,now-2,false);
 assert.equal(rplan([error,reinforceEvent('recovered',source,now-1,true)]).selected.length,0);
 assert.equal(rplan([error,reinforceEvent('exam',source,now-1,true,{exam:true})]).selected.length,1);
});
test('0.28 respects due, reserved, scope, seen-without-schedule, new caps and a later clean target',()=>{
 const r=rr()[0],source=r.foundations[0],target=r.contexts[0],history=[reinforceEvent('wrong',source,reinforceNow-2,false)];
 assert.equal(rplan(history,{newLimit:0}).selected.length,0);
 assert.equal(rplan(history,{reviews:{[target]:{due:reinforceNow+1}}}).waitingCount,1);
 assert.equal(rplan(history,{reviews:{[target]:{due:reinforceNow}},newLimit:0}).selected[0].reason,'due');
 assert.equal(rplan(history,{reviews:new Map([[target,{due:reinforceNow}]]),newLimit:0}).selected[0].reason,'due');
 assert.equal(rplan(history,{reserved:[target]}).reservedCount,1);
 for(const review of [undefined,null,{},{due:NaN},{due:-1},{due:'0'}])assert.equal(rplan(history,{reviews:{[target]:review}}).unavailableCount,1);
 assert.equal(rplan([...history,{id:'seen',kind:'exposure',x:target,time:reinforceNow-1}]).unavailableCount,1);
 const recovered=[...history,reinforceEvent('recovered',target,reinforceNow-1,true)];
 assert.equal(rplan(recovered,{reviews:{[target]:{due:reinforceNow}}}).recoveredCount,1);
 const all=rr().map((r,i)=>reinforceEvent('e'+i,r.foundations[0],reinforceNow-i,false));
 const plan=rplan(all,{limit:8,newLimit:3});
 assert.equal(plan.selected.length,3);assert.equal(plan.newCount,3);assert.equal(plan.openRoutes,8);
 assert.equal(new Set(plan.selected.map(x=>x.routeId)).size,plan.selected.length);
 assert.deepEqual(rplan(all,{limit:8,newLimit:3}),rplan([...all].reverse(),{limit:8,newLimit:3}));
});
test('deep scan: conflicting sync records cannot resurrect old difficulty or make a seen target appear new',()=>{
 const r=rr()[0],source=r.foundations[0],target=r.contexts[0],t=reinforceNow-3;
 const wrong=reinforceEvent('earlier',source,t,false),a=reinforceEvent('sync',source,t+1,false),b=reinforceEvent('sync',source,t+1,true);
 let p=rplan([wrong,a,b]);assert.equal(p.conflictingEvents,1);assert.equal(p.openRoutes,0);assert.deepEqual(p,rplan([b,wrong,a]));
 assert.equal(rplan([wrong,a,b,reinforceEvent('independent-later',source,t+2,false)]).selected.length,1);
 const c=reinforceEvent('target-sync',target,t+1,false),d=reinforceEvent('target-sync',target,t+1,true);
 p=rplan([wrong,c,d]);assert.equal(p.conflictingEvents,1);assert.equal(p.unavailableCount,1);assert.equal(p.selected.length,0);
 const explicitDue=rplan([wrong,c,d],{reviews:{[target]:{due:reinforceNow}}});assert.equal(explicitDue.selected[0].reason,'due');
 assert.equal(rplan([a,a]).conflictingEvents,0);assert.equal(rplan([a,a]).selected.length,1);
 // Simultaneous distinct contradictory observations are unconfirmed, regardless of order.
 const tie=[a,{...b,id:'independent-same-time'}];assert.equal(rplan(tie).selected.length,0);assert.deepEqual(rplan(tie),rplan([...tie].reverse()));
 const other=rr().find(r=>r.lesson===7).foundations[0],crossScope=[a,{...b,x:other}];
 assert.equal(rplan(crossScope,{lesson:2}).conflictingEvents,1);assert.equal(rplan(crossScope,{lesson:2}).selected.length,0);
});
test('deep scan: bounded plain inputs avoid accessors, preserve learner state and return no private responses or event IDs',()=>{
 const r=rr()[0],source=r.foundations[0],target=r.contexts[0];let accessed=0;
 const e=reinforceEvent('PRIVATE-event-123',source,reinforceNow-1,false);
 Object.defineProperty(e,'response',{enumerable:true,get(){accessed++;return 'PRIVATE-response';}});
 const history=[e],before=k.curriculum.diagnose([],{now:reinforceNow});
 const a=rplan(history);
 assert.equal(accessed,0);assert.equal(a.selected.length,1);assert.ok(!JSON.stringify(a).includes('PRIVATE-'));
 assert.equal(e.ok,false);assert.deepEqual(k.curriculum.diagnose([],{now:reinforceNow}),before);
 const reviewed={};Object.defineProperty(reviewed,target,{enumerable:true,get(){accessed++;return {due:0};}});
 assert.equal(rplan(history,{reviews:reviewed}).unavailableCount,1);
 const malformed={...reinforceEvent('bad',source,reinforceNow-1,false)};Object.defineProperty(malformed,'ok',{get(){accessed++;return false;}});
 assert.equal(rplan([malformed]).selected.length,0);
 for(const opts of [{lesson:0},{limit:9},{newLimit:7},{now:NaN},{stage:'all'},{reviews:[]},{reserved:Array(1)},{reserved:['not valid id']},{extra:true}])assert.throws(()=>rplan(history,opts),TypeError);
 assert.throws(()=>k.reinforcement.plan(history,{now:reinforceNow,get limit(){accessed++;return 1;}}),TypeError);
 assert.throws(()=>k.reinforcement.plan(history,{now:reinforceNow,limit:{valueOf(){accessed++;return 1;}}}),TypeError);
 for(const invalid of [null,Array(1),new Array(50001),Object.assign([e],{extra:true})])assert.throws(()=>rplan(invalid),TypeError);
 assert.equal(accessed,0);
});
test('0.28 contextual proposal preserves all legacy scheduler outputs and works in browser-style VM',()=>{
 const r=rr()[0],history=[reinforceEvent('wrong',r.foundations[0],reinforceNow-1,false)],opts={now:reinforceNow,lesson:2};
 const before={curriculum:k.curriculum.diagnose(history,opts),personalized:k.personalized.plan(history,opts),memory:k.memory.plan(history,opts),exam:k.exam.create(history,opts),assessment:k.assessment.profile(history,opts),transfer:k.transfer.profile(history,opts)};
 const serialized=JSON.stringify(history),proposal=rplan(history,opts);assert.equal(JSON.stringify(history),serialized);
 assert.deepEqual({curriculum:k.curriculum.diagnose(history,opts),personalized:k.personalized.plan(history,opts),memory:k.memory.plan(history,opts),exam:k.exam.create(history,opts),assessment:k.assessment.profile(history,opts),transfer:k.transfer.profile(history,opts)},before);
 const fs=require('node:fs'),vm=require('node:vm');const ctx=vm.createContext({});vm.runInContext(fs.readFileSync(require.resolve('./index.cjs'),'utf8'),ctx);
 const browser=vm.runInContext('JSON.stringify(KanaForge.reinforcement.plan('+JSON.stringify(history)+','+JSON.stringify(opts)+'))',ctx);
 assert.deepEqual(JSON.parse(browser),proposal);
});

test('0.28 real KotobaBridge 0.6.1 common subtitle requests remain compatible, formula yields no unsolicited practice',()=>{
 const fixture=require('./test-fixtures/kotobabridge-common-subtitles-v1.json');
 assert.equal(fixture.engineVersion,'0.6.1');assert.equal(fixture.requests.length,3);
 const history=[],before=JSON.stringify(history),options={now:reinforceNow,lesson:2};
 for(const [i,{request}] of fixture.requests.entries()){
  assert.deepEqual(k.interop.validateContextRequest(request),request);
  assert.deepEqual(request.conceptIds,i===2?[]:['g1.l02.location']);
  const plan=k.interop.planContext(history,request,options);
  assert.deepEqual(plan,k.readingBridge.plan(history,{...options,concepts:request.conceptIds}));
  assert.equal(plan.selected.length>0,i!==2);
  assert.deepEqual(k.reinforcement.plan(history,options).selected,[]);
 }
 assert.equal(JSON.stringify(history),before);
});

const caD=86400000, caRoutes=()=>k.reinforcement.catalogue();
const caE=(id,x,time,ok=true,extra={})=>({id,kind:'answer',x,time,ok,rate:ok?'good':'again',...extra});
const caP=(h,opts={})=>k.contextAssessment.profile(h,{now:68*caD,...opts});
const caPlan=(h,opts={})=>k.contextAssessment.plan(h,{now:68*caD,...opts});
const caRow=(p,x)=>p.rows.find(r=>r.id===x);
test('0.29 frozen catalogue and separate contextual denominators, empty and scoped',()=>{
 const old=require('./test-fixtures/quality-baseline-v5.json'),hash=x=>require('node:crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex');
 for(const stage of ['beginner','expanded']){
  assert.equal(hash([...k.exercises.starter(stage),...k.curriculum.catalogue({stage}),...k.advanced.catalogue({stage})]),old.exerciseCatalogues[stage]);
  assert.equal(hash(k.exam.catalogue({stage,bank:'cf-270'})),old.examCatalogues[stage]);
 }
 assert.equal(hash(caRoutes()),old.routes);
 const p=caP([]);assert.equal(p.rows.length,25);assert.equal(p.foundations.available,13);assert.equal(p.contexts.available,12);
 assert.equal(p.pairedCleanRoutes,0);assert.deepEqual(p.horizons,[1,7,30]);assert.equal(p.contextSkills.recognition.available+p.contextSkills.production.available,12);
 for(const d of p.horizons)assert.deepEqual(p.contexts.horizons[d],{observed:0,confirmed:0,eligible:0,attempts:0,successes:0});
 assert.equal(caP([],{lesson:1}).rows.length,0);assert.equal(caP([],{lesson:2}).rows.length,2);
 assert.deepEqual(caPlan([]).selected,[]);
});
test('0.29 recall thresholds require clean practice of exact target; foundations never imply contextual retention',()=>{
 const r=caRoutes()[0],t=r.contexts[0],f=r.foundations[0],h=[caE('a',t,0),caE('b',t,caD),caE('c',t,8*caD),caE('d',t,38*caD)];
 const p=caP(h),row=caRow(p,t);
 for(const [d,n] of [[1,3],[7,2],[30,1]])assert.deepEqual(row.horizons[d],{attempts:n,successes:n,current:true,eligible:true});
 assert.equal(p.foundations.practiced,0);assert.equal(p.contexts.practiced,1);assert.equal(p.contexts.horizons[7].confirmed,1);
 const paired=caP([caE('a',f,0),caE('b',t,7*caD)]);
 assert.equal(paired.pairedCleanRoutes,1);assert.equal(paired.contexts.horizons[7].observed,0);
 assert.equal(caRow(caP([caE('a',t,0),caE('b',t,caD-1)]),t).horizons[1].attempts,0);
});
test('0.29 exposure, skips, exams and simultaneous related items interrupt recall intervals',()=>{
 const r=caRoutes()[0],t=r.contexts[0],f=r.foundations[0],a=caE('a',t,0),b=caE('b',t,7*caD);
 for(const cue of [{id:'cue',x:f,time:6*caD,kind:'exposure'},{id:'cue',x:f,time:6*caD,kind:'skip'},caE('cue',f,6*caD,true,{exam:true})]){
  const row=caRow(caP([a,cue,b]),t);assert.equal(row.horizons[1].successes,1);assert.equal(row.horizons[7].attempts,0);
 }
 const simultaneous=[a,b,caE('cue',f,7*caD)];
 assert.equal(caRow(caP(simultaneous),t).horizons[7].attempts,0);
 assert.deepEqual(caP(simultaneous),caP(simultaneous.slice().reverse()));
 const skipped=caRow(caP([a,b,{id:'skip',x:f,time:8*caD,kind:'skip'}],{now:9*caD}),t);
 assert.equal(skipped.horizons[1].eligible,true);assert.equal(skipped.horizons[7].eligible,false);
});
test('0.29 failed exam invalidates clean prerequisite until fresh unassisted practice; weak outcomes invalidate current evidence',()=>{
 const t=caRoutes()[0].contexts[0],base=[caE('a',t,0),caE('b',t,7*caD)];
 for(const e of [caE('c',t,14*caD,false,{exam:true}),caE('c',t,14*caD,false),caE('c',t,14*caD,true,{assisted:true})]){
  const h=[...base,e],weak=caRow(caP(h),t);
  assert.equal(weak.horizons[7].current,false);assert.equal(weak.horizons[7].eligible,false);assert.equal(weak.horizons[7].successes,1);
  if(e.exam){assert.equal(weak.state,'unconfirmed');assert.equal(weak.attempts,2);}
  const recovered=caRow(caP([...h,caE('d',t,35*caD)]),t);assert.equal(recovered.horizons[7].successes,1);assert.equal(recovered.horizons[7].eligible,true);
  assert.equal(caRow(caP([...h,caE('d',t,35*caD),caE('e',t,42*caD)]),t).horizons[7].successes,2);
 }
});
test('0.29 coalesces duplicate buckets, quarantines ID conflicts across scope and rejects contradictory simultaneous evidence',()=>{
 const r=caRoutes(),t=r[0].contexts[0],other=r.at(-1).contexts[0],a=caE('a',t,0),b=caE('b',t,7*caD);
 const d=caRow(caP([a,a,b,{...b,id:'copy'}]),t);assert.equal(d.attempts,2);assert.equal(d.horizons[7].successes,1);
 const conflict=[a,b,caE('a',other,2*caD)];
 const p=caP(conflict,{lesson:2});assert.equal(p.conflictingEvents,1);assert.equal(p.ambiguousBuckets,1);assert.equal(caRow(p,t).horizons[7].attempts,0);
 assert.deepEqual(p,caP(conflict.slice().reverse(),{lesson:2}));
 const contradictory=caP([a,b,caE('c',t,7*caD,false)]);assert.equal(contradictory.ambiguousBuckets,1);assert.equal(caRow(contradictory,t).state,'unconfirmed');
 assert.equal(caRow(contradictory,t).horizons[7].attempts,0);
});
test('0.29 plans only previously clean due contextual items with reservations, breadth and no side effects',()=>{
 const routes=caRoutes(),ids=routes.flatMap(r=>r.contexts),h=ids.map((x,i)=>caE('private-event-'+i,x,0,true,{response:'PRIVATE ANSWER'}));
 const reviews=Object.fromEntries(ids.map(x=>[x,{due:0}]));const frozen=JSON.stringify({h,reviews});
 const p=caPlan(h,{reviews,horizon:30,limit:8});assert.equal(p.eligible,12);assert.equal(p.available,12);assert.equal(p.selected.length,8);
 assert.equal(new Set(p.selected.map(s=>s.id)).size,8);assert.equal(p.coveredRoutes.length,8);
 assert.ok(p.skills.recognition>0&&p.skills.production>0);assert.ok(p.selected.every(s=>ids.includes(s.id)));
 const partial={...reviews,[ids[1]]:{due:69*caD}};delete partial[ids[2]];partial[ids[3]]={due:NaN};
 const q=caPlan(h,{reviews:new Map(Object.entries(partial)),reserved:[ids[0]],horizon:30});
 assert.equal(q.reservedCount,1);assert.equal(q.waitingCount,1);assert.equal(q.unavailableCount,2);assert.equal(q.available,8);
 assert.equal(JSON.stringify({h,reviews}),frozen);assert.ok(!JSON.stringify(caP(h)).includes('PRIVATE ANSWER'));assert.ok(!JSON.stringify(p).includes('private-event'));
 assert.equal(caPlan(h,{reviews:{}}).available,0);
});
test('0.29 input trust and browser-style runtime',()=>{
 const t=caRoutes()[0].contexts[0],h=[caE('a',t,0)],opts={now:68*caD,reviews:{[t]:{due:0}}};
 let touched=0;Object.defineProperty(h[0],'response',{get(){touched++;throw Error('private');}});
 const hostile={};Object.defineProperty(hostile,'due',{enumerable:true,get(){touched++;throw Error('access');}});
 assert.equal(caPlan(h,{reviews:{[t]:hostile}}).unavailableCount,1);assert.equal(touched,0);
 assert.throws(()=>caP(Array(1)));assert.throws(()=>caP(Array(50001).fill(null)));assert.throws(()=>caPlan(h,{limit:{valueOf(){touched++;return 1;}}}));assert.throws(()=>caP(h,{unexpected:1}));assert.equal(touched,0);
 assert.equal(caRow(caP([caE('future',t,69*caD),caE('wrong',t,0,true,{method:'bad'})]),t).state,'unconfirmed');
 const vm=require('node:vm'),ctx=vm.createContext({});vm.runInContext(require('node:fs').readFileSync(require.resolve('./index.cjs'),'utf8'),ctx);
 const b=vm.runInContext('JSON.stringify(KanaForge.contextAssessment.plan('+JSON.stringify(h)+','+JSON.stringify(opts)+'))',ctx);
 assert.deepEqual(JSON.parse(b),k.contextAssessment.plan(h,opts));
});
test('0.29 actual native KotobaBridge 0.7.0 envelopes are interoperable without awarding contextual evidence',()=>{
 const fixture=require('./test-fixtures/kotobabridge-native-game-v1.json');
 assert.equal(fixture.engineVersion,'0.7.0');assert.equal(fixture.requests.length,3);
 const history=[],options={now:68*caD,lesson:3};
 for(const [i,{request}] of fixture.requests.entries()){
  assert.deepEqual(k.interop.validateContextRequest(request),request);
  assert.deepEqual(request.conceptIds,[['g1.l02.location'],['g1.l03.polite-verbs'],[]][i]);
  const plan=k.interop.planContext(history,request,options);
  assert.deepEqual(plan,k.readingBridge.plan(history,{...options,concepts:request.conceptIds}));
  assert.equal(plan.selected.length>0,i!==2);
  assert.equal(k.contextAssessment.profile(history,options).contexts.observed,0);
  assert.deepEqual(k.contextAssessment.plan(history,options).selected,[]);
 }
 assert.deepEqual(history,[]);
});

const np=k.novelAssessment,nD=86400000,nRoutes=()=>np.catalogue();
const nE=(x,id,time,ok=true,extra={})=>({id,x,time,kind:'answer',ok,rate:ok?'good':'again',assisted:false,...extra});
const nBase=(r,t=0)=>[nE(r.foundation,r.routeId+'-f',t),nE(r.context,r.routeId+'-c',t)];
const nP=(h,opts={})=>np.profile(h,{now:40*nD,...opts});
const nPlan=(h,opts={})=>np.plan(h,{now:40*nD,...opts});
const nRow=(h,r,opts={})=>nP(h,opts).rows.find(q=>q.id===r.id);
test('0.30 isolated held-out catalogue and golden answers; complete 0.29 catalogue, bank, routes and assessment unchanged',()=>{
 const old=require('./test-fixtures/quality-baseline-v6.json'),hash=x=>require('crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex');
 for(const stage of ['beginner','expanded']){
  assert.equal(hash([...k.exercises.starter(stage),...k.curriculum.catalogue({stage}),...k.advanced.catalogue({stage})]),old.exerciseCatalogues[stage]);
  assert.equal(hash(k.exam.catalogue({stage,bank:'cf-270'})),old.examCatalogues[stage]);
 }
 assert.equal(hash(k.reinforcement.catalogue()),old.routes);assert.equal(hash(k.contextAssessment.profile([],{now:0})),old.assessment);
 const expected=['opt-0','opt-1','みません','opt-2','のみませんでした','やすんで','opt-1','はなしています'];
 const routes=nRoutes();assert.equal(routes.length,8);assert.equal(new Set(routes.map(r=>r.id)).size,8);
 assert.equal(routes.filter(r=>r.skill==='production').length,4);assert.equal(new Set(routes.map(r=>r.family)).size,5);
 for(const [i,r] of routes.entries()){
  const e=np.item(r.id);assert.equal(e.id,r.id);assert.equal(e.skill,r.skill);assert.equal(k.exam.item(r.id),null);
  assert.deepEqual(e.answers,[expected[i]]);assert.ok(k.exercises.grade(e,expected[i]).unassisted);assert.equal(k.exercises.grade(e,expected[i],{assisted:true}).unassisted,false);
  assert.ok(!k.exercises.grade(e,e.format==='choice'?e.options.find(o=>o.id!==expected[i]).id:'∅').correct);
  for(const id of [r.foundation,r.context]){const source=k.exam.item(id);assert.equal(source.skill,r.skill);assert.equal(source.lesson,r.lesson);
   if(e.format==='text')assert.ok(!source.answers.includes(expected[i]),'production answer repeats its prerequisite');}
  e.prompt='tampered';assert.notEqual(np.item(r.id).prompt,'tampered');
 }
 assert.equal(np.item('unknown'),null);assert.deepEqual(nPlan([]).selected,[]);assert.equal(nP([]).totals.available,8);assert.equal(nP([],{lesson:1}).rows.length,0);
});
test('0.30 distinct same-skill prerequisites required, thresholds exact and family-wide exposure reset',()=>{
 const r=nRoutes()[1],sibling=nRoutes()[2],h=nBase(r),one=[h[0]];
 assert.equal(nPlan(one).eligible,0);assert.equal(nPlan(h,{now:7*nD-1}).eligible,0);assert.equal(nPlan(h,{now:7*nD}).eligible,1);
 assert.deepEqual(nRow(h,r,{now:30*nD}).eligibleHorizons,[1,7,30]);
 assert.equal(nPlan([...h,nE(sibling.foundation,'related',6*nD)],{now:7*nD}).eligible,0);
 assert.equal(nPlan([...h,nE(r.context,'weak',2*nD,false)]).eligible,0);
 assert.equal(nPlan([...h,nE(r.context,'exam',2*nD,false,{exam:true})]).eligible,0);
 assert.equal(nPlan([...h,nE(r.context,'bad-grade',2*nD,true,{method:'wrong'})]).eligible,0);
 const other=nRoutes()[0];assert.equal(nPlan([...h,nE(other.foundation,'other',6*nD)],{now:7*nD}).eligible,1);
});
test('0.30 first independent outcome only; nested thresholds, incorrect cannot be rescued by repeat',()=>{
 const r=nRoutes()[0],h=nBase(r),good=nE(r.id,'first',30*nD),wrong=nE(r.id,'first',30*nD,false);
 const p=nP([...h,good]);assert.deepEqual(p.rows[0].qualifiedHorizons,[1,7,30]);assert.deepEqual(p.totals.horizons[30],{eligible:0,attempted:1,passed:1});
 assert.deepEqual(nRow([...h,wrong,nE(r.id,'later',31*nD)],r).qualifiedHorizons,[1,7,30]);
 assert.equal(nP([...h,wrong,nE(r.id,'later',31*nD)]).totals.horizons[30].passed,0);
 assert.equal(nRow([...h,good,nE(r.id,'later',31*nD,false)],r).firstOutcome,'clean');
 assert.equal(nPlan([...h,good]).eligible,0);
 const early=nRow([...h,nE(r.id,'early',nD-1),nE(r.id,'late',30*nD)],r);assert.equal(early.firstOutcome,'clean');assert.deepEqual(early.qualifiedHorizons,[]);
});
test('0.30 skipped, exposed, assisted, exam and malformed first encounters consume novelty without credit',()=>{
 const r=nRoutes()[0],h=nBase(r);
 for(const first of [
  {id:'a',kind:'skip',x:r.id,time:7*nD},{id:'a',kind:'exposure',x:r.id,time:7*nD},
  nE(r.id,'a',7*nD,true,{assisted:true,rate:'hard'}),nE(r.id,'a',7*nD,false,{assisted:true}),
  nE(r.id,'a',7*nD,true,{exam:true}),nE(r.id,'a',7*nD,false,{exam:true}),
  nE(r.id,'a',7*nD,true,{assisted:undefined}),nE(r.id,'a',7*nD,true,{method:'bad'}),
  nE(r.id,'a',7*nD,true,{rate:'bad'})
 ]){
  const events=[...h,first,nE(r.id,'retry',30*nD)],row=nRow(events,r);
  assert.deepEqual(row.qualifiedHorizons,[]);assert.equal(row.observations,2);assert.equal(nPlan(events).eligible,0);
 }
});
test('0.30 contradictory copies, related simultaneous cues and sync conflicts cannot grant novelty',()=>{
 const [r,s]=nRoutes(),h=nBase(r),a=nE(r.id,'x',7*nD);
 assert.equal(nRow([...h,a,a,{...a,id:'copy'}],r).observations,1);
 const conflict=[...h,a,{...a,x:s.foundation,time:8*nD}];
 assert.equal(nP(conflict,{lesson:2}).conflictingEvents,1);assert.equal(nRow(conflict,r).firstOutcome,'unconfirmed');assert.deepEqual(nRow(conflict,r).qualifiedHorizons,[]);
 const cue=[...h,a,nE(r.context,'cue',7*nD)];
 assert.deepEqual(nRow(cue,r).qualifiedHorizons,[]);assert.deepEqual(nP(cue),nP(cue.slice().reverse()));
 const contradictory=[...h,a,nE(r.id,'different',7*nD,false)];assert.equal(nRow(contradictory,r).firstOutcome,'unconfirmed');
});
test('0.30 family diversification, reservations, immutable inputs and separate recognition/production',()=>{
 const routes=nRoutes(),h=routes.flatMap(r=>nBase(r)),before=JSON.stringify(h),p=nPlan(h,{horizon:30,limit:8});
 assert.equal(p.eligible,8);assert.equal(p.available,8);assert.equal(p.selected.length,5);assert.equal(new Set(p.selected.map(q=>q.family)).size,5);
 assert.ok(p.skills.recognition>0&&p.skills.production>0);assert.equal(JSON.stringify(h),before);
 const q=nPlan(h,{reserved:[routes[0].id],limit:8});assert.equal(q.reservedCount,1);assert.equal(q.available,7);assert.equal(q.selected.length,4);
 const p2=nP([...h,nE(routes[0].id,'r',30*nD),nE(routes[2].id,'p',30*nD)]);
 assert.equal(p2.skills.recognition.horizons[30].passed,1);assert.equal(p2.skills.production.horizons[30].passed,1);
 assert.equal(nPlan([...h,nE(routes[1].id,'new-related',39*nD)],{horizon:7}).selected.some(x=>x.family==='polite-nonpast'),false);
});
test('0.30 strict bounded inputs, no raw answers read, browser parity and legacy planners unaffected',()=>{
 const r=nRoutes()[0],h=nBase(r),opts={now:40*nD};let touched=0;
 Object.defineProperty(h[0],'response',{get(){touched++;throw Error('private');}});
 assert.equal(nPlan(h).eligible,1);assert.equal(touched,0);assert.throws(()=>nP(Array(1)));assert.throws(()=>nP(Array(50001).fill(null)));
 assert.throws(()=>nP(h,{extra:1}));assert.throws(()=>nPlan(h,{horizon:2}));assert.throws(()=>nPlan(h,{reserved:[{}]}));assert.equal(touched,0);
 const vm=require('node:vm'),ctx=vm.createContext({});vm.runInContext(require('fs').readFileSync(require.resolve('./index.cjs'),'utf8'),ctx);
 const b=vm.runInContext('JSON.stringify(KanaForge.novelAssessment.plan('+JSON.stringify(h)+','+JSON.stringify(opts)+'))',ctx);assert.deepEqual(JSON.parse(b),np.plan(h,opts));
 const before=k.contextAssessment.profile(h,opts),after=k.contextAssessment.profile([...h,nE(r.id,'probe',7*nD)],opts);assert.deepEqual(before,after);
 assert.ok(!JSON.stringify(nP(h)).includes('response'));assert.ok(!JSON.stringify(nPlan(h)).includes(r.routeId+'-f'));
});
test('0.30 presentation payload does not expose answer keys or post-answer feedback; grading uses canonical probe',()=>{
 for(const r of nRoutes()){
  const e=np.item(r.id),q=np.question(r.id);
  assert.deepEqual(Object.keys(q).sort(),(e.options?['id','lesson','skill','format','prompt','options']:['id','lesson','skill','format','prompt']).sort());
  assert.equal(q.prompt,e.prompt);if(q.options){q.options[0].label='tampered';assert.notEqual(np.question(r.id).options[0].label,'tampered');}
  const grade=np.grade(r.id,e.answers[0],{assisted:false});assert.equal(grade.unassisted,true);
  assert.equal(np.grade(r.id,e.answers[0],{assisted:true}).unassisted,false);
  assert.throws(()=>np.grade(r.id,e.answers[0]));assert.throws(()=>np.grade(r.id,e.answers[0],{assisted:'false'}));
 }
 assert.equal(np.question('bogus'),null);
});
test('0.30 real KotobaBridge 0.7.1 native edge envelopes never confer held-out evidence',()=>{
 const fixture=require('./test-fixtures/kotobabridge-native-edge-v1.json'),expected=[['g1.l04.past-polite'],['g1.l06.te-form'],['g1.l04.past-polite'],[]],h=[];
 assert.equal(fixture.engineVersion,'0.7.1');assert.equal(fixture.requests.length,4);
 for(const [i,{request}] of fixture.requests.entries()){
  assert.deepEqual(k.interop.validateContextRequest(request),request);assert.deepEqual(request.conceptIds,expected[i]);
  const options={now:40*nD,lesson:6};
  assert.deepEqual(k.interop.planContext(h,request,options),k.readingBridge.plan(h,{...options,concepts:request.conceptIds}));
  assert.equal(np.profile(h,options).totals.seen,0);assert.deepEqual(np.plan(h,options).selected,[]);
 }
 assert.deepEqual(h,[]);
});
