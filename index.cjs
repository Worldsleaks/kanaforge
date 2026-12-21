/* KanaForge 0.4.1 — dependency-free kana catalogue, checking and practice planning. */
const KanaForge = (() => {
  'use strict';
  const version = '0.4.1';
  const base = [
    ['あいうえお','a i u e o'], ['かきくけこ','ka ki ku ke ko'],
    ['さしすせそ','sa shi su se so'], ['たちつてと','ta chi tsu te to'],
    ['なにぬねの','na ni nu ne no'], ['はひふへほ','ha hi fu he ho'],
    ['まみむめも','ma mi mu me mo'], ['やゆよ','ya yu yo'],
    ['らりるれろ','ra ri ru re ro'], ['わをん','wa wo n']
  ];
  const marked = [
    ['がぎぐげご','ga gi gu ge go'], ['ざじずぜぞ','za ji zu ze zo'],
    ['だぢづでど','da ji zu de do'], ['ばびぶべぼ','ba bi bu be bo'],
    ['ぱぴぷぺぽ','pa pi pu pe po']
  ];
  const combined = [ ['き','ky'], ['ぎ','gy'], ['し','sh'], ['じ','j'], ['ち','ch'],
    ['に','ny'], ['ひ','hy'], ['び','by'], ['ぴ','py'], ['み','my'], ['り','ry'] ];
  const aliases = {し:['si'],ち:['ti'],つ:['tu'],ふ:['hu'],じ:['zi'],ぢ:['di'],づ:['du'],を:['o'],ん:["n'"],
    しゃ:['sya'],しゅ:['syu'],しょ:['syo'],じゃ:['jya','zya'],じゅ:['jyu','zyu'],じょ:['jyo','zyo'],
    ちゃ:['tya','cya'],ちゅ:['tyu','cyu'],ちょ:['tyo','cyo']};
  const toKatakana = s => s.replace(/[\u3041-\u3096]/gu, c=>String.fromCodePoint(c.codePointAt(0)+96));
  const toHiragana = s => s.replace(/[\u30a1-\u30f6]/gu, c=>String.fromCodePoint(c.codePointAt(0)-96));
  const normalized = s => String(s??'').normalize('NFKC').trim().toLowerCase();
  const table = (rows,group)=>rows.flatMap(([glyphs,sounds])=>[...glyphs].map((glyph,i)=>({glyph,reading:sounds.split(' ')[i],group})));
  // Stable order: 46 fundamental, 33 yōon combinations, 25 voiced/semi-voiced.
  const hira = [...table(base,'basic'), ...combined.flatMap(([c,r])=>[...['ゃ','ゅ','ょ']].map((y,i)=>({glyph:c+y,reading:r+'auo'[i],group:'combination'}))), ...table(marked,'marked')];
  const all = ['hiragana','katakana'].flatMap(script=>hira.map(c=>Object.freeze({
    ...c, script, glyph:script==='hiragana'?c.glyph:toKatakana(c.glyph),
    aliases:Object.freeze([...(aliases[c.glyph]||[])])
  })));
  const byGlyph = new Map(all.map(c=>[c.glyph,c]));
  function catalogue(script='hiragana') {
    if(!['hiragana','katakana','both'].includes(script)) throw new RangeError('Unknown kana script');
    return all.filter(c=>script==='both'||c.script===script);
  }
  const cards = script=>catalogue(script).map(c=>[c.glyph,c.reading]);
  const lookup = glyph=>byGlyph.get(normalized(glyph))||null;
  function checkAnswer(glyph, answer, mode='reading') {
    if(!['reading','dictation'].includes(mode)) throw new RangeError('Unknown answer mode');
    const card=lookup(glyph), val=normalized(answer);
    if(!card||!val)return false;
    if(mode==='reading')return [card.reading,...card.aliases].includes(val);
    // Dictation alone tolerates standard-Japanese homophones. Written reading retains orthographic distinctions.
    const sound = s=>toHiragana(s).replace(/[\s、。！？!?.,]/gu,'').replace(/ぢ/g,'じ').replace(/づ/g,'ず').replace(/を/g,'お');
    if(sound(val)===sound(card.glyph))return true;
    return all.some(c=>sound(c.glyph)===sound(card.glyph)&&[c.reading,...c.aliases].includes(val));
  }
  function plan({script='hiragana',eligible, reviews={},limit=10,newLimit=5,now=Date.now()}={}) {
    if(!Number.isFinite(now)||!Number.isInteger(limit)||limit<1||limit>100||!Number.isInteger(newLimit)||newLimit<0||newLimit>100)throw new RangeError('Invalid practice bounds');
    const allowed=eligible==null?null:new Set(eligible);
    const get=glyph=>reviews instanceof Map?reviews.get(glyph):Object.hasOwn(reviews,glyph)?reviews[glyph]:undefined;
    const rows=catalogue(script).filter(c=>!allowed||allowed.has(c.glyph)).map((c,i)=>{
      const r=get(c.glyph), due=r&&Number.isFinite(r.due)&&r.due<=now;
      const weak=r&&(r.level===0||r.needsWork===true);
      const reason=due?'due':weak?'reinforce':!r?'new':'review';
      return {glyph:c.glyph,reading:c.reading,script:c.script,group:c.group,reason,i,priority:{due:0,reinforce:1,new:2,review:3}[reason],due:r&&Number.isFinite(r.due)?r.due:Infinity,level:r&&Number.isFinite(r.level)?r.level:0};
    });
    rows.sort((a,b)=>a.priority-b.priority||a.due-b.due||a.level-b.level||a.i-b.i);
    let fresh=0; const result=[];
    for(const row of rows){
      if(row.reason==='new'&&fresh>=newLimit)continue;
      if(row.reason==='new')fresh++;
      result.push({glyph:row.glyph,reading:row.reading,script:row.script,group:row.group,reason:row.reason});
      if(result.length>=limit)break;
    }
    return result;
  }
  // 0.2: kana orthography and mora segmentation. Not an IPA or speech recognizer.
  const loanwords = Object.freeze(Object.fromEntries([
    ['イェ','ye'],['ウィ','wi'],['ウェ','we'],['ウォ','wo'],['ヴァ','va'],['ヴィ','vi'],['ヴ','vu'],['ヴェ','ve'],['ヴォ','vo'],['ヴュ','vyu'],
    ['シェ','she'],['ジェ','je'],['チェ','che'],['ティ','ti'],['ディ','di'],['トゥ','tu'],['ドゥ','du'],['テュ','tyu'],['デュ','dyu'],
    ['ファ','fa'],['フィ','fi'],['フェ','fe'],['フォ','fo'],['フュ','fyu'],['ツァ','tsa'],['ツィ','tsi'],['ツェ','tse'],['ツォ','tso'],['クァ','kwa'],['グァ','gwa']
  ]));
  const extendedCatalogue=()=>Object.entries(loanwords).map(([glyph,reading])=>({glyph,reading,script:'katakana',group:'loanword',id:'kf.loanword.'+[...glyph].map(c=>c.codePointAt(0).toString(16)).join('-')}));
  function analyzeKana(input,{particleIndices=[]}={}) {
    if(typeof input!=='string'||input.length>512||!Array.isArray(particleIndices)||particleIndices.some(i=>!Number.isInteger(i)||i<0))throw new TypeError('Expected bounded kana text and explicit mora indices');
    const source=input.normalize('NFKC'), chars=[...source], tokens=[],issues=[];let count=0;
    const particleSet=new Set(particleIndices), used=new Set();
    for(let i=0;i<chars.length;){
      const c=chars[i],pair=c+(chars[i+1]||''), pairCard=chars[i+1]?byGlyph.get(pair):undefined, single=byGlyph.get(c);
      if(/[\s、。！？・,.!?「」『』]/u.test(c)){tokens.push({glyph:c,reading:c,kind:'separator',mora:0,index:null});i++;continue;}
      let glyph=c, reading='',kind='kana';
      if(pairCard||Object.hasOwn(loanwords,pair)){glyph=pair;reading=pairCard?.reading||loanwords[pair];kind=pairCard?'yoon':'loanword';}
      else if(c==='っ'||c==='ッ')kind='sokuon';
      else if(c==='ー')kind='long';
      else if(c==='ん'||c==='ン'){kind='nasal';reading='n';}
      else if(single||Object.hasOwn(loanwords,c)){reading=single?.reading||loanwords[c];if(!single)kind='loanword';}
      else{issues.push({index:i,glyph:c,code:'unsupported-glyph'});tokens.push({glyph:c,reading:null,kind:'unsupported',mora:null,index:null});i++;continue;}
      const index=count++;
      if(particleSet.has(index)){
        used.add(index);const r={は:'wa',へ:'e',を:'o'}[glyph];
        if(r){reading=r;kind='particle';}else issues.push({index,glyph,code:'invalid-particle-index'});
      }
      tokens.push({glyph,reading,kind,mora:1,index});i+=[...glyph].length;
    }
    for(const index of particleSet)if(!used.has(index))issues.push({index,code:'invalid-particle-index'});
    function vowel(r){return typeof r==='string'?r.match(/[aeiou]$/)?.[0]:undefined;}
    for(let i=0;i<tokens.length;i++){
      const t=tokens[i], prev=tokens[i-1],next=tokens[i+1];
      if(t.kind==='long'){
        const v=vowel(prev?.reading);if(v)t.reading=v;else issues.push({index:t.index,glyph:t.glyph,code:'unresolved-long-mark'});
      }else if(t.kind==='sokuon'){
        const r=next?.reading;
        if(!r||!(/^[bcdfghjklmpqrstvwxyz]/.test(r))||next.kind==='nasal')issues.push({index:t.index,glyph:t.glyph,code:'unresolved-sokuon'});
        else t.reading=r.startsWith('ch')?'t':r[0];
      }else if(t.kind==='nasal'&&/^[aeiouy]/.test(next?.reading||''))t.reading="n'";
      if(t.kind==='kana'&&/^[aeiou]$/.test(t.reading)&&prev?.mora===1){const v=vowel(prev.reading);if(v&&(t.reading===v||(v==='o'&&t.reading==='u')||(v==='e'&&t.reading==='i')))t.longVowelCandidate=true;}
    }
    const supported=tokens.every(t=>t.kind!=='unsupported');
    return {text:source,complete:issues.length===0,moraCount:supported?count:null,knownMoraCount:count,tokens,romanized:issues.length===0?tokens.map(t=>t.reading).join(''):null,issues};
  }
  const phonetics=Object.freeze({analyze:analyzeKana,extendedCatalogue});
  // 0.3: host-neutral bounded exercise specifications and transparent scoring.
  const exerciseTypes=new Set(['choice','translation','dictation','recall','particle','order','error','reading','mora']);
  const bounded=(v,max=512)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
  const identifier=v=>bounded(v,120)&&/^[A-Za-z0-9_@.:-]+$/.test(v);
  function defineExercise(spec){
    if(!spec||!identifier(spec.id)||!exerciseTypes.has(spec.type)||!bounded(spec.prompt)||!identifier(spec.concept)||!['recognition','production'].includes(spec.skill)||!['choice','text','order'].includes(spec.format)||!bounded(spec.explanation,1024)||!bounded(spec.hint,512))throw new TypeError('Invalid exercise metadata');
    const e={id:spec.id,type:spec.type,prompt:spec.prompt,concept:spec.concept,skill:spec.skill,format:spec.format,explanation:spec.explanation,hint:spec.hint,stage:spec.stage||'beginner'};
    if(!['beginner','expanded'].includes(e.stage))throw new TypeError('Invalid stage');
    if(spec.audioText!==undefined){if(!bounded(spec.audioText,160))throw new TypeError('Invalid audio text');e.audioText=spec.audioText;}
    if(e.type==='dictation'&&!e.audioText)throw new TypeError('Dictation requires a host audio prompt');
    if(e.type==='order'&&e.format!=='order'||e.type==='mora'&&e.format!=='text')throw new TypeError('Invalid exercise format');
    if(e.format==='choice'||e.format==='order'){
      const entries=e.format==='choice'?spec.options:spec.tokens;
      if(!Array.isArray(entries)||entries.length<2||entries.length>12||entries.some(x=>!x||!identifier(x.id)||!bounded(x.label,160))||new Set(entries.map(x=>x.id)).size!==entries.length)throw new TypeError('Invalid exercise options/tokens');
      const list=Object.freeze(entries.map(x=>Object.freeze({id:x.id,label:x.label}))),ids=new Set(list.map(x=>x.id));
      if(e.format==='choice'){
        if(new Set(list.map(x=>x.label)).size!==list.length||!Array.isArray(spec.answers)||!spec.answers.length||spec.answers.some(a=>!ids.has(a)))throw new TypeError('Invalid choice answers');
        e.options=list;e.answers=Object.freeze([...new Set(spec.answers)]);
      }else{
        if(!Array.isArray(spec.answers)||!spec.answers.length||spec.answers.length>8||spec.answers.some(a=>!Array.isArray(a)||a.length!==list.length||new Set(a).size!==list.length||a.some(id=>!ids.has(id))))throw new TypeError('Invalid token permutations');
        e.tokens=list;e.answers=Object.freeze(spec.answers.map(a=>Object.freeze([...a])));
      }
    }else{
      e.normalizer=spec.normalizer||'exact';
      if(!['exact','ja','es','number'].includes(e.normalizer)||!Array.isArray(spec.answers)||!spec.answers.length||spec.answers.length>16||spec.answers.some(a=>!bounded(a,160)))throw new TypeError('Invalid text answers');
      if(e.type==='mora'&&e.normalizer!=='number')throw new TypeError('Mora answers must be numbers');
      if(spec.answers.some(a=>!normalizeResponse(a,e.normalizer)))throw new TypeError('Empty normalized answer');
      e.answers=Object.freeze([...new Set(spec.answers)]);
    }
    return Object.freeze(e);
  }
  function normalizeResponse(value,mode){
    if(typeof value!=='string'||value.length>512)return null;
    const s=value.normalize('NFKC').trim();
    if(mode==='ja')return s.replace(/[\s、。！？!?.,]/gu,'');
    if(mode==='es')return s.toLocaleLowerCase('es').replace(/\s+/gu,' ').replace(/[.!?¿¡]+$/u,'').replace(/^[¿¡]+/u,'');
    if(mode==='number')return /^(0|[1-9][0-9]{0,2})$/.test(s)?s:null;
    return s;
  }
  function gradeExercise(spec,response,{assisted=false}={}){
    const e=defineExercise(spec);let correct=false,expected;
    if(e.format==='choice'){
      correct=typeof response==='string'&&e.answers.includes(response);expected=e.options.filter(o=>e.answers.includes(o.id)).map(o=>o.label);
    }else if(e.format==='order'){
      const labels=new Map(e.tokens.map(o=>[o.id,o.label]));
      if(Array.isArray(response)&&response.length===e.tokens.length&&new Set(response).size===response.length&&response.every(x=>labels.has(x)))correct=e.answers.some(answer=>answer.every((id,i)=>labels.get(id)===labels.get(response[i])));
      expected=e.answers.map(a=>a.map(x=>labels.get(x)).join(''));
    }else{
      const n=normalizeResponse(response,e.normalizer);correct=n!==null&&n!==''&&e.answers.some(a=>normalizeResponse(a,e.normalizer)===n);expected=e.answers;
    }
    return {id:e.id,correct,assisted:assisted===true,unassisted:correct&&assisted!==true,rate:!correct?'again':assisted===true?'hard':'good',concept:e.concept,skill:e.skill,expected:[...expected],explanation:e.explanation};
  }
  function kanaExercise(glyph,{direction='reading'}={}){
    const card=lookup(glyph);if(!card||!['reading','recall'].includes(direction))throw new TypeError('Unknown kana or direction');
    const code=[...card.glyph].map(c=>c.codePointAt(0).toString(16)).join('-');
    if(direction==='reading')return defineExercise({id:'@kf:kana.read.'+code,type:'recall',concept:'kana.'+card.script,skill:'production',format:'text',prompt:'Escribe en rōmaji: '+card.glyph,answers:[card.reading,...card.aliases],normalizer:'es',explanation:card.glyph+' se transcribe '+card.reading+'.',hint:'Identifica el signo y recuerda su fila.',stage:card.script==='katakana'?'expanded':'beginner'});
    const matches=catalogue(card.script).filter(x=>x.reading===card.reading).map(x=>x.glyph);
    return defineExercise({id:'@kf:kana.write.'+code,type:'recall',concept:'kana.'+card.script,skill:'production',format:'text',prompt:'Escribe '+card.reading+' en '+card.script+'.',answers:matches,normalizer:'ja',explanation:'Respuestas admitidas para esta lectura: '+matches.join(' / ')+'.',hint:'Recuerda el signo de la fila correspondiente.',stage:card.script==='katakana'?'expanded':'beginner'});
  }
  // Original Spanish prompts. No third-party workbook or question bank is imported.
  const choice=(id,type,concept,prompt,labels,correct,explanation,hint,extra={})=>({id:'@kf:'+id,type,concept,skill:'recognition',format:'choice',prompt,options:labels.map((label,i)=>({id:'o'+i,label})),answers:(Array.isArray(correct)?correct:[correct]).map(i=>'o'+i),explanation,hint,...extra});
  const written=(id,type,concept,prompt,answers,normalizer,explanation,hint,extra={})=>({id:'@kf:'+id,type,concept,skill:'production',format:'text',prompt,answers,normalizer,explanation,hint,...extra});
  const mora=(id,word,explanation,hint,extra={})=>written(id,'mora','phonetics.mora','¿Cuántas moras tiene '+word+'?',[String(analyzeKana(word).moraCount)],'number',explanation,hint,extra);
  const order=(id,prompt,labels,answer,explanation,hint)=>({id:'@kf:'+id,type:'order',concept:'grammar.order',skill:'production',format:'order',prompt,tokens:labels.map((label,i)=>({id:'t'+i,label})),answers:[answer.map(i=>'t'+i)],explanation,hint});
  const starter=Object.freeze([
    mora('mora.01','きょう','きょ + う: dos moras.','La combinación con ょ pequeña cuenta como una sola unidad.'),
    mora('mora.02','がっこう','が + っ + こ + う: cuatro moras.','La っ pequeña ocupa su propia mora.'),
    mora('mora.03','しんぶん','し + ん + ぶ + ん: cuatro moras.','Cada ん ocupa una mora.'),
    mora('mora.04','おばあさん','お + ば + あ + さ + ん: cinco moras.','Cuenta también la vocal independiente.'),
    choice('sound.01','choice','phonetics.long','¿Qué grafía contiene una vocal adicional?',['おじさん','おじいさん'],1,'おじいさん añade い y distingue abuelo de tío.','Compara la longitud de las dos formas.'),
    choice('sound.02','choice','phonetics.sokuon','¿Qué palabra tiene una consonante doble?',['おと','おっと'],1,'おっと contiene っ.','Busca el signo pequeño っ.'),
    choice('sound.03','choice','phonetics.yoon','¿Cuál representa gyo?',['じょ','ぎょ','ぎよ'],1,'ぎょ combina ぎ con ょ pequeña.','El comienzo es gi, no ji.'),
    choice('sound.04','choice','phonetics.dakuten','¿Cuál corresponde a ba?',['は','ば','ぱ'],1,'ば es は con dakuten.','Las dos marcas vocean la fila ha.'),
    written('dictation.01','dictation','phonetics.long','Escucha y escribe en hiragana.',['おばあさん'],'ja','La vocal se escribe あ: おばあさん.','En el audio se oye おばあさん.',{audioText:'おばあさん'}),
    written('dictation.02','dictation','phonetics.sokuon','Escucha y escribe en hiragana.',['がっこう'],'ja','La palabra escuela se escribe がっこう.','En el audio se oye がっこう.',{audioText:'がっこう'}),
    written('translation.01','translation','grammar.identity','Traduce al japonés: Soy estudiante. (omitir sujeto es válido)',['わたしはがくせいです','がくせいです'],'ja','わたしは introduce el tema; がくせいです expresa la identidad.','Utiliza がくせい y です.'),
    written('translation.02','translation','grammar.possession','Traduce al español: わたしのとけい',['mi reloj','mi reloj de pulsera'],'es','の enlaza al poseedor con el sustantivo.','わたし significa yo; とけい es reloj.'),
    written('recall.01','recall','grammar.question','Escribe en japonés: ¿Dónde está mi teléfono?',['わたしのでんわはどこですか'],'ja','どこ pregunta por el lugar; か marca la pregunta cortés.','Usa でんわ, の, は y どこですか.'),
    choice('particle.01','particle','grammar.particle.no','Completa: わたし __ いぬ',['に','の','を'],1,'の señala posesión.','Se trata de mi perro.'),
    choice('particle.02','particle','grammar.particle.wa','Completa: わたし __ スペインじんです',['は','を','で'],0,'は marca el tema y aquí se pronuncia wa.','Introduces el tema de la oración.',{stage:'expanded'}),
    choice('particle.03','particle','grammar.particle.mo','Afirmas que tú también eres estudiante: わたし __ がくせいです',['の','を','も'],2,'も es también.','La afirmación se añade a otra previa.'),
    choice('error.01','error','grammar.negation','Elige la forma correcta para «No soy médico».',['いしゃじゃないです','いしゃですじゃない','いしゃないです'],0,'Con un sustantivo, じゃないです expresa negación cortés.','La negación sustituye a です.'),
    choice('reading.01','reading','grammar.demonstratives','あれはびょういんです。¿Qué afirma la frase?',['Esto es un hospital.','Aquello es un hospital.','¿Dónde está el hospital?'],1,'あれ señala algo distante de ambas personas.','Distingue これ, それ y あれ.'),
    choice('reading.02','reading','grammar.question','わたしのほんはここです。¿Dónde está el libro?',['Aquí.','Allí.','En el hospital.'],0,'ここ señala un lugar cercano a quien habla.','Identifica ここ.'),
    order('order.01','Ordena: Este es mi libro.',['ほん','これ','です','の','は','わたし'],[1,4,5,3,0,2],'これはわたしのほんです。','Tema + は + poseedor + の + sustantivo + です.'),
    order('order.02','Ordena: ¿Dónde está el hospital?',['どこ','びょういん','か','です','は'],[1,4,0,3,2],'びょういんはどこですか。','Lugar como tema; どこですか al final.'),
    mora('mora.05','コーヒー','コ + ー + ヒ + ー: cuatro moras.','Cada ー alarga y ocupa una mora.',{stage:'expanded'}),
    mora('mora.06','ファイル','ファ + イ + ル: tres moras.','ファ es una combinación de una mora.',{stage:'expanded'}),
    choice('loanword.01','choice','phonetics.loanword','¿Qué combinación representa fi?',['フイ','フィ','フュ'],1,'フィ usa una イ pequeña.','Busca イ pequeña.',{stage:'expanded'})
  ].map(defineExercise));
  function starterExercises(stage='beginner'){
    if(!['beginner','expanded','both'].includes(stage))throw new RangeError('Unknown exercise stage');
    return starter.filter(e=>stage!=='beginner'||e.stage==='beginner');
  }
  const exercises=Object.freeze({define:defineExercise,grade:gradeExercise,kana:kanaExercise,starter:starterExercises});
  // 0.4: deterministic learning policy. Version 2/3 compatibility intentionally preserves historical review due dates.
  const DAY_MS=86400000;
  const recognitionMethods=new Set(['quiz','audio','visual','pairs','soundpic','contrast','flash','order','kf-recognition']);
  function scheduleCompatible(previous,correct,time,rate,method,version=3){
    const old=previous?.level||0, waiting=previous&&previous.due>time;
    const delayed=!!previous&&time>=previous.due&&time-(previous.promoted||0)>=DAY_MS*.75;
    const common={misses:(previous?.misses||0)+Number(!correct),attempts:(previous?.attempts||0)+1,last:time,method,help:(previous?.help||0)+Number(correct&&rate==='hard'),needsWork:!correct||rate==='hard'};
    if(!correct)return {...common,level:0,due:time+60000,promoted:time,span:0};
    if(rate==='hard')return {...common,level:Math.max(1,Math.min(2,old-1)),due:time+600000,promoted:time,span:0};
    if(waiting&&(old>0||version>=3))return {...previous,...common,needsWork:!!previous.needsWork};
    const level=old===0?1:delayed?Math.min(8,old+1):old;
    const growth=rate==='easy'?2.8:recognitionMethods.has(method)?1.95:2.35;
    const base=previous?.span||0,span=base?Math.min(180,Math.max(1,Math.round(base*growth))):rate==='easy'?2:1;
    return {...common,level,due:time+span*DAY_MS,promoted:time,span};
  }
  function review(previous,{correct,assisted=false,time,rate,method='kf-production',version=3}={}){
    if(typeof correct!=='boolean'||typeof assisted!=='boolean'||!Number.isFinite(time)||!['kf-recognition','kf-production','quiz','audio','visual','pairs','soundpic','contrast','flash','order','type','dictation','cards','write','reverse','coach','n5grammar','n5reading','n5listening','n5vocab','n5kanji'].includes(method)||![2,3].includes(version))throw new TypeError('Invalid review observation');
    const effective=!correct?'again':assisted?'hard':rate??'good';
    if(!['again','hard','good','easy'].includes(effective)||correct&&effective==='again')throw new TypeError('Invalid review rating');
    return scheduleCompatible(previous,correct,time,effective,method,version);
  }
  function exerciseRows(specs){
    if(!Array.isArray(specs)||specs.length>2000)throw new TypeError('Expected bounded exercise catalogue');
    const rows=specs.map(defineExercise);if(new Set(rows.map(e=>e.id)).size!==rows.length)throw new TypeError('Duplicate exercise ID');return rows;
  }
  function observed(specs,history,now){
    if(!Array.isArray(history)||!Number.isFinite(now))throw new TypeError('Invalid observation history');
    const known=new Map(specs.map(e=>[e.id,e])),seen=new Set();
    return history.map((e,i)=>({e,i})).filter(({e})=>e&&e.kind==='answer'&&identifier(e.id)&&known.has(e.x)&&typeof e.ok==='boolean'&&Number.isFinite(e.time)&&e.time<=now)
      .sort((a,b)=>a.e.time-b.e.time||a.i-b.i).filter(({e})=>{if(seen.has(e.id))return false;seen.add(e.id);return true;}).map(({e})=>({id:e.id,key:e.x,time:e.time,correct:e.ok,assisted:e.ok&&(e.rate==='hard'||e.assisted===true),spec:known.get(e.x)}));
  }
  function summarize(specs,history,{now=Date.now()}={}){
    const rows=exerciseRows(specs),obs=observed(rows,history,now);
    const metrics=()=>({attempts:0,correct:0,assisted:0,wrong:0,unassisted:0,accuracy:null});
    const retention=()=>Object.fromEntries([24,168,720].map(h=>[h,{eligible:0,unassisted:0,accuracy:null}]));
    const total={...metrics(),distinct:0,recognition:metrics(),production:metrics(),retention:retention()},concepts={},last=new Map();
    for(const s of rows)if(!Object.hasOwn(concepts,s.concept))Object.defineProperty(concepts,s.concept,{value:{...metrics(),available:0,distinct:0,recognition:metrics(),production:metrics(),retention:retention(),recentErrors:[]},enumerable:true});
    for(const s of rows)concepts[s.concept].available++;
    function add(m,o){m.attempts++;m.correct+=Number(o.correct);m.wrong+=Number(!o.correct);m.assisted+=Number(o.assisted);m.unassisted+=Number(o.correct&&!o.assisted);m.accuracy=m.unassisted/m.attempts;}
    for(const o of obs){
      const c=concepts[o.spec.concept], skill=o.spec.skill, prev=last.get(o.key);
      if(!prev){total.distinct++;c.distinct++;}
      for(const m of [total,total[skill],c,c[skill]])add(m,o);
      if(!o.correct||o.assisted)c.recentErrors=[...c.recentErrors,{id:o.key,time:o.time,outcome:o.correct?'assisted':'incorrect'}].slice(-5);
      if(prev)for(const h of [24,168,720])if(o.time-prev.time>=h*3600000){for(const m of [total.retention[h],c.retention[h]]){m.eligible++;m.unassisted+=Number(o.correct&&!o.assisted);m.accuracy=m.unassisted/m.eligible;}}
      last.set(o.key,o);
    }
    return {total,concepts};
  }
  function planExercises(specs,{reviews={},history=[],now=Date.now(),limit=10,newLimit=5,includeEarly=false}={}){
    if(!Number.isFinite(now)||!Number.isInteger(limit)||limit<1||limit>100||!Number.isInteger(newLimit)||newLimit<0||newLimit>100||typeof includeEarly!=='boolean'||!reviews||typeof reviews!=='object')throw new RangeError('Invalid exercise practice bounds');
    const rows=exerciseRows(specs),stats=summarize(rows,history,{now});
    const get=id=>reviews instanceof Map?reviews.get(id):Object.hasOwn(reviews,id)?reviews[id]:undefined;
    const q=rows.map((e,i)=>{
      const r=get(e.id),due=r&&Number.isFinite(r.due)&&r.due<=now,weak=r&&(r.level===0||r.needsWork===true);
      const reason=due?'due':weak?'reinforce':!r?'new':'review';
      const c=stats.concepts[e.concept],risk=c.attempts?1-c.accuracy:0;
      return {id:e.id,concept:e.concept,skill:e.skill,reason,i,priority:{due:0,reinforce:1,new:2,review:3}[reason],due:r&&Number.isFinite(r.due)?r.due:Infinity,risk};
    }).filter(e=>includeEarly||e.reason!=='review');
    q.sort((a,b)=>a.priority-b.priority||(a.priority===0?a.due-b.due:0)||b.risk-a.risk||a.due-b.due||a.i-b.i);
    let fresh=0;const out=[];
    for(const e of q){if(e.reason==='new'&&fresh>=newLimit)continue;if(e.reason==='new')fresh++;out.push({id:e.id,concept:e.concept,skill:e.skill,reason:e.reason});if(out.length===limit)break;}
    return out;
  }
  function replay(specs,history,{now=Date.now()}={}){
    const rows=exerciseRows(specs),result=new Map();
    for(const e of observed(rows,history,now))result.set(e.key,review(result.get(e.key),{correct:e.correct,assisted:e.assisted,time:e.time,method:'kf-'+e.spec.skill}));
    return result;
  }
  const learning=Object.freeze({scheduleCompatible,review,summarize,plan:planExercises,replay});
  return Object.freeze({version,catalogue,cards,lookup,checkAnswer,plan,phonetics,exercises,learning});
})();
if(typeof module==='object'&&module.exports)module.exports=KanaForge;
