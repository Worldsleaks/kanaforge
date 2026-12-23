/* KanaForge 0.29.0 — dependency-free kana catalogue, checking and practice planning. */
const KanaForge = (() => {
  'use strict';
  const version = '0.51.0';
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
  const exerciseTypes=new Set(['choice','translation','dictation','recall','particle','order','error','reading','mora','conjugation','listening','vocabulary']);
  const bounded=(v,max=512)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
  const identifier=v=>bounded(v,120)&&/^[A-Za-z0-9_@.:-]+$/.test(v);
  function defineExercise(spec){
    if(!spec||!identifier(spec.id)||!exerciseTypes.has(spec.type)||!bounded(spec.prompt)||!identifier(spec.concept)||!['recognition','production'].includes(spec.skill)||!['choice','text','order'].includes(spec.format)||!bounded(spec.explanation,1024)||!bounded(spec.hint,512))throw new TypeError('Invalid exercise metadata');
    const e={id:spec.id,type:spec.type,prompt:spec.prompt,concept:spec.concept,skill:spec.skill,format:spec.format,explanation:spec.explanation,hint:spec.hint,stage:spec.stage||'beginner'};
    if(spec.domain!==undefined){if(!['vocabulary','grammar','conjugation','reading','listening'].includes(spec.domain))throw new TypeError('Invalid domain');e.domain=spec.domain;}
    if(spec.difficulty!==undefined){if(!Number.isInteger(spec.difficulty)||spec.difficulty<1||spec.difficulty>3)throw new RangeError('Invalid difficulty');e.difficulty=spec.difficulty;}
    if(spec.form!==undefined){if(!identifier(spec.form))throw new TypeError('Invalid form');e.form=spec.form;}
    if(spec.lesson!==undefined){if(!Number.isInteger(spec.lesson)||spec.lesson<1||spec.lesson>12)throw new RangeError('Invalid lesson');e.lesson=spec.lesson;}
    if(!['beginner','expanded'].includes(e.stage))throw new TypeError('Invalid stage');
    if(spec.audioText!==undefined){if(!bounded(spec.audioText,160))throw new TypeError('Invalid audio text');e.audioText=spec.audioText;}
    if(['dictation','listening'].includes(e.type)&&!e.audioText)throw new TypeError('Dictation requires a host audio prompt');
    if(e.type==='order'&&e.format!=='order'||e.type==='mora'&&e.format!=='text'||e.type==='listening'&&e.format!=='choice'||e.type==='conjugation'&&e.format!=='text')throw new TypeError('Invalid exercise format');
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
  // Separate, opt-in feedback: scoring is exactly the existing versioned grade.
  // Classify only explicit accepted answers, not guesses about a learner's intent.
  function exerciseFeedback(spec,response,options={}){
    const e=defineExercise(spec),result=gradeExercise(e,response,options);
    let match=result.correct?'correct':'incorrect',normalized=false;
    if(e.format==='text'){
      const n=normalizeResponse(response,e.normalizer);
      if(result.correct){
        const index=e.answers.findIndex(a=>normalizeResponse(a,e.normalizer)===n);
        normalized=response!==e.answers[index];
        match=index===0?'canonical':'alternative';
      }else if(n==='')match='empty';
    }
    const message=match==='empty'?'Escribe una respuesta antes de comprobarla.':match==='incorrect'?'Aún no es la respuesta solicitada. Revisa la explicación y la forma esperada.':result.assisted?'Correcto con ayuda. Vuelve a intentarlo sin pistas más adelante.':match==='alternative'?'Correcto: es una alternativa aceptada para esta consigna.':'Correcto.';
    return {...result,match,normalized,message};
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
  const exercises=Object.freeze({define:defineExercise,grade:gradeExercise,feedback:exerciseFeedback,kana:kanaExercise,starter:starterExercises});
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
    if(!Array.isArray(specs)||specs.length>12000)throw new TypeError('Expected bounded exercise catalogue');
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
  // 0.5: original Spanish-language Genki I companion practice.
  // Stable lesson/concept/variant keys; explicit answers preserve the distinction
  // between recognizing a construction and producing the requested form.
  const lessonTitles=Object.freeze(['Presentarse','Compras y demostrativos','Rutinas y acciones','Ubicación y pasado','Describir y elegir','Peticiones y permisos','Acciones y estados','Formas cortas','Relatos y descripciones','Comparaciones y planes','Deseos y experiencias','Explicaciones y consejos']);
  // Each concept: slug, label, explanation and two recognition + two production prompts.
  // Recognition tuples contain [prompt, correct, distractor, distractor].
  // Production tuples contain [prompt, accepted answers, hint].
  const curriculumData=[
    [
      ['identity','Identidad y tema','は marca el tema; con nombres, です expresa identidad de manera cortés.',
       ['Completa: わたし __ いしゃです。','は','を','に'],['¿Cuál significa «Mika es profesora»?','みかさんはせんせいです','みかさんをせんせいです','みかさんはせんせいます'],
       ['Escribe solo la partícula de tema: わたし __ かいしゃいんです。',['は'],'Marca de tema (se pronuncia wa).'],['Completa con la cópula cortés: あおいさんはがくせい __。',['です'],'Usa la forma afirmativa presente.']],
      ['questions','Preguntas corteses','か cierra una pregunta cortés; だれ pregunta quién y なん pregunta qué.',
       ['¿Qué pregunta por la profesión de alguien?','おしごとはなんですか','おしごとはだれですか','おしごとはどこですか'],['¿Qué añade una pregunta a がくせいです?','か','を','の'],
       ['Completa: あのひとは __ ですか。 (¿Quién?)',['だれ'],'Interrogativo para una persona.'],['Escribe «¿Eres estudiante?» sin pronombre.',['がくせいですか'],'Sustantivo + cópula + partícula interrogativa.']],
      ['possession','Relación con の','A の B modifica B mediante A: posesión, afiliación o relación.',
       ['Completa: りなさん __ かさ (el paraguas de Rina)','の','に','が'],['¿Qué significa だいがくのとしょかん?','La biblioteca de la universidad','Una universidad de la biblioteca','Un libro universitario'],
       ['Escribe «mi bolsa» en hiragana.',['わたしのかばん'],'Poseedor + の + objeto.'],['Completa: にほんご __ せんせい (profesor de japonés)',['の'],'Une dos sustantivos.']]
    ],
    [
      ['demonstratives','Demostrativos','これ apunta cerca del hablante; それ cerca del interlocutor; あれ lejos de ambos; この/その/あの acompañan un nombre.',
       ['El libro está junto a quien escucha. ¿Cómo dices «ese libro»?','そのほん','このほん','あのほん'],['¿Qué pregunta «¿cuál?» sin un sustantivo después?','どれ','どの','どこ'],
       ['Escribe «este paraguas» (cerca de ti).',['このかさ'],'この + nombre.'],['Completa: __ はなんですか。 (aquello, lejos de ambos)',['あれ'],'Pronombre de distancia a ambos.']],
      ['negation','Negación nominal y も','じゃないです y ではありません niegan un nombre; も añade otro caso.',
       ['¿Cuál significa «No soy profesor»?','せんせいじゃないです','せんせいません','せんせいくないです'],['¿Qué partícula significa «también» en ゆきさん __ がくせいです?','も','を','で'],
       ['Completa usando じゃないです: わたしはいしゃ __。',['じゃないです'],'Negación cortés coloquial de nombre.'],['Completa: けんさんもがくせいです。わたし __ がくせいです。',['も'],'Añade un caso equivalente.']],
      ['location','Ubicación y compras','ここ/そこ/あそこ indican lugares; どこ pregunta dónde; いくら pregunta el precio.',
       ['¿Qué pregunta por el precio?','いくらですか','いつですか','だれですか'],['La caja está lejos de ambos. ¿Qué palabra la sitúa?','あそこ','ここ','そこ'],
       ['Completa: おてあらいは __ ですか。 (¿Dónde?)',['どこ'],'Pregunta por lugar.'],['Escribe «¿Cuánto cuesta?» en japonés usando です.',['いくらですか'],'Usa el interrogativo de precio.']]
    ],
    [
      ['polite-verbs','Presente verbal cortés','ます es afirmativo y ません negativo; ambas formas pueden expresar presente habitual o futuro.',
       ['¿Cuál niega «bebo» cortésmente?','のみません','のみます','のまないですか'],['¿Cuál significa «leo cada noche»?','まいばんよみます','まいばんよみません','まいばんよみました'],
       ['Transforma たべます a negativo cortés.',['たべません'],'Conserva la raíz y cambia ます.'],['Transforma みません a afirmativo cortés.',['みます'],'Usa ます.']],
      ['object-place','Objeto y lugar de acción','を marca objeto directo; で marca el lugar donde sucede una acción.',
       ['Completa: こうえん __ はしります。 (lugar de la acción)','で','に','が'],['Completa: みず __ のみます。 (objeto directo)','を','に','が'],
       ['Completa: としょかん __ べんきょうします。 (lugar de la acción)',['で'],'Lugar de una actividad.'],['Completa: おんがく __ ききます。 (objeto directo)',['を'],'Partícula del objeto.']],
      ['time-destination','Hora y destino','に señala un punto temporal concreto; に o へ pueden marcar el destino de いく.',
       ['Completa: しちじ __ おきます。','に','を','で'],['Completa: あしたきょうと __ いきます。','へ','を','が'],
       ['Completa: はちじ __ ねます。 (hora concreta)',['に'],'Partícula temporal.'],['Completa: がっこう __ いきます。 (destino marcado con に o へ)',['に','へ'],'Ambas son posibles para destino.']]
    ],
    [
      ['existence','Existencia y ubicación','あります se usa con objetos y lugares; います con personas y animales; に localiza la existencia.',
       ['Completa: つくえのうえにかぎが __。','あります','います','します'],['Completa: いえにねこが __。','います','あります','いきます'],
       ['Completa: こうえん __ きがあります。 (ubicación de existencia)',['に'],'Lugar donde existe algo.'],['Escribe la forma cortés afirmativa de existir para una persona.',['います'],'Usa いる en ます.']],
      ['past-polite','Pasado verbal y nominal','ました/ませんでした expresan pasado verbal; でした es pasado cortés de nombre.',
       ['¿Cuál significa «ayer escribí»?','きのうかきました','きのうかきます','きのうかきません'],['¿Cuál significa «antes era estudiante»?','まえはがくせいでした','まえはがくせいです','まえはがくせいません'],
       ['Transforma かいます a pasado afirmativo cortés.',['かいました'],'Sustituye ます por ました.'],['Transforma いきません a pasado negativo cortés.',['いきませんでした'],'Añade でした a ません.']],
      ['relative-place','Posiciones relativas','A の うえ/した/まえ/うしろ/となり sitúa otra cosa respecto a A.',
       ['¿Dónde está el reloj en とけいははこのなかです?','Dentro de la caja','Debajo de la caja','Detrás de la caja'],['¿Qué significa いすのした?','Debajo de la silla','Encima de la silla','Delante de la silla'],
       ['Escribe «delante de la escuela».',['がっこうのまえ'],'Lugar + の + posición.'],['Completa: ほんはつくえの __ です。 (encima)',['うえ'],'Posición vertical superior.']]
    ],
    [
      ['i-adjectives','Adjetivos en い','Sustituye la い final por くない en negativo y por かった en pasado; いい usa よくない/よかった.',
       ['¿Cuál niega さむい?','さむくない','さむいじゃない','さむない'],['¿Cuál es el pasado afirmativo de いい?','よかった','いかった','いいでした'],
       ['Transforma おおきい a negativo corto.',['おおきくない'],'い cambia a くない.'],['Transforma あたらしい a pasado corto afirmativo.',['あたらしかった'],'い cambia a かった.']],
      ['na-adjectives','Adjetivos de tipo な','Delante de un sustantivo, los adjetivos de tipo な requieren な; con です no se usa な.',
       ['Completa: しずか __ へや','な','い','の'],['¿Cuál es correcto para «la ciudad es bonita/limpia»?','まちはきれいです','まちはきれいなです','まちはきれいいです'],
       ['Completa: べんり __ みせ (tienda práctica)',['な'],'Adjetivo de tipo な delante de nombre.'],['Escribe «la habitación era tranquila» usando でした y sin espacios.',['へやはしずかでした'],'Tema + adjetivo + pasado de la cópula.']],
      ['likes','Gustos y preferencias','すき y きらい funcionan como adjetivos de tipo な; が marca lo que gusta dentro de esta construcción.',
       ['Completa: わたしはさかな __ すきです。','が','を','へ'],['¿Qué significa りょうりがきらいです?','No me gusta cocinar/la cocina','Me gusta cocinar','La comida es cara'],
       ['Completa: ほん __ すきです。 (marca lo que gusta)',['が'],'Partícula de la construcción de gusto.'],['Escribe «me gusta el té» sin sujeto explícito.',['おちゃがすきです'],'Nombre + が + すきです.']]
    ],
    [
      ['te-form','Forma て','La formación depende del grupo: く→いて (excepto いく→いって), む/ぶ/ぬ→んで, る ichidan→て; する→して.',
       ['¿Forma て de かく?','かいて','かって','かくて'],['¿Forma て de のむ?','のんで','のみて','のって'],
       ['Transforma たべる a forma て.',['たべて'],'Verbo ichidan: quita る y añade て.'],['Transforma いく a forma て.',['いって'],'Es una excepción.']],
      ['permission','Permiso y prohibición','てください pide; てもいいですか solicita permiso; てはいけません prohíbe.',
       ['¿Cómo preguntas si puedes sentarte?','すわってもいいですか','すわってはいけません','すわってください'],['¿Qué frase prohíbe fumar?','たばこをすってはいけません','たばこをすってもいいです','たばこをすいます'],
       ['Completa: まって __。 (Por favor, espera)',['ください'],'Petición con forma て.'],['Completa: ここでみずをのんで __。 (¿Puedo?)',['もいいですか'],'Permiso interrogativo.']],
      ['sequence-reason','Secuencia y motivo','La forma て une acciones; から tras una oración explica su motivo.',
       ['¿Qué expresa primero てをあらって、たべます?','Lavarse las manos','Comer','Dormir'],['Completa: あついです __、みずをのみます。','から','まで','へ'],
       ['Transforma みる a la forma que enlaza acciones con て.',['みて'],'Verbo ichidan.'],['Completa: いそがしいです __、いきません。 (porque)',['から'],'Marca la razón.']]
    ],
    [
      ['progressive','Acción en curso y estado','ている/ています indica una acción en curso o un estado resultante según el verbo.',
       ['¿Qué describe una acción en curso?','いまほんをよんでいます','あしたほんをよみます','きのうほんをよみました'],['¿Qué significa すんでいます en わたしはとうきょうにすんでいます?','Vivo en Tokio','Voy a Tokio','Volví de Tokio'],
       ['Completa: いまてがみをかいて __。 (acción en curso cortés)',['います'],'Añade います a la forma て.'],['Escribe la forma ています de たべる.',['たべています'],'Forma て + います.']],
      ['adjective-link','Enlazar cualidades','Los adjetivos en い se unen con くて; los de tipo な con で.',
       ['Completa: このへやはひろ __、あかるいです。','くて','いで','な'],['Completa: ここはしずか __、きれいです。','で','くて','な'],
       ['Transforma やすい en forma de enlace de adjetivos.',['やすくて'],'い pasa a くて.'],['Transforma げんき en forma de enlace de adjetivos.',['げんきで'],'Añade で al adjetivo de tipo な.']],
      ['purpose','Destino con propósito','La raíz de ます + に + いく/くる expresa el propósito del movimiento.',
       ['¿Qué significa えをみにいきます?','Voy a ver cuadros','Veo cuadros ahora','Vengo de ver cuadros'],['Completa: ほんをかい __ いきます。','に','を','が'],
       ['Completa: ごはんをたべ __ いきます。 (ir a comer)',['に'],'Raíz verbal + に + movimiento.'],['Completa: しゃしんを __ にいきます。 (ir a sacar fotos, とる)',['とり'],'Raíz antes de ます.']]
    ],
    [
      ['dictionary','Forma de diccionario','La forma de diccionario termina en u; los verbos ichidan suelen perder る para construir ます, los godan cambian la mora final.',
       ['¿Forma de diccionario de よみます?','よむ','よみる','よめる'],['¿Forma de diccionario de きます (venir)?','くる','きる','きます'],
       ['Transforma はなします a forma de diccionario.',['はなす'],'La raíz はなし corresponde a はなす.'],['Transforma たべます a forma de diccionario.',['たべる'],'Añade る a la raíz.']],
      ['short-negative','Negativo corto','Godan: la mora final pasa a la fila a + ない (う→わない); ichidan: る→ない; する→しない.',
       ['¿Negativo corto de かう?','かわない','かあない','かうない'],['¿Negativo corto de する?','しない','すない','するない'],
       ['Transforma かく a negativo corto.',['かかない'],'く cambia a か + ない.'],['Transforma おきる (levantarse) a negativo corto.',['おきない'],'Verbo ichidan.']],
      ['quotations','Opiniones y peticiones negativas','Forma corta + とおもいます expresa una opinión; ないでください pide no hacer algo.',
       ['¿Cuál significa «Creo que lloverá»?','あめがふるとおもいます','あめがふるにおもいます','あめがふってください'],['¿Cuál pide no tocar?','さわらないでください','さわってください','さわってもいいです'],
       ['Completa: あしたさむい __ おもいます。 (creo que)',['と'],'Marca el contenido de la opinión.'],['Completa: はしらないで __。 (Por favor, no corras)',['ください'],'Petición negativa.']]
    ],
    [
      ['short-past','Pasado corto','La forma た sigue los cambios de て: て→た y で→だ; el negativo ない pasa a なかった.',
       ['¿Pasado corto de よむ?','よんだ','よみた','よんで'],['¿Pasado negativo corto de いく?','いかなかった','いきなかった','いってないでした'],
       ['Transforma はなす a pasado corto afirmativo.',['はなした'],'す cambia a した.'],['Transforma たべない a pasado corto negativo.',['たべなかった'],'ない pasa a なかった.']],
      ['modification','Modificar un sustantivo con un verbo','Una oración en forma corta puede modificar un sustantivo; no se añade una partícula de relativo.',
       ['¿Cuál significa «la carta que escribí ayer»?','きのうかいたてがみ','きのうかいてがみ','きのうかきましたのてがみ'],['¿Qué modifica a ひと en ほんをよむひと?','La acción de leer libros','El libro como poseedor','El pasado de la persona'],
       ['Completa: わたしが __ ほん (el libro que compré; pasado corto de かう)',['かった'],'Verbo inmediatamente antes del nombre.'],['Escribe «persona que estudia japonés» usando にほんごをべんきょうする.',['にほんごをべんきょうするひと'],'Oración corta + ひと.']],
      ['not-yet','Acciones aún no realizadas','まだ + ていません indica que algo todavía no se ha hecho.',
       ['¿Qué significa まだひるごはんをたべていません?','Todavía no he comido','Ya he comido','No comeré nunca'],['¿Cuál indica que ya has llegado?','もうつきました','まだついていません','まだつきませんでした'],
       ['Completa: まだほんをよんで __。 (todavía no)',['いません'],'Negativo de います.'],['Completa: __ しゅくだいをしていません。 (todavía no)',['まだ'],'Adverbio que señala pendiente.']]
    ],
    [
      ['comparison','Comparar dos elementos','A より B のほうが + adjetivo: B tiene más de esa cualidad que A.',
       ['Completa: でんしゃよりくるまのほうが __ です。 (más barato)','やすい','やすく','やすな'],['¿Qué es más grande en ねこよりいぬのほうがおおきいです?','El perro','El gato','Ambos por igual'],
       ['Completa: みずよりおちゃの __ がすきです。',['ほう'],'Construcción comparativa.'],['Completa: ふゆ __ なつのほうがあついです。',['より'],'Marca el término de comparación.']],
      ['superlative-change','Superlativo y cambio','いちばん expresa el máximo en un grupo; い cambia a くなる y nombres/adjetivos な usan になる.',
       ['¿Cuál significa «se volvió frío»?','さむくなりました','さむになりました','さむいになりました'],['¿Qué palabra expresa «el más» de un grupo?','いちばん','もう','まだ'],
       ['Transforma あたたかい usando なる en forma de diccionario.',['あたたかくなる'],'い pasa a く.'],['Completa: げんき __ なりました。',['に'],'Adjetivo de tipo な + に.']],
      ['intention','Intenciones y planes','Verbo de diccionario + つもりです expresa una intención; la forma corta negativa indica lo que se pretende no hacer.',
       ['¿Qué significa あしたうみにいくつもりです?','Tengo intención de ir al mar mañana','Fui al mar ayer','Me gustaría haber ido al mar'],['¿Cuál expresa que no se tiene intención de comprarlo?','かわないつもりです','かいました','かってください'],
       ['Completa: なつやすみにりょこうする __ です。 (intención)',['つもり'],'Sustantivo que expresa intención.'],['Completa: あした __ つもりです。 (intención de leer; よむ)',['よむ'],'Forma de diccionario.']]
    ],
    [
      ['desire','Deseos con たい','Raíz de ます + たい expresa el deseo de realizar una acción; se comporta como un adjetivo en い.',
       ['¿Cuál significa «quiero beber agua»?','みずをのみたいです','みずをのみます','みずをのみました'],['¿Qué expresa いきたくないです?','No quiero ir','No fui','No puedo ir'],
       ['Transforma みます a forma de deseo corta.',['みたい'],'Raíz de ます + たい.'],['Transforma たべたい a negativo corto.',['たべたくない'],'たい se flexiona como adjetivo en い.']],
      ['examples','Listar actividades con たり','Forma た + り enumera acciones representativas; la construcción suele terminar en する.',
       ['¿Cuál enumera actividades de ejemplo?','よんだりかいたりします','よんでいます','よむとおもいます'],['¿Cuál es la forma たり de いく?','いったり','いきたり','いくたり'],
       ['Transforma のむ a forma たり.',['のんだり'],'Pasado corto のんだ + り.'],['Completa: さんぽしたり、ほんをよんだり __。 (forma cortés presente)',['します'],'Cierra la enumeración con する.']],
      ['experience','Experiencias pasadas','Forma た + ことがある expresa haber vivido una experiencia en alguna ocasión.',
       ['¿Cuál indica haber visitado Kioto alguna vez?','きょうとにいったことがあります','きょうとにいくつもりです','きょうとにいっています'],['¿Qué significa すしをたべたことがありません?','Nunca he comido sushi','Como sushi a menudo','No quiero comer sushi'],
       ['Completa: ゆきにさわったことが __。 (afirmativo cortés)',['あります'],'Experiencia pasada.'],['Completa: ふじさんを __ ことがあります。 (haber visto; みる)',['みた'],'Pasado corto.']]
    ],
    [
      ['explanation','Explicar con んです','Forma corta + んです aporta contexto o explicación; con nombre/adjetivo な en presente afirmativo se usa なんです.',
       ['¿Cuál pide una explicación natural de una situación?','どうしたんですか','どうしたをですか','どうしたなですか'],['Completa: きょうはやすみ __。','なんです','んですな','ですん'],
       ['Completa: ねつがある __。 (explicación cortés)',['んです'],'Forma corta verbal + explicación.'],['Completa: あしたはしけん __。 (explicación cortés nominal)',['なんです'],'Nombre + な + んです.']],
      ['advice','Consejos y exceso','たほうがいい recomienda hacer; ないほうがいい recomienda evitar; raíz verbal + すぎる expresa exceso.',
       ['¿Cuál aconseja descansar?','やすんだほうがいいです','やすんだことがあります','やすんでもいいですか'],['¿Qué significa たべすぎました?','Comí demasiado','Comí poco','Quiero comer'],
       ['Completa: むりをしない __。 (mejor no esforzarse demasiado)',['ほうがいいです'],'Consejo con forma negativa.'],['Transforma のみます a forma corta que significa «beber demasiado».',['のみすぎる'],'Raíz + すぎる.']],
      ['obligation','Obligaciones','Forma negativa sin い + ければいけません expresa obligación; なくてもいいです indica que no es necesario.',
       ['¿Cuál significa «tengo que estudiar»?','べんきょうしなければいけません','べんきょうしなくてもいいです','べんきょうしたことがあります'],['¿Qué significa いかなくてもいいです?','No es necesario ir','Hay que ir','No se puede ir'],
       ['Completa: くすりをのまなければ __。 (obligación cortés)',['いけません'],'Final de la construcción de obligación.'],['Completa: あしたはやくおきなくても __。 (no es necesario)',['いいです'],'Concesión que expresa ausencia de obligación.']]
    ]
  ];
  const curriculumRows=[],curriculumIndex=[];
  for(const [li,concepts] of curriculumData.entries()){
    const lesson=li+1;
    for(const [slug,label,explanation,r1,r2,p1,p2] of concepts){
      const concept='g1.l'+String(lesson).padStart(2,'0')+'.'+slug;
      curriculumIndex.push(Object.freeze({id:concept,lesson,label,explanation}));
      for(const [i,row] of [r1,r2,p1,p2].entries()){
        const id='@kf:'+concept+'.'+(i+1),skill=i<2?'recognition':'production';
        const base={id,concept,lesson,skill,stage:'beginner',prompt:row[0],explanation};
        if(i<2){
          // Rotate the correct option deterministically, avoiding a fixed-position cue.
          const options=[row[1],row[2],row[3]].map((label,j)=>({id:'c'+j,label}));
          const shift=(li+curriculumIndex.length+i)%3;
          const rotated=options.slice(shift).concat(options.slice(0,shift));
          curriculumRows.push(defineExercise({...base,type:'choice',format:'choice',options:rotated,answers:['c0'],hint:explanation}));
        }else curriculumRows.push(defineExercise({...base,type:'recall',format:'text',normalizer:'ja',answers:row[1],hint:row[2]}));
      }
    }
  }
  Object.freeze(curriculumRows);Object.freeze(curriculumIndex);
  function curriculumCatalogue({lesson,stage='beginner',concept}={}){
    if(lesson!==undefined&&(!Number.isInteger(lesson)||lesson<1||lesson>12))throw new RangeError('Unknown GENKI lesson');
    if(!['beginner','expanded','both'].includes(stage)||concept!==undefined&&!curriculumIndex.some(c=>c.id===concept))throw new RangeError('Unknown curriculum filter');
    return curriculumRows.filter(e=>(lesson===undefined||e.lesson===lesson)&&(concept===undefined||e.concept===concept)&&(stage!=='beginner'||e.stage==='beginner'));
  }
  const curriculumLessons=()=>lessonTitles.map((label,i)=>({lesson:i+1,label,concepts:curriculumIndex.filter(c=>c.lesson===i+1)}));
  // Evidence states use latest per-target outcomes, not raw repetition count.
  // A ready concept requires recognition AND production on two distinct items.
  // Retained additionally needs delayed success (>=24 h) per skill, still current.
  function diagnoseCurriculum(history,{now=Date.now(),stage='beginner'}={}){
    const rows=curriculumCatalogue({stage}),obs=observed(rows,history,now),byKey=new Map(),recent=new Map();
    for(const o of obs){
      const prev=byKey.get(o.key),success=o.correct&&!o.assisted;
      byKey.set(o.key,{...o,success,delayed:success&&!!prev&&(prev.delayed||o.time-prev.time>=DAY_MS)});
      const c=o.spec.concept,a=recent.get(c)||[];a.push(o);recent.set(c,a.slice(-8));
    }
    const concepts=curriculumIndex.map(meta=>{
      const items=rows.filter(e=>e.concept===meta.id),skills={};
      for(const skill of ['recognition','production']){
        const available=items.filter(e=>e.skill===skill),seen=available.map(e=>byKey.get(e.id)).filter(Boolean);
        skills[skill]={available:available.length,seen:seen.length,success:seen.filter(e=>e.success).length,delayed:seen.filter(e=>e.delayed).length};
      }
      const attempts=recent.get(meta.id)||[],seen=skills.recognition.seen+skills.production.seen,errors=attempts.filter(o=>!o.correct||o.assisted).length;
      const ready=Object.values(skills).every(s=>s.seen>=2&&s.success===s.available);
      const retained=ready&&Object.values(skills).every(s=>s.delayed>=1);
      const status=!seen?'unseen':retained?'retained':ready?'ready':errors>=2||Object.values(skills).some(s=>s.seen>s.success)?'review':'learning';
      return {...meta,status,skills,recentAttempts:attempts.length,recentErrors:errors,coverage:seen/items.length};
    });
    const lessons=curriculumLessons().map(l=>{
      const cs=concepts.filter(c=>c.lesson===l.lesson),ready=cs.filter(c=>['ready','retained'].includes(c.status)).length;
      return {lesson:l.lesson,label:l.label,ready,retained:cs.filter(c=>c.status==='retained').length,available:cs.length,seen:cs.filter(c=>c.status!=='unseen').length,concepts:cs};
    });
    const recommendedLesson=lessons.find(l=>l.ready<l.available)?.lesson??12;
    return {lessons,concepts,recommendedLesson,ready:concepts.filter(c=>['ready','retained'].includes(c.status)).length,retained:concepts.filter(c=>c.status==='retained').length};
  }
  function planCurriculum(history,{reviews={},now=Date.now(),stage='beginner',lesson,concept,limit=10,newLimit=5,includeEarly=false,skill,type}={}){
    if(skill!==undefined&&!['recognition','production'].includes(skill)||type!==undefined&&!exerciseTypes.has(type))throw new RangeError('Unknown practice filter');
    const all=curriculumCatalogue({stage,lesson,concept});
    const diagnostic=diagnoseCurriculum(history,{now,stage});
    const get=id=>reviews instanceof Map?reviews.get(id):Object.hasOwn(reviews,id)?reviews[id]:undefined;
    // In automatic mode, allow older/more advanced attempted items to become due,
    // but admit new targets only from the earliest unfinished lesson.
    const eligible=all.filter(e=>(!skill||e.skill===skill)&&(!type||e.type===type)&&(lesson!==undefined||concept!==undefined||get(e.id)||e.lesson===diagnostic.recommendedLesson));
    return planExercises(eligible,{reviews,history,now,limit,newLimit,includeEarly});
  }
  const curriculum=Object.freeze({catalogue:curriculumCatalogue,lessons:curriculumLessons,diagnose:diagnoseCurriculum,plan:planCurriculum});
  // 0.6 — independently authored Japanese practice, host-neutral audio prompts,
  // deterministic conjugation, replayable adaptive diagnostics and targeted variants.
  const domains=Object.freeze(['vocabulary','grammar','conjugation','reading','listening']);
  const forms=Object.freeze([
    ['polite','Presente afirmativo cortés',3],['polite-negative','Presente negativo cortés',3],
    ['polite-past','Pasado afirmativo cortés',4],['polite-past-negative','Pasado negativo cortés',4],
    ['te','Forma て',6],['negative','Negativo corto',8],['past','Pasado corto afirmativo',9],['past-negative','Pasado corto negativo',9]
  ].map(([id,label,lesson])=>Object.freeze({id,label,lesson})));
  const verbData=[
    ['kaku','かく','escribir','godan'],['kiku','きく','escuchar','godan'],['iku','いく','ir','godan'],
    ['oyogu','およぐ','nadar','godan'],['hanasu','はなす','hablar','godan'],['matsu','まつ','esperar','godan'],
    ['motsu','もつ','llevar/tener','godan'],['shinu','しぬ','morir','godan'],['yomu','よむ','leer','godan'],
    ['nomu','のむ','beber','godan'],['asobu','あそぶ','jugar','godan'],['kau','かう','comprar','godan'],
    ['au','あう','encontrarse','godan'],['toru','とる','tomar','godan'],['hairu','はいる','entrar','godan'],
    ['kaeru','かえる','regresar','godan'],['aru','ある','existir (cosas)','godan'],
    ['taberu','たべる','comer','ichidan'],['miru','みる','ver','ichidan'],['okiru','おきる','levantarse','ichidan'],
    ['neru','ねる','dormir','ichidan'],['deru','でる','salir','ichidan'],['suru','する','hacer','irregular'],['kuru','くる','venir','irregular']
  ];
  const verbs=Object.freeze(verbData.map(([id,glyph,meaning,group])=>Object.freeze({id,glyph,meaning,group})));
  const verbById=new Map(verbs.map(v=>[v.id,v]));
  const godanI={う:'い',く:'き',ぐ:'ぎ',す:'し',つ:'ち',ぬ:'に',ぶ:'び',む:'み',る:'り'},
    godanA={う:'わ',く:'か',ぐ:'が',す:'さ',つ:'た',ぬ:'な',ぶ:'ば',む:'ま',る:'ら'},
    godanTe={う:'って',く:'いて',ぐ:'いで',す:'して',つ:'って',ぬ:'んで',ぶ:'んで',む:'んで',る:'って'};
  function conjugate(id,form){
    const v=verbById.get(id);
    if(!v||!forms.some(f=>f.id===form))throw new RangeError('Unknown verb or form');
    const end=v.glyph.at(-1),root=v.glyph.slice(0,-1);
    let stem,neg,te;
    if(v.id==='suru'){stem='し';neg='しない';te='して';}
    else if(v.id==='kuru'){stem='き';neg='こない';te='きて';}
    else if(v.group==='ichidan'){stem=root;neg=root+'ない';te=root+'て';}
    else{stem=root+godanI[end];neg=v.id==='aru'?'ない':root+godanA[end]+'ない';te=v.id==='iku'?'いって':root+godanTe[end];}
    return ({polite:stem+'ます','polite-negative':stem+'ません','polite-past':stem+'ました','polite-past-negative':stem+'ませんでした',te,negative:neg,past:te.slice(0,-1)+(te.endsWith('で')?'だ':'た'),'past-negative':neg.slice(0,-1)+'かった'})[form];
  }
  const formConcept={polite:'g1.l03.polite-verbs','polite-negative':'g1.l03.polite-verbs','polite-past':'g1.l04.past-polite','polite-past-negative':'g1.l04.past-polite',te:'g1.l06.te-form',negative:'g1.l08.short-negative',past:'g1.l09.short-past','past-negative':'g1.l09.short-past'};
  const verbRows=Object.freeze(verbs.flatMap(v=>forms.map(f=>{
    const a=conjugate(v.id,f.id),difficulty=v.group==='ichidan'?1:v.group==='irregular'||['iku','aru','hairu','kaeru'].includes(v.id)?3:2;
    const hint=f.id.startsWith('polite')?'Usa la raíz de ます y la terminación de tiempo/negación.':f.id==='te'||f.id==='past'?'Fíjate en el grupo verbal y la mora final. いく es una excepción.':'Fíjate en el grupo verbal; el negativo de ある es ない.';
    return defineExercise(written('verb.'+v.id+'.'+f.id,'conjugation',formConcept[f.id],v.glyph+' ('+v.meaning+') → '+f.label+'. Escribe solo la forma solicitada.',[a],'ja',v.glyph+' → '+a+' · '+v.group+'.',hint,{lesson:f.lesson,domain:'conjugation',difficulty,form:f.id}));
  })));
  const conjugation=Object.freeze({verbs:()=>verbs.slice(),forms:()=>forms.slice(),conjugate,catalogue:({form,lesson}={})=>{
    if(form!==undefined&&!forms.some(x=>x.id===form)||lesson!==undefined&&(!Number.isInteger(lesson)||lesson<1||lesson>12))throw new RangeError('Unknown conjugation filter');
    return verbRows.filter(e=>(!form||e.form===form)&&(!lesson||e.lesson<=lesson));
  }});
  // Audio texts are existing fictional, original Hikari Academy learning passages.
  // The host may attach cached synthetic clips; no publisher audio is included.
  const listeningData=[
    ['はじめまして。やまだです。だいがくの がくせいです。たなかさんは わたしの せんせいです。','¿En qué tipo de centro estudia Yamada?','Universidad','Instituto','Escuela primaria','だいがくの がくせいです indica estudiante universitario.','¿Qué persona es el docente?','Tanaka','Yamada','No se menciona','たなかさんは わたしの せんせいです.'],
    ['この りんごは ひとつ ひゃくえんです。ももは ひとつ にひゃくえんです。りんごを ふたつ ください。','¿Cuál de las frutas cuesta más por unidad?','Melocotón','Manzana','Cuestan igual','もも cuesta doscientos yenes por unidad.','¿Qué cantidad de manzanas pide la persona?','Dos','Una','Tres','ふたつ expresa dos unidades.'],
    ['きょうは としょかんで べんきょうします。よじに ともだちと あいます。それから えいがを みます。','¿A qué hora se encuentra con su amigo?','A las cuatro','A las cinco','A las seis','よじに indica las cuatro.','¿Qué hace antes del encuentro?','Estudia','Ve una película','Compra comida','El estudio sucede en la biblioteca, antes del encuentro.'],
    ['かぎは つくえの うえに ありません。かばんの なかに あります。かばんは いすの したです。','¿Qué lugar se descarta explícitamente para la llave?','Encima de la mesa','Dentro del bolso','Debajo de la silla','つくえの うえに ありません niega esa posición.','¿Qué objeto está debajo de la silla?','El bolso','El escritorio','Una caja','かばんは いすの したです.'],
    ['わたしは いぬが すきです。でも、いもうとは ねこが すきです。ちちは どちらも すきです。','¿Qué animal prefiere quien habla?','Perro','Gato','Ambos','わたしは いぬが すきです.','¿Qué dos animales aparecen?','Perro y gato','Gato y pájaro','Perro y conejo','いぬ y ねこ son perro y gato.'],
    ['さきに ぎんこうに いってください。おかねを おろしてから、ゆうびんきょくで きってを かってください。','¿Qué debe hacer en el banco antes de comprar?','Sacar dinero','Cambiar un sello','Enviar un paquete','おかねを おろしてから expresa retirar dinero primero.','¿En qué lugar se realiza la segunda compra?','Correos','Banco','Estación','ゆうびんきょくで indica la oficina de correos.'],
    ['あかい ぼうしを かぶっています。しろい かばんを もっています。えきの みなみぐちで まっています。','¿Qué prenda lleva de color rojo?','Sombrero','Zapatos','Camisa','あかい ぼうし es sombrero rojo.','¿Qué hace la persona en ese momento?','Espera','Compra boletos','Viaja en tren','まっています expresa que está esperando.'],
    ['いつもは あさ おちゃを のむ。でも きょうは のまない。いまから びょういんに いくから。','¿En qué momento suele beber té?','Por la mañana','Por la noche','Al mediodía','あさ significa mañana.','¿Se mantendrá la costumbre hoy?','No, hoy no bebe té','Sí, bebe dos tazas','Sí, como siempre','きょうは のまない niega la acción de hoy.'],
    ['にちようびは どこにも いかなかった。うちで そうじを した あとで、ははに でんわした。','¿Qué día relata?','Domingo','Sábado','Lunes','にちようび es domingo.','¿Qué hizo antes de llamar?','Limpió','Cocinó','Visitó a su madre','そうじを した あとで establece el orden.'],
    ['きょうは きのうより あついですね。うみへ いきませんか。ごご にじに えきで あいましょう。','¿Qué destino propone para la salida?','El mar','La montaña','El cine','うみへ いきませんか es una invitación a ir al mar.','¿Cómo compara hoy con ayer?','Hoy hace más calor','Hoy hace más frío','Hace el mismo calor','きのうより あつい indica más calor que ayer.'],
    ['やすみの ひは ほんを よんだり、うたを うたったり します。こんどの やすみは およぎに いきたいです。','¿Cuándo suele leer libros?','En días libres','Cada noche','Solo en verano','やすみの ひ marca días libres.','¿Qué actividad menciona además de leer, como habitual?','Cantar','Dibujar','Nadar','うたを うたったり enumera cantar.'],
    ['きょうは ねつが あるんです。しごとを やすみます。あしたの あさ、もういちど でんわします。','¿Qué hará hoy con respecto al trabajo?','Faltará al trabajo','Llegará temprano','Trabajará por la noche','しごとを やすみます indica que faltará.','¿Qué medio utilizará para volver a avisar?','Llamada telefónica','Carta','Visita personal','でんわします significa llamar por teléfono.']
  ];
  const listenRows=Object.freeze(listeningData.flatMap((r,i)=>{
    const lesson=i+1,clip=r[0];
    return [r.slice(1,6),r.slice(6,11)].map(([prompt,answer,a,b,explain],j)=>{
      const labels=[answer,a,b],offset=(i+j)%3,rot=labels.slice(offset).concat(labels.slice(0,offset));
      return defineExercise(choice('listen.l'+String(lesson).padStart(2,'0')+'.'+(j+1),'listening','listen.l'+String(lesson).padStart(2,'0'),prompt,rot,rot.indexOf(answer),explain,'Transcripción: '+clip,{audioText:clip,lesson,domain:'listening',difficulty:Math.min(3,1+Math.floor(i/4))}));
    });
  }));
  const listening=Object.freeze({catalogue:({lesson}={})=>{
    if(lesson!==undefined&&(!Number.isInteger(lesson)||lesson<1||lesson>12))throw new RangeError('Unknown listening lesson');
    return listenRows.filter(e=>lesson===undefined||e.lesson===lesson);
  }});
  const readData=[
    ['わたしは まなです。にほんごの がくせいです。あには いしゃです。','¿Qué estudia Mana?','Japonés','Medicina','Inglés','¿Qué profesión tiene el hermano?','Médico','Profesor','Estudiante'],
    ['この ほんは さちさんのです。あの かさは わたしのです。','¿De quién es el libro?','De Sachi','De quien habla','De nadie','¿Qué objeto pertenece a quien habla?','Paraguas','Libro','Bolso'],
    ['まいあさ はちじに がっこうへ いきます。ごごは うちで ほんを よみます。','¿A qué hora va al colegio?','A las ocho','A las seis','A las nueve','¿Dónde lee por la tarde?','En casa','En el colegio','En la estación'],
    ['きのうは ともだちと こうえんに いきました。でも、あめでした。','¿Con quién salió?','Con un amigo','Con su madre','Solo','¿Cómo fue el tiempo?','Lluvioso','Nevado','Soleado'],
    ['この みせは ちいさいですが、やすいです。わたしは ここの さかなが すきです。','¿Cómo describe los precios?','Baratos','Caros','No los menciona','¿Qué alimento le gusta?','Pescado','Arroz','Carne'],
    ['ここで しゃしんを とっても いいです。でも、たべては いけません。','¿Qué está permitido?','Sacar fotos','Comer','Dormir','¿Qué está prohibido?','Comer','Sacar fotos','Entrar'],
    ['あねは いま だいがくで べんきょうしています。わたしは うちで まっています。','¿Dónde está la hermana?','En la universidad','En casa','En el parque','¿Qué hace quien habla?','Espera','Estudia','Trabaja'],
    ['あしたは いかない。うちで やすむ。よる ともだちに でんわする。','¿Qué hará por la noche?','Llamar a un amigo','Salir a estudiar','Ir a cenar','¿Qué hará en casa?','Descansar','Cocinar','Limpiar'],
    ['きのう かった りんごを たべた。とても おいしかった。まだ ももは たべていない。','¿Qué fruta ya ha comido?','Manzana','Melocotón','Uva','¿Qué fruta todavía no ha comido?','Melocotón','Manzana','Pera'],
    ['くるまより じてんしゃの ほうが やすいです。あしたは じてんしゃで いくつもりです。','¿Qué medio es más barato?','Bicicleta','Coche','Ambos igual','¿Cómo tiene intención de ir mañana?','En bicicleta','En coche','En tren'],
    ['わたしは うみに いったことが あります。でも、やまに のぼったことが ありません。こんど のぼりたいです。','¿Qué experiencia tiene?','Ir al mar','Subir una montaña','Nadar en un río','¿Qué quiere hacer?','Subir una montaña','Visitar el mar','Comprar una bicicleta'],
    ['きのうから のどが いたいんです。きょうは はやく ねたほうが いいです。あした いしゃに あいます。','¿Qué le molesta desde ayer?','La garganta','La cabeza','El pie','¿Qué hará mañana?','Ver a un médico','Ir al cine','Viajar']
  ];
  const readingRows=Object.freeze(readData.flatMap((r,i)=>{
    const lesson=i+1;
    return [r.slice(1,5),r.slice(5,9)].map(([prompt,answer,a,b],j)=>{
      const labels=[answer,a,b],shift=(i+j+1)%3,rot=labels.slice(shift).concat(labels.slice(0,shift));
      return defineExercise(choice('read.l'+String(lesson).padStart(2,'0')+'.'+(j+1),'reading','read.l'+String(lesson).padStart(2,'0'),r[0]+'\n'+prompt,rot,rot.indexOf(answer),'Respuesta según el texto: '+answer+'.','Lee cada oración y localiza la expresión relacionada con la pregunta.',{lesson,domain:'reading',difficulty:Math.min(3,1+Math.floor(i/4))}));
    });
  }));
  const vocabData=[
    ['がくせい','estudiante','médico','profesor'],['せんせい','profesor','estudiante','hermano'],
    ['かばん','bolso','reloj','libro'],['かさ','paraguas','sombrero','mesa'],
    ['としょかん','biblioteca','hospital','estación'],['じてんしゃ','bicicleta','tren','coche'],
    ['つくえ','escritorio','silla','ventana'],['きのう','ayer','mañana','ahora'],
    ['しずか','tranquilo','caro','nuevo'],['おいしい','delicioso','pequeño','frío'],
    ['きって','sello de correos','carta','billete'],['ぎんこう','banco','biblioteca','parque'],
    ['いもうと','hermana menor','hermana mayor','hermano menor'],['ぼうし','sombrero','zapato','pantalón'],
    ['びょういん','hospital','universidad','tienda'],['いつも','siempre','nunca','mañana'],
    ['そうじ','limpieza','comida','viaje'],['てがみ','carta','teléfono','cuaderno'],
    ['でんしゃ','tren','bicicleta','avión'],['ふゆ','invierno','verano','primavera'],
    ['やすみ','descanso/día libre','deberes','trabajo'],['うた','canción','libro','película'],
    ['ねつ','fiebre','garganta','medicina'],['くすり','medicina','enfermero','alimento']
  ];
  const vocabRows=Object.freeze(vocabData.map(([jp,answer,a,b],i)=>{
    const lesson=Math.floor(i/2)+1,labels=[answer,a,b],shift=i%3,rot=labels.slice(shift).concat(labels.slice(0,shift));
    return defineExercise(choice('vocab.l'+String(lesson).padStart(2,'0')+'.'+(i%2+1),'vocabulary','vocab.l'+String(lesson).padStart(2,'0'),'¿Qué significa '+jp+'?',rot,rot.indexOf(answer),jp+' significa '+answer+'.','Recuerda el vocabulario de esta situación.',{lesson,domain:'vocabulary',difficulty:1+Math.floor(i/8)}));
  }));
  const kanjiData=[['学生','がくせい','せんせい','がっこう'],['本','ほん','はな','ひと'],['学校','がっこう','がくせい','がっき'],['日曜日','にちようび','げつようび','どようび'],['大きい','おおきい','ちいさい','たかい'],['銀行','ぎんこう','びょういん','がっこう'],['会社','かいしゃ','しゃしん','かいわ'],['病院','びょういん','びよういん','ぎんこう'],['昨日','きのう','きょう','あした'],['電車','でんしゃ','じてんしゃ','でんわ'],['歌','うた','ほん','おと'],['薬','くすり','くもり','ひかり']];
  const kanjiRows=Object.freeze(kanjiData.map(([jp,answer,a,b],i)=>{
    const lesson=i+1,labels=[answer,a,b],shift=(i+1)%3,rot=labels.slice(shift).concat(labels.slice(0,shift));
    return defineExercise(choice('kanji.l'+String(lesson).padStart(2,'0'),'vocabulary','vocab.l'+String(lesson).padStart(2,'0'),'¿Cómo se lee '+jp+'?',rot,rot.indexOf(answer),jp+' se lee '+answer+'.','Lee el conjunto de caracteres.',{lesson,domain:'vocabulary',difficulty:2,stage:'expanded'}));
  }));
  const advancedRows060=Object.freeze([...verbRows,...listenRows,...readingRows,...vocabRows,...kanjiRows]);
  // 0.7 — independently written lesson companion. Each entry has a stable key,
  // with separate word recognition and constrained recall targets; not textbook items.
  const lessonWords=[
    [['がくせい','estudiante'],['せんせい','profesor'],['だいがく','universidad'],['いしゃ','médico'],['かいしゃいん','empleado de empresa'],['ともだち','amigo'],['なまえ','nombre'],['くに','país'],['にほんご','japonés (idioma)'],['りゅうがくせい','estudiante extranjero']],
    [['ほん','libro'],['かさ','paraguas'],['かばん','bolso'],['とけい','reloj'],['くつ','zapatos'],['さいふ','cartera'],['いくら','cuánto cuesta'],['みせ','tienda'],['えん','yen'],['でんわ','teléfono']],
    [['あさ','mañana (parte del día)'],['ひる','mediodía'],['よる','noche'],['まいにち','todos los días'],['きょう','hoy'],['あした','mañana (día siguiente)'],['みず','agua'],['ごはん','arroz cocido'],['えいが','película'],['おんがく','música']],
    [['きのう','ayer'],['せんしゅう','la semana pasada'],['こうえん','parque'],['びょういん','hospital'],['えき','estación'],['つくえ','escritorio'],['いす','silla'],['うえ','encima'],['した','debajo'],['となり','al lado']],
    [['おおきい','grande'],['ちいさい','pequeño'],['あたらしい','nuevo'],['ふるい','antiguo'],['おいしい','delicioso'],['むずかしい','difícil'],['やさしい','amable'],['しずか','tranquilo'],['きれい','bonito'],['すき','que gusta']],
    [['まど','ventana'],['まち','ciudad'],['てがみ','carta'],['て','mano'],['みち','camino'],['いりぐち','entrada'],['でぐち','salida'],['しゅくだい','deberes'],['しつもん','pregunta'],['やすみ','descanso']],
    [['ちち','mi padre'],['はは','mi madre'],['あに','mi hermano mayor'],['あね','mi hermana mayor'],['おとうと','hermano menor'],['いもうと','hermana menor'],['かぞく','familia'],['しゃしん','fotografía'],['め','ojo'],['かみのけ','pelo de la cabeza']],
    [['あめ','lluvia'],['ゆき','nieve'],['はれ','tiempo despejado'],['くもり','tiempo nublado'],['てんき','tiempo atmosférico'],['こんしゅう','esta semana'],['らいしゅう','la próxima semana'],['たぶん','probablemente'],['いつも','siempre'],['ときどき','a veces']],
    [['しけん','examen'],['せいせき','calificaciones'],['べんきょう','estudio'],['じゅぎょう','clase lectiva'],['きょうしつ','aula'],['としょかん','biblioteca'],['つぎ','siguiente'],['まえ','antes'],['あと','después'],['まだ','todavía']],
    [['はる','primavera'],['なつ','verano'],['あき','otoño'],['ふゆ','invierno'],['うみ','mar'],['やま','montaña'],['ちかい','cerca'],['とおい','lejos'],['はやい','temprano'],['おそい','tarde']],
    [['りょこう','viaje'],['ひこうき','avión'],['ちず','mapa'],['きっぷ','billete'],['にもつ','equipaje'],['おみやげ','recuerdo de viaje'],['りょうり','cocina (comida)'],['さかな','pescado'],['にく','carne'],['やさい','verduras']],
    [['あたま','cabeza'],['おなか','vientre'],['のど','garganta'],['くすり','medicina'],['ねつ','fiebre'],['かぜ','resfriado'],['からだ','cuerpo'],['げんき','con energía'],['つかれ','cansancio'],['しんぱい','preocupación']]
  ];
  const rotateChoices=(right,others,n)=>{const a=[right,...others];const shift=n%a.length;const labels=a.slice(shift).concat(a.slice(0,shift));return [labels,labels.indexOf(right)];};
  const wordRows=lessonWords.flatMap((rows,i)=>rows.flatMap(([jp,es],j)=>{
    const lesson=i+1,key='path.l'+String(lesson).padStart(2,'0')+'.word.'+(j+1),concept='vocab.l'+String(lesson).padStart(2,'0');
    const [labels,index]=rotateChoices(es,[rows[(j+3)%10][1],rows[(j+7)%10][1]],i+j);
    return [
      defineExercise(choice(key+'.r','vocabulary',concept,'Elige el significado de '+jp+'.',labels,index,jp+' — '+es+'.','Identifica la palabra de esta lección.',{lesson,domain:'vocabulary',difficulty:1})),
      defineExercise(written(key+'.p','vocabulary',concept,'Escribe en hiragana la palabra del vocabulario de esta lección: '+es+'.',[jp],'ja',es+' — '+jp+'.','Recuerda la forma exacta estudiada; este ejercicio pide la palabra de la lista.',{lesson,domain:'vocabulary',difficulty:2}))
    ];
  }));
  // Two fresh passages per lesson, two explicit comprehension targets per passage.
  // Spanish questions avoid introducing Japanese grammar beyond the intended unit.
  const extraReadings=[
    ['わたしは みなです。にほんじんです。だいがくの がくせいです。',['¿Cómo se llama?','Mina','Riko','Aya'],['¿Qué hace?','Estudia en la universidad','Es médica','Trabaja en una tienda']],
    ['たろうさんは いしゃです。ゆきさんは せんせいです。ゆきさんは たろうさんの ともだちです。',['¿Quién es médico?','Taro','Yuki','Mina'],['¿Qué relación tienen?','Son amigos','Son hermanos','Son compañeros de clase']],
    ['これは わたしの かさです。それは りんさんの かばんです。あれは せんせいの ほんです。',['¿A quién pertenece el bolso?','A Rin','Al hablante','Al profesor'],['¿Qué objeto pertenece al profesor?','El libro','El paraguas','El bolso']],
    ['ここは みせです。この ほんは ごひゃくえんです。その かさは せんえんです。',['¿Dónde están?','En una tienda','En la estación','En la escuela'],['¿Qué cuesta 500 yenes?','El libro','El paraguas','El reloj']],
    ['まいあさ ろくじに おきます。しちじに ごはんを たべます。はちじに だいがくに いきます。',['¿Cuándo se levanta?','A las seis','A las siete','A las ocho'],['¿Adónde va?','A la universidad','Al hospital','Al cine']],
    ['きょう わたしは うちで ほんを よみます。よる ともだちと えいがを みます。',['¿Dónde lee?','En casa','En el cine','En la universidad'],['¿Con quién ve la película?','Con un amigo','Con su profesora','Solo']],
    ['きのう こうえんに いきました。こうえんの となりに えきが あります。こうえんで ともだちに あいました。',['¿Cuándo fue al parque?','Ayer','Hoy','Mañana'],['¿Qué hay junto al parque?','Una estación','Una escuela','Una tienda']],
    ['つくえの うえに ほんが あります。いすの したに かばんが あります。ねこは いすの となりに います。',['¿Dónde está el libro?','Sobre el escritorio','Debajo de la silla','Junto a la silla'],['¿Dónde está el gato?','Junto a la silla','Sobre el escritorio','Dentro del bolso']],
    ['わたしの まちは ちいさいです。しずかで きれいです。ちいさい みせが すきです。',['¿Cómo es la ciudad?','Pequeña','Grande','Ruidosa'],['¿Qué le gusta?','Las tiendas pequeñas','Los edificios altos','Las estaciones grandes']],
    ['この りょうりは おいしいです。でも たかいです。あの りょうりは やすいです。わたしは あの りょうりが すきです。',['¿Cómo es el precio del primer plato?','Caro','Barato','No se menciona'],['¿Cuál prefiere?','El de allí','El de aquí','Ninguno']],
    ['きょう うちで しゅくだいを します。それから てがみを かきます。よる ほんを よみます。',['¿Qué hace primero?','Los deberes','Escribe una carta','Lee un libro'],['¿Qué hace por la noche?','Lee','Escribe una carta','Sale']],
    ['ここで しゃしんを とっても いいです。でも たばこを すっては いけません。',['¿Qué está permitido?','Hacer fotos','Fumar','Comer'],['¿Qué está prohibido?','Fumar','Hacer fotos','Hablar']],
    ['ちちは びょういんで はたらいています。ははは うちで ほんを よんでいます。わたしは あにと すんでいます。',['¿Dónde trabaja su padre?','En un hospital','En casa','En la universidad'],['¿Con quién vive?','Con su hermano mayor','Con su hermana menor','Con su padre']],
    ['わたしの いもうとは かみが ながくて、めが おおきいです。いもうとは いま おんがくを きいています。',['¿Cómo tiene el pelo?','Largo','Corto','No se menciona'],['¿Qué está haciendo?','Escucha música','Lee un libro','Come']],
    ['あしたは あめが ふると おもいます。こうえんに いかないと おもいます。うちで ほんを よみます。',['¿Qué tiempo cree que hará?','Lloverá','Nevará','Estará despejado'],['¿Qué piensa hacer?','Leer en casa','Ir al parque','Comprar un libro']],
    ['ともだちは えいがが すきだと いっていました。わたしも えいがが すきです。らいしゅう いっしょに えいがを みます。',['¿Qué le gusta al amigo?','El cine','La nieve','Cocinar'],['¿Cuándo verán una película?','La próxima semana','Esta noche','El mes pasado']],
    ['きのう としょかんで ほんを かりました。まだ ほんを よんでいません。あした よみます。',['¿Dónde tomó prestado el libro?','En una biblioteca','En una tienda','En una estación'],['¿Ya lo leyó?','No, todavía no','Sí, ayer','Sí, esta mañana']],
    ['これは せんしゅう かった かばんです。きのう ともだちに みせました。ともだちは その かばんが すきです。',['¿Cuándo compró el bolso?','La semana pasada','Ayer','Hoy'],['¿A quién se lo enseñó?','A un amigo','A un profesor','A un médico']],
    ['わたしは なつより あきの ほうが すきです。あきは すずしいです。ことしは やまに いく つもりです。',['¿Qué estación prefiere?','Otoño','Verano','Invierno'],['¿Adónde piensa ir?','A la montaña','Al mar','Al cine']],
    ['でんしゃは ばすより はやいです。ばすの ほうが やすいです。きょうは はやく いきたいですから、でんしゃで いきます。',['¿Qué transporte es más económico?','El autobús','El tren','El avión'],['¿Cuál usará hoy?','El tren','El autobús','El avión']],
    ['わたしは きょうとに いったことが あります。おてらを みたり、しゃしんを とったり しました。こんどは おおさかに いきたいです。',['¿Qué lugar ha visitado?','Kioto','Osaka','Tokio'],['¿Adónde quiere ir próximamente?','Osaka','Kioto','Nara']],
    ['らいねん にほんに いきたいです。りょうりを たべたり、みせを みたり したいです。ともだちに おみやげを かいます。',['¿Cuándo quiere ir?','El año que viene','Mañana','El mes pasado'],['¿Para quién comprará recuerdos?','Para un amigo','Para su médico','Para el vendedor']],
    ['きのうから のどが いたいんです。きょうは ねつも あります。いしゃは うちで やすんだほうが いいと いいました。',['¿Qué le duele desde ayer?','La garganta','La cabeza','El vientre'],['¿Qué le recomienda el médico?','Descansar en casa','Ir a la escuela','Hacer deporte']],
    ['あした しけんが あるんです。きょう べんきょうしなければ なりません。でも べんきょうしすぎないほうが いいです。',['¿Qué tiene mañana?','Un examen','Un viaje','Una cita médica'],['¿Qué debe hacer hoy?','Estudiar','Comprar medicina','Viajar']]
  ];
  const extraReadRows=extraReadings.flatMap(([passage,...qs],i)=>qs.map(([prompt,right,...wrong],j)=>{
    const lesson=1+Math.floor(i/2),[labels,index]=rotateChoices(right,wrong,i+j);
    return defineExercise(choice('path.l'+String(lesson).padStart(2,'0')+'.read.'+(i%2+1)+'.'+(j+1),'reading','read.l'+String(lesson).padStart(2,'0'),passage+'\n'+prompt,labels,index,'Según el texto: '+right+'.','Localiza la frase que contiene la información.',{lesson,domain:'reading',difficulty:Math.min(3,1+Math.floor((lesson-1)/4))}));
  }));
  // Original contextual grammar pairs, tied to the existing stable concept IDs.
  // Each pair uses a different context, not a second scoring event for the same sentence.
  const extraGrammar=[
    [['りおさん __ がくせいです。 (Rio es estudiante.)','は','を','に'],['みきさんは いしゃ __。 (Es médica, cortés.)','です']],
    [['あのひとは __ ですか。 (¿Quién?)','だれ','どこ','いつ'],['¿Cómo cierras «せんせいです» para convertirlo en pregunta? Escribe solo la partícula.','か']],
    [['これは ちち __ ほんです。 (Libro de mi padre.)','の','を','か'],['«La bolsa de mi amigo»: ともだち __ かばん.','の']],
    [['La taza está junto a quien escucha: __ です。','それ','これ','あれ'],['El libro está lejos de ambos: __ ほん. (Demostrativo que acompaña al nombre.)','あの']],
    [['わたしは いしゃ __。 (No soy médico, cortés coloquial.)','じゃないです','です','でした'],['«Yo también soy estudiante»: わたし __ がくせいです。','も']],
    [['__ に えきが ありますか。 (¿Dónde?)','どこ','だれ','なに'],['Pregunta por el precio: このほんは __ ですか。','いくら']],
    [['まいにち みずを __。 (Bebo, cortés.)','のみます','のむでした','のみです'],['Negativo cortés de たべる: escribe solo la forma.','たべません']],
    [['うち __ ほんを よみます。 (En casa, lugar de la acción.)','で','を','の'],['«Veo una película»: えいが __ みます。','を']],
    [['はちじ __ おきます。 (A las ocho.)','に','で','を'],['«Voy a la escuela»: がっこう __ いきます。 (Usa に.)','に']],
    [['へやに ねこが __。 (Hay un gato, cortés.)','います','あります','です'],['«Hay un libro»: ほんが __。 (Cortés.)','あります']],
    [['きのう ほんを __。 (Leí, cortés.)','よみました','よみます','よみません'],['Pasado negativo cortés de いく.','いきませんでした']],
    [['かばんは つくえの __ です。 (Encima.)','うえ','した','となり'],['La silla está debajo de la mesa: つくえの __。','した']],
    [['この ほんは __ です。 (Nuevo.)','あたらしい','あたらしく','あたらしな'],['Negativo corto de おおきい.','おおきくない']],
    [['__ まちです。 (Ciudad tranquila.)','しずかな','しずかい','しずかの'],['Antes de へや, escribe きれい con la terminación que modifica el nombre.','きれいな']],
    [['わたしは さかな __ すきです。','が','を','に'],['Escribe la expresión «no me gusta» en forma cortés con すき y じゃない.','すきじゃないです']],
    [['ここに __ ください。 (Escribe.)','かいて','かきて','かって'],['Forma て de まつ.','まって']],
    [['ここで しゃしんを とって __ いいです。 (Está permitido.)','も','は','が'],['«Por favor, escucha»: きいて __。','ください']],
    [['あさ ごはんを __、がっこうに いきます。 (Como y luego voy.)','たべて','たべる','たべます'],['«Porque es barato»: やすい __。 (Usa から.)','から']],
    [['いま ほんを __。 (Está leyendo.)','よんでいます','よみました','よむです'],['«Está escuchando»: きいて __。 (Cortés.)','います']],
    [['このへやは ひろくて __ です。 (Amplia y tranquila.)','しずか','しずかな','しずかい'],['Une たかい con otro adjetivo usando la forma conectiva.','たかくて']],
    [['ほんを かい __ いきます。 (Voy a comprar un libro.)','に','を','で'],['«Voy a ver una película»: えいがを __ に いきます。 (Raíz de みる.)','み']],
    [['わたしは まいにち ほんを __。 (Leo, corto.)','よむ','よみ','よんで'],['Forma de diccionario de たべます.','たべる']],
    [['きょうは みずを __。 (No bebo, corto.)','のまない','のみない','のむない'],['Negativo corto de する.','しない']],
    [['あした あめが ふる __ おもいます。','と','を','で'],['«Por favor, no fumes»: すわないで __。','ください']],
    [['きのう こうえんに __。 (Fui, corto.)','いった','いきた','いって'],['Pasado negativo corto de くる.','こなかった']],
    [['きのう __ ほんです。 (Libro que compré.)','かった','かいました','かって'],['Antes de ひと, escribe la forma corta presente de ほんを よみます (solo verbo).','よむ']],
    [['まだ ごはんを __。 (Todavía no he comido.)','たべていません','たべました','たべます'],['«Ya he escrito»: もう __。 (Pasado cortés de かく.)','かきました']],
    [['なつ __ ふゆの ほうが さむいです。','より','まで','から'],['«El té es más barato»: おちゃの __ が やすいです。','ほう']],
    [['この なかで どれが __ やすいですか。','いちばん','より','ほど'],['«Se vuelve más cálido»: あたたかい → あたたかく __。 (Cortés.)','なります']],
    [['らいねん にほんに いく __ です。 (Tengo intención.)','つもり','こと','もの'],['«Tengo planes de leer»: よむ __ です。','つもり']],
    [['みずを __ です。 (Quiero beber.)','のみたい','のみた','のむたい'],['Expresa «quiero comer» (forma たい).','たべたい']],
    [['ほんを よんだり、えいがを __ します。','みたり','みる','みて'],['Forma たり de かく.','かいたり']],
    [['きょうとに いった __ が あります。','こと','もの','ところ'],['«He comido»: たべたことが __。 (Cortés.)','あります']],
    [['あたまが いたい __。 (Explicación cortés.)','んです','ですか','でした'],['«He comido demasiado»: たべ __。 (Pasado cortés de すぎる.)','すぎました']],
    [['あした べんきょうしなければ __。 (Debo estudiar.)','なりません','ありません','いません'],['«No es necesario ir»: いかなくても __。 (Usa いいです.)','いいです']],
    [['はやく ねた __ が いいです。 (Consejo.)','ほう','もの','こと'],['«Es mejor no fumar»: すわない __ が いいです。','ほう']]
  ];
  const extraGrammarRows=extraGrammar.flatMap(([a,b],i)=>{
    const meta=curriculumIndex[i===34?35:i===35?34:i],lesson=meta.lesson;
    const [prompt,right,...wrong]=a,[labels,index]=rotateChoices(right,wrong,i),key='path.'+meta.id;
    return [
      defineExercise(choice(key+'.r','choice',meta.id,prompt,labels,index,meta.label+': '+right+'.','Identifica la estructura que pide la frase.',{lesson,domain:'grammar',difficulty:2})),
      defineExercise(written(key+'.p','recall',meta.id,b[0],[b[1]],'ja',meta.label+': '+b[1]+'.','Escribe solo la forma o partícula solicitada.',{lesson,domain:'grammar',difficulty:3}))
    ];
  });
  const extensionRows=Object.freeze([...wordRows,...extraReadRows,...extraGrammarRows]);
  // @CONTENT_FACTORY_START@
  // 0.9 Content Factory. Packs are append-only editorial units. The host can
  // ship the generated browser bundle without JSON loading, dependencies or I/O.
  const contentSchema=1;
  const cfSlug=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,47}$/.test(s);
  const cfLesson=n=>Number.isInteger(n)&&n>=1&&n<=12;
  const cfText=(s,max=160)=>typeof s==='string'&&s.trim()===s&&bounded(s,max)&&!/[\u0000-\u0008\u000b-\u001f]/u.test(s);
  const cfKana=s=>cfText(s,80)&&/^[\p{Script=Hiragana}\p{Script=Katakana}ー・]+$/u.test(s.normalize('NFKC'));
  const cfAdvanced=s=>/[\p{Script=Katakana}\p{Script=Han}ー]/u.test(s);
  const cfKey=s=>s.normalize('NFKC').toLocaleLowerCase('es').replace(/[\s\p{Punctuation}]/gu,'');
  const cfHash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.codePointAt(0),16777619)>>>0;return h;};
  const cfFreeze=value=>{if(value&&typeof value==='object'&&!Object.isFrozen(value)){for(const child of Object.values(value))cfFreeze(child);Object.freeze(value);}return value;};
  const cfArray=(x,max)=>Array.isArray(x)&&x.length<=max;
  const cfFail=(path,message)=>{throw new TypeError('Content Factory '+path+': '+message);};
  function cfFields(row,allowed,path){
    if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(k=>!allowed.includes(k)))cfFail(path,'unknown fields or invalid object');
  }
  function cfOptions(id,correct,distractors,path){
    if(!cfText(correct)||!cfArray(distractors,3)||distractors.length<2||distractors.some(x=>!cfText(x))||new Set([correct,...distractors].map(cfKey)).size!==distractors.length+1)cfFail(path,'requires distinct correct answer and 2–3 distractors');
    const labels=[correct,...distractors];const shift=cfHash(id)%labels.length;
    return {options:labels.map((label,j)=>({id:'o'+j,label})).slice(shift).concat(labels.map((label,j)=>({id:'o'+j,label})).slice(0,shift)),answers:['o0']};
  }
  function cfStage(texts,declared,path){
    const stage=texts.some(cfAdvanced)?'expanded':'beginner';
    if(declared!==undefined&&(!['beginner','expanded'].includes(declared)||declared==='beginner'&&stage==='expanded'))cfFail(path,'content exceeds declared stage');
    return declared||stage;
  }
  function compileContent(packs){
    if(!cfArray(packs,100))cfFail('packs','expected at most 100 packs');
    const packMeta=[],packIds=new Set(),lexemeKeys=new Set(),glossKeys=new Set(),conceptIds=new Map(curriculumIndex.map(c=>[c.id,c.lesson])),records=new Set(),items=[],words=[],concepts=[],passages=[],dialogs=[],audio=[],sounds=[],kanji=[],guides=[],guideAnchors=new Set(),guideExamples=new Set(),labels=new Map(),origins=new Map(),promptKeys=new Set(),retired=new Map(),itemIndex=new Map(),variantMeta=new Map(),variantSources=new Set();
    const reserve=(pack,row,kind)=>{const path=pack.id+'/'+kind+'/'+(row?.id||'?');if(!row||!cfSlug(row.id)||!cfLesson(row.lesson))cfFail(path,'invalid stable ID or lesson');const id=pack.id+'.'+kind+'.'+row.id;if(records.has(id))cfFail(path,'duplicate ID');records.add(id);return {id,path};};
    const put=(spec,origin)=>{const e=defineExercise(spec);const key=cfKey(e.prompt);if(promptKeys.has(key))cfFail(e.id,'duplicate exercise prompt');promptKeys.add(key);items.push(e);itemIndex.set(e.id,e);origins.set(e.id,origin);return e;};
    for(const pack of packs){
      cfFields(pack,['schema','id','title','words','concepts','passages','dialogues','audio','sounds','kanji','guides','revisions','variants','readingEvidence'],'pack');
      if(pack.schema!==contentSchema||!cfSlug(pack.id)||!cfText(pack.title)||packIds.has(pack.id))cfFail('pack','invalid schema, ID, title or duplicate pack');packIds.add(pack.id);packMeta.push(Object.freeze({id:pack.id,title:pack.title}));
      if(!['words','concepts','passages','dialogues','audio','sounds','kanji','guides','revisions','variants'].every(k=>pack[k]===undefined||cfArray(pack[k],1500)))cfFail(pack.id,'invalid or oversized record list');
      if(pack.readingEvidence!==undefined&&pack.readingEvidence!=='verbatim')cfFail(pack.id,'invalid reading evidence mode');
      const rows=(pack.words||[]).map(row=>{
        const {id,path}=reserve(pack,row,'word');cfFields(row,['id','lesson','category','reading','written','meaning','alternatives','note'],path);
        if(!cfSlug(row.category)||!cfKana(row.reading)||!cfText(row.meaning)||row.written!==undefined&&(!cfText(row.written,80)||!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(row.written))||row.note!==undefined&&!cfText(row.note,240))cfFail(path,'invalid vocabulary fields');
        if(row.alternatives!==undefined&&(!cfArray(row.alternatives,8)||row.alternatives.some(x=>!cfKana(x))||new Set([row.reading,...row.alternatives].map(cfKey)).size!==row.alternatives.length+1))cfFail(path,'invalid alternate spellings');
        // Bare kana recognition cannot distinguish homophones without context.
        const keys=[row.reading,...(row.alternatives||[])].map(r=>cfKey(toHiragana(r))),gloss=cfKey(row.meaning);
        if(keys.some(key=>lexemeKeys.has(key)))cfFail(path,'ambiguous or duplicate bare reading');if(glossKeys.has(gloss))cfFail(path,'duplicate Spanish recall cue');keys.forEach(k=>lexemeKeys.add(k));glossKeys.add(gloss);
        const stage=cfStage([row.reading,...(row.alternatives||[])],undefined,path),concept='cf.'+id;
        cfStage([row.meaning],stage,path);
        const result=cfFreeze({...row,id:concept,sourceId:row.id,pack:pack.id,stage,alternatives:[...(row.alternatives||[])]});labels.set(concept,row.meaning);words.push(result);return result;
      });
      // Only this immutable pack supplies distractors; adding later packs cannot
      // change an already published item's options or answer order.
      for(const row of rows){
        const base='@kf:'+row.id,choices=[];
        const compare=(a,b)=>a.same-b.same||a.hash-b.hash||a.word.id.localeCompare(b.word.id);
        for(const word of rows){if(word.id===row.id||word.lesson>row.lesson||word.stage!==row.stage)continue;const candidate={word,same:Number(word.category===row.category),hash:cfHash(row.id+'|'+word.id)};if(choices.length<3||compare(candidate,choices[choices.length-1])<0){choices.push(candidate);choices.sort(compare);if(choices.length>3)choices.pop();}}
        const distractors=choices.map(x=>x.word);
        if(choices.length<2)cfFail(row.id,'at least three vocabulary cues at or before this lesson per stage are needed');
        const fields={type:'vocabulary',concept:row.id,lesson:row.lesson,domain:'vocabulary',stage:row.stage,explanation:row.reading+' — '+row.meaning+'.'+(row.note?' '+row.note:''),hint:'Recuerda esta ficha de vocabulario.'};
        put({...fields,id:base+'.meaning',skill:'recognition',format:'choice',prompt:'¿Qué significa '+row.reading+'?',difficulty:1,...cfOptions(base+'.meaning',row.meaning,distractors.map(w=>w.meaning),row.id)},row.id);
        put({...fields,id:base+'.recall',skill:'production',format:'text',normalizer:'ja',prompt:'Escribe en '+(row.stage==='beginner'?'hiragana':'kana')+' la palabra estudiada para «'+row.meaning+'».',difficulty:2,answers:[row.reading,...row.alternatives]},row.id);
      }
      const localConcepts=(pack.concepts||[]).map(row=>{
        const {id,path}=reserve(pack,row,'grammar');cfFields(row,['id','lesson','title','explanation','prerequisites','recognition','production'],path);
        if(!cfText(row.title)||!cfText(row.explanation,400)||!cfArray(row.prerequisites,12)||!row.prerequisites.length||row.prerequisites.some(x=>!identifier(x))||new Set(row.prerequisites).size!==row.prerequisites.length)cfFail(path,'invalid grammar metadata');
        if(!cfArray(row.recognition,8)||!row.recognition.length||!cfArray(row.production,8)||!row.production.length)cfFail(path,'requires distinct recognition and production targets');
        const concept='cf.'+id;conceptIds.set(concept,row.lesson);return {row,concept,path};
      });
      for(const {row,concept,path} of localConcepts){
        if(row.prerequisites.some(p=>!conceptIds.has(p)||conceptIds.get(p)>row.lesson||p===concept))cfFail(path,'invalid or future prerequisite');
        const stage=cfStage([row.explanation,...row.recognition.flatMap(t=>[t?.prompt||'',t?.correct||'',...(Array.isArray(t?.distractors)?t.distractors:[])]),...row.production.flatMap(t=>[t?.prompt||'',...(Array.isArray(t?.answers)?t.answers:[])])],undefined,path);
        cfStage([row.title,...row.recognition.map(t=>t?.hint||''),...row.production.map(t=>t?.hint||'')],stage,path);
        const grammar=cfFreeze({id:concept,sourceId:row.id,pack:pack.id,lesson:row.lesson,title:row.title,explanation:row.explanation,prerequisites:[...row.prerequisites],stage});concepts.push(grammar);labels.set(concept,row.title);
        const fields={concept,lesson:row.lesson,domain:'grammar',stage,explanation:row.explanation};
        const targetIds=new Set();
        for(const target of row.recognition){cfFields(target,['id','prompt','correct','distractors','hint'],path);if(!cfSlug(target.id)||targetIds.has(target.id)||!cfText(target.prompt,480)||!cfText(target.hint,240))cfFail(path,'invalid recognition target');targetIds.add(target.id);const exerciseId='@kf:'+concept+'.'+target.id;put({...fields,id:exerciseId,type:'choice',skill:'recognition',format:'choice',prompt:target.prompt,hint:target.hint,difficulty:2,...cfOptions(exerciseId,target.correct,target.distractors,path)},concept);}
        for(const target of row.production){cfFields(target,['id','prompt','answers','hint'],path);if(!cfSlug(target.id)||targetIds.has(target.id)||!cfText(target.prompt,480)||!cfText(target.hint,240)||!cfArray(target.answers,16)||!target.answers.length||target.answers.some(a=>!cfText(a)||!/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(a))||new Set(target.answers.map(cfKey)).size!==target.answers.length)cfFail(path,'invalid production target');targetIds.add(target.id);put({...fields,id:'@kf:'+concept+'.'+target.id,type:'recall',skill:'production',format:'text',prompt:target.prompt,hint:target.hint,normalizer:'ja',difficulty:3,answers:target.answers},concept);}
      }
      const addText=(row,kind)=>{
        const {id,path}=reserve(pack,row,kind);cfFields(row,kind==='dialogue'?['id','lesson','title','turns','translation','questions']:['id','lesson','title','japanese','translation','questions'],path);
        if(!cfText(row.title)||!cfText(row.translation,1000)||!cfArray(row.questions,6)||!row.questions.length)cfFail(path,'invalid reading metadata');
        if(kind==='dialogue'&&(!cfArray(row.turns,8)||row.turns.length<2||row.turns.some(t=>!t||Object.keys(t).some(k=>!['speaker','japanese','translation'].includes(k))||!cfText(t.speaker,30)||!cfText(t.japanese,100)||!cfText(t.translation,200)||!/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(t.japanese))))cfFail(path,'invalid dialogue turns');
        if(pack.readingEvidence==='verbatim'&&kind==='dialogue'&&row.translation!==row.turns.map(t=>t.speaker+': '+t.translation).join('\n'))cfFail(path,'dialogue translation must agree with turns');
        const japanese=kind==='dialogue'?row.turns.map(t=>t.speaker+'：'+t.japanese).join('\n'):row.japanese;
        if(!cfText(japanese,320)||!/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(japanese))cfFail(path,'invalid reading');
        const concept='cf.'+id,stage=cfStage([japanese,...row.questions.flatMap(q=>[q?.prompt||'',q?.correct||'',...(Array.isArray(q?.distractors)?q.distractors:[])])],undefined,path),questionIds=new Set();
        cfStage([row.title,row.translation,...row.questions.map(q=>q?.evidence||''),...(kind==='dialogue'?row.turns.flatMap(t=>[t.speaker,t.translation]):[])],stage,path);
        const record=cfFreeze({id:concept,sourceId:row.id,lesson:row.lesson,title:row.title,japanese,translation:row.translation,stage,pack:pack.id,...(kind==='dialogue'?{turns:row.turns.map(t=>({...t}))}:{})});(kind==='dialogue'?dialogs:passages).push(record);labels.set(concept,row.title);
        for(const q of row.questions){cfFields(q,['id','prompt','correct','distractors','evidence'],path);if(!cfSlug(q.id)||questionIds.has(q.id)||!cfText(q.prompt,160)||!cfText(q.evidence,240))cfFail(path,'invalid reading question');if(pack.readingEvidence==='verbatim'&&(!/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(q.evidence)||!(kind==='dialogue'?row.turns.some(t=>t.japanese.includes(q.evidence)):japanese.includes(q.evidence))))cfFail(path,'reading evidence must quote exact source text');questionIds.add(q.id);const exerciseId='@kf:'+concept+'.'+q.id;put({id:exerciseId,type:'reading',domain:'reading',concept,lesson:row.lesson,stage,skill:'recognition',format:'choice',prompt:japanese+'\n'+q.prompt,hint:'Busca la información explícita en '+(kind==='dialogue'?'el diálogo.':'el texto.'),explanation:q.evidence,difficulty:Math.min(3,1+Math.floor((row.lesson-1)/4)),...cfOptions(exerciseId,q.correct,q.distractors,path)},concept);}
      };
      for(const row of pack.passages||[])addText(row,'passage');for(const row of pack.dialogues||[])addText(row,'dialogue');
      for(const row of pack.audio||[]){
        const {id,path}=reserve(pack,row,'audio');cfFields(row,['id','lesson','title','japanese','translation','questions'],path);
        if(!cfText(row.title)||!cfText(row.japanese,160)||!/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(row.japanese)||!cfText(row.translation,400)||!cfArray(row.questions,4)||!row.questions.length)cfFail(path,'invalid audio metadata');
        const concept='cf.'+id,stage=cfStage([row.japanese,...row.questions.flatMap(q=>[q?.prompt||'',q?.correct||'',...(Array.isArray(q?.distractors)?q.distractors:[])])],undefined,path),seen=new Set();
        cfStage([row.title,row.translation,...row.questions.map(q=>q?.evidence||'')],stage,path);
        const record=cfFreeze({id:concept,sourceId:row.id,lesson:row.lesson,title:row.title,japanese:row.japanese,translation:row.translation,stage,pack:pack.id});audio.push(record);labels.set(concept,row.title);
        for(const q of row.questions){cfFields(q,['id','prompt','correct','distractors','evidence'],path);if(!cfSlug(q.id)||seen.has(q.id)||!cfText(q.prompt,300)||!cfText(q.evidence,240)||cfKey(q.prompt).includes(cfKey(row.japanese)))cfFail(path,'invalid or transcript-leaking audio question');seen.add(q.id);const exerciseId='@kf:'+concept+'.'+q.id;put({id:exerciseId,type:'listening',domain:'listening',concept,lesson:row.lesson,stage,skill:'recognition',format:'choice',audioText:row.japanese,prompt:'Escucha · '+row.title+'\n'+q.prompt,hint:'Transcripción: '+row.japanese,explanation:q.evidence+' '+row.translation,difficulty:Math.min(3,1+Math.floor((row.lesson-1)/4)),...cfOptions(exerciseId,q.correct,q.distractors,path)},concept);}
      }
      for(const row of pack.sounds||[]){
        const {id,path}=reserve(pack,row,'sound');cfFields(row,['id','lesson','reading','meaning','contrast','contrastMeaning'],path);
        if(!cfKana(row.reading)||!cfKana(row.contrast)||cfKey(row.reading)===cfKey(row.contrast)||!cfText(row.meaning)||!cfText(row.contrastMeaning)||cfKey(row.meaning)===cfKey(row.contrastMeaning))cfFail(path,'invalid written sound contrast');
        const a=analyzeKana(row.reading),b=analyzeKana(row.contrast);if(!a.complete||!b.complete)cfFail(path,'unsupported kana contrast');
        const concept='cf.'+id,stage=cfStage([row.reading,row.contrast],undefined,path),record=cfFreeze({id:concept,sourceId:row.id,lesson:row.lesson,title:row.reading+' / '+row.contrast,reading:row.reading,meaning:row.meaning,contrast:row.contrast,contrastMeaning:row.contrastMeaning,moras:a.moraCount,contrastMoras:b.moraCount,stage,pack:pack.id});sounds.push(record);labels.set(concept,record.title);
        cfStage([row.meaning,row.contrastMeaning],stage,path);
        const prompt='Contraste escrito: ¿qué palabra significa «'+row.meaning+'»?',explanation=row.reading+' = '+row.meaning+'; '+row.contrast+' = '+row.contrastMeaning+'.';
        const options=cfHash(concept)%2?[{id:'a',label:row.reading},{id:'b',label:row.contrast}]:[{id:'b',label:row.contrast},{id:'a',label:row.reading}];
        put({id:'@kf:'+concept+'.contrast',type:'choice',concept,lesson:row.lesson,stage,skill:'recognition',format:'choice',prompt,explanation,hint:'Compara los signos y la longitud.',options,answers:['a'],difficulty:1},concept);
        put({id:'@kf:'+concept+'.mora',type:'mora',concept,lesson:row.lesson,stage,skill:'production',format:'text',prompt:'Cuenta las moras de '+row.reading+' ('+row.meaning+').',explanation:a.tokens.map(t=>t.glyph).join(' + ')+': '+a.moraCount+' moras.',hint:'La っ pequeña y la ん cuentan una mora; una combinación con ゃ/ゅ/ょ pequeña cuenta como una sola.',normalizer:'number',answers:[String(a.moraCount)],difficulty:2},concept);
      }
      for(const row of pack.kanji||[]){
        const {id,path}=reserve(pack,row,'kanji');cfFields(row,['id','lesson','glyph','meaning','examples','distractors'],path);
        if(typeof row.glyph!=='string'||!/^\p{Script=Han}$/u.test(row.glyph)||!cfText(row.meaning)||!cfArray(row.examples,2)||row.examples.length!==2)cfFail(path,'invalid contextual kanji record');
        for(const ex of row.examples){cfFields(ex,['written','reading','meaning'],path);if(!cfText(ex.written,40)||!ex.written.includes(row.glyph)||!cfKana(ex.reading)||!cfText(ex.meaning))cfFail(path,'kanji example must contain the focus glyph and an explicit kana reading');}
        const concept='cf.'+id;if(kanji.some(k=>k.glyph===row.glyph))cfFail(path,'duplicate focus kanji');const [a,b]=row.examples;
        if(a.written===b.written)cfFail(path,'two different contextual words required');
        if(!cfArray(row.distractors,3)||row.distractors.length<2||row.distractors.some(x=>!cfKana(x)))cfFail(path,'kanji distractors must be kana readings');
        const record=cfFreeze({id:concept,sourceId:row.id,lesson:row.lesson,title:row.glyph,meaning:row.meaning,glyph:row.glyph,examples:row.examples.map(ex=>({...ex})),stage:'expanded',pack:pack.id});kanji.push(record);labels.set(concept,row.glyph+' · '+row.meaning);
        const fields={type:'vocabulary',concept,lesson:row.lesson,domain:'vocabulary',stage:'expanded',hint:'Recuerda la lectura de la palabra completa, no una lectura aislada del carácter.'};
        const key='@kf:'+concept+'.reading';put({...fields,id:key,skill:'recognition',format:'choice',prompt:'Kanji '+row.glyph+' · ¿Cómo se lee '+a.written+' («'+a.meaning+'»)?',explanation:a.written+' se lee '+a.reading+'.',difficulty:2,...cfOptions(key,a.reading,row.distractors,path)},concept);
        put({...fields,id:'@kf:'+concept+'.recall',skill:'production',format:'text',prompt:'Kanji '+row.glyph+' · Escribe en kana la lectura de '+b.written+' («'+b.meaning+'»).',explanation:b.written+' se lee '+b.reading+'.',difficulty:2,normalizer:'ja',answers:[b.reading]},concept);
      }
      // Guided explanations are study records, never exercise or mastery targets.
      for(const row of pack.guides||[]){
        const {id,path}=reserve(pack,row,'guide');
        cfFields(row,['id','lesson','concept','goal','pattern','explanation','pitfall','examples'],path);
        const anchor=curriculumIndex.find(c=>c.id===row.concept&&c.lesson===row.lesson);
        if(!anchor||guideAnchors.has(anchor.id)||!cfText(row.goal,180)||!cfText(row.pattern,240)||!cfText(row.explanation,650)||!cfText(row.pitfall,300)||!cfArray(row.examples,2)||row.examples.length!==2)cfFail(path,'invalid, duplicate or unscoped guide');
        for(const ex of row.examples){
          cfFields(ex,['japanese','translation','focus','note'],path);
          if(!cfText(ex.japanese,140)||!/[\p{Script=Hiragana}]/u.test(ex.japanese)||!cfText(ex.translation,200)||!cfText(ex.focus,80)||!/[\p{Script=Hiragana}]/u.test(ex.focus)||!ex.japanese.includes(ex.focus)||!cfText(ex.note,240)||guideExamples.has(cfKey(ex.japanese)))cfFail(path,'invalid example, focus or duplicate study example');
          guideExamples.add(cfKey(ex.japanese));
        }
        // Every guide accompanies a beginner anchor; all displayed fields are checked.
        cfStage([anchor.label,row.goal,row.pattern,row.explanation,row.pitfall,...row.examples.flatMap(ex=>[ex.japanese,ex.translation,ex.focus,ex.note])],'beginner',path);
        guideAnchors.add(anchor.id);
        const record=cfFreeze({id:'cf.'+id,sourceId:row.id,pack:pack.id,lesson:row.lesson,concept:anchor.id,title:anchor.label,stage:'beginner',goal:row.goal,pattern:row.pattern,explanation:row.explanation,pitfall:row.pitfall,examples:row.examples.map(ex=>({...ex}))});
        guides.push(record);labels.set(record.id,record.title);
      }
      for(const row of pack.revisions||[]){
        const {id,path}=reserve(pack,row,'revision');
        cfFields(row,['id','lesson','replaces','reason','prompt','hint','explanation','correct','distractors','answers'],path);
        const old=itemIndex.get(row.replaces);
        if(!old||retired.has(old.id)||variantMeta.has(old.id)||variantSources.has(old.id)||old.lesson!==row.lesson||!['choice','text'].includes(old.format)||!cfText(row.reason,240)||!cfText(row.prompt,480)||!cfText(row.hint,240)||!cfText(row.explanation,400))cfFail(path,'invalid revision or target');
        const exerciseId='@kf:cf.'+id;
        let answer;
        if(old.format==='choice'){
          if(row.answers!==undefined)cfFail(path,'choice revision requires option labels');
          answer=cfOptions(exerciseId,row.correct,row.distractors,path);
        }else{
          if(row.correct!==undefined||row.distractors!==undefined||!cfArray(row.answers,16)||!row.answers.length||row.answers.some(a=>!cfText(a))||new Set(row.answers.map(cfKey)).size!==row.answers.length)cfFail(path,'invalid revised text answers');
          answer={answers:row.answers};
        }
        cfStage([row.prompt,row.hint,row.explanation,...(answer.options||[]).map(o=>o.label),...answer.answers],old.stage,path);
        put({...old,id:exerciseId,prompt:row.prompt,hint:row.hint,explanation:row.explanation,...answer},origins.get(old.id));
        retired.set(old.id,Object.freeze({from:old.id,to:exerciseId,reason:row.reason}));
      }
      // Context variants are independent prompts, not changes to an old target.
      // Restrict the first version to known grammar choice/text source targets.
      for(const row of pack.variants||[]){
        const {id,path}=reserve(pack,row,'variant');
        cfFields(row,['id','lesson','of','prompt','hint','explanation','correct','distractors','answers'],path);
        const old=itemIndex.get(row.of);
        if(!old||retired.has(old.id)||variantMeta.has(old.id)||old.lesson!==row.lesson||old.domain!=='grammar'||!['choice','text'].includes(old.format)||!cfText(row.prompt,480)||!cfText(row.hint,240)||!cfText(row.explanation,400))cfFail(path,'invalid variant source or metadata');
        const exerciseId='@kf:cf.'+id;
        let answer;
        if(old.format==='choice'){
          if(row.answers!==undefined)cfFail(path,'choice variant requires option labels');
          answer=cfOptions(exerciseId,row.correct,row.distractors,path);
        }else{
          if(row.correct!==undefined||row.distractors!==undefined||!cfArray(row.answers,16)||!row.answers.length||row.answers.some(a=>!cfText(a)||!/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(a))||new Set(row.answers.map(cfKey)).size!==row.answers.length)cfFail(path,'invalid variant text answers');
          answer={answers:row.answers};
        }
        cfStage([row.prompt,row.hint,row.explanation,...(answer.options||[]).map(o=>o.label),...answer.answers],old.stage,path);
        put({...old,id:exerciseId,prompt:row.prompt,hint:row.hint,explanation:row.explanation,...answer},origins.get(old.id));
        variantMeta.set(exerciseId,Object.freeze({id:exerciseId,of:old.id,concept:old.concept,lesson:old.lesson,stage:old.stage,skill:old.skill}));
        variantSources.add(old.id);
      }
    }
    // Validate all learner-facing exercise fields after append-only revisions.
    // Retired targets remain replayable, even if an old editorial issue was fixed.
    for(const e of items)if(!retired.has(e.id))cfStage([e.prompt,e.hint,e.explanation,e.audioText||'',...e.answers,...(e.options||[]).map(o=>o.label)],e.stage,e.id);
    // Same-lesson references are allowed but may not form dependency cycles.
    const graph=new Map(concepts.map(c=>[c.id,c.prerequisites])),visiting=new Set(),visited=new Set();
    function visit(id){if(visiting.has(id))cfFail(id,'cyclic prerequisite');if(visited.has(id)||!graph.has(id))return;visiting.add(id);for(const dep of graph.get(id))visit(dep);visiting.delete(id);visited.add(id);}for(const id of graph.keys())visit(id);
    function select(rows,{stage='beginner',lesson,concept}={}){if(!['beginner','expanded','both'].includes(stage)||lesson!==undefined&&!cfLesson(lesson)||concept!==undefined&&!identifier(concept))throw new RangeError('Invalid content selection');return rows.filter(r=>(stage!=='beginner'||r.stage==='beginner')&&(lesson===undefined||r.lesson===lesson)&&(concept===undefined||(r.concept||r.id)===concept));}
    const list=filter=>select(items,filter),activeList=filter=>list(filter).filter(e=>!retired.has(e.id));
    const lookup=new Map([...words,...concepts,...passages,...dialogs,...audio,...sounds,...kanji,...guides].map(r=>[r.id,r]));
    const coverage=({stage='expanded'}={})=>Array.from({length:12},(_,i)=>{const lesson=i+1,f={stage,lesson};const exercises=activeList(f);return {lesson,words:select(words,f).length,concepts:select(concepts,f).length,passages:select(passages,f).length,dialogues:select(dialogs,f).length,audio:select(audio,f).length,sounds:select(sounds,f).length,kanji:select(kanji,f).length,guides:select(guides,f).length,exercises:exercises.length,recognition:exercises.filter(e=>e.skill==='recognition').length,production:exercises.filter(e=>e.skill==='production').length};});
    return Object.freeze({schema:contentSchema,packs:()=>packMeta.slice(),catalogue:list,activeCatalogue:activeList,isRetired:id=>retired.has(id),revisions:()=>[...retired.values()],variants:filter=>select([...variantMeta.values()],filter),variantOf:id=>variantMeta.get(id)||null,words:filter=>select(words,filter),concepts:filter=>select(concepts,filter),passages:filter=>select(passages,filter),dialogues:filter=>select(dialogs,filter),audio:filter=>select(audio,filter),sounds:filter=>select(sounds,filter),kanji:filter=>select(kanji,filter),guides:filter=>select(guides,filter),audioManifest:filter=>[...new Set(select(audio,filter).map(r=>r.japanese))],record:id=>lookup.get(id)||null,label:id=>labels.get(id)||null,origin:id=>origins.get(id)||null,coverage});
  }
  // @CONTENT_PACKS_START@
  const contentPacks=[{"schema":1,"id":"p090","title":"Content Factory · Presentaciones","words":[{"id":"office","lesson":1,"category":"places","reading":"じむしょ","written":"事務所","meaning":"oficina administrativa"},{"id":"reception","lesson":1,"category":"places","reading":"うけつけ","written":"受付","meaning":"recepción (mostrador)"},{"id":"visitor","lesson":1,"category":"people","reading":"おきゃくさん","written":"お客さん","meaning":"cliente o visitante"},{"id":"surname","lesson":1,"category":"people","reading":"みょうじ","written":"名字","meaning":"apellido"},{"id":"age","lesson":1,"category":"people","reading":"ねんれい","written":"年齢","meaning":"edad"},{"id":"address","lesson":1,"category":"people","reading":"じゅうしょ","written":"住所","meaning":"dirección postal"},{"id":"nationality","lesson":1,"category":"people","reading":"こくせき","written":"国籍","meaning":"nacionalidad"},{"id":"occupation","lesson":1,"category":"people","reading":"しょくぎょう","written":"職業","meaning":"profesión"},{"id":"teacher","lesson":1,"category":"people","reading":"きょうし","written":"教師","meaning":"docente (profesión)"},{"id":"student-school","lesson":1,"category":"people","reading":"せいと","written":"生徒","meaning":"alumno de una escuela"},{"id":"classmate","lesson":1,"category":"people","reading":"どうきゅうせい","written":"同級生","meaning":"compañero de clase"},{"id":"greeting","lesson":1,"category":"expressions","reading":"あいさつ","written":"挨拶","meaning":"saludo"}],"concepts":[{"id":"greetings","lesson":1,"title":"Saludos según el momento","explanation":"おはようございます es un saludo de mañana; こんにちは se usa comúnmente durante el día; こんばんは, por la tarde-noche.","prerequisites":["g1.l01.identity"],"recognition":[{"id":"r","prompt":"Llegas a clase a las ocho de la mañana. ¿Qué saludo cortés usarías?","correct":"おはようございます","distractors":["こんばんは","おやすみなさい"],"hint":"Saludas al empezar la mañana."}],"production":[{"id":"p","prompt":"Escribe el saludo de tarde-noche que empieza por こん:","answers":["こんばんは"],"hint":"Termina en は, que se pronuncia wa."}]}],"passages":[{"id":"office-card","lesson":1,"title":"Una tarjeta de presentación","japanese":"わたしは さとうです。きょうしです。","translation":"Soy Sato. Soy docente.","questions":[{"id":"job","prompt":"¿Cuál es su profesión?","correct":"Docente","distractors":["Médico","Estudiante"],"evidence":"きょうしです: es docente."}]}]},{"schema":1,"id":"p100","title":"Ampliación curricular N5 · vocabulario","words":[{"id":"japanese-person","lesson":1,"category":"people","reading":"にほんじん","written":"日本人","meaning":"persona japonesa"},{"id":"foreigner","lesson":1,"category":"people","reading":"がいこくじん","written":"外国人","meaning":"persona extranjera"},{"id":"adult","lesson":1,"category":"people","reading":"おとな","written":"大人","meaning":"adulto"},{"id":"child","lesson":1,"category":"people","reading":"こども","written":"子供","meaning":"niño"},{"id":"boy","lesson":1,"category":"people","reading":"おとこのこ","written":"男の子","meaning":"niño varón"},{"id":"girl","lesson":1,"category":"people","reading":"おんなのこ","written":"女の子","meaning":"niña"},{"id":"man","lesson":1,"category":"people","reading":"おとこのひと","written":"男の人","meaning":"hombre"},{"id":"woman","lesson":1,"category":"people","reading":"おんなのひと","written":"女の人","meaning":"mujer"},{"id":"person","lesson":1,"category":"people","reading":"ひと","written":"人","meaning":"persona"},{"id":"parents","lesson":1,"category":"people","reading":"りょうしん","written":"両親","meaning":"padres (ambos)"},{"id":"family-older","lesson":1,"category":"people","reading":"おにいさん","written":"お兄さん","meaning":"hermano mayor de otra persona"},{"id":"older-sister-other","lesson":1,"category":"people","reading":"おねえさん","written":"お姉さん","meaning":"hermana mayor de otra persona"},{"id":"father-other","lesson":1,"category":"people","reading":"おとうさん","written":"お父さん","meaning":"padre de otra persona"},{"id":"mother-other","lesson":1,"category":"people","reading":"おかあさん","written":"お母さん","meaning":"madre de otra persona"},{"id":"highschool","lesson":1,"category":"school","reading":"こうこう","written":"高校","meaning":"instituto de secundaria superior"},{"id":"school","lesson":1,"category":"school","reading":"がっこう","written":"学校","meaning":"escuela"},{"id":"primary-school","lesson":1,"category":"school","reading":"しょうがっこう","written":"小学校","meaning":"escuela primaria"},{"id":"middle-school","lesson":1,"category":"school","reading":"ちゅうがっこう","written":"中学校","meaning":"escuela secundaria inferior"},{"id":"university-student","lesson":1,"category":"school","reading":"だいがくせい","written":"大学生","meaning":"estudiante universitario"},{"id":"first-year","lesson":1,"category":"school","reading":"いちねんせい","written":"一年生","meaning":"alumno de primer curso"},{"id":"second-year","lesson":1,"category":"school","reading":"にねんせい","written":"二年生","meaning":"alumno de segundo curso"},{"id":"third-year","lesson":1,"category":"school","reading":"さんねんせい","written":"三年生","meaning":"alumno de tercer curso"},{"id":"fourth-year","lesson":1,"category":"school","reading":"よねんせい","written":"四年生","meaning":"alumno de cuarto curso"},{"id":"language","lesson":1,"category":"school","reading":"ことば","written":"言葉","meaning":"palabra o lenguaje"},{"id":"english","lesson":1,"category":"school","reading":"えいご","written":"英語","meaning":"inglés (idioma)"},{"id":"german","lesson":2,"category":"school","reading":"ドイツご","written":"ドイツ語","meaning":"alemán (idioma)","note":"El nombre del país se escribe normalmente en katakana."},{"id":"chinese","lesson":1,"category":"school","reading":"ちゅうごくご","written":"中国語","meaning":"chino (idioma)"},{"id":"thank-you","lesson":1,"category":"greetings","reading":"ありがとう","written":"ありがとう","meaning":"gracias (informal)"},{"id":"excuse-me","lesson":1,"category":"greetings","reading":"すみません","written":"すみません","meaning":"disculpe o perdón"},{"id":"hello-day","lesson":1,"category":"greetings","reading":"こんにちは","written":"こんにちは","meaning":"hola (durante el día)"},{"id":"good-evening","lesson":1,"category":"greetings","reading":"こんばんは","written":"こんばんは","meaning":"buenas tardes-noches (saludo)"},{"id":"goodnight","lesson":1,"category":"greetings","reading":"おやすみなさい","written":"おやすみなさい","meaning":"buenas noches (al despedirse para dormir)"},{"id":"pleased","lesson":1,"category":"greetings","reading":"はじめまして","written":"初めまして","meaning":"mucho gusto (primera presentación)"},{"id":"yes","lesson":1,"category":"greetings","reading":"はい","written":"はい","meaning":"sí (respuesta afirmativa)"},{"id":"no","lesson":1,"category":"greetings","reading":"いいえ","written":"いいえ","meaning":"no (respuesta negativa)"},{"id":"welcome-back","lesson":1,"category":"greetings","reading":"おかえりなさい","written":"お帰りなさい","meaning":"bienvenido a casa (al regresar alguien)"},{"id":"see-you","lesson":1,"category":"greetings","reading":"またあした","written":"また明日","meaning":"hasta mañana"},{"id":"one","lesson":1,"category":"numbers","reading":"いち","written":"一","meaning":"uno (número)"},{"id":"two","lesson":1,"category":"numbers","reading":"に","written":"二","meaning":"dos (número)"},{"id":"three","lesson":1,"category":"numbers","reading":"さん","written":"三","meaning":"tres (número)"},{"id":"four","lesson":1,"category":"numbers","reading":"よん","written":"四","meaning":"cuatro (número)","alternatives":["し"]},{"id":"five","lesson":1,"category":"numbers","reading":"ご","written":"五","meaning":"cinco (número)"},{"id":"six","lesson":1,"category":"numbers","reading":"ろく","written":"六","meaning":"seis (número)"},{"id":"seven","lesson":1,"category":"numbers","reading":"なな","written":"七","meaning":"siete (número)","alternatives":["しち"]},{"id":"eight","lesson":1,"category":"numbers","reading":"はち","written":"八","meaning":"ocho (número)"},{"id":"nine","lesson":1,"category":"numbers","reading":"きゅう","written":"九","meaning":"nueve (número)","alternatives":["く"]},{"id":"ten","lesson":1,"category":"numbers","reading":"じゅう","written":"十","meaning":"diez (número)"},{"id":"pencil","lesson":2,"category":"objects","reading":"えんぴつ","written":"鉛筆","meaning":"lápiz"},{"id":"eraser","lesson":2,"category":"objects","reading":"けしごむ","written":"消しゴム","meaning":"goma de borrar"},{"id":"paper","lesson":2,"category":"objects","reading":"かみ","written":"紙","meaning":"papel"},{"id":"textbook","lesson":2,"category":"objects","reading":"きょうかしょ","written":"教科書","meaning":"libro de texto"},{"id":"dictionary","lesson":2,"category":"objects","reading":"じしょ","written":"辞書","meaning":"diccionario"},{"id":"letter-envelope","lesson":2,"category":"objects","reading":"ふうとう","written":"封筒","meaning":"sobre para carta"},{"id":"box","lesson":2,"category":"objects","reading":"はこ","written":"箱","meaning":"caja"},{"id":"key","lesson":2,"category":"objects","reading":"かぎ","written":"鍵","meaning":"llave"},{"id":"umbrella-fold","lesson":2,"category":"objects","reading":"おりたたみがさ","written":"折り畳み傘","meaning":"paraguas plegable"},{"id":"wallet-coin","lesson":2,"category":"objects","reading":"こぜに","written":"小銭","meaning":"monedas sueltas"},{"id":"newspaper","lesson":2,"category":"objects","reading":"しんぶん","written":"新聞","meaning":"periódico"},{"id":"magazine","lesson":2,"category":"objects","reading":"ざっし","written":"雑誌","meaning":"revista"},{"id":"shoes-indoor","lesson":2,"category":"objects","reading":"うわばき","written":"上履き","meaning":"calzado de interior"},{"id":"handkerchief","lesson":2,"category":"objects","reading":"ハンカチ","written":"ハンカチ","meaning":"pañuelo de tela"},{"id":"glasses","lesson":2,"category":"objects","reading":"めがね","written":"眼鏡","meaning":"gafas"},{"id":"clothes","lesson":2,"category":"objects","reading":"ふく","written":"服","meaning":"ropa o prendas de vestir"},{"id":"socks","lesson":2,"category":"objects","reading":"くつした","written":"靴下","meaning":"calcetines"},{"id":"suit","lesson":2,"category":"objects","reading":"せびろ","written":"背広","meaning":"traje masculino de chaqueta","note":"También se usa el préstamo スーツ."},{"id":"button","lesson":2,"category":"objects","reading":"ボタン","written":"ボタン","meaning":"botón de ropa"},{"id":"bag-backpack","lesson":2,"category":"objects","reading":"リュック","written":"リュック","meaning":"mochila (préstamo informal)"},{"id":"money","lesson":2,"category":"shopping","reading":"おかね","written":"お金","meaning":"dinero"},{"id":"hundred","lesson":2,"category":"shopping","reading":"ひゃく","written":"百","meaning":"cien"},{"id":"thousand","lesson":2,"category":"shopping","reading":"せん","written":"千","meaning":"mil"},{"id":"ten-thousand","lesson":2,"category":"shopping","reading":"まん","written":"万","meaning":"diez mil"},{"id":"price","lesson":2,"category":"shopping","reading":"ねだん","written":"値段","meaning":"precio"},{"id":"sale","lesson":2,"category":"shopping","reading":"うりば","written":"売り場","meaning":"sección de ventas"},{"id":"shop-assistant","lesson":2,"category":"shopping","reading":"てんいん","written":"店員","meaning":"dependiente de tienda"},{"id":"bread-shop","lesson":2,"category":"shopping","reading":"パンや","written":"パン屋","meaning":"panadería"},{"id":"bookstore","lesson":2,"category":"shopping","reading":"ほんや","written":"本屋","meaning":"librería"},{"id":"florist","lesson":2,"category":"shopping","reading":"はなや","written":"花屋","meaning":"floristería"},{"id":"package","lesson":2,"category":"shopping","reading":"ふくろ","written":"袋","meaning":"bolsa (envase)"},{"id":"change","lesson":2,"category":"shopping","reading":"おつり","written":"お釣り","meaning":"cambio que devuelve el vendedor"},{"id":"pen","lesson":2,"category":"loanwords","reading":"ペン","written":"ペン","meaning":"bolígrafo"},{"id":"notebook","lesson":2,"category":"loanwords","reading":"ノート","written":"ノート","meaning":"cuaderno (préstamo)"},{"id":"shirt","lesson":2,"category":"loanwords","reading":"シャツ","written":"シャツ","meaning":"camisa"},{"id":"coat","lesson":2,"category":"loanwords","reading":"コート","written":"コート","meaning":"abrigo"},{"id":"sweater","lesson":2,"category":"loanwords","reading":"セーター","written":"セーター","meaning":"jersey"},{"id":"skirt","lesson":2,"category":"loanwords","reading":"スカート","written":"スカート","meaning":"falda"},{"id":"trousers","lesson":2,"category":"loanwords","reading":"ズボン","written":"ズボン","meaning":"pantalones"},{"id":"camera","lesson":2,"category":"loanwords","reading":"カメラ","written":"カメラ","meaning":"cámara fotográfica"},{"id":"computer","lesson":2,"category":"loanwords","reading":"パソコン","written":"パソコン","meaning":"ordenador personal"},{"id":"television","lesson":2,"category":"loanwords","reading":"テレビ","written":"テレビ","meaning":"televisor"},{"id":"radio","lesson":2,"category":"loanwords","reading":"ラジオ","written":"ラジオ","meaning":"radio (aparato)"},{"id":"wake","lesson":3,"category":"routine","reading":"おきる","written":"起きる","meaning":"levantarse de la cama"},{"id":"sleep","lesson":3,"category":"routine","reading":"ねる","written":"寝る","meaning":"acostarse o dormir"},{"id":"eat","lesson":3,"category":"routine","reading":"たべる","written":"食べる","meaning":"comer"},{"id":"drink","lesson":3,"category":"routine","reading":"のむ","written":"飲む","meaning":"beber"},{"id":"read","lesson":3,"category":"routine","reading":"よむ","written":"読む","meaning":"leer"},{"id":"write","lesson":3,"category":"routine","reading":"かく","written":"書く","meaning":"escribir"},{"id":"listen","lesson":3,"category":"routine","reading":"きく","written":"聞く","meaning":"escuchar o preguntar"},{"id":"watch","lesson":3,"category":"routine","reading":"みる","written":"見る","meaning":"ver o mirar"},{"id":"speak","lesson":3,"category":"routine","reading":"はなす","written":"話す","meaning":"hablar"},{"id":"study-verb","lesson":3,"category":"routine","reading":"べんきょうする","written":"勉強する","meaning":"estudiar"},{"id":"work","lesson":3,"category":"routine","reading":"はたらく","written":"働く","meaning":"trabajar"},{"id":"rest-verb","lesson":3,"category":"routine","reading":"やすむ","written":"休む","meaning":"descansar o faltar"},{"id":"play","lesson":3,"category":"routine","reading":"あそぶ","written":"遊ぶ","meaning":"jugar o divertirse"},{"id":"run","lesson":3,"category":"routine","reading":"はしる","written":"走る","meaning":"correr"},{"id":"walk","lesson":3,"category":"routine","reading":"あるく","written":"歩く","meaning":"caminar"},{"id":"swim","lesson":3,"category":"routine","reading":"およぐ","written":"泳ぐ","meaning":"nadar"},{"id":"buy","lesson":3,"category":"routine","reading":"かう","written":"買う","meaning":"comprar"},{"id":"return","lesson":3,"category":"routine","reading":"かえる","written":"帰る","meaning":"volver a casa"},{"id":"go","lesson":3,"category":"routine","reading":"いく","written":"行く","meaning":"ir"},{"id":"come","lesson":3,"category":"routine","reading":"くる","written":"来る","meaning":"venir"},{"id":"do","lesson":3,"category":"routine","reading":"する","written":"する","meaning":"hacer"},{"id":"breakfast","lesson":3,"category":"food","reading":"あさごはん","written":"朝ご飯","meaning":"desayuno"},{"id":"lunch","lesson":3,"category":"food","reading":"ひるごはん","written":"昼ご飯","meaning":"comida del mediodía"},{"id":"dinner","lesson":3,"category":"food","reading":"ばんごはん","written":"晩ご飯","meaning":"cena"},{"id":"tea","lesson":3,"category":"food","reading":"おちゃ","written":"お茶","meaning":"té japonés"},{"id":"milk","lesson":3,"category":"food","reading":"ぎゅうにゅう","written":"牛乳","meaning":"leche de vaca"},{"id":"fruit","lesson":3,"category":"food","reading":"くだもの","written":"果物","meaning":"fruta"},{"id":"apple","lesson":3,"category":"food","reading":"りんご","written":"林檎","meaning":"manzana"},{"id":"mandarin","lesson":3,"category":"food","reading":"みかん","written":"蜜柑","meaning":"mandarina"},{"id":"banana","lesson":3,"category":"food","reading":"バナナ","written":"バナナ","meaning":"plátano"},{"id":"coffee","lesson":3,"category":"food","reading":"コーヒー","written":"コーヒー","meaning":"café"},{"id":"bread","lesson":3,"category":"food","reading":"パン","written":"パン","meaning":"pan"},{"id":"juice","lesson":3,"category":"food","reading":"ジュース","written":"ジュース","meaning":"zumo"},{"id":"rice-raw","lesson":3,"category":"food","reading":"こめ","written":"米","meaning":"arroz sin cocer"},{"id":"egg","lesson":3,"category":"food","reading":"たまご","written":"卵","meaning":"huevo"},{"id":"sweets","lesson":3,"category":"food","reading":"おかし","written":"お菓子","meaning":"dulces o aperitivos"},{"id":"every-morning","lesson":3,"category":"time","reading":"まいあさ","written":"毎朝","meaning":"todas las mañanas"},{"id":"every-night","lesson":3,"category":"time","reading":"まいばん","written":"毎晩","meaning":"todas las noches"},{"id":"now","lesson":3,"category":"time","reading":"いま","written":"今","meaning":"ahora"},{"id":"morning-am","lesson":3,"category":"time","reading":"ごぜん","written":"午前","meaning":"antes del mediodía (a. m.)"},{"id":"afternoon-pm","lesson":3,"category":"time","reading":"ごご","written":"午後","meaning":"después del mediodía (p. m.)"},{"id":"half","lesson":3,"category":"time","reading":"はん","written":"半","meaning":"media hora (tras una hora)"},{"id":"timing","lesson":3,"category":"time","reading":"じかん","written":"時間","meaning":"tiempo o duración en horas"},{"id":"minute","lesson":3,"category":"time","reading":"いっぷん","written":"一分","meaning":"un minuto (duración)"},{"id":"sunday","lesson":3,"category":"time","reading":"にちようび","written":"日曜日","meaning":"domingo"},{"id":"monday","lesson":3,"category":"time","reading":"げつようび","written":"月曜日","meaning":"lunes"},{"id":"tuesday","lesson":3,"category":"time","reading":"かようび","written":"火曜日","meaning":"martes"},{"id":"wednesday","lesson":3,"category":"time","reading":"すいようび","written":"水曜日","meaning":"miércoles"},{"id":"thursday","lesson":3,"category":"time","reading":"もくようび","written":"木曜日","meaning":"jueves"},{"id":"friday","lesson":3,"category":"time","reading":"きんようび","written":"金曜日","meaning":"viernes"},{"id":"saturday","lesson":3,"category":"time","reading":"どようび","written":"土曜日","meaning":"sábado"},{"id":"house","lesson":4,"category":"places","reading":"いえ","written":"家","meaning":"casa (edificio o vivienda)"},{"id":"home","lesson":4,"category":"places","reading":"うち","written":"家","meaning":"hogar propio"},{"id":"room","lesson":4,"category":"places","reading":"へや","written":"部屋","meaning":"habitación"},{"id":"kitchen","lesson":4,"category":"places","reading":"だいどころ","written":"台所","meaning":"cocina (estancia)"},{"id":"bath","lesson":4,"category":"places","reading":"おふろ","written":"お風呂","meaning":"baño o bañera"},{"id":"toilet-polite","lesson":4,"category":"places","reading":"おてあらい","written":"お手洗い","meaning":"aseo (forma cortés)"},{"id":"post-office","lesson":4,"category":"places","reading":"ゆうびんきょく","written":"郵便局","meaning":"oficina de correos"},{"id":"company","lesson":4,"category":"places","reading":"かいしゃ","written":"会社","meaning":"empresa"},{"id":"office-building","lesson":4,"category":"places","reading":"たてもの","written":"建物","meaning":"edificio"},{"id":"cinema","lesson":4,"category":"places","reading":"えいがかん","written":"映画館","meaning":"cine (local)"},{"id":"restaurant-jp","lesson":4,"category":"places","reading":"しょくどう","written":"食堂","meaning":"comedor o cantina"},{"id":"cafe","lesson":4,"category":"places","reading":"きっさてん","written":"喫茶店","meaning":"cafetería tradicional"},{"id":"embassy","lesson":4,"category":"places","reading":"たいしかん","written":"大使館","meaning":"embajada"},{"id":"airport","lesson":4,"category":"places","reading":"くうこう","written":"空港","meaning":"aeropuerto"},{"id":"police-box","lesson":4,"category":"places","reading":"こうばん","written":"交番","meaning":"puesto policial de barrio"},{"id":"intersection","lesson":4,"category":"places","reading":"こうさてん","written":"交差点","meaning":"cruce de calles"},{"id":"street","lesson":4,"category":"places","reading":"とおり","written":"通り","meaning":"calle"},{"id":"station-front","lesson":4,"category":"places","reading":"えきまえ","written":"駅前","meaning":"zona frente a la estación"},{"id":"inside","lesson":4,"category":"position","reading":"なか","written":"中","meaning":"dentro"},{"id":"outside","lesson":4,"category":"position","reading":"そと","written":"外","meaning":"fuera"},{"id":"behind","lesson":4,"category":"position","reading":"うしろ","written":"後ろ","meaning":"detrás"},{"id":"right","lesson":4,"category":"position","reading":"みぎ","written":"右","meaning":"derecha"},{"id":"left","lesson":4,"category":"position","reading":"ひだり","written":"左","meaning":"izquierda"},{"id":"nearby","lesson":4,"category":"position","reading":"ちかく","written":"近く","meaning":"cercanías (sustantivo)"},{"id":"between","lesson":4,"category":"position","reading":"あいだ","written":"間","meaning":"entre dos cosas"},{"id":"corner","lesson":4,"category":"position","reading":"かど","written":"角","meaning":"esquina"},{"id":"entrance-hall","lesson":4,"category":"position","reading":"げんかん","written":"玄関","meaning":"entrada de una vivienda"},{"id":"stairs","lesson":4,"category":"position","reading":"かいだん","written":"階段","meaning":"escaleras"},{"id":"floor","lesson":4,"category":"position","reading":"かい","written":"階","meaning":"planta de edificio (contador)"},{"id":"wall","lesson":4,"category":"position","reading":"かべ","written":"壁","meaning":"pared"},{"id":"ceiling","lesson":4,"category":"position","reading":"てんじょう","written":"天井","meaning":"techo interior"},{"id":"floor-surface","lesson":4,"category":"position","reading":"ゆか","written":"床","meaning":"suelo (superficie)"},{"id":"car","lesson":4,"category":"transport","reading":"くるま","written":"車","meaning":"coche"},{"id":"ship","lesson":4,"category":"transport","reading":"ふね","written":"船","meaning":"barco"},{"id":"bus","lesson":4,"category":"transport","reading":"バス","written":"バス","meaning":"autobús"},{"id":"taxi","lesson":4,"category":"transport","reading":"タクシー","written":"タクシー","meaning":"taxi"},{"id":"subway","lesson":4,"category":"transport","reading":"ちかてつ","written":"地下鉄","meaning":"metro"},{"id":"bullet-train","lesson":4,"category":"transport","reading":"しんかんせん","written":"新幹線","meaning":"tren de alta velocidad japonés"},{"id":"walk-foot","lesson":4,"category":"transport","reading":"とほ","written":"徒歩","meaning":"ir a pie"},{"id":"platform","lesson":4,"category":"transport","reading":"のりば","written":"乗り場","meaning":"zona de embarque o parada"},{"id":"expensive","lesson":5,"category":"qualities","reading":"たかい","written":"高い","meaning":"caro o alto"},{"id":"cheap","lesson":5,"category":"qualities","reading":"やすい","written":"安い","meaning":"barato"},{"id":"low","lesson":5,"category":"qualities","reading":"ひくい","written":"低い","meaning":"bajo (altura)"},{"id":"long","lesson":5,"category":"qualities","reading":"ながい","written":"長い","meaning":"largo"},{"id":"short","lesson":5,"category":"qualities","reading":"みじかい","written":"短い","meaning":"corto"},{"id":"wide","lesson":5,"category":"qualities","reading":"ひろい","written":"広い","meaning":"amplio"},{"id":"narrow","lesson":5,"category":"qualities","reading":"せまい","written":"狭い","meaning":"estrecho"},{"id":"heavy","lesson":5,"category":"qualities","reading":"おもい","written":"重い","meaning":"pesado"},{"id":"light","lesson":5,"category":"qualities","reading":"かるい","written":"軽い","meaning":"ligero"},{"id":"hot-weather","lesson":5,"category":"qualities","reading":"あつい","written":"暑い","meaning":"caluroso (clima)"},{"id":"cold-weather","lesson":5,"category":"qualities","reading":"さむい","written":"寒い","meaning":"frío (clima)"},{"id":"cold-touch","lesson":5,"category":"qualities","reading":"つめたい","written":"冷たい","meaning":"frío al tacto"},{"id":"warm","lesson":5,"category":"qualities","reading":"あたたかい","written":"暖かい","meaning":"templado o cálido"},{"id":"cool","lesson":5,"category":"qualities","reading":"すずしい","written":"涼しい","meaning":"fresco (temperatura)"},{"id":"interesting","lesson":5,"category":"qualities","reading":"おもしろい","written":"面白い","meaning":"interesante o divertido"},{"id":"boring","lesson":5,"category":"qualities","reading":"つまらない","written":"つまらない","meaning":"aburrido"},{"id":"fun","lesson":5,"category":"qualities","reading":"たのしい","written":"楽しい","meaning":"divertido (experiencia agradable)"},{"id":"busy","lesson":5,"category":"qualities","reading":"いそがしい","written":"忙しい","meaning":"ocupado"},{"id":"free","lesson":5,"category":"qualities","reading":"ひま","written":"暇","meaning":"con tiempo libre"},{"id":"good","lesson":5,"category":"qualities","reading":"いい","written":"いい","meaning":"bueno","alternatives":["よい"]},{"id":"bad","lesson":5,"category":"qualities","reading":"わるい","written":"悪い","meaning":"malo"},{"id":"many","lesson":5,"category":"qualities","reading":"おおい","written":"多い","meaning":"numeroso"},{"id":"few","lesson":5,"category":"qualities","reading":"すくない","written":"少ない","meaning":"escaso"},{"id":"strong","lesson":5,"category":"qualities","reading":"つよい","written":"強い","meaning":"fuerte"},{"id":"weak","lesson":5,"category":"qualities","reading":"よわい","written":"弱い","meaning":"débil"},{"id":"bright","lesson":5,"category":"qualities","reading":"あかるい","written":"明るい","meaning":"luminoso"},{"id":"dark","lesson":5,"category":"qualities","reading":"くらい","written":"暗い","meaning":"oscuro (falta de luz)"},{"id":"clean-pretty","lesson":5,"category":"qualities","reading":"すてき","written":"素敵","meaning":"estupendo o encantador"},{"id":"convenient","lesson":5,"category":"qualities","reading":"べんり","written":"便利","meaning":"práctico o conveniente"},{"id":"inconvenient","lesson":5,"category":"qualities","reading":"ふべん","written":"不便","meaning":"poco práctico"},{"id":"lively","lesson":5,"category":"qualities","reading":"にぎやか","written":"賑やか","meaning":"animado (lugar)"},{"id":"healthy","lesson":5,"category":"qualities","reading":"じょうぶ","written":"丈夫","meaning":"robusto o resistente"},{"id":"simple","lesson":5,"category":"qualities","reading":"かんたん","written":"簡単","meaning":"sencillo"},{"id":"famous","lesson":5,"category":"qualities","reading":"ゆうめい","written":"有名","meaning":"famoso"},{"id":"important","lesson":5,"category":"qualities","reading":"たいせつ","written":"大切","meaning":"importante o valioso"},{"id":"skillful","lesson":5,"category":"qualities","reading":"じょうず","written":"上手","meaning":"hábil"},{"id":"unskilled","lesson":5,"category":"qualities","reading":"へた","written":"下手","meaning":"poco hábil"},{"id":"hate","lesson":5,"category":"qualities","reading":"きらい","written":"嫌い","meaning":"que desagrada"},{"id":"sweet","lesson":5,"category":"qualities","reading":"あまい","written":"甘い","meaning":"dulce (sabor)"},{"id":"spicy","lesson":5,"category":"qualities","reading":"からい","written":"辛い","meaning":"picante"},{"id":"salty","lesson":5,"category":"qualities","reading":"しょっぱい","written":"しょっぱい","meaning":"salado"},{"id":"sour","lesson":5,"category":"qualities","reading":"すっぱい","written":"酸っぱい","meaning":"ácido (sabor)"},{"id":"red","lesson":5,"category":"colors","reading":"あか","written":"赤","meaning":"rojo (sustantivo)"},{"id":"blue","lesson":5,"category":"colors","reading":"あお","written":"青","meaning":"azul (sustantivo)"},{"id":"white","lesson":5,"category":"colors","reading":"しろ","written":"白","meaning":"blanco (sustantivo)"},{"id":"black","lesson":5,"category":"colors","reading":"くろ","written":"黒","meaning":"negro (sustantivo)"},{"id":"yellow","lesson":5,"category":"colors","reading":"きいろ","written":"黄色","meaning":"amarillo (sustantivo)"},{"id":"green","lesson":5,"category":"colors","reading":"みどり","written":"緑","meaning":"verde (sustantivo)"},{"id":"brown","lesson":5,"category":"colors","reading":"ちゃいろ","written":"茶色","meaning":"marrón (sustantivo)"},{"id":"color","lesson":5,"category":"colors","reading":"いろ","written":"色","meaning":"color"},{"id":"wait","lesson":6,"category":"actions","reading":"まつ","written":"待つ","meaning":"esperar"},{"id":"open","lesson":6,"category":"actions","reading":"あける","written":"開ける","meaning":"abrir algo"},{"id":"close","lesson":6,"category":"actions","reading":"しめる","written":"閉める","meaning":"cerrar algo"},{"id":"enter","lesson":6,"category":"actions","reading":"はいる","written":"入る","meaning":"entrar"},{"id":"leave","lesson":6,"category":"actions","reading":"でる","written":"出る","meaning":"salir"},{"id":"sit","lesson":6,"category":"actions","reading":"すわる","written":"座る","meaning":"sentarse"},{"id":"stand","lesson":6,"category":"actions","reading":"たつ","written":"立つ","meaning":"ponerse de pie"},{"id":"use","lesson":6,"category":"actions","reading":"つかう","written":"使う","meaning":"usar"},{"id":"make","lesson":6,"category":"actions","reading":"つくる","written":"作る","meaning":"hacer o fabricar algo"},{"id":"turn-on","lesson":6,"category":"actions","reading":"つける","written":"つける","meaning":"encender un aparato"},{"id":"turn-off","lesson":6,"category":"actions","reading":"けす","written":"消す","meaning":"apagar o borrar"},{"id":"wash","lesson":6,"category":"actions","reading":"あらう","written":"洗う","meaning":"lavar"},{"id":"hold","lesson":6,"category":"actions","reading":"もつ","written":"持つ","meaning":"sostener o tener en la mano"},{"id":"bring","lesson":6,"category":"actions","reading":"もってくる","written":"持って来る","meaning":"traer consigo"},{"id":"take-along","lesson":6,"category":"actions","reading":"もっていく","written":"持って行く","meaning":"llevar consigo"},{"id":"lend","lesson":6,"category":"actions","reading":"かす","written":"貸す","meaning":"prestar"},{"id":"borrow","lesson":6,"category":"actions","reading":"かりる","written":"借りる","meaning":"tomar prestado"},{"id":"return-object","lesson":6,"category":"actions","reading":"かえす","written":"返す","meaning":"devolver un objeto"},{"id":"teach","lesson":6,"category":"actions","reading":"おしえる","written":"教える","meaning":"enseñar o informar"},{"id":"learn","lesson":6,"category":"actions","reading":"ならう","written":"習う","meaning":"aprender de alguien"},{"id":"understand","lesson":6,"category":"actions","reading":"わかる","written":"分かる","meaning":"comprender"},{"id":"forget","lesson":6,"category":"actions","reading":"わすれる","written":"忘れる","meaning":"olvidar"},{"id":"remember","lesson":6,"category":"actions","reading":"おぼえる","written":"覚える","meaning":"memorizar"},{"id":"help","lesson":6,"category":"actions","reading":"てつだう","written":"手伝う","meaning":"ayudar en una tarea"},{"id":"ask-request","lesson":6,"category":"actions","reading":"たのむ","written":"頼む","meaning":"pedir un favor"},{"id":"send","lesson":6,"category":"actions","reading":"おくる","written":"送る","meaning":"enviar"},{"id":"show","lesson":6,"category":"actions","reading":"みせる","written":"見せる","meaning":"mostrar"},{"id":"choose","lesson":6,"category":"actions","reading":"えらぶ","written":"選ぶ","meaning":"elegir"},{"id":"stop","lesson":6,"category":"actions","reading":"とめる","written":"止める","meaning":"detener algo"},{"id":"hurry","lesson":6,"category":"actions","reading":"いそぐ","written":"急ぐ","meaning":"darse prisa"},{"id":"take-photo","lesson":6,"category":"actions","reading":"とる","written":"撮る","meaning":"sacar una foto"},{"id":"meet","lesson":6,"category":"actions","reading":"あう","written":"会う","meaning":"encontrarse con alguien"},{"id":"call","lesson":6,"category":"actions","reading":"よぶ","written":"呼ぶ","meaning":"llamar a alguien"},{"id":"sing","lesson":6,"category":"actions","reading":"うたう","written":"歌う","meaning":"cantar"},{"id":"light-device","lesson":6,"category":"items","reading":"でんき","written":"電気","meaning":"electricidad o luz eléctrica"},{"id":"door","lesson":6,"category":"items","reading":"ドア","written":"ドア","meaning":"puerta (préstamo)"},{"id":"heater","lesson":6,"category":"items","reading":"ストーブ","written":"ストーブ","meaning":"estufa"},{"id":"air-conditioner","lesson":6,"category":"items","reading":"エアコン","written":"エアコン","meaning":"aire acondicionado"},{"id":"remote-control","lesson":6,"category":"items","reading":"リモコン","written":"リモコン","meaning":"mando a distancia"},{"id":"bottle","lesson":6,"category":"items","reading":"びん","written":"瓶","meaning":"botella (de vidrio)"},{"id":"plate","lesson":6,"category":"items","reading":"さら","written":"皿","meaning":"plato (vajilla)"},{"id":"bowl","lesson":6,"category":"items","reading":"ちゃわん","written":"茶碗","meaning":"cuenco de arroz"},{"id":"cup-jp","lesson":6,"category":"items","reading":"ゆのみ","written":"湯呑み","meaning":"taza japonesa de té"},{"id":"cup-loan","lesson":6,"category":"items","reading":"コップ","written":"コップ","meaning":"vaso para beber"},{"id":"spoon","lesson":6,"category":"items","reading":"スプーン","written":"スプーン","meaning":"cuchara"},{"id":"fork","lesson":6,"category":"items","reading":"フォーク","written":"フォーク","meaning":"tenedor"},{"id":"towel","lesson":6,"category":"items","reading":"タオル","written":"タオル","meaning":"toalla"},{"id":"soap","lesson":6,"category":"items","reading":"せっけん","written":"石鹸","meaning":"jabón"},{"id":"spouse-man","lesson":7,"category":"family","reading":"おっと","written":"夫","meaning":"mi marido"},{"id":"spouse-woman","lesson":7,"category":"family","reading":"つま","written":"妻","meaning":"mi esposa"},{"id":"husband-other","lesson":7,"category":"family","reading":"ごしゅじん","written":"ご主人","meaning":"marido de otra persona"},{"id":"wife-other","lesson":7,"category":"family","reading":"おくさん","written":"奥さん","meaning":"esposa de otra persona"},{"id":"son","lesson":7,"category":"family","reading":"むすこ","written":"息子","meaning":"hijo propio"},{"id":"daughter","lesson":7,"category":"family","reading":"むすめ","written":"娘","meaning":"hija propia"},{"id":"grandfather","lesson":7,"category":"family","reading":"そふ","written":"祖父","meaning":"mi abuelo"},{"id":"grandmother","lesson":7,"category":"family","reading":"そぼ","written":"祖母","meaning":"mi abuela"},{"id":"grandfather-other","lesson":7,"category":"family","reading":"おじいさん","written":"おじいさん","meaning":"abuelo de otra persona (tratamiento)"},{"id":"grandmother-other","lesson":7,"category":"family","reading":"おばあさん","written":"おばあさん","meaning":"abuela de otra persona (tratamiento)"},{"id":"uncle","lesson":7,"category":"family","reading":"おじ","written":"叔父","meaning":"mi tío"},{"id":"aunt","lesson":7,"category":"family","reading":"おば","written":"叔母","meaning":"mi tía"},{"id":"siblings","lesson":7,"category":"family","reading":"きょうだい","written":"兄弟","meaning":"hermanos"},{"id":"pet","lesson":7,"category":"family","reading":"ペット","written":"ペット","meaning":"mascota"},{"id":"dog","lesson":7,"category":"family","reading":"いぬ","written":"犬","meaning":"perro"},{"id":"cat","lesson":7,"category":"family","reading":"ねこ","written":"猫","meaning":"gato"},{"id":"bird","lesson":7,"category":"family","reading":"とり","written":"鳥","meaning":"pájaro"},{"id":"fish-live","lesson":7,"category":"family","reading":"きんぎょ","written":"金魚","meaning":"pez de colores"},{"id":"rabbit","lesson":7,"category":"family","reading":"うさぎ","written":"兎","meaning":"conejo"},{"id":"horse","lesson":7,"category":"family","reading":"うま","written":"馬","meaning":"caballo"},{"id":"face","lesson":7,"category":"body","reading":"かお","written":"顔","meaning":"cara"},{"id":"ears","lesson":7,"category":"body","reading":"みみ","written":"耳","meaning":"oreja u oído"},{"id":"mouth","lesson":7,"category":"body","reading":"くち","written":"口","meaning":"boca"},{"id":"teeth","lesson":7,"category":"body","reading":"は","written":"歯","meaning":"diente (sustantivo)"},{"id":"foot","lesson":7,"category":"body","reading":"あし","written":"足","meaning":"pie o pierna"},{"id":"finger","lesson":7,"category":"body","reading":"ゆび","written":"指","meaning":"dedo"},{"id":"neck","lesson":7,"category":"body","reading":"くび","written":"首","meaning":"cuello"},{"id":"shoulder","lesson":7,"category":"body","reading":"かた","written":"肩","meaning":"hombro"},{"id":"back","lesson":7,"category":"body","reading":"せなか","written":"背中","meaning":"espalda"},{"id":"height","lesson":7,"category":"body","reading":"せ","written":"背","meaning":"estatura"},{"id":"arm","lesson":7,"category":"body","reading":"うで","written":"腕","meaning":"brazo"},{"id":"heart","lesson":7,"category":"body","reading":"こころ","written":"心","meaning":"corazón (sentimientos)"},{"id":"live","lesson":7,"category":"states","reading":"すむ","written":"住む","meaning":"residir"},{"id":"know","lesson":7,"category":"states","reading":"しる","written":"知る","meaning":"enterarse o conocer"},{"id":"wear-upper","lesson":7,"category":"states","reading":"きる","written":"着る","meaning":"ponerse una prenda superior"},{"id":"wear-shoes","lesson":7,"category":"states","reading":"はく","written":"履く","meaning":"ponerse calzado o pantalones"},{"id":"wear-hat","lesson":7,"category":"states","reading":"かぶる","written":"被る","meaning":"ponerse un sombrero"},{"id":"marry","lesson":7,"category":"states","reading":"けっこんする","written":"結婚する","meaning":"casarse"},{"id":"be-born","lesson":7,"category":"states","reading":"うまれる","written":"生まれる","meaning":"nacer"},{"id":"get-fat","lesson":7,"category":"states","reading":"ふとる","written":"太る","meaning":"engordar"},{"id":"get-thin","lesson":7,"category":"states","reading":"やせる","written":"痩せる","meaning":"adelgazar"},{"id":"be-similar","lesson":7,"category":"states","reading":"にる","written":"似る","meaning":"parecerse"},{"id":"sky","lesson":8,"category":"weather","reading":"そら","written":"空","meaning":"cielo"},{"id":"sun","lesson":8,"category":"weather","reading":"たいよう","written":"太陽","meaning":"sol (astro)"},{"id":"moon","lesson":8,"category":"weather","reading":"つき","written":"月","meaning":"luna"},{"id":"cloud","lesson":8,"category":"weather","reading":"くも","written":"雲","meaning":"nube"},{"id":"star","lesson":8,"category":"weather","reading":"ほし","written":"星","meaning":"estrella"},{"id":"storm","lesson":8,"category":"weather","reading":"あらし","written":"嵐","meaning":"tormenta"},{"id":"weather-forecast","lesson":8,"category":"weather","reading":"てんきよほう","written":"天気予報","meaning":"pronóstico del tiempo"},{"id":"rain-fall","lesson":8,"category":"weather","reading":"ふる","written":"降る","meaning":"caer lluvia o nieve"},{"id":"clear-up","lesson":8,"category":"weather","reading":"はれる","written":"晴れる","meaning":"despejarse el cielo"},{"id":"cloud-over","lesson":8,"category":"weather","reading":"くもる","written":"曇る","meaning":"nublarse"},{"id":"north","lesson":8,"category":"weather","reading":"きた","written":"北","meaning":"norte"},{"id":"south","lesson":8,"category":"weather","reading":"みなみ","written":"南","meaning":"sur"},{"id":"east","lesson":8,"category":"weather","reading":"ひがし","written":"東","meaning":"este"},{"id":"west","lesson":8,"category":"weather","reading":"にし","written":"西","meaning":"oeste"},{"id":"year","lesson":8,"category":"calendar","reading":"とし","written":"年","meaning":"año (sustantivo)"},{"id":"month","lesson":8,"category":"calendar","reading":"ひとつき","written":"一月","meaning":"un mes (duración)"},{"id":"this-month","lesson":8,"category":"calendar","reading":"こんげつ","written":"今月","meaning":"este mes"},{"id":"last-month","lesson":8,"category":"calendar","reading":"せんげつ","written":"先月","meaning":"el mes pasado"},{"id":"next-month","lesson":8,"category":"calendar","reading":"らいげつ","written":"来月","meaning":"el próximo mes"},{"id":"this-year","lesson":8,"category":"calendar","reading":"ことし","written":"今年","meaning":"este año"},{"id":"last-year","lesson":8,"category":"calendar","reading":"きょねん","written":"去年","meaning":"el año pasado"},{"id":"next-year","lesson":8,"category":"calendar","reading":"らいねん","written":"来年","meaning":"el próximo año"},{"id":"week","lesson":8,"category":"calendar","reading":"しゅう","written":"週","meaning":"semana"},{"id":"weekend","lesson":8,"category":"calendar","reading":"しゅうまつ","written":"週末","meaning":"fin de semana"},{"id":"the-day-before","lesson":8,"category":"calendar","reading":"おととい","written":"一昨日","meaning":"anteayer"},{"id":"the-day-after","lesson":8,"category":"calendar","reading":"あさって","written":"明後日","meaning":"pasado mañana"},{"id":"recently","lesson":8,"category":"calendar","reading":"さいきん","written":"最近","meaning":"recientemente"},{"id":"soon","lesson":8,"category":"calendar","reading":"もうすぐ","written":"もうすぐ","meaning":"dentro de poco"},{"id":"later","lesson":8,"category":"calendar","reading":"あとで","written":"後で","meaning":"más tarde"},{"id":"first","lesson":8,"category":"calendar","reading":"さいしょ","written":"最初","meaning":"principio"},{"id":"every-week","lesson":8,"category":"calendar","reading":"まいしゅう","written":"毎週","meaning":"cada semana"},{"id":"every-month","lesson":8,"category":"calendar","reading":"まいつき","written":"毎月","meaning":"cada mes"},{"id":"every-year","lesson":8,"category":"calendar","reading":"まいとし","written":"毎年","meaning":"cada año"},{"id":"holidays","lesson":8,"category":"calendar","reading":"やすみのひ","written":"休みの日","meaning":"día libre"},{"id":"sometimes-rarely","lesson":8,"category":"adverbs","reading":"たまに","written":"たまに","meaning":"de vez en cuando"},{"id":"usually","lesson":8,"category":"adverbs","reading":"たいてい","written":"大抵","meaning":"generalmente"},{"id":"often","lesson":8,"category":"adverbs","reading":"よく","written":"よく","meaning":"a menudo"},{"id":"not-much","lesson":8,"category":"adverbs","reading":"あまり","written":"あまり","meaning":"no mucho (con negativo)"},{"id":"not-at-all","lesson":8,"category":"adverbs","reading":"ぜんぜん","written":"全然","meaning":"en absoluto (con negativo)"},{"id":"very","lesson":8,"category":"adverbs","reading":"とても","written":"とても","meaning":"muy"},{"id":"slightly","lesson":8,"category":"adverbs","reading":"すこし","written":"少し","meaning":"un poco"},{"id":"a-lot","lesson":8,"category":"adverbs","reading":"たくさん","written":"たくさん","meaning":"mucho o muchos"},{"id":"quickly","lesson":8,"category":"adverbs","reading":"すぐ","written":"すぐ","meaning":"inmediatamente"},{"id":"slowly","lesson":8,"category":"adverbs","reading":"ゆっくり","written":"ゆっくり","meaning":"despacio"},{"id":"together","lesson":8,"category":"adverbs","reading":"いっしょに","written":"一緒に","meaning":"juntos"},{"id":"classroom-teacher","lesson":9,"category":"education","reading":"きょういん","written":"教員","meaning":"miembro del personal docente"},{"id":"question-academic","lesson":9,"category":"education","reading":"もんだい","written":"問題","meaning":"problema o pregunta de examen"},{"id":"answer","lesson":9,"category":"education","reading":"こたえ","written":"答え","meaning":"respuesta"},{"id":"practice","lesson":9,"category":"education","reading":"れんしゅう","written":"練習","meaning":"práctica"},{"id":"homework-product","lesson":9,"category":"education","reading":"さくぶん","written":"作文","meaning":"redacción"},{"id":"pronounce","lesson":9,"category":"education","reading":"はつおん","written":"発音","meaning":"pronunciación"},{"id":"kanji","lesson":9,"category":"education","reading":"かんじ","written":"漢字","meaning":"carácter chino usado en japonés"},{"id":"hiragana","lesson":9,"category":"education","reading":"ひらがな","written":"平仮名","meaning":"silabario hiragana"},{"id":"katakana","lesson":9,"category":"education","reading":"かたかな","written":"片仮名","meaning":"silabario katakana"},{"id":"meaning","lesson":9,"category":"education","reading":"いみ","written":"意味","meaning":"significado"},{"id":"sentence","lesson":9,"category":"education","reading":"ぶん","written":"文","meaning":"oración escrita"},{"id":"example","lesson":9,"category":"education","reading":"れい","written":"例","meaning":"ejemplo"},{"id":"page","lesson":9,"category":"education","reading":"ページ","written":"ページ","meaning":"página"},{"id":"class","lesson":9,"category":"education","reading":"クラス","written":"クラス","meaning":"grupo o clase (préstamo)"},{"id":"report","lesson":9,"category":"education","reading":"レポート","written":"レポート","meaning":"informe escrito"},{"id":"test","lesson":9,"category":"education","reading":"テスト","written":"テスト","meaning":"prueba o test"},{"id":"hobby","lesson":9,"category":"hobbies","reading":"しゅみ","written":"趣味","meaning":"afición"},{"id":"picture","lesson":9,"category":"hobbies","reading":"え","written":"絵","meaning":"dibujo o pintura"},{"id":"novel","lesson":9,"category":"hobbies","reading":"しょうせつ","written":"小説","meaning":"novela"},{"id":"manga","lesson":9,"category":"hobbies","reading":"まんが","written":"漫画","meaning":"manga"},{"id":"cartoon","lesson":9,"category":"hobbies","reading":"アニメ","written":"アニメ","meaning":"anime o animación"},{"id":"sport","lesson":9,"category":"hobbies","reading":"スポーツ","written":"スポーツ","meaning":"deporte"},{"id":"soccer","lesson":9,"category":"hobbies","reading":"サッカー","written":"サッカー","meaning":"fútbol"},{"id":"baseball","lesson":9,"category":"hobbies","reading":"やきゅう","written":"野球","meaning":"béisbol"},{"id":"tennis","lesson":9,"category":"hobbies","reading":"テニス","written":"テニス","meaning":"tenis"},{"id":"guitar","lesson":9,"category":"hobbies","reading":"ギター","written":"ギター","meaning":"guitarra"},{"id":"piano","lesson":9,"category":"hobbies","reading":"ピアノ","written":"ピアノ","meaning":"piano"},{"id":"library-book","lesson":9,"category":"hobbies","reading":"としょ","written":"図書","meaning":"libro o volumen bibliográfico"},{"id":"book-reading","lesson":9,"category":"hobbies","reading":"どくしょ","written":"読書","meaning":"lectura de libros"},{"id":"music-instrument","lesson":9,"category":"hobbies","reading":"がっき","written":"楽器","meaning":"instrumento musical"},{"id":"start","lesson":9,"category":"actions","reading":"はじめる","written":"始める","meaning":"empezar algo"},{"id":"finish","lesson":9,"category":"actions","reading":"おわる","written":"終わる","meaning":"terminar"},{"id":"continue","lesson":9,"category":"actions","reading":"つづける","written":"続ける","meaning":"continuar algo"},{"id":"answer-verb","lesson":9,"category":"actions","reading":"こたえる","written":"答える","meaning":"responder"},{"id":"think","lesson":9,"category":"actions","reading":"おもう","written":"思う","meaning":"pensar u opinar"},{"id":"say","lesson":9,"category":"actions","reading":"いう","written":"言う","meaning":"decir"},{"id":"look-up","lesson":9,"category":"actions","reading":"しらべる","written":"調べる","meaning":"investigar o consultar"},{"id":"search","lesson":9,"category":"actions","reading":"さがす","written":"探す","meaning":"buscar"},{"id":"find","lesson":9,"category":"actions","reading":"みつける","written":"見つける","meaning":"encontrar algo"},{"id":"explain","lesson":9,"category":"actions","reading":"せつめいする","written":"説明する","meaning":"explicar"},{"id":"read-aloud","lesson":9,"category":"actions","reading":"よみあげる","written":"読み上げる","meaning":"leer en voz alta"},{"id":"review","lesson":9,"category":"actions","reading":"ふくしゅうする","written":"復習する","meaning":"repasar"},{"id":"river","lesson":10,"category":"travel","reading":"かわ","written":"川","meaning":"río"},{"id":"lake","lesson":10,"category":"travel","reading":"みずうみ","written":"湖","meaning":"lago"},{"id":"pond","lesson":10,"category":"travel","reading":"いけ","written":"池","meaning":"estanque"},{"id":"forest","lesson":10,"category":"travel","reading":"もり","written":"森","meaning":"bosque"},{"id":"field","lesson":10,"category":"travel","reading":"のはら","written":"野原","meaning":"campo abierto"},{"id":"village","lesson":10,"category":"travel","reading":"むら","written":"村","meaning":"aldea"},{"id":"island","lesson":10,"category":"travel","reading":"しま","written":"島","meaning":"isla"},{"id":"garden","lesson":10,"category":"travel","reading":"にわ","written":"庭","meaning":"jardín"},{"id":"tree","lesson":10,"category":"travel","reading":"き","written":"木","meaning":"árbol"},{"id":"grass","lesson":10,"category":"travel","reading":"くさ","written":"草","meaning":"hierba"},{"id":"leaf","lesson":10,"category":"travel","reading":"はっぱ","written":"葉っぱ","meaning":"hoja de planta"},{"id":"rock","lesson":10,"category":"travel","reading":"いし","written":"石","meaning":"piedra"},{"id":"temple-buddhist","lesson":10,"category":"travel","reading":"おてら","written":"お寺","meaning":"templo budista"},{"id":"shrine","lesson":10,"category":"travel","reading":"じんじゃ","written":"神社","meaning":"santuario sintoísta"},{"id":"museum","lesson":10,"category":"travel","reading":"はくぶつかん","written":"博物館","meaning":"museo"},{"id":"art-museum","lesson":10,"category":"travel","reading":"びじゅつかん","written":"美術館","meaning":"museo de arte"},{"id":"zoo","lesson":10,"category":"travel","reading":"どうぶつえん","written":"動物園","meaning":"zoológico"},{"id":"beach","lesson":10,"category":"travel","reading":"すなはま","written":"砂浜","meaning":"playa de arena"},{"id":"mountain-trail","lesson":10,"category":"travel","reading":"やまみち","written":"山道","meaning":"sendero de montaña"},{"id":"plan","lesson":10,"category":"plans","reading":"よてい","written":"予定","meaning":"plan o compromiso previsto"},{"id":"promise","lesson":10,"category":"plans","reading":"やくそく","written":"約束","meaning":"promesa o cita acordada"},{"id":"reservation","lesson":10,"category":"plans","reading":"よやく","written":"予約","meaning":"reserva"},{"id":"trip-day","lesson":10,"category":"plans","reading":"ひがえり","written":"日帰り","meaning":"excursión de ida y vuelta en el día"},{"id":"stay","lesson":10,"category":"plans","reading":"とまる","written":"泊まる","meaning":"alojarse durante la noche"},{"id":"hotel","lesson":10,"category":"plans","reading":"ホテル","written":"ホテル","meaning":"hotel"},{"id":"inn","lesson":10,"category":"plans","reading":"りょかん","written":"旅館","meaning":"posada tradicional japonesa"},{"id":"leave-depart","lesson":10,"category":"plans","reading":"しゅっぱつする","written":"出発する","meaning":"partir de viaje"},{"id":"arrive","lesson":10,"category":"plans","reading":"つく","written":"着く","meaning":"llegar a un destino"},{"id":"ride","lesson":10,"category":"plans","reading":"のる","written":"乗る","meaning":"subirse a un transporte"},{"id":"get-off","lesson":10,"category":"plans","reading":"おりる","written":"降りる","meaning":"bajarse de un transporte"},{"id":"transfer","lesson":10,"category":"plans","reading":"のりかえる","written":"乗り換える","meaning":"hacer transbordo"},{"id":"turn","lesson":10,"category":"plans","reading":"まがる","written":"曲がる","meaning":"girar"},{"id":"cross","lesson":10,"category":"plans","reading":"わたる","written":"渡る","meaning":"cruzar"},{"id":"straight","lesson":10,"category":"plans","reading":"まっすぐ","written":"真っ直ぐ","meaning":"todo recto"},{"id":"course-route","lesson":10,"category":"plans","reading":"みちじゅん","written":"道順","meaning":"itinerario o indicaciones"},{"id":"busstop","lesson":10,"category":"plans","reading":"バスてい","written":"バス停","meaning":"parada de autobús"},{"id":"drive","lesson":10,"category":"plans","reading":"うんてんする","written":"運転する","meaning":"conducir"},{"id":"parking","lesson":10,"category":"plans","reading":"ちゅうしゃじょう","written":"駐車場","meaning":"aparcamiento"},{"id":"ticket-gate","lesson":10,"category":"plans","reading":"かいさつ","written":"改札","meaning":"control de billetes de estación"},{"id":"chicken","lesson":11,"category":"food","reading":"とりにく","written":"鶏肉","meaning":"carne de pollo"},{"id":"pork","lesson":11,"category":"food","reading":"ぶたにく","written":"豚肉","meaning":"carne de cerdo"},{"id":"beef","lesson":11,"category":"food","reading":"ぎゅうにく","written":"牛肉","meaning":"carne de vacuno"},{"id":"tofu","lesson":11,"category":"food","reading":"とうふ","written":"豆腐","meaning":"tofu"},{"id":"potato","lesson":11,"category":"food","reading":"じゃがいも","written":"じゃがいも","meaning":"patata"},{"id":"carrot","lesson":11,"category":"food","reading":"にんじん","written":"人参","meaning":"zanahoria"},{"id":"onion","lesson":11,"category":"food","reading":"たまねぎ","written":"玉ねぎ","meaning":"cebolla"},{"id":"tomato","lesson":11,"category":"food","reading":"トマト","written":"トマト","meaning":"tomate"},{"id":"cucumber","lesson":11,"category":"food","reading":"きゅうり","written":"胡瓜","meaning":"pepino"},{"id":"cabbage","lesson":11,"category":"food","reading":"キャベツ","written":"キャベツ","meaning":"repollo"},{"id":"strawberry","lesson":11,"category":"food","reading":"いちご","written":"苺","meaning":"fresa"},{"id":"grape","lesson":11,"category":"food","reading":"ぶどう","written":"葡萄","meaning":"uva"},{"id":"melon","lesson":11,"category":"food","reading":"メロン","written":"メロン","meaning":"melón"},{"id":"watermelon","lesson":11,"category":"food","reading":"すいか","written":"西瓜","meaning":"sandía"},{"id":"salt","lesson":11,"category":"food","reading":"しお","written":"塩","meaning":"sal"},{"id":"sugar","lesson":11,"category":"food","reading":"さとう","written":"砂糖","meaning":"azúcar"},{"id":"soy-sauce","lesson":11,"category":"food","reading":"しょうゆ","written":"醤油","meaning":"salsa de soja"},{"id":"miso","lesson":11,"category":"food","reading":"みそ","written":"味噌","meaning":"miso"},{"id":"oil","lesson":11,"category":"food","reading":"あぶら","written":"油","meaning":"aceite o grasa"},{"id":"soup","lesson":11,"category":"food","reading":"スープ","written":"スープ","meaning":"sopa"},{"id":"noodle-soba","lesson":11,"category":"food","reading":"そば","written":"蕎麦","meaning":"fideos soba"},{"id":"noodle-udon","lesson":11,"category":"food","reading":"うどん","written":"うどん","meaning":"fideos udon"},{"id":"ramen","lesson":11,"category":"food","reading":"ラーメン","written":"ラーメン","meaning":"ramen"},{"id":"curry","lesson":11,"category":"food","reading":"カレー","written":"カレー","meaning":"curry"},{"id":"sushi","lesson":11,"category":"food","reading":"すし","written":"寿司","meaning":"sushi"},{"id":"sandwich","lesson":11,"category":"food","reading":"サンドイッチ","written":"サンドイッチ","meaning":"sándwich"},{"id":"icecream","lesson":11,"category":"food","reading":"アイスクリーム","written":"アイスクリーム","meaning":"helado"},{"id":"beer","lesson":11,"category":"food","reading":"ビール","written":"ビール","meaning":"cerveza"},{"id":"menu","lesson":11,"category":"food","reading":"メニュー","written":"メニュー","meaning":"carta de restaurante"},{"id":"water-polite","lesson":11,"category":"food","reading":"おみず","written":"お水","meaning":"agua (forma cortés)"},{"id":"order-verb","lesson":11,"category":"experiences","reading":"ちゅうもんする","written":"注文する","meaning":"hacer un pedido"},{"id":"cook","lesson":11,"category":"experiences","reading":"りょうりする","written":"料理する","meaning":"cocinar"},{"id":"taste-eat","lesson":11,"category":"experiences","reading":"あじ","written":"味","meaning":"sabor"},{"id":"meal","lesson":11,"category":"experiences","reading":"しょくじ","written":"食事","meaning":"comida (acto de comer)"},{"id":"want","lesson":11,"category":"experiences","reading":"ほしい","written":"欲しい","meaning":"desear tener algo"},{"id":"enjoy","lesson":11,"category":"experiences","reading":"たのしむ","written":"楽しむ","meaning":"disfrutar"},{"id":"travel-verb","lesson":11,"category":"experiences","reading":"りょこうする","written":"旅行する","meaning":"viajar"},{"id":"climb","lesson":11,"category":"experiences","reading":"のぼる","written":"登る","meaning":"subir una montaña"},{"id":"dance","lesson":11,"category":"experiences","reading":"おどる","written":"踊る","meaning":"bailar"},{"id":"swim-pool","lesson":11,"category":"experiences","reading":"プール","written":"プール","meaning":"piscina"},{"id":"party","lesson":11,"category":"experiences","reading":"パーティー","written":"パーティー","meaning":"fiesta"},{"id":"birthday","lesson":11,"category":"experiences","reading":"たんじょうび","written":"誕生日","meaning":"cumpleaños"},{"id":"festival","lesson":11,"category":"experiences","reading":"まつり","written":"祭り","meaning":"festival tradicional"},{"id":"illness","lesson":12,"category":"health","reading":"びょうき","written":"病気","meaning":"enfermedad"},{"id":"injury","lesson":12,"category":"health","reading":"けが","written":"怪我","meaning":"lesión"},{"id":"pain","lesson":12,"category":"health","reading":"いたい","written":"痛い","meaning":"doloroso"},{"id":"treatment","lesson":12,"category":"health","reading":"ちりょう","written":"治療","meaning":"tratamiento médico"},{"id":"dentist","lesson":12,"category":"health","reading":"はいしゃ","written":"歯医者","meaning":"dentista"},{"id":"nurse","lesson":12,"category":"health","reading":"かんごし","written":"看護師","meaning":"profesional de enfermería"},{"id":"pharmacy","lesson":12,"category":"health","reading":"やっきょく","written":"薬局","meaning":"farmacia"},{"id":"thermometer","lesson":12,"category":"health","reading":"たいおんけい","written":"体温計","meaning":"termómetro corporal"},{"id":"cough","lesson":12,"category":"health","reading":"せき","written":"咳","meaning":"tos"},{"id":"runny-nose","lesson":12,"category":"health","reading":"はなみず","written":"鼻水","meaning":"secreción nasal"},{"id":"sore-throat","lesson":12,"category":"health","reading":"のどのいたみ","written":"喉の痛み","meaning":"dolor de garganta"},{"id":"headache","lesson":12,"category":"health","reading":"ずつう","written":"頭痛","meaning":"dolor de cabeza"},{"id":"toothache","lesson":12,"category":"health","reading":"はのいたみ","written":"歯の痛み","meaning":"dolor de muelas"},{"id":"tired","lesson":12,"category":"health","reading":"つかれる","written":"疲れる","meaning":"cansarse"},{"id":"heal","lesson":12,"category":"health","reading":"なおる","written":"治る","meaning":"curarse"},{"id":"go-to-doctor","lesson":12,"category":"health","reading":"しんさつ","written":"診察","meaning":"consulta médica"},{"id":"wash-face","lesson":12,"category":"health","reading":"かおをあらう","written":"顔を洗う","meaning":"lavarse la cara (expresión)"},{"id":"bath-verb","lesson":12,"category":"health","reading":"おふろにはいる","written":"お風呂に入る","meaning":"bañarse (expresión)"},{"id":"exercise","lesson":12,"category":"health","reading":"うんどう","written":"運動","meaning":"ejercicio físico"},{"id":"sleep-noun","lesson":12,"category":"health","reading":"すいみん","written":"睡眠","meaning":"sueño (descanso)"},{"id":"laundry","lesson":12,"category":"services","reading":"せんたく","written":"洗濯","meaning":"colada o lavado de ropa"},{"id":"trash","lesson":12,"category":"services","reading":"ごみ","written":"ごみ","meaning":"basura"},{"id":"electricity-bill","lesson":12,"category":"services","reading":"でんきだい","written":"電気代","meaning":"factura de electricidad"},{"id":"water-service","lesson":12,"category":"services","reading":"すいどう","written":"水道","meaning":"servicio de agua corriente"},{"id":"rent","lesson":12,"category":"services","reading":"やちん","written":"家賃","meaning":"alquiler mensual de vivienda"},{"id":"housekeeping","lesson":12,"category":"services","reading":"かじ","written":"家事","meaning":"tareas domésticas"},{"id":"shopping","lesson":12,"category":"services","reading":"かいもの","written":"買い物","meaning":"compras"},{"id":"problem-trouble","lesson":12,"category":"services","reading":"こまる","written":"困る","meaning":"estar en un apuro"},{"id":"help-verb-rescue","lesson":12,"category":"services","reading":"たすける","written":"助ける","meaning":"socorrer o ayudar"},{"id":"be-careful","lesson":12,"category":"services","reading":"きをつける","written":"気をつける","meaning":"tener cuidado"},{"id":"be-late","lesson":12,"category":"services","reading":"おくれる","written":"遅れる","meaning":"retrasarse"},{"id":"lose","lesson":12,"category":"services","reading":"なくす","written":"無くす","meaning":"perder un objeto"},{"id":"broken","lesson":12,"category":"services","reading":"こわれる","written":"壊れる","meaning":"estropearse"},{"id":"fix","lesson":12,"category":"services","reading":"なおす","written":"直す","meaning":"arreglar o corregir"},{"id":"move-home","lesson":12,"category":"services","reading":"ひっこす","written":"引っ越す","meaning":"mudarse de casa"},{"id":"pay","lesson":12,"category":"services","reading":"はらう","written":"払う","meaning":"pagar"},{"id":"price-receipt","lesson":12,"category":"services","reading":"レシート","written":"レシート","meaning":"recibo de compra"},{"id":"package-parcel","lesson":12,"category":"services","reading":"たくはいびん","written":"宅配便","meaning":"servicio de paquetería"},{"id":"address-location","lesson":12,"category":"services","reading":"ばしょ","written":"場所","meaning":"lugar o ubicación"},{"id":"emergency","lesson":12,"category":"services","reading":"きゅうきゅう","written":"救急","meaning":"urgencias o emergencia médica"},{"id":"fire-station","lesson":12,"category":"services","reading":"しょうぼうしょ","written":"消防署","meaning":"parque de bomberos"},{"id":"police","lesson":12,"category":"services","reading":"けいさつ","written":"警察","meaning":"policía (institución)"}],"concepts":[{"id":"person-question","lesson":1,"title":"Preguntar quién","explanation":"だれ pregunta por una persona; どなた es una alternativa más respetuosa.","prerequisites":["g1.l01.questions"],"recognition":[{"id":"r","prompt":"¿Qué pregunta identifica a la persona de allí?","correct":"あのひとはだれですか","distractors":["あそこはどこですか","いくらですか"],"hint":"だれ pregunta por una persona; どなた es una alternativa más respetuosa."}],"production":[{"id":"p","prompt":"Completa: あのかたは __ ですか。 (¿Quién?, forma respetuosa.)","answers":["どなた"],"hint":"Interrogativo de persona respetuoso."}]},{"id":"occupation-question","lesson":1,"title":"Preguntar por la profesión","explanation":"おしごとはなんですか pregunta cortésmente por la ocupación.","prerequisites":["g1.l01.questions"],"recognition":[{"id":"r","prompt":"¿Qué pregunta cortés se centra en el trabajo de la persona?","correct":"おしごとはなんですか","distractors":["おなまえはなんですか","なんじですか"],"hint":"おしごとはなんですか pregunta cortésmente por la ocupación."}],"production":[{"id":"p","prompt":"Completa «¿Qué profesión tiene?»: おしごとは __ ですか。","answers":["なん"],"hint":"Usa la lectura de なに ante です."}]},{"id":"formal-copula-negative","lesson":1,"title":"Negación nominal formal","explanation":"ではありません es una negación cortés formal para un sustantivo, frente a la variante conversacional じゃないです.","prerequisites":["g1.l01.identity"],"recognition":[{"id":"r","prompt":"¿Qué forma niega cortésmente «soy docente» en un contexto formal?","correct":"きょうしではありません","distractors":["きょうしません","きょうしではあります"],"hint":"ではありません es una negación cortés formal para un sustantivo, frente a la variante conversacional じゃないです."}],"production":[{"id":"p","prompt":"Completa usando ではありません: がくせい __。","answers":["ではありません"],"hint":"La negación sustituye a です."}]},{"id":"affiliation","lesson":1,"title":"Afiliación con の","explanation":"の puede expresar pertenencia institucional o el tipo de relación entre dos sustantivos, no solo propiedad física.","prerequisites":["g1.l01.possession"],"recognition":[{"id":"r","prompt":"¿Qué significa だいがくのせんせい?","correct":"Profesor de universidad","distractors":["Universidad del profesor (como predicado)","Estudiante extranjero"],"hint":"の puede expresar pertenencia institucional o el tipo de relación entre dos sustantivos, no solo propiedad física."}],"production":[{"id":"p","prompt":"Completa «alumno de secundaria»: ちゅうがっこう __ せいと。","answers":["の"],"hint":"Enlaza los dos nombres."}]},{"id":"this-place","lesson":2,"title":"Demostrativos de lugar","explanation":"ここ, そこ y あそこ señalan lugares; どこ pregunta cuál es la ubicación.","prerequisites":["g1.l02.location"],"recognition":[{"id":"r","prompt":"Para señalar el lugar donde estás tú, ¿qué palabra usas?","correct":"ここ","distractors":["そこ","あそこ"],"hint":"ここ, そこ y あそこ señalan lugares; どこ pregunta cuál es la ubicación."}],"production":[{"id":"p","prompt":"Completa: うけつけは __ ですか。 (¿Dónde?)","answers":["どこ"],"hint":"Pregunta por una ubicación."}]},{"id":"which-noun","lesson":2,"title":"どの y どれ","explanation":"どの debe acompañar un sustantivo; どれ funciona por sí solo.","prerequisites":["g1.l02.demonstratives"],"recognition":[{"id":"r","prompt":"¿Cuál pregunta «¿qué libro?»?","correct":"どのほん","distractors":["どれほん","どこほん"],"hint":"どの debe acompañar un sustantivo; どれ funciona por sí solo."}],"production":[{"id":"p","prompt":"Completa: __ かばんですか。 (¿Qué bolso?)","answers":["どの"],"hint":"Interrogativo delante de un nombre."}]},{"id":"price-number","lesson":2,"title":"Precio en yenes","explanation":"Un número seguido de えん expresa el precio en yenes; いくら se usa para preguntar cuánto cuesta. Algunas centenas tienen lecturas especiales.","prerequisites":["g1.l02.location"],"recognition":[{"id":"r","prompt":"¿Qué significa さんびゃくえん?","correct":"300 yenes","distractors":["30 yenes","3.000 yenes"],"hint":"Un número seguido de えん expresa el precio en yenes; いくら se usa para preguntar cuánto cuesta. Algunas centenas tienen lecturas especiales."}],"production":[{"id":"p","prompt":"Escribe en hiragana «quinientos yenes».","answers":["ごひゃくえん"],"hint":"Cinco + cien + yen."}]},{"id":"also-object","lesson":2,"title":"も para añadir otra cosa","explanation":"も reemplaza a は o が cuando otra persona u objeto comparte lo dicho.","prerequisites":["g1.l02.negation"],"recognition":[{"id":"r","prompt":"Completa: これはほんです。それ __ ほんです。 (Eso también.)","correct":"も","distractors":["を","へ"],"hint":"も reemplaza a は o が cuando otra persona u objeto comparte lo dicho."}],"production":[{"id":"p","prompt":"Completa «Yo también soy docente»: わたし __ きょうしです。","answers":["も"],"hint":"Marca una coincidencia."}]},{"id":"frequency","lesson":3,"title":"Frecuencia afirmativa","explanation":"いつも, よく y ときどき expresan frecuencia de una acción habitual.","prerequisites":["g1.l03.polite-verbs"],"recognition":[{"id":"r","prompt":"Nunca se menciona una excepción: ¿qué adverbio significa «siempre»?","correct":"いつも","distractors":["ときどき","あまり"],"hint":"いつも, よく y ときどき expresan frecuencia de una acción habitual."}],"production":[{"id":"p","prompt":"Completa «a veces leo»: __ ほんをよみます。","answers":["ときどき"],"hint":"Frecuencia ocasional."}]},{"id":"negative-frequency","lesson":3,"title":"あまり y ぜんぜん con negación","explanation":"En las construcciones iniciales, あまり con verbo negativo significa «no mucho» y ぜんぜん con negativo «en absoluto».","prerequisites":["g1.l03.polite-verbs"],"recognition":[{"id":"r","prompt":"¿Qué frase significa «No veo muchas películas»?","correct":"あまりえいがをみません","distractors":["あまりえいがをみます","とてもえいがをみます"],"hint":"En las construcciones iniciales, あまり con verbo negativo significa «no mucho» y ぜんぜん con negativo «en absoluto»."}],"production":[{"id":"p","prompt":"Completa «No leo nada, en absoluto»: __ ほんをよみません。","answers":["ぜんぜん"],"hint":"Adverbio que refuerza el negativo."}]},{"id":"companions","lesson":3,"title":"Compañía marcada con と","explanation":"と señala con quién realizas una actividad; no sustituye al objeto directo de un verbo transitivo.","prerequisites":["g1.l03.object-place"],"recognition":[{"id":"r","prompt":"Completa: ともだち __ えいがをみます。 (Con un amigo.)","correct":"と","distractors":["を","で"],"hint":"と señala con quién realizas una actividad; no sustituye al objeto directo de un verbo transitivo."}],"production":[{"id":"p","prompt":"Completa: ちち __ こうえんにいきます。 (Con mi padre.)","answers":["と"],"hint":"Partícula de compañía."}]},{"id":"transport-method","lesson":3,"title":"Medio de transporte con で","explanation":"で expresa el medio con el que se llega a un sitio.","prerequisites":["g1.l03.time-destination"],"recognition":[{"id":"r","prompt":"Completa: でんしゃ __ がっこうにいきます。 (En tren.)","correct":"で","distractors":["に","が"],"hint":"で expresa el medio con el que se llega a un sitio."}],"production":[{"id":"p","prompt":"Completa: じてんしゃ __ えきにいきます。 (En bicicleta.)","answers":["で"],"hint":"Marca el medio de transporte."}]},{"id":"past-nominal-neg","lesson":4,"title":"Pasado negativo nominal","explanation":"じゃなかったです y ではありませんでした niegan un sustantivo en el pasado; la segunda es más formal.","prerequisites":["g1.l04.past-polite"],"recognition":[{"id":"r","prompt":"¿Qué forma expresa «No era estudiante» con negación cortés formal?","correct":"がくせいではありませんでした","distractors":["がくせいではありません","がくせいでした"],"hint":"じゃなかったです y ではありませんでした niegan un sustantivo en el pasado; la segunda es más formal."}],"production":[{"id":"p","prompt":"Completa usando じゃなかったです: きのうはやすみ __。 (Ayer no era día libre.)","answers":["じゃなかったです"],"hint":"Utiliza la negación de pasado conversacional."}]},{"id":"there-are","lesson":4,"title":"が en oraciones de existencia","explanation":"En el patrón lugar に + entidad が + あります/います, が presenta lo que existe.","prerequisites":["g1.l04.existence"],"recognition":[{"id":"r","prompt":"Completa: へやに つくえ __ あります。","correct":"が","distractors":["を","へ"],"hint":"En el patrón lugar に + entidad が + あります/います, が presenta lo que existe."}],"production":[{"id":"p","prompt":"Completa: にわに いぬ __ います。","answers":["が"],"hint":"Marca el ser que está allí."}]},{"id":"negative-existence","lesson":4,"title":"Negar la existencia","explanation":"ありません niega la existencia de cosas; いません, la de personas y animales.","prerequisites":["g1.l04.existence"],"recognition":[{"id":"r","prompt":"No hay sillas en la habitación. ¿Qué verbo corresponde?","correct":"ありません","distractors":["いません","いきません"],"hint":"ありません niega la existencia de cosas; いません, la de personas y animales."}],"production":[{"id":"p","prompt":"Completa: いえにねこが __。 (No hay gato.)","answers":["いません"],"hint":"Negativo cortés de いる."}]},{"id":"duration","lesson":4,"title":"Duración con じかん","explanation":"Un número seguido de じかん indica duración en horas; no debe confundirse con じ, hora del reloj.","prerequisites":["g1.l04.past-polite"],"recognition":[{"id":"r","prompt":"¿Qué significa さんじかんべんきょうしました?","correct":"Estudié tres horas","distractors":["Estudié a las tres","Estudié tres días"],"hint":"Un número seguido de じかん indica duración en horas; no debe confundirse con じ, hora del reloj."}],"production":[{"id":"p","prompt":"Completa «Estudié dos horas»: __ べんきょうしました。","answers":["にじかん"],"hint":"Número + じかん."}]},{"id":"i-attributive","lesson":5,"title":"Adjetivo い ante sustantivo","explanation":"Un adjetivo en い en afirmativo presente modifica directamente a un nombre sin añadir な.","prerequisites":["g1.l05.i-adjectives"],"recognition":[{"id":"r","prompt":"¿Qué expresión significa «una casa grande»?","correct":"おおきいいえ","distractors":["おおきいないえ","おおきくいえ"],"hint":"Un adjetivo en い en afirmativo presente modifica directamente a un nombre sin añadir な."}],"production":[{"id":"p","prompt":"Escribe el adjetivo «nuevo» que precede a ほん: __ ほん。","answers":["あたらしい"],"hint":"Usa un adjetivo en い antes del sustantivo."}]},{"id":"i-past-polite","lesson":5,"title":"Pasado cortés de adjetivos い","explanation":"El pasado afirmativo cambia い por かった y puede añadir です para mantener cortesía.","prerequisites":["g1.l05.i-adjectives"],"recognition":[{"id":"r","prompt":"¿Cuál dice «estaba frío» (clima) cortésmente?","correct":"さむかったです","distractors":["さむいでした","さむくでした"],"hint":"El pasado afirmativo cambia い por かった y puede añadir です para mantener cortesía."}],"production":[{"id":"p","prompt":"Transforma おいしい a pasado afirmativo cortés.","answers":["おいしかったです"],"hint":"Cambia la terminación い."}]},{"id":"na-negative","lesson":5,"title":"Negación de adjetivos な","explanation":"En predicado nominal, un adjetivo de tipo な se niega como un nombre con じゃないです o ではありません.","prerequisites":["g1.l05.na-adjectives"],"recognition":[{"id":"r","prompt":"¿Cuál significa «No es tranquilo»?","correct":"しずかじゃないです","distractors":["しずかくないです","しずかなじゃないです"],"hint":"En predicado nominal, un adjetivo de tipo な se niega como un nombre con じゃないです o ではありません."}],"production":[{"id":"p","prompt":"Completa con negación conversacional cortés: ここはべんり __。","answers":["じゃないです"],"hint":"No uses な ante la cópula negativa."}]},{"id":"skill-ga","lesson":5,"title":"Habilidad con が","explanation":"Con じょうず y へた, が marca la actividad o disciplina en la que alguien tiene habilidad.","prerequisites":["g1.l05.likes"],"recognition":[{"id":"r","prompt":"Completa: りなさんは うた __ じょうずです。","correct":"が","distractors":["を","へ"],"hint":"Con じょうず y へた, が marca la actividad o disciplina en la que alguien tiene habilidad."}],"production":[{"id":"p","prompt":"Completa «No se me da bien cocinar»: りょうり __ へたです。","answers":["が"],"hint":"Marca la habilidad."}]},{"id":"te-request","lesson":6,"title":"Peticiones con てください","explanation":"La forma て seguida de ください expresa una petición cortés directa.","prerequisites":["g1.l06.permission"],"recognition":[{"id":"r","prompt":"¿Cómo pides «abre la ventana»?","correct":"まどをあけてください","distractors":["まどをあけます","まどをあけないです"],"hint":"La forma て seguida de ください expresa una petición cortés directa."}],"production":[{"id":"p","prompt":"Completa: ここに すわって __。 (Siéntese, por favor.)","answers":["ください"],"hint":"Petición cortés."}]},{"id":"te-may","lesson":6,"title":"Pedir permiso","explanation":"La forma て + もいいですか sirve para preguntar si una acción está permitida.","prerequisites":["g1.l06.permission"],"recognition":[{"id":"r","prompt":"¿Qué pregunta pide permiso para usar algo?","correct":"つかってもいいですか","distractors":["つかってはいけません","つかいますか"],"hint":"La forma て + もいいですか sirve para preguntar si una acción está permitida."}],"production":[{"id":"p","prompt":"Completa: ほんをかりて __。 (¿Puedo tomar prestado el libro?)","answers":["もいいですか"],"hint":"Pregunta por permiso."}]},{"id":"te-prohibition","lesson":6,"title":"Prohibición con てはいけません","explanation":"てはいけません indica que una acción no está permitida.","prerequisites":["g1.l06.permission"],"recognition":[{"id":"r","prompt":"¿Cuál significa «No se puede entrar»?","correct":"はいってはいけません","distractors":["はいってもいいです","はいってください"],"hint":"てはいけません indica que una acción no está permitida."}],"production":[{"id":"p","prompt":"Completa: ここでたべて __。 (No se permite comer.)","answers":["はいけません"],"hint":"Prohibición cortés."}]},{"id":"te-before-after","lesson":6,"title":"Encadenar acciones","explanation":"La forma て conecta dos acciones en secuencia; la forma final aporta tiempo y cortesía.","prerequisites":["g1.l06.sequence-reason"],"recognition":[{"id":"r","prompt":"¿Qué hace primero? みずをのんで、ほんをよみます。","correct":"Bebe agua","distractors":["Lee un libro","Compra agua"],"hint":"La forma て conecta dos acciones en secuencia; la forma final aporta tiempo y cortesía."}],"production":[{"id":"p","prompt":"Completa con forma て: てを __、ごはんをたべます。 (Lavar.)","answers":["あらって"],"hint":"Conjuga あらう a forma て."}]},{"id":"state-result","lesson":7,"title":"Estado resultante con ている","explanation":"Algunos verbos expresan un estado que continúa, como けっこんしている (estar casado), no necesariamente una acción en curso.","prerequisites":["g1.l07.progressive"],"recognition":[{"id":"r","prompt":"¿Qué significa けっこんしています?","correct":"Está casado","distractors":["Se casará mañana","Va a una boda"],"hint":"Algunos verbos expresan un estado que continúa, como けっこんしている (estar casado), no necesariamente una acción en curso."}],"production":[{"id":"p","prompt":"Completa «Vivo en Japón»: にほんにすんで __。","answers":["います"],"hint":"Forma de estado cortés."}]},{"id":"progressive-neg","lesson":7,"title":"Negación de ています","explanation":"Para negar una acción en curso o un estado se emplea ていません.","prerequisites":["g1.l07.progressive"],"recognition":[{"id":"r","prompt":"¿Qué frase indica que no está leyendo en este momento?","correct":"いまほんをよんでいません","distractors":["いまほんをよんでいます","きのうほんをよみました"],"hint":"Para negar una acción en curso o un estado se emplea ていません."}],"production":[{"id":"p","prompt":"Transforma たべています a negativo cortés.","answers":["たべていません"],"hint":"Niega います, no la forma て."}]},{"id":"adjective-link-i","lesson":7,"title":"Unir adjetivos い","explanation":"Para enlazar dos cualidades con un adjetivo en い, cambia su terminación a くて.","prerequisites":["g1.l07.adjective-link"],"recognition":[{"id":"r","prompt":"Completa: このかばんは かる __、べんりです。","correct":"くて","distractors":["いで","くない"],"hint":"Para enlazar dos cualidades con un adjetivo en い, cambia su terminación a くて."}],"production":[{"id":"p","prompt":"Transforma ひろい en forma de enlace.","answers":["ひろくて"],"hint":"Quita い y añade くて."}]},{"id":"adjective-link-na","lesson":7,"title":"Unir adjetivos な","explanation":"Un adjetivo de tipo な se enlaza con で cuando aparece antes de otra cualidad.","prerequisites":["g1.l07.adjective-link"],"recognition":[{"id":"r","prompt":"Completa: このまちは にぎやか __、おもしろいです。","correct":"で","distractors":["くて","な"],"hint":"Un adjetivo de tipo な se enlaza con で cuando aparece antes de otra cualidad."}],"production":[{"id":"p","prompt":"Une しずか con otra cualidad usando su forma de enlace.","answers":["しずかで"],"hint":"Añade で, no な."}]},{"id":"short-noun","lesson":8,"title":"Predicado nominal corto afirmativo","explanation":"En estilo informal, un sustantivo afirmativo presente puede terminar en だ; también se omite en ciertos contextos conversacionales.","prerequisites":["g1.l08.dictionary"],"recognition":[{"id":"r","prompt":"¿Qué forma corta afirmativa explícita corresponde a がくせいです?","correct":"がくせいだ","distractors":["がくせいする","がくせいない"],"hint":"En estilo informal, un sustantivo afirmativo presente puede terminar en だ; también se omite en ciertos contextos conversacionales."}],"production":[{"id":"p","prompt":"Escribe いしゃです en forma corta con だ explícito.","answers":["いしゃだ"],"hint":"Sustituye です por だ."}]},{"id":"short-i-neg","lesson":8,"title":"Negativo corto adjetivo い","explanation":"Los adjetivos de tipo い se niegan cambiando い por くない; con いい se usa よくない.","prerequisites":["g1.l08.short-negative"],"recognition":[{"id":"r","prompt":"¿Qué es el negativo corto de あつい?","correct":"あつくない","distractors":["あついない","あつくありませんでした"],"hint":"Los adjetivos de tipo い se niegan cambiando い por くない; con いい se usa よくない."}],"production":[{"id":"p","prompt":"Transforma いい a negativo corto.","answers":["よくない"],"hint":"Recuerda la excepción いい."}]},{"id":"short-na-neg","lesson":8,"title":"Negativo corto nominal y な","explanation":"じゃない o ではない niegan nombres o adjetivos de tipo な en estilo informal.","prerequisites":["g1.l08.short-negative"],"recognition":[{"id":"r","prompt":"¿Cuál niega げんきだ en forma corta conversacional?","correct":"げんきじゃない","distractors":["げんきくない","げんきではありません"],"hint":"じゃない o ではない niegan nombres o adjetivos de tipo な en estilo informal."}],"production":[{"id":"p","prompt":"Transforma べんりだ a negativo corto usando じゃない.","answers":["べんりじゃない"],"hint":"Omite だ y añade じゃない."}]},{"id":"think-quotation","lesson":8,"title":"Opiniones con とおもう","explanation":"Una proposición en forma corta puede preceder a とおもいます para expresar una opinión. Con nombre o adjetivo な afirmativo se usa だ ante と.","prerequisites":["g1.l08.quotations"],"recognition":[{"id":"r","prompt":"¿Cuál expresa «Creo que es estudiante»?","correct":"がくせいだとおもいます","distractors":["がくせいですとおもいます","がくせいをおもいます"],"hint":"Una proposición en forma corta puede preceder a とおもいます para expresar una opinión. Con nombre o adjetivo な afirmativo se usa だ ante と."}],"production":[{"id":"p","prompt":"Completa: あしたはあめがふる __ おもいます。","answers":["と"],"hint":"Marca el contenido de la opinión."}]},{"id":"i-short-past-neg","lesson":9,"title":"Pasado negativo corto de adjetivos い","explanation":"La terminación くない cambia a くなかった en pasado negativo.","prerequisites":["g1.l09.short-past"],"recognition":[{"id":"r","prompt":"¿Qué forma significa «no era difícil»?","correct":"むずかしくなかった","distractors":["むずかしくない","むずかしかった"],"hint":"La terminación くない cambia a くなかった en pasado negativo."}],"production":[{"id":"p","prompt":"Transforma たかい a pasado negativo corto.","answers":["たかくなかった"],"hint":"Forma negativa en くない, luego pasado."}]},{"id":"noun-short-past","lesson":9,"title":"Pasado corto nominal","explanation":"だった expresa pasado afirmativo de un nombre o de un adjetivo な; じゃなかった, pasado negativo conversacional.","prerequisites":["g1.l09.short-past"],"recognition":[{"id":"r","prompt":"¿Cuál significa «era médico» en forma corta?","correct":"いしゃだった","distractors":["いしゃだ","いしゃでした"],"hint":"だった expresa pasado afirmativo de un nombre o de un adjetivo な; じゃなかった, pasado negativo conversacional."}],"production":[{"id":"p","prompt":"Transforma がくせいだ a pasado corto negativo con じゃ.","answers":["がくせいじゃなかった"],"hint":"Negación pasada nominal."}]},{"id":"relative-past","lesson":9,"title":"Verbo pasado que modifica un nombre","explanation":"En japonés, una oración que describe a un nombre va delante de él. El verbo corto pasado indica una acción ya ocurrida.","prerequisites":["g1.l09.modification"],"recognition":[{"id":"r","prompt":"¿Qué significa きのうかったほん?","correct":"El libro que compré ayer","distractors":["El libro que compraré mañana","Ayer leí un libro"],"hint":"En japonés, una oración que describe a un nombre va delante de él. El verbo corto pasado indica una acción ya ocurrida."}],"production":[{"id":"p","prompt":"Completa «la película que vi»: __ えいが。 (Forma corta pasada de みる.)","answers":["みた"],"hint":"Verbo corto delante del nombre."}]},{"id":"already","lesson":9,"title":"もう y まだ","explanation":"もう + pasado afirmativo puede expresar una acción ya hecha; まだ + ていません, una acción que aún no se ha hecho.","prerequisites":["g1.l09.not-yet"],"recognition":[{"id":"r","prompt":"¿Cuál significa «Ya he comido»?","correct":"もうたべました","distractors":["まだたべていません","これからたべます"],"hint":"もう + pasado afirmativo puede expresar una acción ya hecha; まだ + ていません, una acción que aún no se ha hecho."}],"production":[{"id":"p","prompt":"Completa «Todavía no he leído»: まだほんを __。","answers":["よんでいません"],"hint":"Negativo de ています."}]},{"id":"than-yori","lesson":10,"title":"Punto de comparación より","explanation":"A は B より cualidad expresa que A tiene esa cualidad en mayor grado que B.","prerequisites":["g1.l10.comparison"],"recognition":[{"id":"r","prompt":"Completa: でんしゃは じてんしゃ __ はやいです。","correct":"より","distractors":["から","まで"],"hint":"A は B より cualidad expresa que A tiene esa cualidad en mayor grado que B."}],"production":[{"id":"p","prompt":"Completa «El té es más barato que la leche»: おちゃはぎゅうにゅう __ やすいです。","answers":["より"],"hint":"Marca el término de comparación."}]},{"id":"which-compare","lesson":10,"title":"Comparación entre dos opciones","explanation":"A と B とどちらが… pregunta cuál de dos opciones cumple una cualidad; A のほうが… responde eligiendo una.","prerequisites":["g1.l10.comparison"],"recognition":[{"id":"r","prompt":"¿Qué pregunta compara té y agua?","correct":"おちゃとみずとどちらがすきですか","distractors":["おちゃはどこですか","みずはなんですか"],"hint":"A と B とどちらが… pregunta cuál de dos opciones cumple una cualidad; A のほうが… responde eligiendo una."}],"production":[{"id":"p","prompt":"Completa «Prefiero la bicicleta»: じてんしゃ __ がすきです。 (Usa ほう.)","answers":["のほう"],"hint":"Marca el lado elegido."}]},{"id":"become-i","lesson":10,"title":"Cambio con adjetivo い","explanation":"Con adjetivos い, sustituye い por く y añade なる para expresar un cambio de cualidad.","prerequisites":["g1.l10.superlative-change"],"recognition":[{"id":"r","prompt":"¿Qué significa さむくなりました?","correct":"Se puso frío","distractors":["Hizo calor","No era frío"],"hint":"Con adjetivos い, sustituye い por く y añade なる para expresar un cambio de cualidad."}],"production":[{"id":"p","prompt":"Transforma あたたかい a forma corta «volverse cálido».","answers":["あたたかくなる"],"hint":"Forma adverbial en く + なる."}]},{"id":"become-na","lesson":10,"title":"Cambio con nombre o adjetivo な","explanation":"Con nombres y adjetivos な se usa に + なる para cambio de estado.","prerequisites":["g1.l10.superlative-change"],"recognition":[{"id":"r","prompt":"Completa: ゆうめい __ なりました。","correct":"に","distractors":["く","を"],"hint":"Con nombres y adjetivos な se usa に + なる para cambio de estado."}],"production":[{"id":"p","prompt":"Completa «convertirse en profesor»: せんせい __ なる。","answers":["に"],"hint":"Marca el estado resultante."}]},{"id":"want-object","lesson":11,"title":"Desear una cosa con ほしい","explanation":"ほしい se usa para el deseo de poseer una cosa, típicamente con が. Con verbos se emplea たい.","prerequisites":["g1.l11.desire"],"recognition":[{"id":"r","prompt":"¿Cuál significa «Quiero una bicicleta»?","correct":"じてんしゃがほしいです","distractors":["じてんしゃをしたいです","じてんしゃがすきでした"],"hint":"ほしい se usa para el deseo de poseer una cosa, típicamente con が. Con verbos se emplea たい."}],"production":[{"id":"p","prompt":"Completa: あたらしいかばんが __。 (Quiero un bolso nuevo, cortés.)","answers":["ほしいです"],"hint":"Expresa deseo de una cosa."}]},{"id":"want-negative","lesson":11,"title":"Negación de たい","explanation":"たい se comporta como un adjetivo en い y se niega con たくない.","prerequisites":["g1.l11.desire"],"recognition":[{"id":"r","prompt":"¿Cuál significa «No quiero ir»?","correct":"いきたくないです","distractors":["いきたいません","いきたくありませんでした"],"hint":"たい se comporta como un adjetivo en い y se niega con たくない."}],"production":[{"id":"p","prompt":"Transforma たべたい a negativo corto.","answers":["たべたくない"],"hint":"Quita い y añade くない."}]},{"id":"tari-list","lesson":11,"title":"Ejemplificar acciones con たり","explanation":"La forma corta pasada + り permite enumerar actividades representativas, terminando normalmente en する.","prerequisites":["g1.l11.examples"],"recognition":[{"id":"r","prompt":"¿Qué frase usa la construcción たり para enumerar ejemplos de actividades?","correct":"ほんをよんだり、うたをうたったりします","distractors":["ほんをよんで、うたをうたいます","ほんをよまないです"],"hint":"La forma corta pasada + り permite enumerar actividades representativas, terminando normalmente en する."}],"production":[{"id":"p","prompt":"Completa la forma たり de みる.","answers":["みたり"],"hint":"Pasado みた + り."}]},{"id":"experience-negative","lesson":11,"title":"Negar experiencias","explanation":"Forma pasada corta + ことがない indica no haber vivido una experiencia; ことがありません es cortés.","prerequisites":["g1.l11.experience"],"recognition":[{"id":"r","prompt":"¿Cuál significa «Nunca he estado en Kioto»?","correct":"きょうとにいったことがありません","distractors":["きょうとにいきませんでした","きょうとにいきたいです"],"hint":"Forma pasada corta + ことがない indica no haber vivido una experiencia; ことがありません es cortés."}],"production":[{"id":"p","prompt":"Completa con forma cortés negativa: すしをたべたことが __。","answers":["ありません"],"hint":"No se ha tenido esa experiencia."}]},{"id":"n-desu-question","lesson":12,"title":"Solicitar una explicación","explanation":"んですか pide contexto o explicación. Con nombre o adjetivo な afirmativo se usa な antes de んですか: な＋んですか.","prerequisites":["g1.l12.explanation"],"recognition":[{"id":"r","prompt":"¿Qué pregunta pide una explicación de por qué alguien está ocupado?","correct":"どうしていそがしいんですか","distractors":["なんじですか","いくらですか"],"hint":"んですか pide contexto o explicación. Con nombre o adjetivo な afirmativo se usa な antes de んですか: な＋んですか."}],"production":[{"id":"p","prompt":"Completa, con matiz explicativo: きょうはやすみ __ か。 (¿Es hoy día libre?)","answers":["なんです"],"hint":"Nombre + な + んです."}]},{"id":"advice-negative","lesson":12,"title":"Aconsejar no hacer algo","explanation":"Forma corta negativa + ほうがいい expresa que conviene no realizar una acción.","prerequisites":["g1.l12.advice"],"recognition":[{"id":"r","prompt":"¿Qué consejo indica que es mejor no ir?","correct":"いかないほうがいいです","distractors":["いったほうがいいです","いってもいいです"],"hint":"Forma corta negativa + ほうがいい expresa que conviene no realizar una acción."}],"production":[{"id":"p","prompt":"Completa «Mejor no comer»: たべない __ がいいです。","answers":["ほう"],"hint":"Construcción de recomendación."}]},{"id":"excess-adjective","lesson":12,"title":"Exceso con すぎる","explanation":"Con adjetivo い, elimina la い y añade すぎる; con adjetivo な se usa el tema sin な. Expresa exceso.","prerequisites":["g1.l12.advice"],"recognition":[{"id":"r","prompt":"¿Qué significa たかすぎます?","correct":"Es demasiado caro","distractors":["Es barato","No es caro"],"hint":"Con adjetivo い, elimina la い y añade すぎる; con adjetivo な se usa el tema sin な. Expresa exceso."}],"production":[{"id":"p","prompt":"Transforma おおきい a forma corta «ser demasiado grande».","answers":["おおきすぎる"],"hint":"Base sin い + すぎる."}]},{"id":"not-necessary","lesson":12,"title":"Ausencia de obligación","explanation":"La forma negativa en なくても + いい expresa que no hace falta hacer algo.","prerequisites":["g1.l12.obligation"],"recognition":[{"id":"r","prompt":"¿Qué significa いかなくてもいいです?","correct":"No hace falta ir","distractors":["No se permite ir","Hay que ir"],"hint":"La forma negativa en なくても + いい expresa que no hace falta hacer algo."}],"production":[{"id":"p","prompt":"Completa «No hace falta estar de pie»: たたなくても __。","answers":["いいです"],"hint":"Expresa que la acción no es necesaria."}]}],"passages":[{"id":"mori","lesson":1,"title":"Presentación de Mori","japanese":"わたしは もりです。にほんじんです。だいがくの にねんせいです。","translation":"Soy Mori. Soy japonés. Estoy en segundo curso de universidad.","questions":[{"id":"q1","prompt":"¿Qué nacionalidad tiene?","correct":"Japonesa","distractors":["China","No se indica"],"evidence":"にほんじんです: es una persona japonesa."},{"id":"q2","prompt":"¿En qué curso está?","correct":"Segundo","distractors":["Primero","Cuarto"],"evidence":"にねんせいです: segundo curso."}]},{"id":"staff","lesson":1,"title":"Dos personas","japanese":"いとうさんは きょうしです。すずきさんは かいしゃいんです。いとうさんは すずきさんの ともだちです。","translation":"Ito es docente. Suzuki trabaja en una empresa. Ito es amigo de Suzuki.","questions":[{"id":"q1","prompt":"¿Quién trabaja en una empresa?","correct":"Suzuki","distractors":["Ito","Ninguno"],"evidence":"すずきさんは かいしゃいんです."},{"id":"q2","prompt":"¿Qué relación tienen?","correct":"Amistad","distractors":["Familia","No se indica"],"evidence":"ともだちです: son amigos."}]},{"id":"umbrella","lesson":2,"title":"Un paraguas en la tienda","japanese":"ここは みせです。この かさは せんえんです。その かさは ごひゃくえんです。","translation":"Estamos en una tienda. Este paraguas cuesta mil yenes. Ese cuesta quinientos.","questions":[{"id":"q1","prompt":"¿Cuánto cuesta el paraguas cercano a quien habla?","correct":"1.000 yenes","distractors":["500 yenes","100 yenes"],"evidence":"この かさは せんえんです."},{"id":"q2","prompt":"¿Cuál cuesta menos?","correct":"El paraguas cercano al interlocutor","distractors":["El cercano al hablante","Cuestan igual"],"evidence":"その かさ: ごひゃくえん."}]},{"id":"desk-items","lesson":2,"title":"Objetos de clase","japanese":"これは わたしの えんぴつです。それは せんせいの じしょです。あれは ほんです。わたしの ほんじゃないです。","translation":"Este es mi lápiz. Ese es el diccionario del profesor. Aquello es un libro. No es mi libro.","questions":[{"id":"q1","prompt":"¿De quién es el diccionario?","correct":"Del profesor","distractors":["Del hablante","No se dice"],"evidence":"せんせいの じしょ."},{"id":"q2","prompt":"¿Qué afirma sobre el libro lejano?","correct":"No es suyo","distractors":["Es suyo","Es un diccionario"],"evidence":"わたしの ほんじゃないです."}]},{"id":"commute","lesson":3,"title":"Rutina de la mañana","japanese":"まいあさ しちじに おきます。うちで あさごはんを たべます。はちじに でんしゃで がっこうに いきます。","translation":"Cada mañana me levanto a las siete. Desayuno en casa. A las ocho voy a la escuela en tren.","questions":[{"id":"q1","prompt":"¿A qué hora sale hacia la escuela?","correct":"A las ocho","distractors":["A las siete","A las seis"],"evidence":"はちじに でんしゃで がっこうに いきます."},{"id":"q2","prompt":"¿Dónde desayuna?","correct":"En casa","distractors":["En la escuela","En la estación"],"evidence":"うちで あさごはんを たべます."}]},{"id":"weeknight","lesson":3,"title":"Una noche tranquila","japanese":"げつようびは うちで べんきょうします。よる ともだちと おんがくを ききます。えいがは みません。","translation":"El lunes estudio en casa. Por la noche escucho música con un amigo. No veo películas.","questions":[{"id":"q1","prompt":"¿Qué hace por la noche?","correct":"Escucha música","distractors":["Estudia en la escuela","Ve películas"],"evidence":"よる ともだちと おんがくを ききます."},{"id":"q2","prompt":"¿Con quién lo hace?","correct":"Con un amigo","distractors":["Con su padre","Solo"],"evidence":"ともだちと: con un amigo."}]},{"id":"room","lesson":4,"title":"La habitación de Haru","japanese":"へやに つくえが あります。つくえの うえに じしょが あります。いすの となりに いぬが います。","translation":"En la habitación hay un escritorio. Encima hay un diccionario. Junto a la silla hay un perro.","questions":[{"id":"q1","prompt":"¿Dónde está el diccionario?","correct":"Sobre el escritorio","distractors":["Bajo la silla","Dentro de un bolso"],"evidence":"つくえの うえに じしょが あります."},{"id":"q2","prompt":"¿Qué animal hay?","correct":"Perro","distractors":["Gato","Pájaro"],"evidence":"いぬが います."}]},{"id":"yesterday-bicycle","lesson":4,"title":"Una tarde en el parque","japanese":"きのう じてんしゃで こうえんに いきました。こうえんの まえに みせが ありました。みせで おちゃを かいました。","translation":"Ayer fui al parque en bicicleta. Delante había una tienda. Compré té allí.","questions":[{"id":"q1","prompt":"¿Cómo fue al parque?","correct":"En bicicleta","distractors":["En tren","A pie"],"evidence":"じてんしゃで こうえんに いきました."},{"id":"q2","prompt":"¿Qué compró?","correct":"Té","distractors":["Café","Un libro"],"evidence":"おちゃを かいました."}]},{"id":"town","lesson":5,"title":"Dos barrios","japanese":"わたしの まちは ちいさいです。でも べんりです。えきは ちかいです。ともだちの まちは にぎやかです。","translation":"Mi ciudad es pequeña, pero práctica. La estación está cerca. La ciudad de mi amigo es animada.","questions":[{"id":"q1","prompt":"¿Cómo es la ciudad del hablante?","correct":"Pequeña","distractors":["Grande","Ruidosa"],"evidence":"わたしの まちは ちいさいです."},{"id":"q2","prompt":"¿Cómo describe la ciudad del amigo?","correct":"Animada","distractors":["Tranquila","Oscura"],"evidence":"ともだちの まちは にぎやかです."}]},{"id":"food","lesson":5,"title":"El almuerzo","japanese":"きょうの ひるごはんは さかなと ごはんです。とても おいしいです。やさいも あります。わたしは やさいが すきです。","translation":"Hoy hay pescado y arroz para comer. Está muy rico. También hay verduras. Me gustan las verduras.","questions":[{"id":"q1","prompt":"¿Qué acompaña al arroz?","correct":"Pescado","distractors":["Carne","Pan"],"evidence":"さかなと ごはん."},{"id":"q2","prompt":"¿Qué alimento dice que le gusta?","correct":"Verduras","distractors":["Carne","No menciona ninguno"],"evidence":"やさいが すきです."}]},{"id":"library-rules","lesson":6,"title":"Normas de la biblioteca","japanese":"ここは としょかんです。しずかに してください。みずを のんでも いいです。でも ごはんを たべては いけません。","translation":"Esto es una biblioteca. Por favor, guarda silencio. Puedes beber agua, pero no comer.","questions":[{"id":"q1","prompt":"¿Qué se permite?","correct":"Beber agua","distractors":["Comer","Hablar en voz alta"],"evidence":"みずを のんでも いいです."},{"id":"q2","prompt":"¿Qué se pide?","correct":"Guardar silencio","distractors":["Apagar todas las luces","Cerrar la biblioteca"],"evidence":"しずかに してください."}]},{"id":"get-ready","lesson":6,"title":"Prepararse para salir","japanese":"まどを しめて、でんきを けして ください。それから かばんを もって、げんかんで まって ください。","translation":"Cierra la ventana y apaga la luz, por favor. Después, coge el bolso y espera en la entrada.","questions":[{"id":"q1","prompt":"¿Qué se pide apagar?","correct":"La luz","distractors":["La radio","El aire acondicionado"],"evidence":"でんきを けして ください."},{"id":"q2","prompt":"¿Dónde hay que esperar?","correct":"En la entrada de la casa","distractors":["En la cocina","En el parque"],"evidence":"げんかんで まって ください."}]},{"id":"family-afternoon","lesson":7,"title":"En casa por la tarde","japanese":"ちちは いま てがみを かいています。ははは おちゃを のんでいます。いもうとは ねています。わたしは ほんを よんでいます。","translation":"Mi padre está escribiendo una carta. Mi madre está bebiendo té. Mi hermana pequeña duerme. Yo leo un libro.","questions":[{"id":"q1","prompt":"¿Quién está escribiendo?","correct":"Su padre","distractors":["Su madre","Su hermana"],"evidence":"ちちは いま てがみを かいています."},{"id":"q2","prompt":"¿Qué hace la hermana pequeña?","correct":"Duerme","distractors":["Lee","Bebe té"],"evidence":"いもうとは ねています."}]},{"id":"new-colleague","lesson":7,"title":"Un compañero","japanese":"たなかさんは げんきで、あかるいです。いま とうきょうに すんでいます。まいにち がっこうに にほんごを ならいに いきます。","translation":"Tanaka tiene energía y es alegre. Actualmente vive en Tokio. Cada día va a la escuela a aprender japonés.","questions":[{"id":"q1","prompt":"¿Dónde vive?","correct":"Tokio","distractors":["Kioto","Osaka"],"evidence":"とうきょうに すんでいます."},{"id":"q2","prompt":"¿Para qué va a la escuela?","correct":"Para aprender japonés","distractors":["Para jugar al fútbol","Para enseñar inglés"],"evidence":"にほんごを ならいに いきます."}]},{"id":"weekend-weather","lesson":8,"title":"Planes según el tiempo","japanese":"わたしは あした ゆきが ふると おもいます。ともだちは あした はれると おもっています。わたしは うちで ほんを よみます。","translation":"Creo que mañana nevará. Mi amigo cree que despejará. Yo leeré en casa.","questions":[{"id":"q1","prompt":"¿Qué tiempo cree que hará el hablante?","correct":"Nevada","distractors":["Sol","Lluvia"],"evidence":"ゆきが ふると おもいます."},{"id":"q2","prompt":"¿Qué piensa hacer el hablante?","correct":"Leer en casa","distractors":["Salir al parque","Ir a trabajar"],"evidence":"うちで ほんを よみます."}]},{"id":"class-notice","lesson":8,"title":"Un aviso de clase","japanese":"せんせいは あした しゅくだいを もってきて くださいと いいました。ともだちは きょう しゅくだいを します。わたしも きょう します。","translation":"El profesor dijo que trajéramos los deberes mañana. Mi amigo hará los deberes hoy. Yo también los haré hoy.","questions":[{"id":"q1","prompt":"¿Qué pidió el profesor?","correct":"Traer los deberes mañana","distractors":["No venir mañana","Comprar un libro"],"evidence":"あした しゅくだいを もってきて くださいと いいました."},{"id":"q2","prompt":"¿Cuándo los hará el hablante?","correct":"Hoy","distractors":["Ayer","Mañana por la tarde"],"evidence":"わたしは きょう します."}]},{"id":"loan-book","lesson":9,"title":"El libro prestado","japanese":"これは せんしゅう としょかんで かりた ほんです。まだ おわりまで よんでいません。あした ほんを かえします。","translation":"Este es el libro que tomé prestado la semana pasada. Todavía no lo he terminado. Mañana lo devolveré.","questions":[{"id":"q1","prompt":"¿Dónde consiguió el libro?","correct":"Biblioteca","distractors":["Librería","Escuela"],"evidence":"としょかんで かりた ほん."},{"id":"q2","prompt":"¿Cuándo lo devolverá?","correct":"Mañana","distractors":["Hoy","La semana pasada"],"evidence":"あした ほんを かえします."}]},{"id":"lost-pencil","lesson":9,"title":"Un lápiz de recuerdo","japanese":"きのう なくした えんぴつは ちちに もらった えんぴつです。きょう きょうしつで みつけました。とても うれしかったです。","translation":"El lápiz que perdí ayer era uno que me dio mi padre. Hoy lo encontré en el aula. Me alegró mucho.","questions":[{"id":"q1","prompt":"¿De quién había recibido el lápiz?","correct":"De su padre","distractors":["De su amigo","Del profesor"],"evidence":"ちちに もらった えんぴつ."},{"id":"q2","prompt":"¿Dónde lo encontró?","correct":"En el aula","distractors":["En la calle","En casa"],"evidence":"きょう きょうしつで みつけました."}]},{"id":"travel-choice","lesson":10,"title":"Viaje de fin de semana","japanese":"でんしゃは じてんしゃより はやいです。でも きょうは じてんしゃで いく つもりです。てんきが いいですから。","translation":"El tren es más rápido que la bicicleta. Pero hoy pienso ir en bicicleta porque hace buen tiempo.","questions":[{"id":"q1","prompt":"¿Qué transporte es más rápido?","correct":"El tren","distractors":["La bicicleta","Son iguales"],"evidence":"でんしゃは じてんしゃより はやいです."},{"id":"q2","prompt":"¿Por qué piensa ir en bicicleta?","correct":"Hace buen tiempo","distractors":["El tren no funciona","Tiene un billete"],"evidence":"てんきが いいですから."}]},{"id":"seasons","lesson":10,"title":"Mi estación favorita","japanese":"わたしは ふゆより はるの ほうが すきです。はるは あたたかくなります。ことしは はるに やまに いく つもりです。","translation":"Prefiero la primavera al invierno. En primavera empieza a hacer calor. Este año pienso ir a la montaña en primavera.","questions":[{"id":"q1","prompt":"¿Qué estación prefiere?","correct":"Primavera","distractors":["Invierno","Otoño"],"evidence":"はるの ほうが すきです."},{"id":"q2","prompt":"¿Adónde planea ir?","correct":"A la montaña","distractors":["Al mar","Al cine"],"evidence":"やまに いく つもりです."}]},{"id":"weekend-vacation","lesson":11,"title":"Vacaciones cortas","japanese":"わたしは うみに いったことが あります。こんどは やまに いきたいです。やまで しゃしんを とったり、あるいたり したいです。","translation":"He ido al mar. La próxima vez quiero ir a la montaña. Quiero sacar fotos y caminar por allí.","questions":[{"id":"q1","prompt":"¿Qué experiencia ya ha tenido?","correct":"Ir al mar","distractors":["Subir una montaña","Ir a un museo"],"evidence":"うみに いったことが あります."},{"id":"q2","prompt":"¿Qué quiere hacer en la montaña?","correct":"Sacar fotos y caminar","distractors":["Nadar y correr","Leer y dormir"],"evidence":"しゃしんを とったり、あるいたり したいです."}]},{"id":"birthday","lesson":11,"title":"Un cumpleaños","japanese":"あしたは ともだちの たんじょうびです。わたしは ほんを あげたいです。いっしょに ごはんを たべたり、うたを うたったり します。","translation":"Mañana es el cumpleaños de mi amigo. Quiero regalarle un libro. Comeremos y cantaremos juntos.","questions":[{"id":"q1","prompt":"¿Qué quiere regalar?","correct":"Un libro","distractors":["Un reloj","Flores"],"evidence":"ほんを あげたいです."},{"id":"q2","prompt":"¿Qué harán juntos?","correct":"Comer y cantar","distractors":["Estudiar y escribir","Nadar y viajar"],"evidence":"ごはんを たべたり、うたを うたったり します."}]},{"id":"rest","lesson":12,"title":"Una recomendación","japanese":"きのうから あたまが いたいんです。きょうは ねつも あります。いしゃは うちで やすんだほうが いいと いいました。","translation":"Me duele la cabeza desde ayer. Hoy también tengo fiebre. El médico me dijo que sería mejor descansar en casa.","questions":[{"id":"q1","prompt":"¿Qué le duele desde ayer?","correct":"La cabeza","distractors":["La espalda","El brazo"],"evidence":"あたまが いたいんです."},{"id":"q2","prompt":"¿Qué le recomendó el médico?","correct":"Descansar en casa","distractors":["Ir al gimnasio","Caminar al colegio"],"evidence":"うちで やすんだほうが いい."}]},{"id":"tomorrow-exam","lesson":12,"title":"Preparativos","japanese":"あした しけんが あるんです。きょうは べんきょうしなければ なりません。でも よるおそくまで べんきょうしすぎないほうが いいです。","translation":"Mañana tengo un examen. Hoy debo estudiar. Pero es mejor no estudiar demasiado hasta tarde.","questions":[{"id":"q1","prompt":"¿Qué tiene mañana?","correct":"Un examen","distractors":["Una comida familiar","Un viaje"],"evidence":"あした しけんが あるんです."},{"id":"q2","prompt":"¿Qué debe hacer hoy?","correct":"Estudiar","distractors":["Viajar","Ir de compras"],"evidence":"べんきょうしなければ なりません."}]}]},{"schema":1,"id":"p110","title":"Conversaciones cotidianas · 12 lecciones","dialogues":[{"id":"first-meeting","lesson":1,"title":"Primera presentación","turns":[{"speaker":"A","japanese":"はじめまして。わたしは みずのです。","translation":"Mucho gusto. Soy Mizuno."},{"speaker":"B","japanese":"はじめまして。わたしは さきです。がくせいです。","translation":"Mucho gusto. Soy Saki. Soy estudiante."},{"speaker":"A","japanese":"わたしは だいがくせいです。","translation":"Soy universitario."}],"translation":"A: Mucho gusto. Soy Mizuno.\nB: Mucho gusto. Soy Saki. Soy estudiante.\nA: Soy universitario.","questions":[{"id":"q1","prompt":"¿Cómo se presenta B?","correct":"Saki","distractors":["Mizuno","Tanaka"],"evidence":"B: わたしは さきです."},{"id":"q2","prompt":"¿Qué afirma A al final?","correct":"Que es universitario","distractors":["Que es médico","Que no estudia"],"evidence":"わたしは だいがくせいです."}]},{"id":"reception","lesson":1,"title":"En recepción","turns":[{"speaker":"A","japanese":"おなまえは なんですか。","translation":"¿Cómo se llama?"},{"speaker":"B","japanese":"やまだです。","translation":"Soy Yamada."},{"speaker":"A","japanese":"がくせいですか。","translation":"¿Es estudiante?"},{"speaker":"B","japanese":"いいえ。きょうしです。","translation":"No. Soy docente."}],"translation":"A: ¿Cómo se llama?\nB: Soy Yamada.\nA: ¿Es estudiante?\nB: No. Soy docente.","questions":[{"id":"q1","prompt":"¿Cómo se llama B?","correct":"Yamada","distractors":["Saki","Mori"],"evidence":"やまだです."},{"id":"q2","prompt":"¿Cuál es su profesión?","correct":"Docente","distractors":["Estudiante","Dependiente"],"evidence":"きょうしです."}]},{"id":"stationery","lesson":2,"title":"En una papelería","turns":[{"speaker":"A","japanese":"すみません。この えんぴつは いくらですか。","translation":"Disculpe, ¿cuánto cuesta este lápiz?"},{"speaker":"B","japanese":"ひゃくえんです。","translation":"Cien yenes."},{"speaker":"A","japanese":"じゃ、これを おねがいします。","translation":"Entonces, este, por favor."},{"speaker":"B","japanese":"ありがとうございます。","translation":"Muchas gracias."}],"translation":"A: Disculpe, ¿cuánto cuesta este lápiz?\nB: Cien yenes.\nA: Entonces, este, por favor.\nB: Muchas gracias.","questions":[{"id":"q1","prompt":"¿Qué compra A?","correct":"Un lápiz","distractors":["Un libro","Un paraguas"],"evidence":"この えんぴつ: este lápiz."},{"id":"q2","prompt":"¿Cuánto cuesta?","correct":"100 yenes","distractors":["500 yenes","1.000 yenes"],"evidence":"ひゃくえんです."}]},{"id":"which-bag","lesson":2,"title":"Elegir un bolso","turns":[{"speaker":"A","japanese":"その かばんは あなたのですか。","translation":"¿Ese bolso es suyo?"},{"speaker":"B","japanese":"いいえ、せんせいのです。","translation":"No, es del profesor."},{"speaker":"A","japanese":"じゃ、これは？","translation":"Entonces, ¿este?"},{"speaker":"B","japanese":"それは わたしの かばんです。","translation":"Ese es mi bolso."}],"translation":"A: ¿Ese bolso es suyo?\nB: No, es del profesor.\nA: Entonces, ¿este?\nB: Ese es mi bolso.","questions":[{"id":"q1","prompt":"¿De quién es el primer bolso?","correct":"Del profesor","distractors":["De B","De A"],"evidence":"せんせいのです."},{"id":"q2","prompt":"¿De quién es el segundo bolso?","correct":"De B","distractors":["Del profesor","De A"],"evidence":"B: わたしの かばんです."}]},{"id":"invitation","lesson":3,"title":"Planes para la tarde","turns":[{"speaker":"A","japanese":"きょう えいがを みますか。","translation":"¿Vas a ver una película hoy?"},{"speaker":"B","japanese":"いいえ、きょうは べんきょうします。","translation":"No, hoy estudio."},{"speaker":"A","japanese":"あしたは？","translation":"¿Y mañana?"},{"speaker":"B","japanese":"あしたは えいがを みます。","translation":"Mañana veré una película."}],"translation":"A: ¿Vas a ver una película hoy?\nB: No, hoy estudio.\nA: ¿Y mañana?\nB: Mañana veré una película.","questions":[{"id":"q1","prompt":"¿Qué hace B hoy?","correct":"Estudia","distractors":["Ve una película","Duerme"],"evidence":"きょうは べんきょうします."},{"id":"q2","prompt":"¿Cuándo verá una película?","correct":"Mañana","distractors":["Hoy","Ayer"],"evidence":"あしたは えいがを みます."}]},{"id":"breakfast","lesson":3,"title":"Rutina de dos amigos","turns":[{"speaker":"A","japanese":"まいあさ なんじに おきますか。","translation":"¿A qué hora te levantas cada mañana?"},{"speaker":"B","japanese":"ろくじに おきます。","translation":"Me levanto a las seis."},{"speaker":"A","japanese":"あさごはんは うちで たべますか。","translation":"¿Desayunas en casa?"},{"speaker":"B","japanese":"はい、うちで たべます。","translation":"Sí, desayuno en casa."}],"translation":"A: ¿A qué hora te levantas cada mañana?\nB: Me levanto a las seis.\nA: ¿Desayunas en casa?\nB: Sí, desayuno en casa.","questions":[{"id":"q1","prompt":"¿A qué hora se levanta B?","correct":"A las seis","distractors":["A las siete","A las ocho"],"evidence":"ろくじに おきます."},{"id":"q2","prompt":"¿Dónde desayuna?","correct":"En casa","distractors":["En la escuela","En la estación"],"evidence":"うちで たべます."}]},{"id":"lost-key","lesson":4,"title":"¿Dónde están las llaves?","turns":[{"speaker":"A","japanese":"かぎは どこですか。","translation":"¿Dónde están las llaves?"},{"speaker":"B","japanese":"つくえの うえに あります。","translation":"Están sobre el escritorio."},{"speaker":"A","japanese":"あ、ありました。ありがとう。","translation":"Ah, aquí están. Gracias."}],"translation":"A: ¿Dónde están las llaves?\nB: Están sobre el escritorio.\nA: Ah, aquí están. Gracias.","questions":[{"id":"q1","prompt":"¿Dónde estaban las llaves?","correct":"Sobre el escritorio","distractors":["Bajo la silla","Al lado de la puerta"],"evidence":"つくえの うえに あります."},{"id":"q2","prompt":"¿Las encuentra A?","correct":"Sí","distractors":["No","No se indica"],"evidence":"ありました: las encontró."}]},{"id":"yesterday-trip","lesson":4,"title":"Recordar ayer","turns":[{"speaker":"A","japanese":"きのう どこに いきましたか。","translation":"¿Adónde fuiste ayer?"},{"speaker":"B","japanese":"ほんやに いきました。","translation":"Fui a una librería."},{"speaker":"A","japanese":"なにを かいましたか。","translation":"¿Qué compraste?"},{"speaker":"B","japanese":"じしょを かいました。","translation":"Compré un diccionario."}],"translation":"A: ¿Adónde fuiste ayer?\nB: Fui a una librería.\nA: ¿Qué compraste?\nB: Compré un diccionario.","questions":[{"id":"q1","prompt":"¿Dónde estuvo B?","correct":"En una librería","distractors":["En un hospital","En un parque"],"evidence":"ほんやに いきました."},{"id":"q2","prompt":"¿Qué compró?","correct":"Un diccionario","distractors":["Una revista","Un lápiz"],"evidence":"じしょを かいました."}]},{"id":"shopping-advice","lesson":5,"title":"Elegir ropa","turns":[{"speaker":"A","japanese":"この ふくは どうですか。","translation":"¿Qué te parece esta ropa?"},{"speaker":"B","japanese":"きれいです。でも たかいです。","translation":"Es bonita. Pero es cara."},{"speaker":"A","japanese":"その ふくは やすいです。","translation":"Esa ropa es barata."},{"speaker":"B","japanese":"じゃ、それが いいです。","translation":"Entonces, prefiero esa."}],"translation":"A: ¿Qué te parece esta ropa?\nB: Es bonita. Pero es cara.\nA: Esa ropa es barata.\nB: Entonces, prefiero esa.","questions":[{"id":"q1","prompt":"¿Por qué duda B de la primera prenda?","correct":"Es cara","distractors":["Es vieja","Es pequeña"],"evidence":"でも たかいです."},{"id":"q2","prompt":"¿Cuál elige B?","correct":"La segunda","distractors":["La primera","Ninguna"],"evidence":"それが いいです."}]},{"id":"cafe-taste","lesson":5,"title":"En una cafetería","turns":[{"speaker":"A","japanese":"おちゃが すきですか。","translation":"¿Te gusta el té?"},{"speaker":"B","japanese":"はい、すきです。あまい おかしも すきです。","translation":"Sí. También me gustan los dulces."},{"speaker":"A","japanese":"この おかしは おいしいです。","translation":"Este dulce está muy bueno."},{"speaker":"B","japanese":"そうですか。","translation":"¿Ah, sí?"}],"translation":"A: ¿Te gusta el té?\nB: Sí. También me gustan los dulces.\nA: Este dulce está muy bueno.\nB: ¿Ah, sí?","questions":[{"id":"q1","prompt":"¿Qué gusta a B además del té?","correct":"Dulces","distractors":["Pescado","Verduras"],"evidence":"あまい おかしも すきです."},{"id":"q2","prompt":"¿Qué dice A del dulce?","correct":"Está rico","distractors":["Es caro","Está frío"],"evidence":"この おかしは おいしいです."}]},{"id":"museum","lesson":6,"title":"Permiso en un museo","turns":[{"speaker":"A","japanese":"ここで しゃしんを とっても いいですか。","translation":"¿Puedo hacer fotos aquí?"},{"speaker":"B","japanese":"はい、いいです。でも ここで たべては いけません。","translation":"Sí, pero no se puede comer aquí."},{"speaker":"A","japanese":"わかりました。","translation":"Entendido."}],"translation":"A: ¿Puedo hacer fotos aquí?\nB: Sí, pero no se puede comer aquí.\nA: Entendido.","questions":[{"id":"q1","prompt":"¿Qué permiso pide A?","correct":"Hacer fotos","distractors":["Entrar con comida","Fumar"],"evidence":"しゃしんを とっても いいですか."},{"id":"q2","prompt":"¿Qué está prohibido?","correct":"Comer","distractors":["Hacer fotos","Estar de pie"],"evidence":"たべては いけません."}]},{"id":"help-home","lesson":6,"title":"Ayuda en casa","turns":[{"speaker":"A","japanese":"すみません。まどを あけて ください。","translation":"Por favor, abra la ventana."},{"speaker":"B","japanese":"はい。でんきも つけますか。","translation":"Sí. ¿Enciendo también la luz?"},{"speaker":"A","japanese":"いいえ、けっこうです。","translation":"No, gracias."}],"translation":"A: Por favor, abra la ventana.\nB: Sí. ¿Enciendo también la luz?\nA: No, gracias.","questions":[{"id":"q1","prompt":"¿Qué pide A?","correct":"Abrir la ventana","distractors":["Cerrar la puerta","Apagar la luz"],"evidence":"まどを あけて ください."},{"id":"q2","prompt":"¿Quiere que enciendan la luz?","correct":"No","distractors":["Sí","No se menciona"],"evidence":"いいえ、けっこうです."}]},{"id":"phone","lesson":7,"title":"Una llamada informal cortés","turns":[{"speaker":"A","japanese":"いま なにを していますか。","translation":"¿Qué estás haciendo ahora?"},{"speaker":"B","japanese":"うちで ばんごはんを つくっています。","translation":"Estoy haciendo la cena en casa."},{"speaker":"A","japanese":"じゃ、あとで でんわします。","translation":"Entonces, te llamo más tarde."},{"speaker":"B","japanese":"はい。","translation":"De acuerdo."}],"translation":"A: ¿Qué estás haciendo ahora?\nB: Estoy haciendo la cena en casa.\nA: Entonces, te llamo más tarde.\nB: De acuerdo.","questions":[{"id":"q1","prompt":"¿Qué hace B?","correct":"Prepara la cena","distractors":["Come en un restaurante","Lee un libro"],"evidence":"ばんごはんを つくっています."},{"id":"q2","prompt":"¿Cuándo llamará A?","correct":"Más tarde","distractors":["Mañana","Ahora mismo"],"evidence":"あとで でんわします."}]},{"id":"new-neighbor","lesson":7,"title":"Un vecino nuevo","turns":[{"speaker":"A","japanese":"どこに すんでいますか。","translation":"¿Dónde vive?"},{"speaker":"B","japanese":"この まちに すんでいます。えきの ちかくです。","translation":"Vivo en esta ciudad. Cerca de la estación."},{"speaker":"A","japanese":"おしごとは？","translation":"¿Y su trabajo?"},{"speaker":"B","japanese":"びょういんで はたらいています。","translation":"Trabajo en un hospital."}],"translation":"A: ¿Dónde vive?\nB: Vivo en esta ciudad. Cerca de la estación.\nA: ¿Y su trabajo?\nB: Trabajo en un hospital.","questions":[{"id":"q1","prompt":"¿Dónde vive B respecto a la estación?","correct":"Cerca","distractors":["Lejos","Dentro"],"evidence":"えきの ちかくです."},{"id":"q2","prompt":"¿Dónde trabaja?","correct":"En un hospital","distractors":["En una escuela","En una tienda"],"evidence":"びょういんで はたらいています."}]},{"id":"weather-plan","lesson":8,"title":"Planes entre amigos","turns":[{"speaker":"A","japanese":"あした、こうえんに いく？","translation":"¿Vas al parque mañana?"},{"speaker":"B","japanese":"いかない。あめが ふると おもう。","translation":"No. Creo que lloverá."},{"speaker":"A","japanese":"じゃ、うちで えいがを みる？","translation":"Entonces, ¿vemos una película en casa?"},{"speaker":"B","japanese":"うん。","translation":"Sí."}],"translation":"A: ¿Vas al parque mañana?\nB: No. Creo que lloverá.\nA: Entonces, ¿vemos una película en casa?\nB: Sí.","questions":[{"id":"q1","prompt":"¿Por qué B no va al parque?","correct":"Cree que lloverá","distractors":["Tiene examen","Hace frío hoy"],"evidence":"あめが ふると おもう."},{"id":"q2","prompt":"¿Qué propone A?","correct":"Ver una película en casa","distractors":["Ir al cine","Ir al parque"],"evidence":"うちで えいがを みる？"}]},{"id":"small-talk","lesson":8,"title":"Charla sobre un compañero","turns":[{"speaker":"A","japanese":"あのひとは せんせい？","translation":"¿Esa persona es profesor?"},{"speaker":"B","japanese":"ううん、がくせいだと おもう。","translation":"No, creo que es estudiante."},{"speaker":"A","japanese":"そう？","translation":"¿Ah, sí?"},{"speaker":"B","japanese":"うん。","translation":"Sí."}],"translation":"A: ¿Esa persona es profesor?\nB: No, creo que es estudiante.\nA: ¿Ah, sí?\nB: Sí.","questions":[{"id":"q1","prompt":"¿Qué cree B que es esa persona?","correct":"Estudiante","distractors":["Profesor","Empleado de empresa"],"evidence":"がくせいだと おもう."},{"id":"q2","prompt":"¿B presenta su respuesta como certeza o como opinión?","correct":"Opinión","distractors":["Orden","Petición"],"evidence":"と おもう expresa lo que cree."}]},{"id":"gift-book","lesson":9,"title":"Un regalo","turns":[{"speaker":"A","japanese":"それは きのう かった ほん？","translation":"¿Ese es el libro que compraste ayer?"},{"speaker":"B","japanese":"うん。あねに あげる。","translation":"Sí. Se lo daré a mi hermana mayor."},{"speaker":"A","japanese":"いいね。","translation":"Qué bien."}],"translation":"A: ¿Ese es el libro que compraste ayer?\nB: Sí. Se lo daré a mi hermana mayor.\nA: Qué bien.","questions":[{"id":"q1","prompt":"¿Cuándo compró el libro B?","correct":"Ayer","distractors":["Hoy","Mañana"],"evidence":"きのう かった ほん."},{"id":"q2","prompt":"¿Para quién es el libro?","correct":"Para su hermana mayor","distractors":["Para su madre","Para su profesor"],"evidence":"あねに あげる."}]},{"id":"homework-done","lesson":9,"title":"Deberes pendientes","turns":[{"speaker":"A","japanese":"しゅくだい、もう した？","translation":"¿Ya hiciste los deberes?"},{"speaker":"B","japanese":"まだ していない。","translation":"Todavía no."},{"speaker":"A","japanese":"いつ する？","translation":"¿Cuándo los harás?"},{"speaker":"B","japanese":"きょうの よる。","translation":"Esta noche."}],"translation":"A: ¿Ya hiciste los deberes?\nB: Todavía no.\nA: ¿Cuándo los harás?\nB: Esta noche.","questions":[{"id":"q1","prompt":"¿Ha terminado B los deberes?","correct":"No","distractors":["Sí","Se le han perdido"],"evidence":"まだ していない."},{"id":"q2","prompt":"¿Cuándo piensa hacerlos?","correct":"Esta noche","distractors":["Mañana por la mañana","El domingo"],"evidence":"きょうの よる."}]},{"id":"travel-train","lesson":10,"title":"Elegir transporte","turns":[{"speaker":"A","japanese":"でんしゃと じてんしゃと、どちらが いいですか。","translation":"¿Qué prefieres, tren o bicicleta?"},{"speaker":"B","japanese":"でんしゃの ほうが はやいです。","translation":"El tren es más rápido."},{"speaker":"A","japanese":"じゃ、でんしゃで いきましょう。","translation":"Entonces vayamos en tren."}],"translation":"A: ¿Qué prefieres, tren o bicicleta?\nB: El tren es más rápido.\nA: Entonces vayamos en tren.","questions":[{"id":"q1","prompt":"¿Qué transporte considera más rápido B?","correct":"Tren","distractors":["Bicicleta","Ambos igual"],"evidence":"でんしゃの ほうが はやいです."},{"id":"q2","prompt":"¿Cuál propone A?","correct":"Tren","distractors":["Bicicleta","A pie"],"evidence":"でんしゃで いきましょう."}]},{"id":"seasons-talk","lesson":10,"title":"Vacaciones","turns":[{"speaker":"A","japanese":"はると あきと どちらが すきですか。","translation":"¿Qué estación prefieres, primavera u otoño?"},{"speaker":"B","japanese":"あきの ほうが すきです。すずしいですから。","translation":"Prefiero el otoño porque es fresco."},{"speaker":"A","japanese":"わたしは はるが すきです。","translation":"A mí me gusta la primavera."}],"translation":"A: ¿Qué estación prefieres, primavera u otoño?\nB: Prefiero el otoño porque es fresco.\nA: A mí me gusta la primavera.","questions":[{"id":"q1","prompt":"¿Qué estación prefiere B?","correct":"Otoño","distractors":["Primavera","Verano"],"evidence":"あきの ほうが すきです."},{"id":"q2","prompt":"¿Por qué?","correct":"Porque es fresca","distractors":["Porque hace mucho calor","Porque nieva"],"evidence":"すずしいですから."}]},{"id":"travel-wish","lesson":11,"title":"Hablar de viajes","turns":[{"speaker":"A","japanese":"きょうとに いったことが ありますか。","translation":"¿Has estado en Kioto?"},{"speaker":"B","japanese":"はい、あります。こんどは おおさかに いきたいです。","translation":"Sí. La próxima vez quiero ir a Osaka."},{"speaker":"A","japanese":"そうですか。わたしも いきたいです。","translation":"¿Ah, sí? Yo también quiero ir."}],"translation":"A: ¿Has estado en Kioto?\nB: Sí. La próxima vez quiero ir a Osaka.\nA: ¿Ah, sí? Yo también quiero ir.","questions":[{"id":"q1","prompt":"¿Dónde ha estado B?","correct":"Kioto","distractors":["Osaka","Tokio"],"evidence":"きょうとに いったことが ありますか。はい、あります."},{"id":"q2","prompt":"¿Adónde quiere ir próximamente?","correct":"Osaka","distractors":["Kioto","Nara"],"evidence":"こんどは おおさかに いきたいです."}]},{"id":"restaurant","lesson":11,"title":"Pedir comida","turns":[{"speaker":"A","japanese":"きょうは なにを たべたいですか。","translation":"¿Qué quieres comer hoy?"},{"speaker":"B","japanese":"さかなが たべたいです。","translation":"Quiero comer pescado."},{"speaker":"A","japanese":"わたしは にくが たべたいです。","translation":"Yo quiero comer carne."},{"speaker":"B","japanese":"じゃ、いっしょに しょくどうに いきましょう。","translation":"Entonces vayamos juntos a un comedor."}],"translation":"A: ¿Qué quieres comer hoy?\nB: Quiero comer pescado.\nA: Yo quiero comer carne.\nB: Entonces vayamos juntos a un comedor.","questions":[{"id":"q1","prompt":"¿Qué quiere comer B?","correct":"Pescado","distractors":["Carne","Verduras"],"evidence":"さかなが たべたいです."},{"id":"q2","prompt":"¿Qué quiere comer A?","correct":"Carne","distractors":["Pescado","Pan"],"evidence":"にくが たべたいです."}]},{"id":"health-check","lesson":12,"title":"En la consulta","turns":[{"speaker":"A","japanese":"どうしたんですか。","translation":"¿Qué le pasa?"},{"speaker":"B","japanese":"きのうから のどが いたいんです。","translation":"Me duele la garganta desde ayer."},{"speaker":"A","japanese":"きょうは うちで やすんだほうが いいです。","translation":"Hoy sería mejor que descansara en casa."}],"translation":"A: ¿Qué le pasa?\nB: Me duele la garganta desde ayer.\nA: Hoy sería mejor que descansara en casa.","questions":[{"id":"q1","prompt":"¿Qué le duele a B?","correct":"Garganta","distractors":["Cabeza","Espalda"],"evidence":"のどが いたいんです."},{"id":"q2","prompt":"¿Qué recomienda A?","correct":"Descansar en casa","distractors":["Ir al trabajo","Hacer deporte"],"evidence":"うちで やすんだほうが いいです."}]},{"id":"study-advice","lesson":12,"title":"Antes de un examen","turns":[{"speaker":"A","japanese":"あした しけんが あるんです。","translation":"Mañana tengo un examen."},{"speaker":"B","japanese":"きょうは べんきょうしなければ なりませんね。","translation":"Hoy tendrás que estudiar, ¿verdad?"},{"speaker":"A","japanese":"はい。でも はやく ねたいです。","translation":"Sí. Pero quiero acostarme temprano."},{"speaker":"B","japanese":"そうですね。おそくまで べんきょうしすぎないほうが いいです。","translation":"Eso. Es mejor no estudiar demasiado hasta tarde."}],"translation":"A: Mañana tengo un examen.\nB: Hoy tendrás que estudiar, ¿verdad?\nA: Sí. Pero quiero acostarme temprano.\nB: Eso. Es mejor no estudiar demasiado hasta tarde.","questions":[{"id":"q1","prompt":"¿Qué tiene A mañana?","correct":"Un examen","distractors":["Un viaje","Una cita"],"evidence":"あした しけんが あるんです."},{"id":"q2","prompt":"¿Qué quiere hacer A?","correct":"Acostarse temprano","distractors":["Salir a cenar","Estudiar toda la noche"],"evidence":"はやく ねたいです."}]}]},{"schema":1,"id":"p120","title":"Escucha guiada y contrastes de escritura","audio":[{"id":"name","lesson":1,"title":"Datos personales","japanese":"わたしは まつだです。だいがくの さんねんせいです。","translation":"Soy Matsuda. Estoy en tercer curso de universidad.","questions":[{"id":"q1","prompt":"¿En qué curso está?","correct":"Tercero","distractors":["Segundo","Cuarto"],"evidence":"さんねんせいです。"}]},{"id":"job","lesson":1,"title":"Profesión","japanese":"あきさんは いしゃです。わたしは きょうしです。","translation":"Aki es médica. Yo soy docente.","questions":[{"id":"q1","prompt":"¿Qué profesión tiene quien habla?","correct":"Docente","distractors":["Médico","Estudiante"],"evidence":"わたしは きょうしです。"}]},{"id":"station","lesson":2,"title":"Ubicación","japanese":"すみません。おてあらいは あそこです。","translation":"Disculpe. El aseo está allí, lejos de ambos.","questions":[{"id":"q1","prompt":"¿Dónde está el aseo?","correct":"Allí, lejos de ambos","distractors":["Aquí","Ahí, junto al interlocutor"],"evidence":"あそこです。"}]},{"id":"prices","lesson":2,"title":"Precio","japanese":"この じしょは にせんえんです。その ほんは せんえんです。","translation":"Este diccionario cuesta dos mil yenes. Ese libro cuesta mil.","questions":[{"id":"q1","prompt":"¿Cuánto cuesta el diccionario?","correct":"2.000 yenes","distractors":["1.000 yenes","200 yenes"],"evidence":"じしょは にせんえんです。"}]},{"id":"schedule","lesson":3,"title":"Horario","japanese":"まいあさ ごじはんに おきます。ごぜん しちじに がっこうに いきます。","translation":"Cada mañana me levanto a las cinco y media. Voy a la escuela a las siete de la mañana.","questions":[{"id":"q1","prompt":"¿A qué hora se levanta?","correct":"5:30","distractors":["7:00","6:30"],"evidence":"ごじはんに おきます。"}]},{"id":"activity","lesson":3,"title":"Actividades","japanese":"きょうは みせで ほんを かいます。よる うちで よみます。","translation":"Hoy compro un libro en la tienda. Por la noche lo leo en casa.","questions":[{"id":"q1","prompt":"¿Qué hace por la noche?","correct":"Lee en casa","distractors":["Compra un libro","Va a la tienda"],"evidence":"よる うちで よみます。"}]},{"id":"cat-location","lesson":4,"title":"Un animal","japanese":"ねこは いすの うしろに います。いぬは いえの そとに います。","translation":"El gato está detrás de la silla. El perro está fuera de casa.","questions":[{"id":"q1","prompt":"¿Dónde está el gato?","correct":"Detrás de la silla","distractors":["Encima de la silla","Fuera de casa"],"evidence":"ねこは いすの うしろに います。"}]},{"id":"weekend","lesson":4,"title":"Una salida","japanese":"せんしゅう ともだちと えいがを みました。きのうは うちに いました。","translation":"La semana pasada vi una película con un amigo. Ayer estuve en casa.","questions":[{"id":"q1","prompt":"¿Dónde estuvo ayer?","correct":"En casa","distractors":["En el cine","En el parque"],"evidence":"きのうは うちに いました。"}]},{"id":"room","lesson":5,"title":"Descripción","japanese":"わたしの へやは ひろいです。でも あまり あかるくないです。","translation":"Mi habitación es amplia, pero no es muy luminosa.","questions":[{"id":"q1","prompt":"¿Qué cualidad afirma de la habitación?","correct":"Amplia","distractors":["Muy luminosa","Estrecha"],"evidence":"へやは ひろいです。"}]},{"id":"taste","lesson":5,"title":"Preferencias","japanese":"わたしは くだものが すきです。でも あまい おかしは あまり すきじゃないです。","translation":"Me gusta la fruta, pero los dulces no me gustan mucho.","questions":[{"id":"q1","prompt":"¿Qué le gusta?","correct":"Fruta","distractors":["Dulces","Carne"],"evidence":"くだものが すきです。"}]},{"id":"instruction","lesson":6,"title":"Instrucciones","japanese":"ここで まってください。それから、おなまえを かいてください。","translation":"Espere aquí, por favor. Después, escriba su nombre.","questions":[{"id":"q1","prompt":"¿Qué debe hacer primero?","correct":"Esperar","distractors":["Escribir su nombre","Entrar"],"evidence":"ここで まってください。"}]},{"id":"rules","lesson":6,"title":"Normas","japanese":"ここで ほんを よんでも いいです。でも しゃしんを とっては いけません。","translation":"Aquí se puede leer un libro, pero no hacer fotos.","questions":[{"id":"q1","prompt":"¿Qué está prohibido?","correct":"Hacer fotos","distractors":["Leer un libro","Estar allí"],"evidence":"しゃしんを とっては いけません。"}]},{"id":"family","lesson":7,"title":"Qué están haciendo","japanese":"あには いま てがみを かいています。あねは ほんを よんでいます。","translation":"Mi hermano mayor está escribiendo una carta. Mi hermana mayor está leyendo un libro.","questions":[{"id":"q1","prompt":"¿Qué hace la hermana?","correct":"Lee","distractors":["Escribe una carta","Duerme"],"evidence":"あねは ほんを よんでいます。"}]},{"id":"work","lesson":7,"title":"Lugar de trabajo","japanese":"わたしは おおさかに すんでいて、きょうとで はたらいています。","translation":"Vivo en Osaka y trabajo en Kioto.","questions":[{"id":"q1","prompt":"¿Dónde trabaja?","correct":"Kioto","distractors":["Osaka","Tokio"],"evidence":"きょうとで はたらいています。"}]},{"id":"forecast","lesson":8,"title":"Una previsión","japanese":"あしたは さむくなると おもいます。やまには いかないと おもいます。","translation":"Creo que mañana hará más frío. Creo que no iré a la montaña.","questions":[{"id":"q1","prompt":"¿Qué cree que pasará mañana?","correct":"Hará más frío","distractors":["Hará más calor","Lloverá"],"evidence":"さむくなると おもいます。"}]},{"id":"friend","lesson":8,"title":"Lo que dice un amigo","japanese":"ともだちは きょう しごとが あると いっていました。わたしは あした あいます。","translation":"Mi amigo dijo que hoy tiene trabajo. Me reuniré con él mañana.","questions":[{"id":"q1","prompt":"¿Cuándo se reunirán?","correct":"Mañana","distractors":["Hoy","Ayer"],"evidence":"あした あいます。"}]},{"id":"borrowed","lesson":9,"title":"Algo prestado","japanese":"せんしゅう かりた ほんを、まだ よんでいません。こんしゅう よみます。","translation":"Todavía no he leído el libro que tomé prestado la semana pasada. Lo leeré esta semana.","questions":[{"id":"q1","prompt":"¿Cuándo lo leerá?","correct":"Esta semana","distractors":["La semana pasada","El mes pasado"],"evidence":"こんしゅう よみます。"}]},{"id":"present","lesson":9,"title":"Un regalo recibido","japanese":"これは たんじょうびに ともだちに もらった とけいです。とても すきです。","translation":"Este es el reloj que me dio un amigo por mi cumpleaños. Me gusta mucho.","questions":[{"id":"q1","prompt":"¿De quién recibió el reloj?","correct":"Un amigo","distractors":["Su madre","Su profesor"],"evidence":"ともだちに もらった とけい。"}]},{"id":"comparison","lesson":10,"title":"Distancias","japanese":"ぎんこうは としょかんより ちかいです。びょういんは いちばん とおいです。","translation":"El banco está más cerca que la biblioteca. El hospital es el más lejano.","questions":[{"id":"q1","prompt":"¿Qué lugar está más lejos?","correct":"Hospital","distractors":["Banco","Biblioteca"],"evidence":"びょういんは いちばん とおいです。"}]},{"id":"plan","lesson":10,"title":"Un plan","japanese":"らいねん にほんに いく つもりです。はるに いく つもりです。","translation":"Tengo intención de ir a Japón el año que viene. Pienso ir en primavera.","questions":[{"id":"q1","prompt":"¿En qué estación irá?","correct":"Primavera","distractors":["Otoño","Invierno"],"evidence":"はるに いく つもりです。"}]},{"id":"experience","lesson":11,"title":"Experiencias","japanese":"ふじさんに のぼったことが ありません。こんど のぼりたいです。","translation":"Nunca he subido al monte Fuji. Quiero subir próximamente.","questions":[{"id":"q1","prompt":"¿Ha subido ya al Fuji?","correct":"No","distractors":["Sí","No se indica"],"evidence":"のぼったことが ありません。"}]},{"id":"free-day","lesson":11,"title":"Tiempo libre","japanese":"やすみのひは ほんを よんだり、こうえんを あるいたり します。","translation":"En mis días libres leo libros y paseo por el parque, entre otras cosas.","questions":[{"id":"q1","prompt":"¿Qué actividad menciona?","correct":"Pasear por el parque","distractors":["Nadar","Ir al cine"],"evidence":"こうえんを あるいたり します。"}]},{"id":"advice","lesson":12,"title":"Un consejo","japanese":"あしたは はやく おきなければ なりません。きょうは はやく ねたほうが いいです。","translation":"Mañana tengo que levantarme temprano. Hoy es mejor acostarme temprano.","questions":[{"id":"q1","prompt":"¿Qué recomienda para hoy?","correct":"Acostarse temprano","distractors":["Levantarse tarde","No dormir"],"evidence":"はやく ねたほうが いいです。"}]},{"id":"obligation","lesson":12,"title":"Sin obligación","japanese":"あした しゅくだいを もってこなくても いいです。らいしゅうは もってこなければ なりません。","translation":"Mañana no hace falta traer los deberes. La semana que viene hay que traerlos.","questions":[{"id":"q1","prompt":"¿Cuándo es obligatorio traerlos?","correct":"La próxima semana","distractors":["Mañana","Nunca"],"evidence":"らいしゅうは もってこなければ なりません。"}]}],"sounds":[{"id":"aunt-grandma","lesson":1,"reading":"おばさん","meaning":"tía (tratamiento)","contrast":"おばあさん","contrastMeaning":"abuela (tratamiento)"},{"id":"uncle-grandpa","lesson":1,"reading":"おじさん","meaning":"tío (tratamiento)","contrast":"おじいさん","contrastMeaning":"abuelo (tratamiento)"},{"id":"room-beauty","lesson":1,"reading":"びよういん","meaning":"salón de belleza","contrast":"びょういん","contrastMeaning":"hospital"},{"id":"sound-husband","lesson":2,"reading":"おっと","meaning":"marido propio","contrast":"おと","contrastMeaning":"sonido"},{"id":"slope-author","lesson":2,"reading":"さっか","meaning":"escritor","contrast":"さか","contrastMeaning":"cuesta"},{"id":"kiyo-kyo","lesson":3,"reading":"きょう","meaning":"hoy","contrast":"きよう","contrastMeaning":"hábil"},{"id":"cat-sleep","lesson":3,"reading":"ねこ","meaning":"gato","contrast":"ねっこ","contrastMeaning":"raíz (coloquial)"},{"id":"loan-cake-case","lesson":5,"reading":"ケーキ","meaning":"pastel","contrast":"ケース","contrastMeaning":"estuche o funda"},{"id":"loan-hotel-hostel","lesson":5,"reading":"ホテル","meaning":"hotel","contrast":"ホステル","contrastMeaning":"hostal"},{"id":"loan-bag-back","lesson":6,"reading":"バッグ","meaning":"bolso (préstamo)","contrast":"バック","contrastMeaning":"parte trasera (préstamo)"},{"id":"news-photo","lesson":7,"reading":"しんぶん","meaning":"periódico","contrast":"しゃしん","contrastMeaning":"fotografía"},{"id":"book-truth","lesson":7,"reading":"ほん","meaning":"libro","contrast":"ほんとう","contrastMeaning":"verdad"},{"id":"stamp-cut","lesson":2,"reading":"きって","meaning":"sello postal","contrast":"きて","contrastMeaning":"forma て de くる"},{"id":"one-day","lesson":3,"reading":"いちにち","meaning":"un día","contrast":"いちじ","contrastMeaning":"la una en punto"},{"id":"trip-cook","lesson":3,"reading":"りょこう","meaning":"viaje","contrast":"りょうり","contrastMeaning":"cocina"},{"id":"ticket-request","lesson":4,"reading":"きっぷ","meaning":"billete","contrast":"きふ","contrastMeaning":"donación"},{"id":"loan-bread-panda","lesson":5,"reading":"パン","meaning":"pan","contrast":"パンダ","contrastMeaning":"panda"},{"id":"loan-coat-code","lesson":5,"reading":"コート","meaning":"abrigo","contrast":"コード","contrastMeaning":"código o cable"},{"id":"loan-cup","lesson":6,"reading":"カップ","meaning":"taza (préstamo)","contrast":"カブ","contrastMeaning":"nabo (escritura katakana)"},{"id":"loan-coffee","lesson":6,"reading":"コーヒー","meaning":"café (bebida)","contrast":"コーヒーカップ","contrastMeaning":"taza de café"},{"id":"nasal-table","lesson":7,"reading":"さん","meaning":"tres","contrast":"さ","contrastMeaning":"diferencia (sustantivo)"},{"id":"night-snow","lesson":8,"reading":"ゆうがた","meaning":"final de la tarde","contrast":"ゆき","contrastMeaning":"nieve"},{"id":"study-busy","lesson":8,"reading":"べんきょう","meaning":"estudio","contrast":"びょうき","contrastMeaning":"enfermedad"},{"id":"birthday-school","lesson":9,"reading":"たんじょうび","meaning":"cumpleaños","contrast":"たんじょう","contrastMeaning":"nacimiento"}]},{"schema":1,"id":"p130","title":"Kanji frecuentes en palabras reales","kanji":[{"id":"u4eba","lesson":1,"glyph":"人","meaning":"persona","examples":[{"written":"日本人","reading":"にほんじん","meaning":"persona japonesa"},{"written":"三人","reading":"さんにん","meaning":"tres personas"}],"distractors":["にほんひと","にほんにん"]},{"id":"u65e5","lesson":1,"glyph":"日","meaning":"día o sol","examples":[{"written":"日曜日","reading":"にちようび","meaning":"domingo"},{"written":"毎日","reading":"まいにち","meaning":"cada día"}],"distractors":["ひようび","にちようひ"]},{"id":"u672c","lesson":1,"glyph":"本","meaning":"libro, origen","examples":[{"written":"日本","reading":"にほん","meaning":"Japón"},{"written":"本屋","reading":"ほんや","meaning":"librería"}],"distractors":["にぼん","ひほん"]},{"id":"u5b66","lesson":1,"glyph":"学","meaning":"estudio","examples":[{"written":"学生","reading":"がくせい","meaning":"estudiante"},{"written":"学校","reading":"がっこう","meaning":"escuela"}],"distractors":["がっせい","まなせい"]},{"id":"u751f","lesson":1,"glyph":"生","meaning":"vida, nacimiento","examples":[{"written":"先生","reading":"せんせい","meaning":"profesor"},{"written":"一年生","reading":"いちねんせい","meaning":"estudiante de primer curso"}],"distractors":["せんしょう","せいせん"]},{"id":"u5148","lesson":1,"glyph":"先","meaning":"anterior, delante","examples":[{"written":"先生","reading":"せんせい","meaning":"profesor"},{"written":"先月","reading":"せんげつ","meaning":"el mes pasado"}],"distractors":["さきせい","せんしょう"]},{"id":"u5e74","lesson":1,"glyph":"年","meaning":"año","examples":[{"written":"今年","reading":"ことし","meaning":"este año"},{"written":"来年","reading":"らいねん","meaning":"el próximo año"}],"distractors":["こんねん","きょねん"]},{"id":"u540d","lesson":1,"glyph":"名","meaning":"nombre","examples":[{"written":"名前","reading":"なまえ","meaning":"nombre"},{"written":"名字","reading":"みょうじ","meaning":"apellido"}],"distractors":["めいまえ","なさき"]},{"id":"u56fd","lesson":1,"glyph":"国","meaning":"país","examples":[{"written":"外国","reading":"がいこく","meaning":"extranjero (país)"},{"written":"中国","reading":"ちゅうごく","meaning":"China"}],"distractors":["がいくに","そとこく"]},{"id":"u8a9e","lesson":1,"glyph":"語","meaning":"idioma, palabra","examples":[{"written":"日本語","reading":"にほんご","meaning":"idioma japonés"},{"written":"英語","reading":"えいご","meaning":"inglés"}],"distractors":["にほんこ","にほんかたり"]},{"id":"u4f55","lesson":1,"glyph":"何","meaning":"qué","examples":[{"written":"何時","reading":"なんじ","meaning":"qué hora"},{"written":"何人","reading":"なんにん","meaning":"cuántas personas (no nacionalidad)"}],"distractors":["なにとき","なんとき"]},{"id":"u7537","lesson":1,"glyph":"男","meaning":"varón","examples":[{"written":"男の子","reading":"おとこのこ","meaning":"niño varón"},{"written":"男の人","reading":"おとこのひと","meaning":"hombre"}],"distractors":["おんなのこ","だんのこ"]},{"id":"u5973","lesson":1,"glyph":"女","meaning":"mujer","examples":[{"written":"女の子","reading":"おんなのこ","meaning":"niña"},{"written":"女の人","reading":"おんなのひと","meaning":"mujer"}],"distractors":["おとこのこ","じょのこ"]},{"id":"u5b50","lesson":1,"glyph":"子","meaning":"niño","examples":[{"written":"子供","reading":"こども","meaning":"niño"},{"written":"男の子","reading":"おとこのこ","meaning":"niño varón"}],"distractors":["しども","こそも"]},{"id":"u4e00","lesson":2,"glyph":"一","meaning":"uno","examples":[{"written":"一つ","reading":"ひとつ","meaning":"una cosa"},{"written":"一月","reading":"いちがつ","meaning":"enero"}],"distractors":["いちつ","ふたつ"]},{"id":"u4e8c","lesson":2,"glyph":"二","meaning":"dos","examples":[{"written":"二つ","reading":"ふたつ","meaning":"dos cosas"},{"written":"二月","reading":"にがつ","meaning":"febrero"}],"distractors":["につ","みっつ"]},{"id":"u4e09","lesson":2,"glyph":"三","meaning":"tres","examples":[{"written":"三つ","reading":"みっつ","meaning":"tres cosas"},{"written":"三人","reading":"さんにん","meaning":"tres personas"}],"distractors":["さんつ","よっつ"]},{"id":"u56db","lesson":2,"glyph":"四","meaning":"cuatro","examples":[{"written":"四つ","reading":"よっつ","meaning":"cuatro cosas"},{"written":"四月","reading":"しがつ","meaning":"abril"}],"distractors":["よんつ","いつつ"]},{"id":"u4e94","lesson":2,"glyph":"五","meaning":"cinco","examples":[{"written":"五つ","reading":"いつつ","meaning":"cinco cosas"},{"written":"五月","reading":"ごがつ","meaning":"mayo"}],"distractors":["ごつ","むっつ"]},{"id":"u516d","lesson":2,"glyph":"六","meaning":"seis","examples":[{"written":"六つ","reading":"むっつ","meaning":"seis cosas"},{"written":"六月","reading":"ろくがつ","meaning":"junio"}],"distractors":["ろくつ","ななつ"]},{"id":"u4e03","lesson":2,"glyph":"七","meaning":"siete","examples":[{"written":"七つ","reading":"ななつ","meaning":"siete cosas"},{"written":"七月","reading":"しちがつ","meaning":"julio"}],"distractors":["しちつ","やっつ"]},{"id":"u516b","lesson":2,"glyph":"八","meaning":"ocho","examples":[{"written":"八つ","reading":"やっつ","meaning":"ocho cosas"},{"written":"八月","reading":"はちがつ","meaning":"agosto"}],"distractors":["はちつ","ここのつ"]},{"id":"u4e5d","lesson":2,"glyph":"九","meaning":"nueve","examples":[{"written":"九つ","reading":"ここのつ","meaning":"nueve cosas"},{"written":"九月","reading":"くがつ","meaning":"septiembre"}],"distractors":["きゅうつ","よっつ"]},{"id":"u5341","lesson":2,"glyph":"十","meaning":"diez","examples":[{"written":"十日","reading":"とおか","meaning":"día diez del mes"},{"written":"十円","reading":"じゅうえん","meaning":"diez yenes"}],"distractors":["とおく","はつか"]},{"id":"u767e","lesson":2,"glyph":"百","meaning":"cien","examples":[{"written":"三百","reading":"さんびゃく","meaning":"trescientos"},{"written":"百円","reading":"ひゃくえん","meaning":"cien yenes"}],"distractors":["さんひゃく","さんぴゃく"]},{"id":"u5343","lesson":2,"glyph":"千","meaning":"mil","examples":[{"written":"三千","reading":"さんぜん","meaning":"tres mil"},{"written":"千円","reading":"せんえん","meaning":"mil yenes"}],"distractors":["さんせん","さんねん"]},{"id":"u4e07","lesson":2,"glyph":"万","meaning":"diez mil","examples":[{"written":"一万円","reading":"いちまんえん","meaning":"diez mil yenes"},{"written":"万年筆","reading":"まんねんひつ","meaning":"pluma estilográfica"}],"distractors":["いちまんねん","いちせんえん"]},{"id":"u5186","lesson":2,"glyph":"円","meaning":"yen, círculo","examples":[{"written":"五百円","reading":"ごひゃくえん","meaning":"quinientos yenes"},{"written":"千円","reading":"せんえん","meaning":"mil yenes"}],"distractors":["ごびゃくえん","ごひゃくねん"]},{"id":"u534a","lesson":2,"glyph":"半","meaning":"mitad","examples":[{"written":"一時半","reading":"いちじはん","meaning":"la una y media"},{"written":"半分","reading":"はんぶん","meaning":"mitad"}],"distractors":["いちじばん","いちじなか"]},{"id":"u5206","lesson":2,"glyph":"分","meaning":"minuto, parte","examples":[{"written":"十分間","reading":"じゅっぷんかん","meaning":"durante diez minutos"},{"written":"五分","reading":"ごふん","meaning":"cinco minutos"}],"distractors":["じゅっふんかん","じゅうねんかん"]},{"id":"u6642","lesson":3,"glyph":"時","meaning":"hora, tiempo","examples":[{"written":"三時","reading":"さんじ","meaning":"las tres"},{"written":"時間","reading":"じかん","meaning":"tiempo o duración"}],"distractors":["さんとき","みじ"]},{"id":"u9593","lesson":3,"glyph":"間","meaning":"intervalo","examples":[{"written":"二時間","reading":"にじかん","meaning":"dos horas"},{"written":"間に","reading":"あいだに","meaning":"entre, durante"}],"distractors":["ふたじかん","にじま"]},{"id":"u5348","lesson":3,"glyph":"午","meaning":"mediodía","examples":[{"written":"午前","reading":"ごぜん","meaning":"antes del mediodía"},{"written":"午後","reading":"ごご","meaning":"después del mediodía"}],"distractors":["うままえ","ごぜんい"]},{"id":"u524d","lesson":3,"glyph":"前","meaning":"antes, delante","examples":[{"written":"午前","reading":"ごぜん","meaning":"a. m."},{"written":"名前","reading":"なまえ","meaning":"nombre"}],"distractors":["ごまえ","ごせん"]},{"id":"u5f8c","lesson":3,"glyph":"後","meaning":"después, detrás","examples":[{"written":"午後","reading":"ごご","meaning":"p. m."},{"written":"後ろ","reading":"うしろ","meaning":"detrás"}],"distractors":["ごあと","こうご"]},{"id":"u6bce","lesson":3,"glyph":"毎","meaning":"cada","examples":[{"written":"毎日","reading":"まいにち","meaning":"cada día"},{"written":"毎朝","reading":"まいあさ","meaning":"cada mañana"}],"distractors":["まいひ","まいじつ"]},{"id":"u4eca","lesson":3,"glyph":"今","meaning":"ahora","examples":[{"written":"今週","reading":"こんしゅう","meaning":"esta semana"},{"written":"今月","reading":"こんげつ","meaning":"este mes"}],"distractors":["いましゅう","こんしゅ"]},{"id":"u6708","lesson":3,"glyph":"月","meaning":"mes, luna","examples":[{"written":"月曜日","reading":"げつようび","meaning":"lunes"},{"written":"来月","reading":"らいげつ","meaning":"el próximo mes"}],"distractors":["つきようび","がつようび"]},{"id":"u706b","lesson":3,"glyph":"火","meaning":"fuego","examples":[{"written":"火曜日","reading":"かようび","meaning":"martes"},{"written":"火事","reading":"かじ","meaning":"incendio"}],"distractors":["ひようび","ほようび"]},{"id":"u6c34","lesson":3,"glyph":"水","meaning":"agua","examples":[{"written":"水曜日","reading":"すいようび","meaning":"miércoles"},{"written":"水着","reading":"みずぎ","meaning":"traje de baño"}],"distractors":["みずようび","みようび"]},{"id":"u6728","lesson":3,"glyph":"木","meaning":"árbol, madera","examples":[{"written":"木曜日","reading":"もくようび","meaning":"jueves"},{"written":"木","reading":"き","meaning":"árbol"}],"distractors":["きようび","ぼくようび"]},{"id":"u91d1","lesson":3,"glyph":"金","meaning":"oro, dinero","examples":[{"written":"金曜日","reading":"きんようび","meaning":"viernes"},{"written":"お金","reading":"おかね","meaning":"dinero"}],"distractors":["かねようび","こんようび"]},{"id":"u571f","lesson":3,"glyph":"土","meaning":"tierra","examples":[{"written":"土曜日","reading":"どようび","meaning":"sábado"},{"written":"土地","reading":"とち","meaning":"terreno"}],"distractors":["つちようび","とようび"]},{"id":"u9031","lesson":3,"glyph":"週","meaning":"semana","examples":[{"written":"来週","reading":"らいしゅう","meaning":"la próxima semana"},{"written":"毎週","reading":"まいしゅう","meaning":"cada semana"}],"distractors":["きしゅう","らいしゅ"]},{"id":"u98df","lesson":3,"glyph":"食","meaning":"comer","examples":[{"written":"食べる","reading":"たべる","meaning":"comer"},{"written":"食事","reading":"しょくじ","meaning":"comida (acto de comer)"}],"distractors":["しょくべる","くべる"]},{"id":"u98f2","lesson":3,"glyph":"飲","meaning":"beber","examples":[{"written":"飲み物","reading":"のみもの","meaning":"bebida"},{"written":"飲む","reading":"のむ","meaning":"beber"}],"distractors":["いんみもの","のみぶつ"]},{"id":"u898b","lesson":3,"glyph":"見","meaning":"ver","examples":[{"written":"見る","reading":"みる","meaning":"ver"},{"written":"見せる","reading":"みせる","meaning":"mostrar"}],"distractors":["けんる","みえる"]},{"id":"u805e","lesson":3,"glyph":"聞","meaning":"oír, preguntar","examples":[{"written":"聞く","reading":"きく","meaning":"escuchar o preguntar"},{"written":"新聞","reading":"しんぶん","meaning":"periódico"}],"distractors":["ぶんく","きこく"]},{"id":"u8aad","lesson":3,"glyph":"読","meaning":"leer","examples":[{"written":"読む","reading":"よむ","meaning":"leer"},{"written":"読書","reading":"どくしょ","meaning":"lectura de libros"}],"distractors":["どくむ","よぶ"]},{"id":"u66f8","lesson":3,"glyph":"書","meaning":"escribir, libro","examples":[{"written":"書く","reading":"かく","meaning":"escribir"},{"written":"図書館","reading":"としょかん","meaning":"biblioteca"}],"distractors":["しょく","かぶ"]},{"id":"u884c","lesson":3,"glyph":"行","meaning":"ir","examples":[{"written":"行き先","reading":"いきさき","meaning":"destino"},{"written":"旅行","reading":"りょこう","meaning":"viaje"}],"distractors":["ぎょうさき","いくさき"]},{"id":"u6765","lesson":3,"glyph":"来","meaning":"venir","examples":[{"written":"来る","reading":"くる","meaning":"venir"},{"written":"来月","reading":"らいげつ","meaning":"el próximo mes"}],"distractors":["らいる","きる"]},{"id":"u4e0a","lesson":4,"glyph":"上","meaning":"arriba","examples":[{"written":"上着","reading":"うわぎ","meaning":"prenda de abrigo"},{"written":"上手","reading":"じょうず","meaning":"hábil"}],"distractors":["うえぎ","じょうぎ"]},{"id":"u4e0b","lesson":4,"glyph":"下","meaning":"abajo","examples":[{"written":"地下鉄","reading":"ちかてつ","meaning":"metro"},{"written":"下手","reading":"へた","meaning":"poco hábil"}],"distractors":["ちしたてつ","ちげてつ"]},{"id":"u4e2d","lesson":4,"glyph":"中","meaning":"dentro, centro","examples":[{"written":"中学校","reading":"ちゅうがっこう","meaning":"escuela secundaria inferior"},{"written":"中","reading":"なか","meaning":"dentro"}],"distractors":["なかがっこう","ちゅがくこう"]},{"id":"u5916","lesson":4,"glyph":"外","meaning":"fuera","examples":[{"written":"外国人","reading":"がいこくじん","meaning":"persona extranjera"},{"written":"外","reading":"そと","meaning":"fuera"}],"distractors":["そとこくじん","がいこくにん"]},{"id":"u53f3","lesson":4,"glyph":"右","meaning":"derecha","examples":[{"written":"右手","reading":"みぎて","meaning":"mano derecha"},{"written":"右","reading":"みぎ","meaning":"derecha"}],"distractors":["うて","ひだりて"]},{"id":"u5de6","lesson":4,"glyph":"左","meaning":"izquierda","examples":[{"written":"左手","reading":"ひだりて","meaning":"mano izquierda"},{"written":"左","reading":"ひだり","meaning":"izquierda"}],"distractors":["さしゅ","みぎて"]},{"id":"u5317","lesson":4,"glyph":"北","meaning":"norte","examples":[{"written":"北口","reading":"きたぐち","meaning":"salida norte"},{"written":"北","reading":"きた","meaning":"norte"}],"distractors":["ほくくち","きたくち"]},{"id":"u5357","lesson":4,"glyph":"南","meaning":"sur","examples":[{"written":"南口","reading":"みなみぐち","meaning":"salida sur"},{"written":"南","reading":"みなみ","meaning":"sur"}],"distractors":["なんくち","みなみくち"]},{"id":"u6771","lesson":4,"glyph":"東","meaning":"este","examples":[{"written":"東口","reading":"ひがしぐち","meaning":"salida este"},{"written":"東京","reading":"とうきょう","meaning":"Tokio"}],"distractors":["とうくち","ひがしくち"]},{"id":"u897f","lesson":4,"glyph":"西","meaning":"oeste","examples":[{"written":"西口","reading":"にしぐち","meaning":"salida oeste"},{"written":"西","reading":"にし","meaning":"oeste"}],"distractors":["せいくち","にしくち"]},{"id":"u51fa","lesson":4,"glyph":"出","meaning":"salir","examples":[{"written":"出口","reading":"でぐち","meaning":"salida"},{"written":"出る","reading":"でる","meaning":"salir"}],"distractors":["でくち","しゅつくち"]},{"id":"u5165","lesson":4,"glyph":"入","meaning":"entrar","examples":[{"written":"入口","reading":"いりぐち","meaning":"entrada"},{"written":"入る","reading":"はいる","meaning":"entrar"}],"distractors":["いりくち","にゅうくち"]},{"id":"u8eca","lesson":4,"glyph":"車","meaning":"vehículo","examples":[{"written":"電車","reading":"でんしゃ","meaning":"tren eléctrico"},{"written":"自転車","reading":"じてんしゃ","meaning":"bicicleta"}],"distractors":["でんくるま","てんしゃ"]},{"id":"u96fb","lesson":4,"glyph":"電","meaning":"electricidad","examples":[{"written":"電話","reading":"でんわ","meaning":"teléfono"},{"written":"電気","reading":"でんき","meaning":"electricidad, luz"}],"distractors":["でんは","てんわ"]},{"id":"u99c5","lesson":4,"glyph":"駅","meaning":"estación","examples":[{"written":"駅前","reading":"えきまえ","meaning":"frente de la estación"},{"written":"駅","reading":"えき","meaning":"estación"}],"distractors":["えきさき","えきぜん"]},{"id":"u5e97","lesson":4,"glyph":"店","meaning":"tienda","examples":[{"written":"店員","reading":"てんいん","meaning":"dependiente"},{"written":"店","reading":"みせ","meaning":"tienda"}],"distractors":["みせいん","てんにん"]},{"id":"u4f1a","lesson":4,"glyph":"会","meaning":"reunirse","examples":[{"written":"会社","reading":"かいしゃ","meaning":"empresa"},{"written":"会う","reading":"あう","meaning":"encontrarse"}],"distractors":["あいしゃ","かいじゃ"]},{"id":"u793e","lesson":4,"glyph":"社","meaning":"empresa, santuario","examples":[{"written":"会社員","reading":"かいしゃいん","meaning":"empleado de empresa"},{"written":"神社","reading":"じんじゃ","meaning":"santuario sintoísta"}],"distractors":["かいしゃにん","かいじゃいん"]},{"id":"u5927","lesson":5,"glyph":"大","meaning":"grande","examples":[{"written":"大きい","reading":"おおきい","meaning":"grande"},{"written":"大学","reading":"だいがく","meaning":"universidad"}],"distractors":["だいきい","おうきい"]},{"id":"u5c0f","lesson":5,"glyph":"小","meaning":"pequeño","examples":[{"written":"小さい","reading":"ちいさい","meaning":"pequeño"},{"written":"小学校","reading":"しょうがっこう","meaning":"primaria"}],"distractors":["しょうさい","ちさい"]},{"id":"u9577","lesson":5,"glyph":"長","meaning":"largo, jefe","examples":[{"written":"長い","reading":"ながい","meaning":"largo"},{"written":"社長","reading":"しゃちょう","meaning":"presidente de empresa"}],"distractors":["ちょうい","なかい"]},{"id":"u9ad8","lesson":5,"glyph":"高","meaning":"alto, caro","examples":[{"written":"高い","reading":"たかい","meaning":"alto o caro"},{"written":"高校","reading":"こうこう","meaning":"secundaria superior"}],"distractors":["こうい","たがい"]},{"id":"u5b89","lesson":5,"glyph":"安","meaning":"barato, tranquilo","examples":[{"written":"安い","reading":"やすい","meaning":"barato"},{"written":"安心","reading":"あんしん","meaning":"tranquilidad"}],"distractors":["あんい","やさい"]},{"id":"u65b0","lesson":5,"glyph":"新","meaning":"nuevo","examples":[{"written":"新しい","reading":"あたらしい","meaning":"nuevo"},{"written":"新聞","reading":"しんぶん","meaning":"periódico"}],"distractors":["しんしい","あたらし"]},{"id":"u53e4","lesson":5,"glyph":"古","meaning":"antiguo","examples":[{"written":"古い","reading":"ふるい","meaning":"antiguo"},{"written":"古本","reading":"ふるほん","meaning":"libro de segunda mano"}],"distractors":["こい","ふりい"]},{"id":"u591a","lesson":5,"glyph":"多","meaning":"mucho","examples":[{"written":"多い","reading":"おおい","meaning":"numeroso"},{"written":"多分","reading":"たぶん","meaning":"probablemente"}],"distractors":["たい","おうい"]},{"id":"u5c11","lesson":5,"glyph":"少","meaning":"poco","examples":[{"written":"少ない","reading":"すくない","meaning":"escaso"},{"written":"少し","reading":"すこし","meaning":"un poco"}],"distractors":["しょうない","すこない"]},{"id":"u767d","lesson":5,"glyph":"白","meaning":"blanco","examples":[{"written":"白い","reading":"しろい","meaning":"blanco"},{"written":"白","reading":"しろ","meaning":"blanco (sustantivo)"}],"distractors":["はくい","しらい"]},{"id":"u9ed2","lesson":5,"glyph":"黒","meaning":"negro","examples":[{"written":"黒い","reading":"くろい","meaning":"negro"},{"written":"黒","reading":"くろ","meaning":"negro (sustantivo)"}],"distractors":["こくい","くらい"]},{"id":"u8d64","lesson":5,"glyph":"赤","meaning":"rojo","examples":[{"written":"赤い","reading":"あかい","meaning":"rojo"},{"written":"赤","reading":"あか","meaning":"rojo (sustantivo)"}],"distractors":["せきい","あがい"]},{"id":"u9752","lesson":5,"glyph":"青","meaning":"azul, verde","examples":[{"written":"青い","reading":"あおい","meaning":"azul"},{"written":"青空","reading":"あおぞら","meaning":"cielo azul"}],"distractors":["せいい","あうい"]},{"id":"u53e3","lesson":6,"glyph":"口","meaning":"boca, abertura","examples":[{"written":"出口","reading":"でぐち","meaning":"salida"},{"written":"口","reading":"くち","meaning":"boca"}],"distractors":["でくち","しゅつこう"]},{"id":"u624b","lesson":6,"glyph":"手","meaning":"mano","examples":[{"written":"手紙","reading":"てがみ","meaning":"carta"},{"written":"手","reading":"て","meaning":"mano"}],"distractors":["てかみ","しゅがみ"]},{"id":"u8db3","lesson":6,"glyph":"足","meaning":"pie, pierna","examples":[{"written":"足りる","reading":"たりる","meaning":"ser suficiente"},{"written":"足","reading":"あし","meaning":"pie o pierna"}],"distractors":["あしりる","そくる"]},{"id":"u7acb","lesson":6,"glyph":"立","meaning":"ponerse de pie","examples":[{"written":"立つ","reading":"たつ","meaning":"ponerse de pie"},{"written":"立てる","reading":"たてる","meaning":"poner algo en pie"}],"distractors":["りつ","たち"]},{"id":"u4f11","lesson":6,"glyph":"休","meaning":"descanso","examples":[{"written":"休み","reading":"やすみ","meaning":"descanso"},{"written":"休む","reading":"やすむ","meaning":"descansar"}],"distractors":["きゅうみ","やすむ"]},{"id":"u96e8","lesson":6,"glyph":"雨","meaning":"lluvia","examples":[{"written":"雨の日","reading":"あめのひ","meaning":"día de lluvia"},{"written":"大雨","reading":"おおあめ","meaning":"lluvia intensa"}],"distractors":["あまのひ","うのにち"]},{"id":"u5c71","lesson":6,"glyph":"山","meaning":"montaña","examples":[{"written":"山道","reading":"やまみち","meaning":"sendero de montaña"},{"written":"山","reading":"やま","meaning":"montaña"}],"distractors":["さんみち","やまどう"]},{"id":"u5ddd","lesson":6,"glyph":"川","meaning":"río","examples":[{"written":"小川","reading":"おがわ","meaning":"arroyo"},{"written":"川","reading":"かわ","meaning":"río"}],"distractors":["こかわ","しょうかわ"]},{"id":"u7236","lesson":7,"glyph":"父","meaning":"padre","examples":[{"written":"お父さん","reading":"おとうさん","meaning":"padre de otra persona"},{"written":"父","reading":"ちち","meaning":"mi padre"}],"distractors":["おちちさん","おふさん"]},{"id":"u6bcd","lesson":7,"glyph":"母","meaning":"madre","examples":[{"written":"お母さん","reading":"おかあさん","meaning":"madre de otra persona"},{"written":"母","reading":"はは","meaning":"mi madre"}],"distractors":["おははさん","おぼさん"]},{"id":"u53cb","lesson":7,"glyph":"友","meaning":"amigo","examples":[{"written":"友達","reading":"ともだち","meaning":"amigo"},{"written":"友人","reading":"ゆうじん","meaning":"amigo (registro formal)"}],"distractors":["ゆうだち","ともたち"]},{"id":"u76ee","lesson":7,"glyph":"目","meaning":"ojo, orden","examples":[{"written":"目","reading":"め","meaning":"ojo"},{"written":"一日目","reading":"いちにちめ","meaning":"primer día"}],"distractors":["もく","まな"]},{"id":"u8033","lesson":7,"glyph":"耳","meaning":"oreja","examples":[{"written":"耳","reading":"みみ","meaning":"oreja"},{"written":"耳元","reading":"みみもと","meaning":"junto al oído"}],"distractors":["じ","みめ"]},{"id":"u6c17","lesson":7,"glyph":"気","meaning":"ánimo, energía","examples":[{"written":"元気","reading":"げんき","meaning":"bien, con energía"},{"written":"天気","reading":"てんき","meaning":"tiempo atmosférico"}],"distractors":["げんけ","もとき"]},{"id":"u5929","lesson":7,"glyph":"天","meaning":"cielo","examples":[{"written":"天気","reading":"てんき","meaning":"tiempo atmosférico"},{"written":"天井","reading":"てんじょう","meaning":"techo interior"}],"distractors":["あまき","てんけ"]},{"id":"u7a7a","lesson":8,"glyph":"空","meaning":"cielo, vacío","examples":[{"written":"空港","reading":"くうこう","meaning":"aeropuerto"},{"written":"空","reading":"そら","meaning":"cielo"}],"distractors":["そらこう","くうごう"]},{"id":"u8a71","lesson":8,"glyph":"話","meaning":"hablar, relato","examples":[{"written":"話す","reading":"はなす","meaning":"hablar"},{"written":"電話","reading":"でんわ","meaning":"teléfono"}],"distractors":["わす","はなさ"]},{"id":"u8a00","lesson":8,"glyph":"言","meaning":"decir","examples":[{"written":"言う","reading":"いう","meaning":"decir"},{"written":"言葉","reading":"ことば","meaning":"palabra o lenguaje"}],"distractors":["げんう","ごんう"]},{"id":"u6821","lesson":9,"glyph":"校","meaning":"escuela","examples":[{"written":"学校","reading":"がっこう","meaning":"escuela"},{"written":"高校","reading":"こうこう","meaning":"secundaria superior"}],"distractors":["がくこう","がっこ"]},{"id":"u5b57","lesson":9,"glyph":"字","meaning":"carácter escrito","examples":[{"written":"漢字","reading":"かんじ","meaning":"kanji"},{"written":"文字","reading":"もじ","meaning":"carácter escrito"}],"distractors":["かんし","からじ"]},{"id":"u6587","lesson":9,"glyph":"文","meaning":"frase, texto","examples":[{"written":"作文","reading":"さくぶん","meaning":"redacción"},{"written":"文","reading":"ぶん","meaning":"oración escrita"}],"distractors":["さくもん","さくふみ"]},{"id":"u9053","lesson":9,"glyph":"道","meaning":"camino","examples":[{"written":"山道","reading":"やまみち","meaning":"sendero de montaña"},{"written":"道","reading":"みち","meaning":"camino"}],"distractors":["さんみち","やまどう"]},{"id":"u6d77","lesson":10,"glyph":"海","meaning":"mar","examples":[{"written":"海","reading":"うみ","meaning":"mar"},{"written":"海外","reading":"かいがい","meaning":"extranjero (ultramar)"}],"distractors":["かい","うめ"]},{"id":"u82b1","lesson":10,"glyph":"花","meaning":"flor","examples":[{"written":"花屋","reading":"はなや","meaning":"floristería"},{"written":"花","reading":"はな","meaning":"flor"}],"distractors":["かや","はなみせ"]},{"id":"u7530","lesson":10,"glyph":"田","meaning":"arrozal","examples":[{"written":"田んぼ","reading":"たんぼ","meaning":"arrozal"},{"written":"水田","reading":"すいでん","meaning":"arrozal inundado"}],"distractors":["でんぼ","たんぽ"]},{"id":"u9b5a","lesson":11,"glyph":"魚","meaning":"pez","examples":[{"written":"魚屋","reading":"さかなや","meaning":"pescadería"},{"written":"金魚","reading":"きんぎょ","meaning":"pez de colores"}],"distractors":["ぎょや","さがなや"]},{"id":"u8089","lesson":11,"glyph":"肉","meaning":"carne","examples":[{"written":"牛肉","reading":"ぎゅうにく","meaning":"carne de vacuno"},{"written":"肉","reading":"にく","meaning":"carne"}],"distractors":["うしにく","ぎゅうにっく"]},{"id":"u8cb7","lesson":11,"glyph":"買","meaning":"comprar","examples":[{"written":"買い物","reading":"かいもの","meaning":"compras"},{"written":"買う","reading":"かう","meaning":"comprar"}],"distractors":["ばいもの","かうもの"]},{"id":"u533b","lesson":12,"glyph":"医","meaning":"medicina","examples":[{"written":"医者","reading":"いしゃ","meaning":"médico"},{"written":"歯医者","reading":"はいしゃ","meaning":"dentista"}],"distractors":["いじゃ","いもの"]},{"id":"u75c5","lesson":12,"glyph":"病","meaning":"enfermedad","examples":[{"written":"病院","reading":"びょういん","meaning":"hospital"},{"written":"病気","reading":"びょうき","meaning":"enfermedad"}],"distractors":["びよういん","びょうえん"]},{"id":"u9662","lesson":12,"glyph":"院","meaning":"institución","examples":[{"written":"病院","reading":"びょういん","meaning":"hospital"},{"written":"入院","reading":"にゅういん","meaning":"ingreso hospitalario"}],"distractors":["びょうえん","びよういん"]}]},{"schema":1,"id":"p131","title":"Content Factory · Revisión editorial 0.13.1","revisions":[{"id":"want-negative","lesson":11,"replaces":"@kf:cf.p100.grammar.want-negative.p","reason":"Evitar repetir literalmente un ejercicio anterior.","prompt":"Escribe la forma corta negativa de のみたい (no querer beber).","hint":"Quita い y añade くない.","explanation":"たい se comporta como un adjetivo en い y se niega con たくない.","answers":["のみたくない"]},{"id":"not-necessary","lesson":12,"replaces":"@kf:cf.p100.grammar.not-necessary.r","reason":"Evitar repetir literalmente un ejercicio anterior.","prompt":"¿Cuál significa «No hace falta escribir» (cortés)?","hint":"La forma negativa en なくても + いい expresa que no hace falta hacer algo.","explanation":"かかなくてもいいです indica que escribir no es necesario.","correct":"かかなくてもいいです","distractors":["かいてはいけません","かかなければなりません"]},{"id":"suit-meaning","lesson":2,"replaces":"@kf:cf.p100.word.suit.meaning","reason":"Mantener el material inicial en hiragana.","prompt":"¿Qué significa せびろ en el vocabulario de ropa?","hint":"Recuerda esta ficha de vocabulario.","explanation":"せびろ — traje masculino de chaqueta.","correct":"traje masculino de chaqueta","distractors":["camisa","abrigo","pantalones"]},{"id":"suit-recall","lesson":2,"replaces":"@kf:cf.p100.word.suit.recall","reason":"Mantener el material inicial en hiragana.","prompt":"Escribe en hiragana el término estudiado para «traje masculino de chaqueta».","hint":"Recuerda esta ficha de vocabulario.","explanation":"せびろ — traje masculino de chaqueta.","answers":["せびろ"]}]},{"schema":1,"id":"p140","title":"N5 · Refuerzo de uso cotidiano","concepts":[{"id":"phone-numbers","lesson":1,"title":"Números de teléfono","explanation":"En un número de teléfono se leen las cifras por separado. の puede separar grupos. Para el cero existen varias lecturas; aquí no se evalúa el cero.","prerequisites":["g1.l01.questions"],"recognition":[{"id":"r1","prompt":"¿Qué cifra representa なな al dictar un teléfono?","correct":"7","distractors":["4","9"],"hint":"Es una lectura de siete."},{"id":"r2","prompt":"En un teléfono, ¿qué grupo de cifras representa に ご はち?","correct":"258","distractors":["285","528"],"hint":"Lee las cifras de izquierda a derecha."}],"production":[{"id":"p1","prompt":"Escribe la lectura de la cifra 6 en hiragana.","answers":["ろく"],"hint":"Una sola cifra."},{"id":"p2","prompt":"Escribe las lecturas consecutivas de 3 y 8, sin の.","answers":["さんはち"],"hint":"Tres, después ocho."}]},{"id":"age-question","lesson":1,"title":"Preguntar la edad","explanation":"なんさい pregunta cuántos años tiene alguien. はっさい y じゅっさい son lecturas con consonante doble; じっさい también es válida para diez años.","prerequisites":["g1.l01.questions"],"recognition":[{"id":"r1","prompt":"¿Qué pregunta なんさいですか?","correct":"¿Cuántos años tienes?","distractors":["¿De qué país eres?","¿Qué hora es?"],"hint":"さい cuenta años de edad."},{"id":"r2","prompt":"¿Cuál es la lectura habitual de 8 años?","correct":"はっさい","distractors":["はちさい","はつさい"],"hint":"Se produce una pausa breve antes de さ."}],"production":[{"id":"p1","prompt":"Escribe solamente «5 años» como edad, en hiragana.","answers":["ごさい"],"hint":"Número + さい."},{"id":"p2","prompt":"Escribe «10 años» como edad, en hiragana.","answers":["じゅっさい","じっさい"],"hint":"Se admite cualquiera de las dos lecturas habituales."}]},{"id":"whose","lesson":2,"title":"Preguntar de quién es","explanation":"だれの + sustantivo pregunta por el poseedor. だれのですか puede usarse cuando el objeto ya está claro.","prerequisites":["g1.l02.demonstratives"],"recognition":[{"id":"r1","prompt":"¿Qué averigua これは だれの かぎですか?","correct":"El dueño de la llave","distractors":["El precio de la llave","El lugar de la llave"],"hint":"だれ se refiere a una persona."},{"id":"r2","prompt":"Elige el interrogativo de posesión: それは ___ ですか (¿de quién es?).","correct":"だれの","distractors":["どれ","どこの"],"hint":"Añade の a «quién»."}],"production":[{"id":"p1","prompt":"Completa con solo el interrogativo: ___ かさですか (¿de quién es el paraguas?).","answers":["だれの"],"hint":"Quién + posesión."},{"id":"p2","prompt":"Escribe solo la expresión «de mí / mío», usando わたし y la partícula de posesión.","answers":["わたしの"],"hint":"Usa の al final."}]},{"id":"sentence-particles","lesson":2,"title":"Partículas finales ね y よ","explanation":"ね busca acuerdo o terreno compartido; よ presenta información al interlocutor o la enfatiza. La entonación y el contexto importan.","prerequisites":["g1.l02.demonstratives"],"recognition":[{"id":"r1","prompt":"Al comentar el buen tiempo con alguien que también lo está disfrutando, ¿qué partícula final busca su acuerdo?","correct":"ね","distractors":["よ","を"],"hint":"Como «¿verdad?»."},{"id":"r2","prompt":"Quieres informar a alguien de un dato nuevo con énfasis. ¿Qué partícula final es la opción prototípica?","correct":"よ","distractors":["の","を"],"hint":"No es una partícula de objeto."}],"production":[{"id":"p1","prompt":"Añade solo la partícula que busca confirmación amistosa: いい てんきです __。","answers":["ね"],"hint":"«Hace buen tiempo, ¿verdad?»."},{"id":"p2","prompt":"Completa solo la partícula prototípica de aviso enfático: いりぐちは ここです __。","answers":["よ"],"hint":"Señala información al interlocutor."}]},{"id":"invitation","lesson":3,"title":"Invitar con ませんか","explanation":"La forma cortés negativa interrogativa ませんか puede funcionar como invitación; no presupone que la otra persona no haga la acción.","prerequisites":["g1.l03.polite-verbs"],"recognition":[{"id":"r1","prompt":"¿Qué intención puede tener いっしょに ひるごはんを たべませんか?","correct":"Invitar a comer juntos","distractors":["Prohibir comer","Contar lo que se comió ayer"],"hint":"La pregunta negativa cortés propone una actividad."},{"id":"r2","prompt":"Escoge la forma de invitación de のみます.","correct":"のみませんか","distractors":["のみましたか","のまないで"],"hint":"Cambia ます por ませんか."}],"production":[{"id":"p1","prompt":"Transforma いきます en una invitación cortés con ませんか.","answers":["いきませんか"],"hint":"Conserva la base いき."},{"id":"p2","prompt":"Transforma みます en una invitación cortés con ませんか.","answers":["みませんか"],"hint":"Conserva み."}]},{"id":"time-ni","lesson":3,"title":"Tiempo concreto y に","explanation":"に suele marcar un momento concreto como una hora. Expresiones relativas como あした y きょう normalmente no lo necesitan.","prerequisites":["g1.l03.time-destination"],"recognition":[{"id":"r1","prompt":"¿Qué partícula marca la hora en くじ ___ おきます?","correct":"に","distractors":["を","で"],"hint":"Una hora concreta."},{"id":"r2","prompt":"¿Cuál es la formulación neutra habitual de «mañana estudio»?","correct":"あした べんきょうします","distractors":["あしたを べんきょうします","あしたで べんきょうします"],"hint":"あした funciona como expresión temporal."}],"production":[{"id":"p1","prompt":"Completa solo la partícula de hora: ろくじ ___ ねます。","answers":["に"],"hint":"Momento preciso."},{"id":"p2","prompt":"Escribe solo la expresión temporal «hoy» sin partícula: ___ はたらきます。","answers":["きょう"],"hint":"No añadas に."}]},{"id":"noun-list","lesson":4,"title":"Enumerar con と","explanation":"と entre sustantivos une elementos de una enumeración explícita: ほんと かぎ. No confundir con el marcador de lugar で.","prerequisites":["g1.l04.existence"],"recognition":[{"id":"r1","prompt":"En つくえの うえに ほんと かぎが あります, ¿qué hay?","correct":"Un libro y una llave","distractors":["Solo una llave","Una llave dentro del libro"],"hint":"と une los dos objetos."},{"id":"r2","prompt":"¿Qué partícula une los dos nombres en «un gato y un perro»?","correct":"と","distractors":["で","に"],"hint":"Enumeración de sustantivos."}],"production":[{"id":"p1","prompt":"Completa la partícula coordinante: りんご ___ みかん。","answers":["と"],"hint":"Une los dos nombres."},{"id":"p2","prompt":"Escribe «agua y té», usando みず y おちゃ unidos por と.","answers":["みずとおちゃ"],"hint":"Respeta el orden pedido."}]},{"id":"quantity-existence","lesson":4,"title":"Cantidad con たくさん","explanation":"たくさん puede modificar una acción o indicar gran cantidad: ほんが たくさん あります. すこし indica una cantidad pequeña.","prerequisites":["g1.l04.existence"],"recognition":[{"id":"r1","prompt":"¿Qué indica いぬが たくさん います?","correct":"Hay muchos perros","distractors":["No hay perros","Hay exactamente dos perros"],"hint":"たくさん expresa una gran cantidad."},{"id":"r2","prompt":"¿Qué significa すこし en relación con la cantidad?","correct":"Un poco","distractors":["Todos","Siempre"],"hint":"Es una cantidad pequeña."}],"production":[{"id":"p1","prompt":"Escribe solo la palabra japonesa «mucho / muchos» (adverbio de cantidad): ___ あります。","answers":["たくさん"],"hint":"Cantidad grande."},{"id":"p2","prompt":"Completa con la expresión «un poco»: みずが ___ あります。","answers":["すこし"],"hint":"Cantidad pequeña."}]},{"id":"i-past-negative","lesson":5,"title":"Adjetivo en い: pasado negativo","explanation":"En un adjetivo en い, se elimina la い final y se añade くなかった; para una forma cortés, se puede añadir です. いい es irregular: よくなかった.","prerequisites":["g1.l05.i-adjectives"],"recognition":[{"id":"r1","prompt":"Elige el pasado negativo cortés de あつい.","correct":"あつくなかったです","distractors":["あつくないです","あつかったです"],"hint":"Pasado y negación."},{"id":"r2","prompt":"¿Cuál significa que algo no estuvo bien?","correct":"よくなかったです","distractors":["よかったです","いいくなかったです"],"hint":"La base irregular de いい es よ."}],"production":[{"id":"p1","prompt":"Transforma さむい al pasado negativo con くなかったです.","answers":["さむくなかったです"],"hint":"Quita la い final."},{"id":"p2","prompt":"Transforma おいしい al pasado negativo con くなかったです.","answers":["おいしくなかったです"],"hint":"Conserva おいし."}]},{"id":"na-past","lesson":5,"title":"Adjetivo en な: pasado","explanation":"En una oración cortés, しずかです pasa a しずかでした. El negativo pasado puede ser しずかじゃなかったです o しずかではありませんでした.","prerequisites":["g1.l05.na-adjectives"],"recognition":[{"id":"r1","prompt":"Elige el pasado afirmativo cortés de ひまです.","correct":"ひまでした","distractors":["ひまかったです","ひまじゃないです"],"hint":"Un adjetivo en な sigue el patrón nominal."},{"id":"r2","prompt":"¿Qué significa きれいじゃなかったです?","correct":"No estaba limpio o bonito","distractors":["Estaba limpio o bonito","No está limpio o bonito ahora"],"hint":"じゃなかった es pasado negativo."}],"production":[{"id":"p1","prompt":"Escribe el pasado afirmativo cortés de げんきです.","answers":["げんきでした"],"hint":"Cambia です por でした."},{"id":"p2","prompt":"Escribe el pasado negativo cortés de べんりです usando じゃなかったです.","answers":["べんりじゃなかったです"],"hint":"Mantén べんり sin cambios."}]},{"id":"general-counters","lesson":5,"title":"Contador general つ","explanation":"Para muchos objetos sin contador específico se usa la serie ひとつ, ふたつ, みっつ, よっつ, いつつ, むっつ, ななつ, やっつ, ここのつ, とお.","prerequisites":["g1.l01.questions","g1.l05.i-adjectives"],"recognition":[{"id":"r1","prompt":"¿Cuántos objetos indica みっつ?","correct":"3","distractors":["4","5"],"hint":"Tercer elemento de la serie."},{"id":"r2","prompt":"¿Qué forma del contador general indica 8?","correct":"やっつ","distractors":["ななつ","よっつ"],"hint":"No es はち + つ."}],"production":[{"id":"p1","prompt":"Escribe «dos objetos» con el contador general つ.","answers":["ふたつ"],"hint":"Forma nativa."},{"id":"p2","prompt":"Escribe «cinco objetos» con el contador general つ.","answers":["いつつ"],"hint":"Forma nativa."}]},{"id":"offer-help","lesson":6,"title":"Ofrecer ayuda con ましょうか","explanation":"La forma ましょうか permite ofrecerse a hacer algo o consultar una propuesta conjunta. El contexto determina quién realizará la acción.","prerequisites":["g1.l06.te-form"],"recognition":[{"id":"r1","prompt":"Ante alguien con las manos ocupadas, ¿qué ofrece まどを あけましょうか?","correct":"Abrir la ventana","distractors":["Pedir permiso para cerrarla","Preguntar si se abrió ayer"],"hint":"Una oferta de ayuda."},{"id":"r2","prompt":"Elige la forma de propuesta interrogativa de もちます.","correct":"もちましょうか","distractors":["もちませんでした","もっています"],"hint":"Sustituye ます por ましょうか."}],"production":[{"id":"p1","prompt":"Transforma てつだいます en una oferta con ましょうか.","answers":["てつだいましょうか"],"hint":"Conserva la base てつだい."},{"id":"p2","prompt":"Transforma しめます en una oferta con ましょうか.","answers":["しめましょうか"],"hint":"Conserva しめ."}]},{"id":"body-description","lesson":7,"title":"Descripción con は…が","explanation":"は introduce el tema; が marca el elemento descrito dentro de ese tema, como en いもうとは かみが ながいです.","prerequisites":["g1.l07.adjective-link"],"recognition":[{"id":"r1","prompt":"En あには せが たかいです, ¿qué característica se describe?","correct":"Es alto","distractors":["Tiene el pelo largo","Tiene los ojos grandes"],"hint":"せが たかい describe la estatura."},{"id":"r2","prompt":"Elige la partícula que marca lo descrito: ねこは め___ おおきいです。","correct":"が","distractors":["を","で"],"hint":"Los ojos son lo que es grande."}],"production":[{"id":"p1","prompt":"Completa solo el marcador de tema: あね ___ せが たかいです。","answers":["は"],"hint":"Tema de la descripción."},{"id":"p2","prompt":"Completa solo la partícula: ははは かみ ___ みじかいです。","answers":["が"],"hint":"El pelo es lo que es corto."}]},{"id":"people-counter","lesson":7,"title":"Contar personas","explanation":"ひとり y ふたり son irregulares. A partir de tres se usa にん, con よにん para cuatro personas. なんにん pregunta cuántas personas.","prerequisites":["g1.l07.progressive"],"recognition":[{"id":"r1","prompt":"¿Cuántas personas indica ふたり?","correct":"2","distractors":["1","4"],"hint":"Forma irregular."},{"id":"r2","prompt":"¿Qué lectura corresponde a cuatro personas?","correct":"よにん","distractors":["よんにん","しにん"],"hint":"Se usa よ."}],"production":[{"id":"p1","prompt":"Escribe «una persona» en hiragana.","answers":["ひとり"],"hint":"Forma irregular."},{"id":"p2","prompt":"Escribe «tres personas» en hiragana.","answers":["さんにん"],"hint":"Número + にん."}]},{"id":"plain-question","lesson":8,"title":"Preguntas informales","explanation":"En una conversación cercana, una pregunta informal puede hacerse con forma corta y entonación ascendente, sin か ni です. No es equivalente en cortesía a ますか.","prerequisites":["g1.l08.dictionary"],"recognition":[{"id":"r1","prompt":"Entre amistades, ¿qué pregunta あした くる?","correct":"¿Vienes mañana?","distractors":["¿Viniste ayer?","¿No vendrás nunca?"],"hint":"くる es forma corta no pasada."},{"id":"r2","prompt":"¿Cuál es una pregunta informal afirmativa sobre comer?","correct":"たべる？","distractors":["たべましたか","たべませんでしたか"],"hint":"Forma corta con entonación ascendente."}],"production":[{"id":"p1","prompt":"Transforma のみますか en pregunta informal afirmativa, escribiendo solo la forma verbal sin puntuación.","answers":["のむ"],"hint":"Forma de diccionario."},{"id":"p2","prompt":"Transforma ききますか en pregunta informal afirmativa, escribiendo solo el verbo sin puntuación.","answers":["きく"],"hint":"Forma de diccionario."}]},{"id":"indefinite-nani","lesson":8,"title":"Algo y nada","explanation":"なにか expresa algo; なにも con verbo negativo expresa nada. En estos usos se puede omitir を.","prerequisites":["g1.l08.short-negative"],"recognition":[{"id":"r1","prompt":"En なにも たべません, ¿qué se niega?","correct":"Comer cualquier cosa","distractors":["Comer solo pescado","Comer mañana"],"hint":"なにも + negativo: nada."},{"id":"r2","prompt":"¿Qué significa なにか のみますか?","correct":"¿Bebes algo?","distractors":["¿Dónde bebes?","¿No bebes nada?"],"hint":"なにか es algo."}],"production":[{"id":"p1","prompt":"Completa solo «algo»: ___ たべます。","answers":["なにか"],"hint":"Interrogativo + か."},{"id":"p2","prompt":"Completa solo «nada»: ___ かいません。","answers":["なにも"],"hint":"Interrogativo + も y negación."}]},{"id":"nominalized-activity","lesson":8,"title":"Actividades que gustan","explanation":"La forma de diccionario + の convierte una acción en un elemento nominal. Con すきです, se usa normalmente が: およぐのが すきです.","prerequisites":["g1.l08.dictionary"],"recognition":[{"id":"r1","prompt":"¿Qué expresa うたうのが すきです?","correct":"Me gusta cantar","distractors":["Me gusta la canción de ayer","Canté ayer"],"hint":"うたう es la acción de cantar."},{"id":"r2","prompt":"¿Qué partícula marca la actividad con すきです en el patrón enseñado?","correct":"が","distractors":["を","で"],"hint":"La actividad se nominaliza con の."}],"production":[{"id":"p1","prompt":"Completa solo el nominalizador: はしる ___ が すきです。","answers":["の"],"hint":"Convierte el verbo en actividad."},{"id":"p2","prompt":"Completa la expresión de dos partículas: りょうりする ___ すきです。","answers":["のが"],"hint":"Nominalización y marcador de lo que gusta."}]},{"id":"already-not-yet","lesson":9,"title":"Ya y todavía no","explanation":"もう con pasado afirmativo expresa que algo ya ocurrió. まだ + forma negativa expresa que aún no ha ocurrido; まだ con afirmativo también puede significar «todavía».","prerequisites":["g1.l09.not-yet"],"recognition":[{"id":"r1","prompt":"¿Qué expresa まだ たべていません?","correct":"Todavía no he comido","distractors":["Ya he comido","Sigo comiendo"],"hint":"Negativo con まだ."},{"id":"r2","prompt":"¿Qué indica もう かえりました?","correct":"Ya regresó","distractors":["Todavía no regresó","Regresará mañana"],"hint":"もう + pasado afirmativo."}],"production":[{"id":"p1","prompt":"Completa solo «ya»: ___ しゅくだいを しました。","answers":["もう"],"hint":"Acción completada."},{"id":"p2","prompt":"Completa solo «todavía no» (el adverbio): ___ よんでいません。","answers":["まだ"],"hint":"La negación está en el verbo."}]},{"id":"clause-noun","lesson":9,"title":"Modificar sustantivos con verbos","explanation":"Una oración en forma corta puede modificar un sustantivo directamente: きのう かった ほん. No se inserta の entre el verbo y el sustantivo.","prerequisites":["g1.l09.modification"],"recognition":[{"id":"r1","prompt":"¿Qué significa きのう つくった りょうり?","correct":"La comida que preparé ayer","distractors":["La comida que prepararé mañana","El lugar donde comí ayer"],"hint":"つくった es pasado corto."},{"id":"r2","prompt":"Elige el grupo nominal «una carta que leí».","correct":"よんだ てがみ","distractors":["よみます てがみ","よんだの てがみ"],"hint":"El verbo corto precede al nombre."}],"production":[{"id":"p1","prompt":"Completa la forma corta pasada de かいます: ___ ふく (ropa que compré).","answers":["かった"],"hint":"Forma corta pasada de かう."},{"id":"p2","prompt":"Completa la forma corta pasada de みます: ___ えいが (película que vi).","answers":["みた"],"hint":"Forma corta pasada de みる."}]},{"id":"substitute-no","lesson":10,"title":"Sustituir el sustantivo con の","explanation":"Cuando el sustantivo se sobreentiende, un adjetivo puede ir delante de の: あかいの (el rojo), しずかなの (el tranquilo).","prerequisites":["g1.l10.comparison"],"recognition":[{"id":"r1","prompt":"Si hablamos de bolsos, ¿qué designa くろいの?","correct":"El negro","distractors":["La persona negra","La acción de pintar"],"hint":"の sustituye el sustantivo conocido."},{"id":"r2","prompt":"Elige «el tranquilo», refiriéndose a un lugar ya mencionado.","correct":"しずかなの","distractors":["しずかいの","しずかの"],"hint":"Con adjetivo en な se mantiene な."}],"production":[{"id":"p1","prompt":"Escribe «el pequeño» con ちいさい y の.","answers":["ちいさいの"],"hint":"Conserva la い."},{"id":"p2","prompt":"Escribe «el cómodo» con べんり y el sustituto の.","answers":["べんりなの"],"hint":"Añade な antes de の."}]},{"id":"somewhere-nowhere","lesson":10,"title":"Algún lugar y ningún lugar","explanation":"どこか expresa algún lugar. どこにも con verbo negativo expresa a ningún lugar; どこへも también es posible con verbos de movimiento.","prerequisites":["g1.l10.intention"],"recognition":[{"id":"r1","prompt":"¿Qué comunica どこにも いきませんでした?","correct":"No fui a ningún lugar","distractors":["Fui a algún lugar","Fui a todas partes"],"hint":"も junto con la negación."},{"id":"r2","prompt":"¿Qué significa どこかへ いきます?","correct":"Voy a algún lugar","distractors":["No voy a ninguna parte","Sé dónde ir"],"hint":"か indica un lugar no especificado."}],"production":[{"id":"p1","prompt":"Completa solo «algún lugar», sin partícula de destino: ___ へ いきます。","answers":["どこか"],"hint":"Interrogativo + か."},{"id":"p2","prompt":"Completa «a ningún lugar» con に y も: ___ いきません。","answers":["どこにも"],"hint":"Añade にも."}]},{"id":"nonexhaustive-list","lesson":11,"title":"Enumeración abierta con や","explanation":"や presenta ejemplos de una lista no exhaustiva, a diferencia de una enumeración explícita con と. Puede acompañarse de など.","prerequisites":["g1.l11.examples"],"recognition":[{"id":"r1","prompt":"¿Qué indica ほんや ざっしを かいます?","correct":"Compro libros, revistas y cosas similares","distractors":["Compro únicamente revistas","No compro libros"],"hint":"や presenta ejemplos."},{"id":"r2","prompt":"¿Qué partícula es prototípica para una lista abierta de sustantivos?","correct":"や","distractors":["を","に"],"hint":"No cierra la lista."}],"production":[{"id":"p1","prompt":"Completa la partícula de lista abierta: りんご ___ なし。","answers":["や"],"hint":"Enumera ejemplos."},{"id":"p2","prompt":"Escribe «té, agua y cosas similares» usando おちゃ, みず, や y など en ese orden.","answers":["おちゃやみずなど"],"hint":"Termina con など."}]},{"id":"reason-node","lesson":12,"title":"Explicar causa con ので","explanation":"ので presenta una causa. Con verbo o adjetivo en い se añade a la forma corta; con nombre o adjetivo en な afirmativo no pasado se usa なので.","prerequisites":["g1.l12.explanation"],"recognition":[{"id":"r1","prompt":"¿Qué expresa あめが ふるので、いきません?","correct":"No voy porque lloverá","distractors":["No voy aunque llueva","Voy porque llovió"],"hint":"ので presenta la causa."},{"id":"r2","prompt":"Elige la forma causal de ひまだ con ので.","correct":"ひまなので","distractors":["ひまだので","ひまいので"],"hint":"Adjetivo en な: なので."}],"production":[{"id":"p1","prompt":"Completa el conector causal de いそがしい usando ので, con el adjetivo incluido.","answers":["いそがしいので"],"hint":"Forma corta + ので."},{"id":"p2","prompt":"Escribe la forma causal de やすみだ usando ので.","answers":["やすみなので"],"hint":"Nombre + なので."}]},{"id":"obligation-conditional","lesson":12,"title":"Obligación con なければ","explanation":"La forma negativa condicional なければ + いけません expresa obligación: literalmente, si no se hace, no está bien.","prerequisites":["g1.l12.obligation"],"recognition":[{"id":"r1","prompt":"¿Qué dice くすりを のまなければ いけません?","correct":"Tengo que tomar la medicina","distractors":["No debo tomarla","No hace falta tomarla"],"hint":"Expresa obligación."},{"id":"r2","prompt":"Elige la base de obligación de かえります.","correct":"かえらなければ","distractors":["かえりなければ","かえっても"],"hint":"Forma negativa de かえる, cambia ない por なければ."}],"production":[{"id":"p1","prompt":"Transforma ねます en obligación cortés usando なければいけません.","answers":["ねなければいけません"],"hint":"Base ね + なければ."},{"id":"p2","prompt":"Transforma します en obligación cortés usando なければいけません.","answers":["しなければいけません"],"hint":"Forma irregular しない."}]}],"passages":[{"id":"new-neighbor","lesson":1,"title":"Una nueva vecina","japanese":"はじめまして。みなです。にほんじんです。にじゅうさんさいです。","translation":"Mucho gusto. Soy Mina. Soy japonesa. Tengo 23 años.","questions":[{"id":"q1","prompt":"¿De qué país es Mina?","correct":"Japón","distractors":["España","Corea"],"evidence":"にほんじんです。"},{"id":"q2","prompt":"¿Qué edad tiene Mina?","correct":"23 años","distractors":["20 años","32 años"],"evidence":"にじゅうさんさいです。"}]},{"id":"lost-umbrella","lesson":2,"title":"Un paraguas","japanese":"これは わたしの かさじゃないです。あれは なおさんの かさです。わたしの かさは そこです。","translation":"Este no es mi paraguas. Aquel es el paraguas de Nao. Mi paraguas está ahí.","questions":[{"id":"q1","prompt":"¿De quién es aquel paraguas?","correct":"De Nao","distractors":["Del hablante","No se sabe"],"evidence":"あれは なおさんの かさです。"},{"id":"q2","prompt":"¿Dónde está el paraguas del hablante?","correct":"Ahí, cerca del interlocutor","distractors":["Aquí, junto al hablante","Allí, lejos de ambos"],"evidence":"わたしの かさは そこです。"}]},{"id":"weekday-morning","lesson":3,"title":"Antes del trabajo","japanese":"まいあさ ろくじに おきます。うちで あさごはんを たべます。しちじはんに しごとに いきます。","translation":"Cada mañana me levanto a las seis. Desayuno en casa. Voy al trabajo a las siete y media.","questions":[{"id":"q1","prompt":"¿A qué hora se levanta?","correct":"A las seis","distractors":["A las siete","A las seis y media"],"evidence":"ろくじに おきます。"},{"id":"q2","prompt":"¿Dónde desayuna?","correct":"En casa","distractors":["En el trabajo","En una cafetería"],"evidence":"うちで あさごはんを たべます。"}]},{"id":"desk-notice","lesson":4,"title":"Sobre el escritorio","japanese":"へやに つくえが あります。つくえの うえに かぎと ほんが あります。かばんは つくえの したに あります。","translation":"En la habitación hay un escritorio. Encima hay una llave y un libro. El bolso está debajo.","questions":[{"id":"q1","prompt":"¿Qué hay encima del escritorio?","correct":"Una llave y un libro","distractors":["Una bolsa y un libro","Un paraguas y una llave"],"evidence":"つくえの うえに かぎと ほんが あります。"},{"id":"q2","prompt":"¿Dónde está el bolso?","correct":"Debajo del escritorio","distractors":["Encima del escritorio","Al lado del escritorio"],"evidence":"かばんは つくえの したに あります。"}]},{"id":"quiet-inn","lesson":5,"title":"Una estancia","japanese":"きのうの やどは しずかでした。へやは ひろかったです。でも、おふろは あつくなかったです。","translation":"El alojamiento de ayer era tranquilo. La habitación era amplia. Pero el baño no estaba caliente.","questions":[{"id":"q1","prompt":"¿Cómo era el alojamiento?","correct":"Tranquilo","distractors":["Ruidoso","Caro"],"evidence":"やどは しずかでした。"},{"id":"q2","prompt":"¿Qué comenta del baño?","correct":"No estaba caliente","distractors":["Estaba demasiado caliente","Era grande"],"evidence":"おふろは あつくなかったです。"}]},{"id":"shared-kitchen","lesson":6,"title":"Cocina compartida","japanese":"ここで おちゃを のんでもいいです。たばこを すってはいけません。てを あらってください。","translation":"Se puede beber té aquí. No se puede fumar. Lávese las manos, por favor.","questions":[{"id":"q1","prompt":"¿Qué está permitido?","correct":"Beber té","distractors":["Fumar","Dormir"],"evidence":"おちゃを のんでもいいです。"},{"id":"q2","prompt":"¿Qué está prohibido?","correct":"Fumar","distractors":["Beber té","Lavarse las manos"],"evidence":"たばこを すってはいけません。"}]},{"id":"park-family","lesson":7,"title":"Familia en el parque","japanese":"こうえんに さんにん います。あきさんは ほんを よんでいます。いもうとは いぬと あそんでいます。","translation":"Hay tres personas en el parque. Aki está leyendo un libro. Su hermana pequeña está jugando con un perro.","questions":[{"id":"q1","prompt":"¿Cuántas personas hay en el parque?","correct":"Tres","distractors":["Dos","Cuatro"],"evidence":"こうえんに さんにん います。"},{"id":"q2","prompt":"¿Qué hace Aki?","correct":"Lee un libro","distractors":["Juega con un perro","Corre"],"evidence":"あきさんは ほんを よんでいます。"}]},{"id":"weekend-choice","lesson":8,"title":"Un fin de semana","japanese":"はるさんは およぐのが すきです。でも、きょうは およぎません。うちで やすみます。","translation":"A Haru le gusta nadar. Pero hoy no nadará. Descansará en casa.","questions":[{"id":"q1","prompt":"¿Qué actividad le gusta a Haru?","correct":"Nadar","distractors":["Cantar","Correr"],"evidence":"およぐのが すきです。"},{"id":"q2","prompt":"¿Qué hará hoy?","correct":"Descansar en casa","distractors":["Ir a nadar","Trabajar"],"evidence":"うちで やすみます。"}]},{"id":"borrowed-book","lesson":9,"title":"Un libro prestado","japanese":"せんしゅう としょかんで ほんを かりました。まだ よんでいません。きょう よみます。","translation":"La semana pasada tomé prestado un libro de la biblioteca. Aún no lo he leído. Lo leeré hoy.","questions":[{"id":"q1","prompt":"¿Dónde consiguió el libro?","correct":"En la biblioteca","distractors":["En una librería","En casa de un amigo"],"evidence":"としょかんで ほんを かりました。"},{"id":"q2","prompt":"¿Ya ha leído el libro?","correct":"No, todavía no","distractors":["Sí, lo terminó","Sí, ayer"],"evidence":"まだ よんでいません。"}]},{"id":"two-bags","lesson":10,"title":"Dos bolsos","japanese":"あおい かばんと くろい かばんが あります。あおいのは くろいのより やすいです。あおいのを かう つもりです。","translation":"Hay un bolso azul y uno negro. El azul es más barato que el negro. Tengo pensado comprar el azul.","questions":[{"id":"q1","prompt":"¿Cuál es más barato?","correct":"El azul","distractors":["El negro","Cuestan lo mismo"],"evidence":"あおいのは くろいのより やすいです。"},{"id":"q2","prompt":"¿Cuál piensa comprar?","correct":"El azul","distractors":["El negro","Ninguno de los dos"],"evidence":"あおいのを かう つもりです。"}]},{"id":"trip-wishes","lesson":11,"title":"Un próximo viaje","japanese":"きょうとに いったことが あります。こんどは ならに いきたいです。おてらを みたり、しゃしんを とったり したいです。","translation":"He estado en Kioto. La próxima vez quiero ir a Nara. Quiero hacer cosas como visitar templos y sacar fotos.","questions":[{"id":"q1","prompt":"¿Dónde ha estado antes?","correct":"Kioto","distractors":["Nara","Osaka"],"evidence":"きょうとに いったことが あります。"},{"id":"q2","prompt":"¿Qué ciudad desea visitar la próxima vez?","correct":"Nara","distractors":["Kioto","Tokio"],"evidence":"こんどは ならに いきたいです。"}]},{"id":"rainy-plan","lesson":12,"title":"Cambio de planes","japanese":"あしたは あめが ふるので、やまに いきません。うちで しゅくだいを しなければ いけません。","translation":"Mañana no iré a la montaña porque lloverá. Tengo que hacer los deberes en casa.","questions":[{"id":"q1","prompt":"¿Por qué no irá a la montaña?","correct":"Porque lloverá","distractors":["Porque nieva","Porque la montaña está lejos"],"evidence":"あめが ふるので、やまに いきません。"},{"id":"q2","prompt":"¿Qué tiene que hacer?","correct":"Los deberes","distractors":["Comprar comida","Ir al trabajo"],"evidence":"しゅくだいを しなければ いけません。"}]}],"audio":[{"id":"intro-age","lesson":1,"title":"Presentación oral","japanese":"りくです。じゅうきゅうさいです。","translation":"Soy Riku. Tengo diecinueve años.","questions":[{"id":"q1","prompt":"¿Qué edad dice tener la persona que habla?","correct":"19 años","distractors":["29 años","17 años"],"evidence":"じゅうきゅうさいです。"}]},{"id":"reception","lesson":2,"title":"En recepción","japanese":"すみません。でぐちは あそこです。おてあらいは ここです。","translation":"Disculpe. La salida está por allí. El baño está aquí.","questions":[{"id":"q1","prompt":"¿Dónde dice que está el baño?","correct":"Aquí, cerca de quien habla","distractors":["Ahí, cerca del interlocutor","Allí, lejos de ambos"],"evidence":"おてあらいは ここです。"}]},{"id":"train-meeting","lesson":3,"title":"Una propuesta de encuentro","japanese":"あした はちじに えきで あいませんか。","translation":"¿Nos vemos mañana a las ocho en la estación?","questions":[{"id":"q1","prompt":"¿A qué hora propone quedar?","correct":"A las ocho","distractors":["A las nueve","A las diez"],"evidence":"あした はちじに えきで あいませんか。"}]},{"id":"shop-stock","lesson":4,"title":"En la tienda","japanese":"りんごは たくさん あります。なしは ありません。","translation":"Hay muchas manzanas. No hay peras.","questions":[{"id":"q1","prompt":"¿Qué fruta no hay?","correct":"Peras","distractors":["Manzanas","Naranjas"],"evidence":"なしは ありません。"}]},{"id":"meal-review","lesson":5,"title":"Opinión de una comida","japanese":"きのうの ごはんは おいしかったです。おちゃは あつくなかったです。","translation":"La comida de ayer estaba rica. El té no estaba caliente.","questions":[{"id":"q1","prompt":"¿Cómo estaba el té?","correct":"No estaba caliente","distractors":["Estaba muy caliente","Estaba dulce"],"evidence":"おちゃは あつくなかったです。"}]},{"id":"quiet-area","lesson":6,"title":"Un aviso de cortesía","japanese":"ここで しゃしんを とってもいいです。でも、おおきな こえで はなさないでください。","translation":"Aquí puede hacer fotos. Pero por favor no hable en voz alta.","questions":[{"id":"q1","prompt":"¿Qué se pide evitar?","correct":"Hablar en voz alta","distractors":["Sacar fotos","Leer"],"evidence":"おおきな こえで はなさないでください。"}]},{"id":"family-call","lesson":7,"title":"Una llamada familiar","japanese":"ははは りょうりを しています。ちちは みずを のんでいます。","translation":"Mi madre está cocinando. Mi padre está bebiendo agua.","questions":[{"id":"q1","prompt":"¿Qué está haciendo el padre?","correct":"Bebe agua","distractors":["Cocina","Lee"],"evidence":"ちちは みずを のんでいます。"}]},{"id":"casual-movie","lesson":8,"title":"Entre amigos","japanese":"こんや えいがを みる？ わたしは みるよ。","translation":"¿Ves una película esta noche? Yo sí la veré.","questions":[{"id":"q1","prompt":"¿Qué actividad se menciona para esta noche?","correct":"Ver una película","distractors":["Leer un libro","Ir al gimnasio"],"evidence":"こんや えいがを みる？"}]},{"id":"work-finished","lesson":9,"title":"Después de estudiar","japanese":"もう しゅくだいを した。まだ ほんは よんでいない。","translation":"Ya hice los deberes. Aún no he leído el libro.","questions":[{"id":"q1","prompt":"¿Qué está pendiente?","correct":"Leer el libro","distractors":["Hacer los deberes","Desayunar"],"evidence":"まだ ほんは よんでいない。"}]},{"id":"season-preference","lesson":10,"title":"Preferencia de estación","japanese":"わたしは なつより あきが すきです。","translation":"Me gusta más el otoño que el verano.","questions":[{"id":"q1","prompt":"¿Qué estación prefiere?","correct":"Otoño","distractors":["Verano","Invierno"],"evidence":"なつより あきが すきです。"}]},{"id":"future-holiday","lesson":11,"title":"Vacaciones","japanese":"やすみに うみで およいだり、さかなを たべたり したいです。","translation":"En vacaciones quiero hacer cosas como nadar en el mar y comer pescado.","questions":[{"id":"q1","prompt":"¿Qué quiere comer durante las vacaciones?","correct":"Pescado","distractors":["Carne","Arroz"],"evidence":"さかなを たべたり したいです。"}]},{"id":"rest-advice","lesson":12,"title":"Consejo de descanso","japanese":"つかれているんですか。きょうは はやく ねたほうがいいですよ。","translation":"¿Está cansado? Hoy sería mejor acostarse pronto.","questions":[{"id":"q1","prompt":"¿Qué consejo se da?","correct":"Acostarse pronto","distractors":["Levantarse tarde","Trabajar más"],"evidence":"はやく ねたほうがいいですよ。"}]}]},{"schema":1,"id":"p150","title":"Estudio guiado · Gramática en contexto","guides":[{"id":"l01-identity","lesson":1,"concept":"g1.l01.identity","goal":"Presentarte e indicar la profesión o identidad de otra persona.","pattern":"Tema は + nombre です","explanation":"は presenta aquello de lo que hablas. Se escribe は y en esta función se lee wa. です permite identificar o clasificar con cortesía. No hace falta decir わたし cuando el contexto ya indica quién habla.","pitfall":"No traduzcas は siempre como «es»: es una partícula, no el verbo. です suele ocupar el final.","examples":[{"japanese":"わたしは なおです。","translation":"Soy Nao.","focus":"なおです","note":"El nombre va antes de です."},{"japanese":"りくさんは いしゃです。","translation":"Riku es médico.","focus":"いしゃです","note":"La profesión se expresa con un nombre y です."}]},{"id":"l01-questions","lesson":1,"concept":"g1.l01.questions","goal":"Preguntar por la identidad y confirmar información de forma cortés.","pattern":"Oración con です + か","explanation":"En una pregunta cortés, か se añade al final sin invertir el orden. だれ pregunta quién y なん pregunta qué delante de です. La respuesta puede ser breve si el tema es evidente.","pitfall":"No añadas un pronombre interrogativo para una pregunta de sí o no; か es suficiente.","examples":[{"japanese":"ゆうさんは せんせいですか。","translation":"¿Yuu es docente?","focus":"ですか","note":"El orden es el mismo que en una afirmación."},{"japanese":"あの ひとは だれですか。","translation":"¿Quién es aquella persona?","focus":"だれですか","note":"だれ ocupa el lugar de la identidad desconocida."}]},{"id":"l01-possession","lesson":1,"concept":"g1.l01.possession","goal":"Decir de quién es un objeto o qué relación existe entre dos nombres.","pattern":"Poseedor o categoría の + nombre","explanation":"El primer nombre modifica al segundo. En わたしの かぎ, el objeto del que hablamos es la llave. の expresa también afiliación o especialidad, no solamente propiedad.","pitfall":"El orden suele ser el inverso de una expresión española con «de»; empieza por el poseedor o la categoría.","examples":[{"japanese":"なおさんの かさです。","translation":"Es el paraguas de Nao.","focus":"なおさんの","note":"El poseedor precede al objeto."},{"japanese":"すうがくの せんせいです。","translation":"Es docente de matemáticas.","focus":"すうがくの","note":"El primer nombre indica la especialidad."}]},{"id":"l02-demonstratives","lesson":2,"concept":"g1.l02.demonstratives","goal":"Elegir «esto», «eso» o «aquello» y señalar un objeto concreto.","pattern":"これ／それ／あれ · この／その／あの + nombre","explanation":"これ se asocia a lo cercano al hablante, それ a lo cercano al interlocutor y あれ a lo alejado de ambos. Cuando dices el nombre del objeto, usa この, その o あの.","pitfall":"No pongas un nombre directamente después de これ: para señalar un nombre usa この.","examples":[{"japanese":"この かぎは わたしのです。","translation":"Esta llave es mía.","focus":"この かぎ","note":"この necesita un nombre a continuación."},{"japanese":"あれは ふねです。","translation":"Aquello es un barco.","focus":"あれは","note":"あれ puede funcionar por sí solo como nombre."}]},{"id":"l02-negation","lesson":2,"concept":"g1.l02.negation","goal":"Negar una identificación y añadir otra persona u objeto a la misma afirmación.","pattern":"Nombre じゃないです · Tema も + afirmación","explanation":"Después de un nombre, じゃないです expresa negación cortés; ではありません es una alternativa más formal. も puede sustituir a は para señalar que otro elemento comparte la misma característica.","pitfall":"No añadas じゃないです después de です. Es la forma que lo sustituye en la negación nominal.","examples":[{"japanese":"りくさんは かいしゃいんじゃないです。","translation":"Riku no es empleado de una empresa.","focus":"かいしゃいんじゃないです","note":"El nombre se conserva y です cambia de forma."},{"japanese":"さきさんも がくせいです。","translation":"Saki también es estudiante.","focus":"さきさんも","note":"も añade a Saki a un caso que ya se conoce."}]},{"id":"l02-location","lesson":2,"concept":"g1.l02.location","goal":"Preguntar dónde está algo y cuánto cuesta.","pattern":"ここ／そこ／あそこ · どこですか · いくらですか","explanation":"ここ, そこ y あそこ señalan lugares; どこ pregunta por un lugar desconocido. いくら pregunta por un importe. Distingue señalar un lugar de señalar una cosa.","pitfall":"どこ es «dónde», mientras que どれ pregunta cuál de varios objetos.","examples":[{"japanese":"いりぐちは どこですか。","translation":"¿Dónde está la entrada?","focus":"どこですか","note":"Pregunta por una ubicación."},{"japanese":"その とけいは いくらですか。","translation":"¿Cuánto cuesta ese reloj?","focus":"いくらですか","note":"Pregunta por el precio, no por el lugar."}]},{"id":"l03-polite-verbs","lesson":3,"concept":"g1.l03.polite-verbs","goal":"Hablar de hábitos y planes, afirmándolos o negándolos cortésmente.","pattern":"Raíz verbal + ます／ません","explanation":"La forma en ます puede describir una costumbre o una actividad futura según una expresión temporal. Su negación cortés no pasada termina en ません. La raíz permanece igual en estas dos formas.","pitfall":"No necesitas conjugar un futuro distinto de ます; el contexto temporal lo aclara.","examples":[{"japanese":"まいばん ほんを よみます。","translation":"Leo libros todas las noches.","focus":"よみます","note":"まいばん indica hábito."},{"japanese":"あした はたらきません。","translation":"Mañana no trabajaré.","focus":"はたらきません","note":"La negación no pasada y あした expresan futuro."}]},{"id":"l03-object-place","lesson":3,"concept":"g1.l03.object-place","goal":"Indicar qué haces y en qué lugar realizas una acción.","pattern":"Objeto を + verbo · Lugar で + verbo","explanation":"を marca aquello sobre lo que recae una acción, como una bebida con el verbo beber. で marca el escenario de una actividad. Puedes expresar ambas funciones en la misma frase.","pitfall":"No uses で para marcar el objeto directo; tampoco convierte por sí solo un lugar en destino.","examples":[{"japanese":"うちで てがみを かきます。","translation":"Escribo una carta en casa.","focus":"うちで","note":"で indica dónde tiene lugar la escritura."},{"japanese":"こうえんで おちゃを のみます。","translation":"Bebo té en el parque.","focus":"おちゃを","note":"を señala qué se bebe."}]},{"id":"l03-time-destination","lesson":3,"concept":"g1.l03.time-destination","goal":"Expresar una hora concreta y el destino al que vas.","pattern":"Hora に · Destino に／へ + verbo de movimiento","explanation":"に suele unir una hora concreta a la acción. Con ir o venir, に marca el destino; へ señala la dirección y se lee e como partícula. Expresiones como あした o まいにち normalmente no requieren に.","pitfall":"No pongas に automáticamente después de todas las palabras de tiempo.","examples":[{"japanese":"くじに しごとを はじめます。","translation":"Empiezo a trabajar a las nueve.","focus":"くじに","note":"に introduce un punto temporal concreto."},{"japanese":"あした えきへ いきます。","translation":"Mañana iré a la estación.","focus":"えきへ","note":"へ señala el destino de la acción de ir."}]},{"id":"l04-existence","lesson":4,"concept":"g1.l04.existence","goal":"Describir qué hay en un lugar y dónde está una persona o un objeto.","pattern":"Lugar に + elemento が + あります／います","explanation":"Para objetos inanimados se utiliza あります; para personas y animales, います. に indica la ubicación de la existencia y が introduce lo que hay. Con un tema conocido puede emplearse は.","pitfall":"Una persona que está en una habitación requiere います, no あります. El lugar de existencia se marca con に, no con el で de acción.","examples":[{"japanese":"へやに つくえが あります。","translation":"Hay un escritorio en la habitación.","focus":"つくえが あります","note":"El escritorio es inanimado."},{"japanese":"こうえんに こどもが います。","translation":"Hay un niño en el parque.","focus":"こどもが います","note":"Para una persona se usa います."}]},{"id":"l04-past-polite","lesson":4,"concept":"g1.l04.past-polite","goal":"Relatar acciones pasadas y explicar qué eras o cómo era un día.","pattern":"Verbo: ました／ませんでした · Nombre: でした","explanation":"Con un verbo cortés, cambia ます por ました para afirmar en pasado y por ませんでした para negar una acción pasada. Para un nombre seguido de です, el pasado afirmativo es でした.","pitfall":"No combines ました con でした: son terminaciones de construcciones distintas.","examples":[{"japanese":"きのう てがみを かきました。","translation":"Ayer escribí una carta.","focus":"かきました","note":"El verbo termina en ました."},{"japanese":"せんしゅうは やすみでした。","translation":"La semana pasada estuve de vacaciones.","focus":"やすみでした","note":"El nombre やすみ va con でした."}]},{"id":"l04-relative-place","lesson":4,"concept":"g1.l04.relative-place","goal":"Describir la posición de un objeto respecto a otro.","pattern":"Referencia の + うえ／した／まえ／うしろ／となり","explanation":"El punto de referencia precede a の y a la expresión de posición. Después puedes usar です para identificar la ubicación o に con un verbo de existencia.","pitfall":"No confundas el objeto localizado con la referencia: en いすの となり, la silla es la referencia.","examples":[{"japanese":"かばんは いすの となりです。","translation":"El bolso está al lado de la silla.","focus":"いすの となり","note":"Primero se nombra el punto de referencia."},{"japanese":"はこの なかに かぎが あります。","translation":"Hay una llave dentro de la caja.","focus":"はこの なかに","note":"に marca el lugar completo de la existencia."}]},{"id":"l05-i-adjectives","lesson":5,"concept":"g1.l05.i-adjectives","goal":"Cambiar los adjetivos en い a negativo y pasado.","pattern":"Final い → くない (negativo) ／ かった (pasado)","explanation":"En la mayoría de adjetivos en い, se elimina la い final antes de くない o かった. Para el pasado negativo se usa くなかった. いい es irregular y utiliza la base よ cuando se flexiona. En el estilo cortés se añade です.","pitfall":"No formes el pasado con simplemente でした después de un adjetivo en い. El adjetivo mismo se flexiona.","examples":[{"japanese":"この へやは せまくないです。","translation":"Esta habitación no es estrecha.","focus":"せまくないです","note":"せまい pierde la い y recibe くない."},{"japanese":"きのうは すずしかったです。","translation":"Ayer hizo fresco.","focus":"すずしかったです","note":"すずしい pasa a すずしかった."}]},{"id":"l05-na-adjectives","lesson":5,"concept":"g1.l05.na-adjectives","goal":"Describir un nombre con un adjetivo de tipo な y usarlo al final de una frase.","pattern":"Adjetivo な + nombre · Adjetivo です／でした","explanation":"Delante de un nombre, un adjetivo de tipo な lleva な. Al final de una oración cortés va directamente antes de です; el pasado se expresa con でした. Algunos terminan en い, como きれい, pero pertenecen a este grupo.","pitfall":"No pongas な justo antes de です. Tampoco clasifiques un adjetivo solamente por su última letra.","examples":[{"japanese":"しずかな みちです。","translation":"Es una calle tranquila.","focus":"しずかな みち","note":"な enlaza el adjetivo con el nombre."},{"japanese":"その へやは きれいでした。","translation":"Esa habitación estaba limpia.","focus":"きれいでした","note":"Aunque acaba en い, きれい se usa como adjetivo de tipo な."}]},{"id":"l05-likes","lesson":5,"concept":"g1.l05.likes","goal":"Expresar gustos, aversiones y aquello que gusta.","pattern":"Tema は + cosa が + すきです／きらいです","explanation":"すき y きらい se comportan como adjetivos de tipo な. En la construcción básica, が marca aquello que gusta o disgusta. El tema puede omitirse cuando está claro.","pitfall":"No traduzcas literalmente el verbo español «gustar»: practica el patrón cosa が すきです.","examples":[{"japanese":"わたしは さかなが すきです。","translation":"Me gusta el pescado.","focus":"さかなが すきです","note":"が señala qué me gusta."},{"japanese":"あきさんは なっとうが きらいです。","translation":"A Aki no le gusta el natto (soja fermentada).","focus":"なっとうが きらいです","note":"きらい expresa desagrado."}]},{"id":"l06-te-form","lesson":6,"concept":"g1.l06.te-form","goal":"Reconocer cómo se transforma un verbo a la forma て.","pattern":"Grupo del verbo → terminación て／で","explanation":"Los cambios godan dependen del final: う・つ・る → って; む・ぶ・ぬ → んで; く → いて; ぐ → いで; す → して. En ichidan se cambia る a て. する pasa a して, くる a きて; いく es excepcional: いって.","pitfall":"No todos los verbos que terminan en る son ichidan. Comprueba el grupo antes de conjugar.","examples":[{"japanese":"まつ → まって","translation":"Esperar → forma te.","focus":"まって","note":"El final つ del godan pasa a って."},{"japanese":"おきる → おきて","translation":"Levantarse → forma te.","focus":"おきて","note":"Este verbo ichidan pierde る y añade て."}]},{"id":"l06-permission","lesson":6,"concept":"g1.l06.permission","goal":"Pedir una acción, pedir permiso y reconocer una prohibición.","pattern":"てください · てもいいですか · てはいけません","explanation":"La forma て seguida de ください permite pedir algo. Con もいいですか, preguntas si puedes hacer una acción. Con はいけません, expresas una prohibición. Si la forma del verbo termina en で, se conserva.","pitfall":"No confundas てください, una petición a otra persona, con てもいいですか, una solicitud de permiso.","examples":[{"japanese":"ここに なまえを かいてください。","translation":"Escriba aquí su nombre, por favor.","focus":"かいてください","note":"Pide a alguien que haga la acción."},{"japanese":"ここで しゃしんを とってもいいですか。","translation":"¿Puedo sacar fotos aquí?","focus":"とってもいいですか","note":"Solicita permiso para hacer una foto."}]},{"id":"l06-sequence-reason","lesson":6,"concept":"g1.l06.sequence-reason","goal":"Enlazar dos acciones y explicar el motivo de una decisión.","pattern":"Acción en forma て + acción · Motivo から + consecuencia","explanation":"La forma て conecta acciones; el último verbo suele marcar el tiempo y estilo de la oración. から después de una proposición puede introducir la razón de lo que sigue. El contexto permite distinguir motivo y secuencia.","pitfall":"No uses から como si fuera siempre «desde»: después de una oración puede expresar «porque».","examples":[{"japanese":"あさごはんを たべて、くじに でかけます。","translation":"Desayuno y salgo a las nueve.","focus":"たべて","note":"La primera acción se enlaza con la segunda."},{"japanese":"きょうは ひまですから、さんぽします。","translation":"Como hoy tengo tiempo libre, daré un paseo.","focus":"ひまですから","note":"La razón aparece antes de la consecuencia."}]},{"id":"l07-progressive","lesson":7,"concept":"g1.l07.progressive","goal":"Distinguir una acción que está ocurriendo de un estado que se mantiene.","pattern":"Forma て／で + います","explanation":"Con acciones dinámicas, ています suele presentar una actividad en curso. Algunos verbos describen un estado resultante; por ejemplo, すむ en esta forma expresa residir. El significado depende del verbo y la situación.","pitfall":"No traduzcas automáticamente toda forma ています por «estar haciendo». También describe estados y hábitos.","examples":[{"japanese":"いま みずを のんでいます。","translation":"Ahora estoy bebiendo agua.","focus":"のんでいます","note":"Aquí la acción está en curso."},{"japanese":"あきさんは おおさかに すんでいます。","translation":"Aki vive en Osaka.","focus":"すんでいます","note":"Expresa residencia, un estado mantenido."}]},{"id":"l07-adjective-link","lesson":7,"concept":"g1.l07.adjective-link","goal":"Combinar dos cualidades de una persona, lugar u objeto.","pattern":"Adjetivo en い → くて · Adjetivo de tipo な → で","explanation":"Para conectar dos adjetivos en una oración, flexiona el primero. Los de tipo い pierden la い y añaden くて; los de tipo な añaden で. El último predicado completa la oración.","pitfall":"No añadas て a un adjetivo en い sin cambiar la terminación. Tampoco añadas な antes de で.","examples":[{"japanese":"この みちは ひろくて あかるいです。","translation":"Esta calle es ancha y luminosa.","focus":"ひろくて","note":"ひろい se convierte en ひろくて."},{"japanese":"その まちは しずかで べんりです。","translation":"Esa ciudad es tranquila y práctica.","focus":"しずかで","note":"Para enlazar しずか se usa で."}]},{"id":"l07-purpose","lesson":7,"concept":"g1.l07.purpose","goal":"Expresar para qué vas a un lugar o vienes de otro.","pattern":"Raíz de ます + に + いく／くる","explanation":"Con un verbo de movimiento, la raíz que queda al quitar ます puede preceder a に para marcar el propósito. Un lugar de destino puede estar marcado por otra partícula en la misma frase.","pitfall":"No emplees la forma de diccionario directamente delante de に en este patrón de propósito.","examples":[{"japanese":"としょかんへ べんきょうしに いきます。","translation":"Voy a la biblioteca a estudiar.","focus":"べんきょうしに","note":"べんきょうします pierde ます."},{"japanese":"みずを かいに いきます。","translation":"Voy a comprar agua.","focus":"かいに","note":"かいます pasa a かい antes de に."}]},{"id":"l08-dictionary","lesson":8,"concept":"g1.l08.dictionary","goal":"Pasar de la forma cortés a la forma de diccionario.","pattern":"Raíz cortés → forma de diccionario según el grupo","explanation":"La forma de diccionario es la forma corta afirmativa no pasada. En verbos godan, la mora final pasa de la fila i a la fila u; en ichidan se recupera る. します pasa a する y きます (venir) a くる.","pitfall":"No conviertas sistemáticamente todos los verbos en ます añadiendo る. Identifica el grupo y aprende las excepciones.","examples":[{"japanese":"はしります → はしる","translation":"Correr: de forma cortés a diccionario.","focus":"はしる","note":"Es godan aunque termina en る."},{"japanese":"ねます → ねる","translation":"Dormir: de forma cortés a diccionario.","focus":"ねる","note":"Es ichidan; se recupera る."}]},{"id":"l08-short-negative","lesson":8,"concept":"g1.l08.short-negative","goal":"Formar la negación corta de los diferentes grupos verbales.","pattern":"Godan: fila a + ない · Ichidan: sin る + ない","explanation":"En godan la última mora cambia a la fila a; si acaba en う, el final es わない. En ichidan se quita る y se añade ない. Los irregulares する y くる pasan a しない y こない. ある se niega con ない.","pitfall":"No confundas negativo corto ない con negativo cortés ません. El primero se usa en varias construcciones posteriores.","examples":[{"japanese":"あう → あわない","translation":"Encontrarse → no encontrarse.","focus":"あわない","note":"Con final う se usa わない."},{"japanese":"あける → あけない","translation":"Abrir → no abrir.","focus":"あけない","note":"Este verbo ichidan pierde る."}]},{"id":"l08-quotations","lesson":8,"concept":"g1.l08.quotations","goal":"Expresar una opinión y pedir cortésmente que no se haga algo.","pattern":"Forma corta + とおもいます · Negativo corto + でください","explanation":"La forma corta antes de とおもいます expresa lo que se cree o piensa. En nombres y adjetivos de tipo な afirmativos no pasados se usa だ. Para pedir que no hagan algo, se parte del negativo en ない seguido de でください.","pitfall":"En este patrón de opinión no pongas una forma cortés en です o ます justo antes de とおもいます.","examples":[{"japanese":"あの みせは べんりだと おもいます。","translation":"Creo que aquella tienda es práctica.","focus":"べんりだと","note":"El adjetivo de tipo な requiere だ aquí."},{"japanese":"ここで およがないでください。","translation":"Por favor, no nade aquí.","focus":"およがないでください","note":"Pedir que no se haga algo no es lo mismo que prohibirlo formalmente."}]},{"id":"l09-short-past","lesson":9,"concept":"g1.l09.short-past","goal":"Formar el pasado afirmativo y negativo sin usar las terminaciones corteses.","pattern":"Forma て／で → た／だ · ない → なかった","explanation":"El pasado corto afirmativo comparte los cambios de la forma て, cambiando て por た y で por だ. En el negativo corto se sustituye la い final de ない por かった. El registro depende del contexto.","pitfall":"No mezcles la raíz de ます con た directamente en los verbos godan.","examples":[{"japanese":"あそぶ → あそんだ","translation":"Jugar → jugó.","focus":"あそんだ","note":"あそんで pasa a あそんだ."},{"japanese":"のまない → のまなかった","translation":"No beber → no bebió.","focus":"のまなかった","note":"El final ない cambia a なかった."}]},{"id":"l09-modification","lesson":9,"concept":"g1.l09.modification","goal":"Describir un sustantivo mediante una acción.","pattern":"Oración en forma corta + sustantivo","explanation":"La explicación va inmediatamente delante del sustantivo. No hay un pronombre relativo equivalente a «que». Cuando se expresa un sujeto dentro de la subordinada, が es habitual; aquí practicamos esa forma.","pitfall":"No insertes の entre la forma verbal corta y el sustantivo que modifica.","examples":[{"japanese":"あねが つくった りょうり","translation":"La comida que preparó mi hermana mayor.","focus":"つくった りょうり","note":"La acción pasada modifica el nombre りょうり."},{"japanese":"いぬと あそぶ こども","translation":"Un niño que juega con un perro.","focus":"あそぶ こども","note":"La forma de diccionario modifica こども."}]},{"id":"l09-not-yet","lesson":9,"concept":"g1.l09.not-yet","goal":"Distinguir algo ya terminado de algo todavía pendiente.","pattern":"まだ + forma て／で + いません","explanation":"Todavía no haber realizado algo se puede expresar con まだ y ていません. もう con pasado afirmativo señala que el hecho ya ocurrió. まだ no siempre es negativo: también acompaña situaciones que continúan.","pitfall":"No traduzcas まだ como «ya». Antes de responder, distingue acción pendiente de acción completada.","examples":[{"japanese":"まだ てがみを かいていません。","translation":"Todavía no he escrito la carta.","focus":"かいていません","note":"Forma negativa de ています con まだ."},{"japanese":"もう きっぷを かいました。","translation":"Ya he comprado el billete.","focus":"もう きっぷを かいました","note":"もう con pasado afirma que la compra ha ocurrido."}]},{"id":"l10-comparison","lesson":10,"concept":"g1.l10.comparison","goal":"Comparar dos elementos e identificar cuál posee más de una cualidad.","pattern":"A より B のほうが + predicado","explanation":"El elemento después de より no es el que destaca: es la referencia de comparación. B のほうが indica el elemento del que se dice que tiene más de la cualidad. El orden puede cambiar, pero estas funciones permanecen.","pitfall":"No traduzcas el primer elemento como el ganador automáticamente; localiza より y のほうが.","examples":[{"japanese":"きょうより あしたのほうが さむいです。","translation":"Mañana hace más frío que hoy.","focus":"あしたのほうが","note":"El día destacado es mañana."},{"japanese":"いぬより ねこのほうが すきです。","translation":"Me gustan más los gatos que los perros.","focus":"ねこのほうが","note":"Los gatos son la preferencia en esta comparación."}]},{"id":"l10-superlative-change","lesson":10,"concept":"g1.l10.superlative-change","goal":"Señalar lo que destaca dentro de un grupo y describir un cambio.","pattern":"Grupo のなかで いちばん · い → くなる ／ な o nombre + になる","explanation":"いちばん destaca el máximo dentro del grupo indicado. Para expresar un cambio con なる, los adjetivos en い pasan a く y los de tipo な y nombres llevan に. La forma cortés de なる es なります.","pitfall":"No uses になる directamente con un adjetivo en い; cambia primero la terminación.","examples":[{"japanese":"この みせが いちばん やすいです。","translation":"Esta tienda es la más barata.","focus":"いちばん やすい","note":"Se sobreentiende el grupo de tiendas que se comparan."},{"japanese":"へやが あかるく なりました。","translation":"La habitación se ha vuelto más luminosa.","focus":"あかるく なりました","note":"あかるい cambia a あかるく antes de なる."}]},{"id":"l10-intention","lesson":10,"concept":"g1.l10.intention","goal":"Comunicar una intención concreta sobre una actividad futura.","pattern":"Verbo en forma corta (no pasada) + つもりです","explanation":"つもりです expresa una intención del hablante o de alguien cuya intención se conoce por el contexto. La forma de diccionario indica lo que se pretende hacer; el negativo corto indica lo que se piensa evitar.","pitfall":"No pongas ます antes de つもり; aquí se usa forma corta. Una intención no garantiza que el hecho llegue a ocurrir.","examples":[{"japanese":"らいしゅう ともだちに あう つもりです。","translation":"Tengo pensado ver a un amigo la semana que viene.","focus":"あう つもりです","note":"あう es forma de diccionario."},{"japanese":"こんやは でかけない つもりです。","translation":"No tengo pensado salir esta noche.","focus":"でかけない つもりです","note":"El negativo corto expresa una intención de no hacer."}]},{"id":"l11-desire","lesson":11,"concept":"g1.l11.desire","goal":"Expresar el deseo de realizar una acción y negarlo.","pattern":"Raíz de ます + たい · たくない","explanation":"たい se añade a la raíz del verbo para expresar lo que se quiere hacer. Se flexiona como un adjetivo en い: la negación se forma con たくない. Para describir deseos de terceros suele hacer falta más contexto; aquí se practica el deseo propio.","pitfall":"No confundas たい, que se añade a verbos, con ほしい, que expresa querer una cosa.","examples":[{"japanese":"わたしは ほっかいどうへ いきたいです。","translation":"Quiero ir a Hokkaido.","focus":"いきたいです","note":"いきます pierde ます y añade たい."},{"japanese":"きょうは およぎたくないです。","translation":"Hoy no quiero nadar.","focus":"およぎたくないです","note":"たい pasa a たくない."}]},{"id":"l11-examples","lesson":11,"concept":"g1.l11.examples","goal":"Contar actividades como ejemplos sin afirmar que sean una lista exhaustiva.","pattern":"Forma た／だ + り · ...たり します","explanation":"Añade り a la forma pasada corta de cada verbo. Al final se utiliza する, que expresa el tiempo y la cortesía. Las acciones son representativas; no necesariamente están ordenadas ni son las únicas.","pitfall":"No confundas たり con una sucesión estricta de acciones en forma て. Con たり, el último します indica el tiempo.","examples":[{"japanese":"やすみの ひに りょうりしたり、ほんを よんだり します。","translation":"En los días libres hago cosas como cocinar y leer.","focus":"りょうりしたり","note":"Cada actividad se expresa con la forma たり."},{"japanese":"きのう あるいたり、しゃしんを とったり しました。","translation":"Ayer hice cosas como caminar y sacar fotos.","focus":"とったり しました","note":"しました al final indica que ocurrió en el pasado."}]},{"id":"l11-experience","lesson":11,"concept":"g1.l11.experience","goal":"Hablar de experiencias vividas alguna vez.","pattern":"Forma た／だ + ことが あります／ありません","explanation":"Esta construcción expresa haber hecho algo alguna vez, no una fecha específica. En negativo indica que nunca se ha tenido esa experiencia. El verbo que describe la experiencia sigue en forma た incluso si la respuesta es negativa.","pitfall":"No cambies la forma pasada a negativo para decir «nunca»: se niega あります, no el verbo anterior.","examples":[{"japanese":"うまに のった ことがあります。","translation":"He montado a caballo alguna vez.","focus":"のった ことがあります","note":"Expresa una experiencia previa sin fecha concreta."},{"japanese":"ふねに のった ことがありません。","translation":"Nunca he viajado en barco.","focus":"のった ことがありません","note":"La negación recae sobre la existencia de esa experiencia."}]},{"id":"l12-explanation","lesson":12,"concept":"g1.l12.explanation","goal":"Pedir o dar una explicación contextual de una situación.","pattern":"Forma corta + んです · Nombre o tipo な + なんです","explanation":"んです presenta una explicación, motivo o contexto. Con un verbo o adjetivo en い se añade a la forma corta; con un nombre o adjetivo de tipo な afirmativo no pasado se usa なんです. Las preguntas con んですか suelen pedir el contexto.","pitfall":"No añadas だ antes de んです con nombres: el patrón es nombre + なんです. No es simplemente otra forma de decir です.","examples":[{"japanese":"きょうは あたまが いたいんです。","translation":"Es que hoy me duele la cabeza.","focus":"いたいんです","note":"El adjetivo en い va directamente antes de んです."},{"japanese":"あしたは やすみなんです。","translation":"Es que mañana tengo el día libre.","focus":"やすみなんです","note":"El nombre requiere な antes de んです."}]},{"id":"l12-advice","lesson":12,"concept":"g1.l12.advice","goal":"Recomendar una acción, recomendar no hacerla y expresar exceso.","pattern":"Forma た + ほうがいい · Forma ない + ほうがいい · Raíz + すぎる","explanation":"La forma pasada corta seguida de ほうがいい suele expresar un consejo afirmativo. La forma negativa corta expresa un consejo para evitar una acción. Para un exceso verbal, quita ます y añade すぎる.","pitfall":"No interpretes la forma た en たほうがいい como una acción ya terminada; aquí es parte de un consejo.","examples":[{"japanese":"きょうは はやく かえったほうがいいです。","translation":"Hoy te conviene volver pronto.","focus":"かえったほうがいいです","note":"Consejo afirmativo."},{"japanese":"おかしを たべすぎました。","translation":"Comí demasiados dulces.","focus":"たべすぎました","note":"たべます pierde ます y recibe すぎました."}]},{"id":"l12-obligation","lesson":12,"concept":"g1.l12.obligation","goal":"Expresar lo que es obligatorio y lo que no resulta necesario.","pattern":"ない → なければ いけません · ない → なくても いいです","explanation":"La forma en なければいけません significa tener que hacer algo. La forma en なくてもいいです indica que es aceptable no hacerlo, es decir, que no es necesario. Ambas parten del negativo corto.","pitfall":"No confundas «no hace falta» con «está prohibido». La segunda expresión no indica una prohibición.","examples":[{"japanese":"あした はやく おきなければ いけません。","translation":"Mañana tengo que levantarme temprano.","focus":"おきなければ いけません","note":"La obligación se expresa con la forma condicional negativa."},{"japanese":"きょうは こなくても いいです。","translation":"Hoy no hace falta que vengas.","focus":"こなくても いいです","note":"こない cambia a こなくても; se puede no venir."}]}]},{"schema":1,"id":"p160","title":"Content Factory · Respuestas alternativas y feedback","revisions":[{"id":"small-quantity","lesson":4,"replaces":"@kf:cf.p140.grammar.quantity-existence.p2","reason":"Aceptar dos expresiones naturales de cantidad pequeña.","prompt":"Completa solo «un poco» en hiragana: みずが __ あります。","hint":"Cantidad pequeña; hay más de una expresión válida.","explanation":"すこし y ちょっと pueden indicar una cantidad pequeña. ちょっと suele resultar más coloquial.","answers":["すこし","ちょっと"]},{"id":"polite-na-negative","lesson":5,"replaces":"@kf:cf.p100.grammar.na-negative.p","reason":"Aceptar variantes corteses de la negación de adjetivos de tipo な.","prompt":"Completa la negación cortés de べんり: ここはべんり __。 Escribe solo la terminación.","hint":"La cópula negativa va directamente detrás del adjetivo, sin な.","explanation":"じゃないです y じゃありません son alternativas corteses; ではないです y ではありません son variantes con では, sin la contracción.","answers":["じゃないです","じゃありません","ではないです","ではありません"]},{"id":"nothing-to-eat","lesson":8,"replaces":"@kf:cf.p140.grammar.indefinite-nani.r1","reason":"Evitar una traducción española indirecta y ambigua.","prompt":"¿Qué significa なにも たべません?","hint":"なにも junto con un verbo negativo expresa nada.","explanation":"なにも たべません significa que no se come nada. なにか, en cambio, expresa algo.","correct":"No como nada","distractors":["Como algo","Solo como pescado"]},{"id":"convenient-one","lesson":10,"replaces":"@kf:cf.p140.grammar.substitute-no.p2","reason":"Elegir una traducción más natural de べんり.","prompt":"Escribe «el que resulta práctico» con べんり y el sustituto の, en hiragana.","hint":"El adjetivo de tipo な necesita な delante de の.","explanation":"べんりなの sustituye a un sustantivo sobreentendido: el que resulta práctico. No se omite な.","answers":["べんりなの"]},{"id":"japan-readings","lesson":1,"replaces":"@kf:cf.p130.kanji.u672c.reading","reason":"Reconocer que el nombre de Japón tiene dos lecturas habituales.","prompt":"Kanji 本 · Selecciona una lectura válida de 日本 («Japón»).","hint":"Lee el nombre completo del país.","explanation":"日本 admite にほん y にっぽん. Entre las opciones de este ejercicio, solo にほん es válida.","correct":"にほん","distractors":["ひほん","にぼん"]},{"id":"ten-minute-readings","lesson":2,"replaces":"@kf:cf.p130.kanji.u5206.reading","reason":"Explicar dos lecturas admitidas del contador de minutos.","prompt":"Kanji 分 · Elige una lectura válida de 十分間 («durante diez minutos»).","hint":"La lectura de 分 cambia con el número; recuerda la consonante doble.","explanation":"じゅっぷんかん y じっぷんかん son válidas. De las opciones mostradas, じゅっぷんかん es la correcta.","correct":"じゅっぷんかん","distractors":["じゅうねんかん","じゅっふんかん"]}]},{"schema":1,"id":"p170","title":"Content Factory · Variantes contextuales","variants":[{"id":"age-profile","lesson":1,"of":"@kf:cf.p140.grammar.age-question.r1","prompt":"En una ficha infantil pone ろくさい. ¿Qué edad indica?","correct":"Seis años","distractors":["Seis meses","Siete años"],"hint":"さい indica edad.","explanation":"ろく es seis; ろくさい significa seis años."},{"id":"age-one","lesson":1,"of":"@kf:cf.p140.grammar.age-question.p1","prompt":"Escribe en hiragana solo la edad «un año».","answers":["いっさい"],"hint":"Se produce una pausa antes de さ.","explanation":"いち + さい cambia a いっさい."},{"id":"whose-book","lesson":2,"of":"@kf:cf.p140.grammar.whose.r1","prompt":"Encuentras un libro. ¿Cuál pregunta quién es su dueño?","correct":"これは だれの ほんですか","distractors":["これは なんの ほんですか","これは どこの ほんですか"],"hint":"Busca quién + の.","explanation":"だれの pregunta por el poseedor del objeto."},{"id":"whose-bike","lesson":2,"of":"@kf:cf.p140.grammar.whose.p1","prompt":"Completa solo «de Yuki»: これは ___ じてんしゃです。 Usa ゆきさん.","answers":["ゆきさんの"],"hint":"Nombre de la persona + の.","explanation":"ゆきさんの じてんしゃ es la bicicleta de Yuki."},{"id":"invite-park","lesson":3,"of":"@kf:cf.p140.grammar.invitation.r1","prompt":"Un compañero pregunta いっしょに さんぽしませんか. ¿Qué propone?","correct":"Dar un paseo juntos","distractors":["No salir a pasear nunca","Preguntar la hora del paseo"],"hint":"La pregunta en ませんか puede invitar.","explanation":"さんぽしませんか expresa una invitación a pasear."},{"id":"invite-reading","lesson":3,"of":"@kf:cf.p140.grammar.invitation.p1","prompt":"Invita cortésmente a leer usando よみます y la terminación de invitación ませんか. Escribe solo el verbo con terminación.","answers":["よみませんか"],"hint":"Conserva よみ y cambia ます.","explanation":"よみませんか es la invitación cortés correspondiente a よみます."},{"id":"quantity-books","lesson":4,"of":"@kf:cf.p140.grammar.quantity-existence.r1","prompt":"En la biblioteca: ほんが たくさん あります. ¿Qué indica?","correct":"Hay muchos libros","distractors":["No hay libros","Hay exactamente dos libros"],"hint":"たくさん expresa gran cantidad.","explanation":"La frase indica abundancia, sin precisar el número de libros."},{"id":"quantity-tea","lesson":4,"of":"@kf:cf.p160.revision.small-quantity","prompt":"Completa solo «un poco»: おちゃが ___ あります。","answers":["すこし","ちょっと"],"hint":"Se admiten dos expresiones de cantidad pequeña.","explanation":"すこし y ちょっと indican aquí una cantidad pequeña de té."},{"id":"past-price","lesson":5,"of":"@kf:cf.p140.grammar.i-past-negative.r1","prompt":"Después de comprar, dices que algo no fue caro. ¿Cuál es la forma cortés?","correct":"たかくなかったです","distractors":["たかくないです","たかかったです"],"hint":"Combina negación y pasado.","explanation":"たかくなかったです niega たかい en pasado."},{"id":"past-difficulty","lesson":5,"of":"@kf:cf.p140.grammar.i-past-negative.p1","prompt":"Escribe la forma cortés pasada negativa de むずかしい usando くなかったです.","answers":["むずかしくなかったです"],"hint":"Sustituye la い final por くなかったです.","explanation":"むずかしくなかったです significa que no fue difícil."},{"id":"offer-carry","lesson":6,"of":"@kf:cf.p140.grammar.offer-help.r1","prompt":"Al ver una bolsa pesada dices かばんを もちましょうか. ¿Qué ofreces?","correct":"Llevar la bolsa","distractors":["Que la otra persona compre una bolsa","No llevar la bolsa"],"hint":"ましょうか puede ofrecer una acción del hablante.","explanation":"もちましょうか ofrece llevar algo."},{"id":"offer-door","lesson":6,"of":"@kf:cf.p140.grammar.offer-help.p1","prompt":"Ofrece abrir la puerta usando あけます y ましょうか. Escribe solo la forma verbal.","answers":["あけましょうか"],"hint":"Cambia ます por ましょうか.","explanation":"あけましょうか es una oferta cortés para abrir."},{"id":"people-table","lesson":7,"of":"@kf:cf.p140.grammar.people-counter.r1","prompt":"En un restaurante oyes ごにんです. ¿Para cuántas personas?","correct":"Cinco","distractors":["Cuatro","Seis"],"hint":"ご indica cinco.","explanation":"ごにん cuenta cinco personas."},{"id":"people-four","lesson":7,"of":"@kf:cf.p140.grammar.people-counter.p1","prompt":"Escribe solo «cuatro personas» en hiragana en una reserva.","answers":["よにん"],"hint":"Para cuatro personas se usa よ.","explanation":"よにん es la lectura habitual de cuatro personas."},{"id":"nothing-bought","lesson":8,"of":"@kf:cf.p140.grammar.indefinite-nani.r2","prompt":"Volviste sin compras: ¿qué frase dice que no compraste nada?","correct":"なにも かいませんでした","distractors":["なにか かいました","なにか かいます"],"hint":"なにも necesita una negación en esta construcción.","explanation":"なにも かいませんでした indica que no se compró nada."},{"id":"something-drink","lesson":8,"of":"@kf:cf.p140.grammar.indefinite-nani.p1","prompt":"Completa solo «algo»: ___ のみたいです。 (Quiero beber algo.)","answers":["なにか"],"hint":"Interrogativo + か.","explanation":"なにか expresa algo no especificado."},{"id":"letter-written","lesson":9,"of":"@kf:cf.p140.grammar.clause-noun.r1","prompt":"Identifica el significado de きのう かいた てがみ.","correct":"La carta que escribí ayer","distractors":["La carta que leeré mañana","La carta que no escribí"],"hint":"かいた es el pasado corto de かく.","explanation":"Una forma corta puede modificar al sustantivo que aparece después."},{"id":"read-book","lesson":9,"of":"@kf:cf.p140.grammar.clause-noun.p1","prompt":"Completa solo la forma corta pasada de よみます: ___ ほん (el libro que leí).","answers":["よんだ"],"hint":"Forma corta pasada de よむ.","explanation":"よんだ ほん es el libro que se leyó."},{"id":"weekend-somewhere","lesson":10,"of":"@kf:cf.p140.grammar.somewhere-nowhere.r1","prompt":"Para el sábado, alguien dice どこかへ いきたいです. ¿Qué desea?","correct":"Ir a algún lugar","distractors":["No ir a ningún lugar","Saber exactamente dónde vive alguien"],"hint":"どこか indica un lugar no especificado.","explanation":"どこかへ いきたいです expresa el deseo de ir a algún sitio."},{"id":"nowhere-weekend","lesson":10,"of":"@kf:cf.p140.grammar.somewhere-nowhere.p1","prompt":"Completa «a ningún sitio» con に y も: にちようびは ___ いきません。","answers":["どこにも"],"hint":"Interrogativo + に + も.","explanation":"どこにも con el verbo negativo indica que no se va a ningún sitio."},{"id":"open-list-shop","lesson":11,"of":"@kf:cf.p140.grammar.nonexhaustive-list.r1","prompt":"¿Qué indica みかんや ぶどうを かいます?","correct":"Compraré mandarinas, uvas y quizá otras cosas","distractors":["Solo compraré mandarinas y nada más","No compraré frutas"],"hint":"や ofrece ejemplos, no una lista cerrada.","explanation":"みかんや ぶどう enumera ejemplos de lo que se comprará."},{"id":"open-list-food","lesson":11,"of":"@kf:cf.p140.grammar.nonexhaustive-list.p1","prompt":"Completa solo la partícula de lista abierta: さかな ___ にくなどを かいました。","answers":["や"],"hint":"La lista ya termina con など.","explanation":"さかなや にくなど presenta pescado, carne y otros ejemplos."},{"id":"must-study","lesson":12,"of":"@kf:cf.p140.grammar.obligation-conditional.r1","prompt":"Un alumno dice べんきょうしなければ いけません. ¿Qué expresa?","correct":"Tiene que estudiar","distractors":["Está prohibido estudiar","No hace falta estudiar"],"hint":"なければいけません expresa obligación.","explanation":"La oración expresa la necesidad de estudiar."},{"id":"must-write","lesson":12,"of":"@kf:cf.p140.grammar.obligation-conditional.p1","prompt":"Escribe solo la forma de obligación cortés de かきます usando なければいけません.","answers":["かかなければいけません"],"hint":"Negativo corto de かく: かかない.","explanation":"Cambia ない por なければ y añade いけません."}]},{"schema":1,"id":"p180","title":"Content Factory · Precisión de consignas","revisions":[{"id":"negative-frequency","lesson":3,"replaces":"@kf:cf.p100.grammar.negative-frequency.p","reason":"Distinguir no leer libros de no leer nada y delimitar el adverbio estudiado.","prompt":"Completa «No leo libros en absoluto» con el adverbio estudiado que empieza por ぜ: ___ ほんを よみません。","hint":"Expresa una frecuencia nula con verbo negativo.","explanation":"ぜんぜん ほんを よみません indica que no se leen libros en absoluto. なにも よみません expresaría que no se lee nada.","answers":["ぜんぜん"]},{"id":"closed-noun-list","lesson":4,"replaces":"@kf:cf.p140.grammar.noun-list.p1","reason":"Distinguir explícitamente la enumeración cerrada con と de la lista abierta con や.","prompt":"Completa con la partícula de enumeración cerrada «manzanas y mandarinas»: りんご ___ みかん。","hint":"Une expresamente los dos nombres, sin indicar otros ejemplos.","explanation":"と une sustantivos en una lista explícita; や presenta ejemplos de una lista abierta.","answers":["と"]},{"id":"described-subject","lesson":7,"replaces":"@kf:cf.p140.grammar.body-description.p2","reason":"Distinguir el sujeto descrito de una segunda marca de tema contrastiva.","prompt":"Completa solo el marcador de sujeto de la característica, sin contraste: ははは かみ ___ みじかいです。","hint":"El tema es mi madre; lo que es corto es su pelo.","explanation":"は introduce el tema y が marca la característica descrita: el pelo de mi madre es corto. No se pide una lectura de contraste.","answers":["が"]}]},{"schema":1,"id":"p250","title":"Content Factory · Precisión lingüística y evaluación justa","revisions":[{"id":"location-register","lesson":2,"replaces":"@kf:cf.p100.grammar.this-place.p","reason":"Aceptar la forma cortés de preguntar por un lugar.","prompt":"¿Dónde está la recepción? Completa con el interrogativo de lugar, en su forma básica o cortés: うけつけは ___ ですか。","hint":"Hay una forma básica y otra más cortés.","explanation":"どこ pregunta por la ubicación; どちら también puede usarse cortésmente para preguntar dónde está algo. En este contexto se aceptan ambas.","answers":["どこ","どちら"]},{"id":"which-bag","lesson":2,"replaces":"@kf:cf.p100.grammar.which-noun.p","reason":"Distinguir selección de un objeto concreto y pregunta sobre su tipo.","prompt":"Hay tres bolsos delante de ti. Completa «¿Cuál de esos bolsos?» con el interrogativo que elige uno de los conocidos: ___ かばんですか。","hint":"Va delante del nombre y selecciona uno del grupo.","explanation":"どの acompaña al sustantivo cuando se selecciona uno de un conjunto; どれ lo sustituye. どんな pregunta por el tipo o las características.","answers":["どの"]},{"id":"which-book","lesson":2,"replaces":"@kf:cf.p100.grammar.which-noun.r","reason":"Contextualizar la selección de un sustantivo entre alternativas.","prompt":"Hay varios libros sobre la mesa. ¿Qué expresión pregunta «¿cuál de estos libros?» seleccionando uno?","hint":"El interrogativo debe acompañar al nombre.","explanation":"どのほん selecciona un libro entre alternativas; どれ se usa sin el sustantivo. どんなほん preguntaría qué tipo de libro.","correct":"どのほん","distractors":["どれほん","どんなほん"]},{"id":"exist-new-information","lesson":4,"replaces":"@kf:cf.p100.grammar.there-are.p","reason":"La partícula depende del contexto informativo; precisar el patrón neutro.","prompt":"Entras en el jardín y anuncias por primera vez que hay un perro, sin contrastarlo con otro animal. Completa: にわに いぬ ___ います。","hint":"Marca de forma neutra lo que existe.","explanation":"が introduce aquí el animal que existe; は podría marcar tema o contraste y も añadir otro animal, pero no se pide ninguno de esos significados.","answers":["が"]},{"id":"exist-negative-register","lesson":4,"replaces":"@kf:cf.p100.grammar.negative-existence.p","reason":"Delimitar la familia cortés de conjugación pedida.","prompt":"Completa «No hay ningún gato en casa» con la forma negativa de いる de la familia cortés en ます: いえにねこが ___。","hint":"Usa el negativo cortés de いる, no el de ある.","explanation":"いません es el negativo cortés de います; ありません corresponde a ある. いない es la forma corta, válida en otro registro, pero no es la pedida.","answers":["いません"]},{"id":"skill-neutral","lesson":5,"replaces":"@kf:cf.p100.grammar.skill-ga.p","reason":"Distinguir marcador neutro de actividad y tema contrastivo.","prompt":"Te preguntan qué habilidad no se te da bien. Completa «No se me da bien cocinar», sin tema contrastivo ni adición: りょうり ___ へたです。","hint":"Marca la actividad evaluada.","explanation":"が marca la actividad con へた o じょうず en esta construcción. は puede introducir un tema contrastivo y も añadir una habilidad; no son el objetivo de esta frase.","answers":["が"]},{"id":"permission-variants","lesson":6,"replaces":"@kf:cf.p100.grammar.te-may.p","reason":"Reconocer las variantes naturales de la pregunta de permiso.","prompt":"Pide permiso para tomar prestado el libro con una pregunta terminada en いいですか. Completa: ほんをかりて ___。","hint":"Pregunta si es aceptable realizar la acción; la partícula も puede aparecer.","explanation":"もいいですか es la construcción de permiso estudiada. En conversación también se usa いいですか directamente tras la forma て; ambas se aceptan aquí.","answers":["もいいですか","いいですか"]},{"id":"not-yet-reading","lesson":9,"replaces":"@kf:cf.p100.grammar.already.p","reason":"Precisar que el libro aún no se ha leído y evaluar el aspecto estudiado.","prompt":"Completa «Todavía no he leído el libro» usando la forma て de よむ con la negación cortés de います: まだほんを ___。","hint":"Expresa una acción aún no realizada, no un hábito.","explanation":"まだほんを よんでいません indica que la lectura todavía no se ha realizado. よみません puede expresar hábito o intención negativa, no la construcción pedida.","answers":["よんでいません"]},{"id":"weather-change","lesson":10,"replaces":"@kf:cf.p100.grammar.become-i.r","reason":"Distinguir frío ambiental de algo frío al tacto y traducir un cambio.","prompt":"Al caer la tarde alguien comenta el tiempo: さむくなりました。 ¿Qué expresa?","hint":"El adjetivo cambia a la forma en く seguida de なる.","explanation":"さむい describe el frío ambiental; つめたい, el frío al tacto. さむくなりました expresa que empezó a hacer frío.","correct":"Empezó a hacer frío","distractors":["Empezó a hacer calor","Dejó de hacer frío"]},{"id":"price-excess","lesson":12,"replaces":"@kf:cf.p100.grammar.excess-adjective.r","reason":"高い puede indicar precio o altura; fijar el contexto de precio.","prompt":"Al ver el precio de un bolso, alguien dice たかすぎます。 ¿Qué significa en esta situación?","hint":"El contexto es el precio de compra, no la altura.","explanation":"たかい puede significar caro o alto. Aquí indica precio; al quitar la い y añadir すぎる se expresa un exceso.","correct":"Es demasiado caro","distractors":["Es barato","No es caro"]}]},{"schema":1,"id":"p260","title":"Content Factory · Contexto léxico y precisión gramatical","revisions":[{"id":"return-context","lesson":3,"replaces":"@kf:cf.p100.word.return.meaning","reason":"La lectura aislada かえる también corresponde a otros significados y clases verbales.","prompt":"Termina la jornada y dice うちに かえる。 ¿Qué acción expresa el verbo en esa situación?","hint":"La casa es el destino de la acción.","explanation":"かえる con destino a casa significa regresar. Existe otro verbo que se lee かえる y significa cambiar algo; no tiene la misma conjugación. Regresar da かえります y cambiar da かえます.","correct":"Volver a casa","distractors":["Cambiar algo","Salir de casa","Ir de compras"]},{"id":"listen-ask-context","lesson":3,"replaces":"@kf:cf.p100.word.listen.meaning","reason":"Evaluar escuchar y preguntar con sus contextos, no solo una lectura aislada.","prompt":"Compara おんがくを きく y せんせいに きく para pedir información. ¿Cuál es la interpretación de las dos acciones, en ese orden?","hint":"Fíjate en lo que se escucha y a quién se dirige una pregunta.","explanation":"きく puede ser escuchar algo o preguntar a alguien. Con música y を es escuchar; con una persona como destinataria de una pregunta, に indica a quién se pregunta.","correct":"Escuchar música y preguntar al profesor","distractors":["Preguntar por la música y enseñar al profesor","Escuchar música y prestar algo al profesor","Cantar y mirar al profesor"]},{"id":"photo-context","lesson":6,"replaces":"@kf:cf.p100.word.take-photo.meaning","reason":"El verbo とる tiene varios homófonos; el objeto fija el sentido.","prompt":"En un mirador, alguien usa su cámara y dice やまの しゃしんを とる。 ¿Qué significa aquí?","hint":"Observa que el objeto es una fotografía.","explanation":"しゃしんをとる significa fotografiar. とる aislado también puede corresponder a tomar o recoger algo; el objeto y la situación ayudan a elegir el significado.","correct":"Sacar una foto de la montaña","distractors":["Recoger un objeto de la montaña","Mirar una foto de la montaña","Dibujar la montaña"]},{"id":"wear-context","lesson":7,"replaces":"@kf:cf.p100.word.wear-upper.meaning","reason":"Evitar presentar los homófonos vestir y cortar como un único sentido.","prompt":"Vas a salir y te preparas para el frío. Alguien dice うわぎを きる。 ¿Qué acción realiza?","hint":"うわぎ es una prenda exterior que se lleva sobre el cuerpo.","explanation":"きる con una prenda y este contexto significa ponérsela; otro verbo homófono significa cortar. Para pantalones o zapatos se usa habitualmente はく. Vestir da きます y cortar da きります.","correct":"Ponerse una chaqueta","distractors":["Cortar la chaqueta","Quitarse la chaqueta","Ponerse los zapatos"]},{"id":"lend-direction","lesson":6,"replaces":"@kf:cf.p100.word.lend.meaning","reason":"Evaluar a quién va dirigido el préstamo con distractores semánticos.","prompt":"Tienes un libro y dices ともだちに ほんを かす。 ¿Quién recibe temporalmente el libro?","hint":"Con かす, quien realiza la acción presta algo a otra persona.","explanation":"かす significa prestar; ともだちに marca al destinatario. Quien habla conserva la propiedad y su amigo recibe el libro temporalmente.","correct":"El amigo recibe el libro prestado","distractors":["El hablante recibe el libro prestado","El amigo compra el libro","El hablante regala el libro"]},{"id":"borrow-direction","lesson":6,"replaces":"@kf:cf.p100.word.borrow.meaning","reason":"Contrastar la dirección de recibir un préstamo con かす.","prompt":"Necesitas un libro y dices ともだちに ほんを かりる。 ¿Quién recibe temporalmente el libro?","hint":"かりる expresa recibir algo prestado, no darlo.","explanation":"かりる significa tomar prestado. En esta frase el amigo es la fuente y el hablante recibe el libro. También se puede señalar la fuente con から.","correct":"El hablante recibe el libro de su amigo","distractors":["El amigo recibe el libro del hablante","El hablante vende el libro","El amigo regala el libro"]},{"id":"know-state","lesson":7,"replaces":"@kf:cf.p100.word.know.meaning","reason":"Distinguir adquirir conocimiento de un estado de conocimiento.","prompt":"Te preguntan si conoces a una persona y respondes しっています。 ¿Qué significa la respuesta?","hint":"La forma ている expresa aquí un estado que continúa.","explanation":"しる significa enterarse o llegar a saber. Para expresar que ya se conoce a alguien se usa しっています; la respuesta negativa habitual es しりません.","correct":"Sí, la conozco","distractors":["Voy a conocerla ahora","No la conozco","Quiero enseñarle algo"]},{"id":"know-lemma","lesson":7,"replaces":"@kf:cf.p100.word.know.recall","reason":"El verbo de diccionario no equivale automáticamente al estado de saber.","prompt":"Escribe en hiragana la forma de diccionario del verbo que expresa enterarse o llegar a saber algo, no el estado de saber.","hint":"Es el verbo del que procede しっています.","explanation":"しる es la forma de diccionario. しっている describe el estado de conocer; en una respuesta cortés negativa se dice habitualmente しりません.","answers":["しる"]},{"id":"nominalizer-running","lesson":8,"replaces":"@kf:cf.p140.grammar.nominalized-activity.p1","reason":"Ambos nominalizadores pueden expresar una actividad que gusta.","prompt":"Completa solo el nominalizador de «Me gusta correr»: はしる ___ が すきです。 Se admite la construcción habitual y otra válida.","hint":"Convierte la acción de correr en un elemento nominal.","explanation":"はしるのがすきです es una forma natural para expresar un gusto. はしることがすきです también es posible; ambos nominalizadores convierten la actividad en un elemento nominal.","answers":["の","こと"]},{"id":"nominalizer-cooking","lesson":8,"replaces":"@kf:cf.p140.grammar.nominalized-activity.p2","reason":"No llamar partículas a ambos nominalizadores; aceptar la alternativa válida.","prompt":"Completa «Me gusta cocinar» con un nominalizador y el marcador neutro が: りょうりする ___ すきです。","hint":"El primer elemento nominaliza el verbo y el segundo marca la actividad.","explanation":"りょうりするのがすきです emplea の; りょうりすることがすきです emplea こと. Las dos construcciones son válidas aquí.","answers":["のが","ことが"]},{"id":"explanatory-variants","lesson":12,"replaces":"@kf:cf.p100.grammar.n-desu-question.p","reason":"Aceptar la forma completa y la contracción conversacional de la terminación explicativa.","prompt":"Llegas a un edificio cerrado y quieres confirmar el motivo. Completa con la terminación explicativa cortés, completa o contraída: きょうはやすみ ___ か。","hint":"Después de un sustantivo afirmativo aparece な antes del elemento explicativo.","explanation":"なんですか es la variante conversacional de なのですか. Las dos expresan una petición de confirmación con matiz explicativo; ですか es una pregunta simple sin ese matiz.","answers":["なんです","なのです"]},{"id":"occupation-reading","lesson":1,"replaces":"@kf:cf.p100.grammar.occupation-question.p","reason":"Explicar explícitamente la lectura de 何 antes de です y con partículas.","prompt":"Completa «¿A qué se dedica?» con la lectura de qué que corresponde a ですか: おしごとは ___ ですか。","hint":"Antes de ですか, la lectura habitual del interrogativo es corta.","explanation":"なん se usa en おしごとはなんですか. En construcciones como なにをよみますか, la lectura habitual es なに. No es una regla universal para todos los compuestos.","answers":["なん"]},{"id":"prohibition-target","lesson":6,"replaces":"@kf:cf.p100.grammar.te-prohibition.p","reason":"Delimitar la construcción de prohibición evaluada sin invalidar otras expresiones.","prompt":"Completa la prohibición cortés «No se permite comer aquí» usando la construcción estudiada que termina en いけません: ここでたべて ___。","hint":"Tras la forma て se emplea は antes de いけません.","explanation":"てはいけません expresa prohibición; てはだめです también puede prohibir, pero aquí se pide la construcción con いけません. La forma てください, en cambio, expresa una petición.","answers":["はいけません"]}]},{"schema":1,"id":"p270","title":"Content Factory · Situaciones cotidianas","dialogues":[{"id":"station-directions","lesson":2,"title":"Preguntar por la estación","turns":[{"speaker":"A","japanese":"すみません。えきは どこですか。","translation":"Disculpe. ¿Dónde está la estación?"},{"speaker":"B","japanese":"えきは あそこです。","translation":"La estación está allí, lejos de ambos."},{"speaker":"A","japanese":"ありがとうございます。","translation":"Muchas gracias."}],"translation":"A: Disculpe. ¿Dónde está la estación?\nB: La estación está allí, lejos de ambos.\nA: Muchas gracias.","questions":[{"id":"q1","prompt":"¿Qué lugar busca A?","correct":"La estación","distractors":["La escuela","La biblioteca"],"evidence":"えきは どこですか。"},{"id":"q2","prompt":"¿Dónde indica B que está?","correct":"Allí, lejos de ambos","distractors":["Aquí, junto a B","Ahí, cerca de A"],"evidence":"えきは あそこです。"}]},{"id":"school-morning","lesson":3,"title":"Antes de clase","turns":[{"speaker":"A","japanese":"なんじに がっこうに いきますか。","translation":"¿A qué hora vas a la escuela?"},{"speaker":"B","japanese":"しちじに がっこうに いきます。","translation":"Voy a la escuela a las siete."},{"speaker":"A","japanese":"わたしは はちじに いきます。","translation":"Yo voy a las ocho."}],"translation":"A: ¿A qué hora vas a la escuela?\nB: Voy a la escuela a las siete.\nA: Yo voy a las ocho.","questions":[{"id":"q1","prompt":"¿A qué hora va B a la escuela?","correct":"A las siete","distractors":["A las seis","A las ocho"],"evidence":"しちじに がっこうに いきます。"},{"id":"q2","prompt":"¿A qué hora va A?","correct":"A las ocho","distractors":["A las siete","A las nueve"],"evidence":"わたしは はちじに いきます。"}]},{"id":"yesterday-library","lesson":4,"title":"Una tarde en la biblioteca","turns":[{"speaker":"A","japanese":"きのう としょかんに いきましたか。","translation":"¿Fuiste ayer a la biblioteca?"},{"speaker":"B","japanese":"はい。ほんを よみました。","translation":"Sí. Leí un libro."},{"speaker":"A","japanese":"わたしは いきませんでした。","translation":"Yo no fui."}],"translation":"A: ¿Fuiste ayer a la biblioteca?\nB: Sí. Leí un libro.\nA: Yo no fui.","questions":[{"id":"q1","prompt":"¿Qué hizo B ayer?","correct":"Leyó un libro","distractors":["Compró un libro","Escribió un libro"],"evidence":"ほんを よみました。"},{"id":"q2","prompt":"¿Quién no fue a la biblioteca?","correct":"A","distractors":["B","Ambos"],"evidence":"わたしは いきませんでした。"}]},{"id":"tea-order","lesson":6,"title":"Pedir té y decidir dónde tomarlo","turns":[{"speaker":"A","japanese":"すみません。おちゃを ください。","translation":"Disculpe. Un té, por favor."},{"speaker":"B","japanese":"はい、どうぞ。","translation":"Sí, aquí tiene."},{"speaker":"A","japanese":"ここで おちゃを のみます。","translation":"Tomaré el té aquí."}],"translation":"A: Disculpe. Un té, por favor.\nB: Sí, aquí tiene.\nA: Tomaré el té aquí.","questions":[{"id":"q1","prompt":"¿Qué pide A?","correct":"Té","distractors":["Agua","Leche"],"evidence":"おちゃを ください。"},{"id":"q2","prompt":"¿Dónde va a tomarlo?","correct":"Aquí","distractors":["En casa","En la estación"],"evidence":"ここで おちゃを のみます。"}]},{"id":"home-phone","lesson":7,"title":"En casa, por teléfono","turns":[{"speaker":"A","japanese":"いま なにを していますか。","translation":"¿Qué estás haciendo ahora?"},{"speaker":"B","japanese":"うちで ごはんを たべています。","translation":"Estoy comiendo en casa."},{"speaker":"A","japanese":"わたしは おんがくを きいています。","translation":"Yo estoy escuchando música."}],"translation":"A: ¿Qué estás haciendo ahora?\nB: Estoy comiendo en casa.\nA: Yo estoy escuchando música.","questions":[{"id":"q1","prompt":"¿Qué está haciendo B?","correct":"Está comiendo","distractors":["Está cocinando","Está leyendo"],"evidence":"うちで ごはんを たべています。"},{"id":"q2","prompt":"¿Qué está haciendo A?","correct":"Está escuchando música","distractors":["Está viendo una película","Está estudiando"],"evidence":"わたしは おんがくを きいています。"}]}],"concepts":[{"id":"school-routine","lesson":3,"title":"Rutina y presente cortés","explanation":"いきます expresa una acción no pasada en estilo cortés. Con una hora y un destino, に marca la hora concreta y puede marcar el destino. いきません expresa la negación.","prerequisites":["g1.l03.polite-verbs","g1.l03.time-destination"],"recognition":[{"id":"r1","prompt":"Un estudiante dice しちじに がっこうに いきます。 ¿Qué indica?","correct":"Va a la escuela a las siete","distractors":["Fue a la escuela a las siete","No va a la escuela a las siete"],"hint":"Fíjate en la terminación ます y la hora."}],"production":[{"id":"p1","prompt":"Hoy no vas a la escuela. Completa solo el verbo cortés negativo no pasado de いく: きょうは がっこうに ___。","answers":["いきません"],"hint":"Cambia ます por ません en いきます."}]},{"id":"library-past","lesson":4,"title":"Contar lo que no hiciste ayer","explanation":"El pasado cortés afirmativo termina en ました y el negativo en ませんでした. いきました significa fui; いきませんでした, no fui.","prerequisites":["g1.l04.past-polite"],"recognition":[{"id":"r1","prompt":"Te preguntan por ayer. ¿Cuál respuesta expresa que no fuiste a la biblioteca?","correct":"きのう としょかんに いきませんでした","distractors":["きのう としょかんに いきました","きのう としょかんに いきます"],"hint":"Combina negación y pasado cortés."}],"production":[{"id":"p1","prompt":"Ayer no leíste. Completa solo el verbo よむ en pasado cortés negativo: きのうは ほんを ___。","answers":["よみませんでした"],"hint":"La base cortés es よみ; añade ませんでした."}]},{"id":"cafe-request","lesson":6,"title":"Una petición cortés en el café","explanation":"Para solicitar una acción, la forma て seguida de ください expresa una petición. まつ cambia a まって; まってください significa espere, por favor. Para pedir un objeto se puede usar sustantivo + をください.","prerequisites":["g1.l06.te-form"],"recognition":[{"id":"r1","prompt":"El dependiente dice ちょっと まってください。 ¿Qué pide?","correct":"Que espere un momento","distractors":["Que se siente un momento","Que pague ahora"],"hint":"まつ significa esperar."}],"production":[{"id":"p1","prompt":"Pide que alguien lea el menú, usando よむ. Completa solo la forma て del verbo: これを ___ ください。","answers":["よんで"],"hint":"よむ es godan; la terminación む cambia a んで."}]},{"id":"home-progressive","lesson":7,"title":"Decir qué estás haciendo ahora","explanation":"Con acciones en curso, la forma て + います puede indicar una acción que está ocurriendo. Con いま y una actividad como comer o escuchar música, el contexto indica que ocurre ahora.","prerequisites":["g1.l07.progressive","g1.l06.te-form"],"recognition":[{"id":"r1","prompt":"Al teléfono oyes いま おんがくを きいています。 ¿Qué sucede?","correct":"Está escuchando música ahora","distractors":["Escuchó música ayer","No escucha música ahora"],"hint":"いま y ています indican la acción en curso en este contexto."}],"production":[{"id":"p1","prompt":"Estás comiendo ahora. Escribe solo la forma cortés て + います de たべる: いま ごはんを ___。","answers":["たべています"],"hint":"たべる es ichidan: たべて + います."}]}],"readingEvidence":"verbatim"}];
  // @CONTENT_PACKS_END@
  const content=Object.freeze({...compileContent(contentPacks),compile:compileContent});
  // @CONTENT_FACTORY_END@
  const contentRows=Object.freeze(content.catalogue({stage:"expanded"}));
  const advancedRows=Object.freeze([...advancedRows060,...extensionRows,...contentRows]);
  // Course mapping links the stable 36 concepts to ordered broad lesson
  // groupings, with independent evidence, prerequisites, and eligible activities.
  function pathOutline(history=[],{stage='beginner',now=Date.now()}={}){
    const d=diagnoseCurriculum(history,{stage,now});
    return d.lessons.map(l=>({...l,prerequisite:l.lesson===1?null:l.lesson-1,unlocked:l.lesson<=d.recommendedLesson,
      activities:advancedRows.filter(e=>!content.isRetired(e.id)&&e.lesson===l.lesson&&(stage!=='beginner'||e.stage==='beginner')).length,
      concepts:l.concepts.map((c,i)=>({...c,prerequisites:i?[l.concepts[i-1].id]:l.lesson>1?[d.lessons[l.lesson-2].concepts.at(-1).id]:[]}))}));
  }
  const coursePath=Object.freeze({outline:pathOutline,catalogue:({stage='beginner',lesson}={})=>extensionRows.filter(e=>(stage!=='beginner'||e.stage==='beginner')&&(!lesson||e.lesson===lesson))});

  const advanced=Object.freeze({catalogue:({stage='beginner',lesson,domain}={})=>{
    if(!['beginner','expanded','both'].includes(stage)||lesson!==undefined&&(!Number.isInteger(lesson)||lesson<1||lesson>12)||domain!==undefined&&!domains.includes(domain))throw new RangeError('Invalid advanced catalogue filter');
    return advancedRows.filter(e=>(stage!=='beginner'||e.stage==='beginner')&&(!lesson||e.lesson===lesson)&&(!domain||e.domain===domain));
  }});
  // Exam uses fixed domain quotas, but chooses a different difficulty tier after
  // outcomes in each domain. It never uses the learner's typed answer as data.
  const examBank060=Object.freeze([...curriculumRows.map(e=>defineExercise({...e,domain:'grammar',difficulty:e.skill==='production'?3:1+(e.lesson%2)})),...advancedRows060]);
  const examBank070=Object.freeze([...examBank060,...extensionRows]);
  const contentAt=(...packs)=>contentRows.filter(e=>packs.some(pack=>e.id.startsWith("@kf:cf."+pack+".")));
  const examBank090=Object.freeze([...examBank070,...contentAt('p090')]);
  const examBank100=Object.freeze([...examBank090,...contentAt('p100')]);
  const examBank110=Object.freeze([...examBank100,...contentAt("p110")]);
  const examBank130=Object.freeze([...examBank110,...contentAt("p130")]);
  const retiredBy=(pack)=>new Set(content.revisions().filter(r=>r.to.startsWith("@kf:cf."+pack+".")).map(r=>r.from));
  const retired131=retiredBy("p131");
  const examBank131=Object.freeze([...examBank130.filter(e=>!retired131.has(e.id)),...contentAt("p131")]);
  const examBank140=Object.freeze([...examBank131,...contentAt("p140").filter(e=>e.type!=="listening")]);
  const retired160=retiredBy("p160");
  const examBank160=Object.freeze([...examBank140.filter(e=>!retired160.has(e.id)),...contentAt("p160")]);
  const examBank170=Object.freeze([...examBank160,...contentAt("p170")]);
  const retired180=retiredBy("p180");
  const examBank180=Object.freeze([...examBank170.filter(e=>!retired180.has(e.id)),...contentAt("p180")]);
  const retired250=retiredBy("p250");
  const examBank250=Object.freeze([...examBank180.filter(e=>!retired250.has(e.id)),...contentAt("p250")]);
  const retired260=retiredBy("p260");
  const examBank260=Object.freeze([...examBank250.filter(e=>!retired260.has(e.id)),...contentAt("p260")]);
  const examBank270=Object.freeze([...examBank260,...contentAt("p270")]);
  const examBanks=Object.freeze({"g1-060":examBank060,"g1-070":examBank070,"cf-090":examBank090,"cf-100":examBank100,"cf-110":examBank110,"cf-130":examBank130,"cf-131":examBank131,"cf-140":examBank140,"cf-160":examBank160,"cf-170":examBank170,"cf-180":examBank180,"cf-250":examBank250,"cf-260":examBank260,"cf-270":examBank270});
  const currentBank="cf-270";
  const examBank=examBanks[currentBank];
  const examById=new Map(Object.values(examBanks).flat().map(e=>[e.id,e])),currentExamIds=new Set(examBank.map(e=>e.id));
  function examPool(config){
    return (examBanks[config.bank||"g1-060"]||examBank).filter(e=>e.lesson<=config.lesson&&(config.stage!=='beginner'||e.stage==='beginner'));
  }
  function validateExam(config){
    if(!config||![1,2].includes(config.version)||config.version===2&&!Object.hasOwn(examBanks,config.bank)||!['beginner','expanded'].includes(config.stage)||!Number.isInteger(config.lesson)||config.lesson<1||config.lesson>12||![15,20,30].includes(config.length)||!Number.isInteger(config.seed)||config.seed<0||config.seed>0xffffffff||!config.levels||Object.keys(config.levels).length!==domains.length||domains.some(d=>!Number.isInteger(config.levels[d])||config.levels[d]<1||config.levels[d]>3))throw new TypeError('Invalid exam configuration');
    return {version:config.version,...(config.version===2?{bank:config.bank}:{}),stage:config.stage,lesson:config.lesson,length:config.length,seed:config.seed,levels:Object.fromEntries(domains.map(d=>[d,config.levels[d]]))};
  }
  function examCreate(history,{stage='beginner',lesson=12,length=20,seed=1,now=Date.now()}={}){
    const obs=observed(examBank.filter(e=>e.lesson<=lesson&&(stage!=='beginner'||e.stage==='beginner')),history,now);
    const levels=Object.fromEntries(domains.map(d=>{
      const a=obs.filter(o=>o.spec.domain===d).slice(-8),rate=a.length?a.filter(o=>o.correct&&!o.assisted).length/a.length:.6;
      return [d,a.length>=3?(rate<.5?1:rate>=.85?3:2):2];
    }));
    return validateExam({version:2,bank:currentBank,stage,lesson,length,seed,levels});
  }
  function examQuotas(config,pool){
    const available=Object.fromEntries(domains.map(d=>[d,pool.filter(e=>e.domain===d).length]));
    const quota=Object.fromEntries(domains.map(d=>[d,0]));
    let remaining=Math.min(config.length,pool.length),offset=config.seed%domains.length;
    while(remaining>0){
      for(let i=0;i<domains.length&&remaining>0;i++){
        const d=domains[(i+offset)%domains.length];if(quota[d]<available[d]){quota[d]++;remaining--;}
      }
    }
    return quota;
  }
  const clampLevel=n=>Math.min(3,Math.max(1,n));
  function examHash(seed,id,step){
    let h=(seed^Math.imul(step+1,2654435761))>>>0;
    for(let i=0;i<id.length;i++){h=Math.imul(h^id.charCodeAt(i),16777619)>>>0;}return h;
  }
  function examReplay(config,attempts=[]){
    config=validateExam(config);
    if(!Array.isArray(attempts)||attempts.length>30)throw new TypeError('Invalid exam attempts');
    const pool=examPool(config),quota=examQuotas(config,pool),total=Object.values(quota).reduce((a,b)=>a+b,0),levels={...config.levels},seen=new Set(),audios=new Set(),concepts=new Set();
    const counts=Object.fromEntries(domains.map(d=>[d,{target:quota[d],answered:0,correct:0,skipped:0,nextLevel:levels[d]}]));
    const detail=[];
    function next(){
      const d=domains.slice().filter(x=>counts[x].answered<quota[x]).sort((a,b)=>counts[a].answered/quota[a]-counts[b].answered/quota[b]||levels[a]-levels[b]||examHash(config.seed,a,detail.length)-examHash(config.seed,b,detail.length))[0];
      if(!d)return null;
      // Equivalent to the historical lexicographic sort, without sorting the
      // entire bank or recomputing hashes in each comparator invocation.
      let best=null,bestRank=null;
      for(const e of pool){if(e.domain!==d||seen.has(e.id))continue;
        const rank=[Number(!!e.audioText&&audios.has(e.audioText)),Math.abs(e.difficulty-levels[d]),Number(concepts.has(e.concept)),examHash(config.seed,e.id,detail.length)];
        let comparison=bestRank?rank[0]-bestRank[0]||rank[1]-bestRank[1]||rank[2]-bestRank[2]||rank[3]-bestRank[3]||e.id.localeCompare(best.id):-1;
        if(comparison<0){best=e;bestRank=rank;}
      }
      return best;
    }
    for(const a of attempts){
      const expected=next();
      if(!expected||!a||a.id!==expected.id||!['correct','incorrect','skipped'].includes(a.outcome))throw new TypeError('Unexpected exam step');
      const d=expected.domain;
      detail.push({id:a.id,outcome:a.outcome,domain:d,difficulty:expected.difficulty,skill:expected.skill,concept:expected.concept});
      seen.add(expected.id);concepts.add(expected.concept);if(expected.audioText)audios.add(expected.audioText);
      counts[d].answered++;counts[d].correct+=Number(a.outcome==='correct');counts[d].skipped+=Number(a.outcome==='skipped');
      if(a.outcome!=='skipped')levels[d]=clampLevel(levels[d]+(a.outcome==='correct'?1:-1));
      counts[d].nextLevel=levels[d];
    }
    const correct=detail.filter(a=>a.outcome==='correct').length,skipped=detail.filter(a=>a.outcome==='skipped').length;
    return {total,completed:detail.length,correct,skipped,complete:detail.length===total,domains:counts,detail,next:next()};
  }
  const outcomeCode=Object.freeze({correct:'c',incorrect:'i',skipped:'s'});
  // Candidates must be in authoritative order (confirmed sequence, then local pending).
  // Branch-aware records bind every answer to its exact prefix of outcomes. Legacy
  // records are accepted only while contiguous; an incompatible suffix is quarantined.
  function reconcileExam(config,candidates=[]){
    config=validateExam(config);
    if(!Array.isArray(candidates))throw new TypeError('Invalid exam candidates');
    const attempts=[],accepted=[];let path='',legacy=true,state=examReplay(config);
    while(state.next){
      const step=attempts.length,rows=candidates.filter(r=>r&&r.step===step);
      const chosen=rows.find(r=>r.id===state.next.id&&Object.hasOwn(outcomeCode,r.outcome)&&(r.path===path||r.path===undefined&&legacy));
      if(!chosen)break;
      if(chosen.path!==undefined)legacy=false;
      attempts.push({id:chosen.id,outcome:chosen.outcome});accepted.push(chosen);
      path+=outcomeCode[chosen.outcome];state=examReplay(config,attempts);
    }
    return {state,accepted,path,discarded:candidates.length-accepted.length};
  }
  const exam=Object.freeze({reconcile:reconcileExam,create:examCreate,replay:examReplay,validate:validateExam,catalogue:({stage='beginner',lesson=12,bank=currentBank}={})=>examPool(validateExam({version:2,bank,stage,lesson,length:20,seed:1,levels:Object.fromEntries(domains.map(d=>[d,2]))})),item:id=>examById.get(id)||null,domains:()=>domains.slice()});
  // Personalization is transparent and deterministic. Select actual recent
  // errors first, then unseen related variants, then due/new curriculum items.
  // Optional audio practice is deliberately outside the cached-audio exam bank.
  const practicePool=(stage,lesson,includeOptionalAudio=false)=>[...starterExercises(stage),...examPool({stage,lesson,bank:currentBank}),...contentRows.filter(e=>!currentExamIds.has(e.id)&&e.lesson<=lesson&&(stage!=="beginner"||e.stage==="beginner")&&(includeOptionalAudio||e.type!=="listening"))];
  function personalizedPlan(history,{reviews={},stage='beginner',lesson=12,now=Date.now(),limit=10,newLimit=5,signals=[]}={}){
    if(!Number.isInteger(lesson)||lesson<1||lesson>12||!['beginner','expanded'].includes(stage)||!Number.isInteger(limit)||limit<1||limit>30||!Number.isInteger(newLimit)||newLimit<0||newLimit>30||!reviews||typeof reviews!=='object')throw new RangeError('Invalid personalized practice bounds');
    const pool=practicePool(stage,lesson),obs=observed(pool,history,now),latest=new Map(),risk=new Map(),formRisk=new Map();
    for(const o of obs)latest.set(o.key,o);
    for(const o of [...latest.values()].slice(-80)){
      const failed=(!o.correct||o.assisted)&&o.time>=now-30*DAY_MS;
      if(failed){risk.set(o.spec.concept,(risk.get(o.spec.concept)||0)+1);if(o.spec.form)formRisk.set(o.spec.form,(formRisk.get(o.spec.form)||0)+1);}
    }
    // Host-supplied approximate crosswalk signals affect priority only, never mastery or scores.
    if(!Array.isArray(signals)||signals.length>200)throw new TypeError('Invalid personalization signals');
    const knownConcepts=new Set(pool.map(e=>e.concept)),knownForms=new Set(forms.map(f=>f.id)),signalSeen=new Set(),latestSignals=new Map();
    for(const s of signals){
      if(!s||!identifier(s.id)||!Number.isFinite(s.time)||s.time>now||s.time<now-30*DAY_MS||signalSeen.has(s.id)||typeof s.ok!=='boolean'||typeof s.assisted!=='boolean')continue;
      signalSeen.add(s.id);const key=(s.concept||'')+'|'+(s.form||'');if(!latestSignals.has(key)||latestSignals.get(key).time<=s.time)latestSignals.set(key,s);
    }
    for(const s of latestSignals.values()){
      if(!s.ok||s.assisted){if(knownConcepts.has(s.concept))risk.set(s.concept,(risk.get(s.concept)||0)+1);if(knownForms.has(s.form))formRisk.set(s.form,(formRisk.get(s.form)||0)+1);}
    }
    const get=id=>reviews instanceof Map?reviews.get(id):Object.hasOwn(reviews,id)?reviews[id]:undefined;
    const diag=diagnoseCurriculum(history,{now,stage}),recommend=Math.min(lesson,diag.recommendedLesson);
    const rows=pool.map(e=>{
      const r=get(e.id),last=latest.get(e.id),weak=!!last&&last.time>=now-30*DAY_MS&&(!last.correct||last.assisted),due=!!r&&r.due<=now,related=(risk.get(e.concept)||0)+(formRisk.get(e.form)||0),fresh=!last&&!r;
      const reason=weak?'error':fresh&&related?'variant':due?'due':fresh&&(!e.lesson||e.lesson<=recommend)?'new':null;
      const source=content.variantOf(e.id),sourceLast=source?latest.get(source.of):null;
      const direct=Number(reason==='variant'&&sourceLast&&sourceLast.time>=now-30*DAY_MS&&(!sourceLast.correct||sourceLast.assisted));
      return {id:e.id,skill:e.skill,concept:e.concept,lesson:e.lesson??0,reason,related,direct,fresh,due:r?.due??Infinity};
    }).filter(e=>e.reason&&!content.isRetired(e.id));
    rows.sort((a,b)=>({error:0,variant:1,due:2,new:3}[a.reason]-{error:0,variant:1,due:2,new:3}[b.reason])||b.direct-a.direct||b.related-a.related||a.due-b.due||a.lesson-b.lesson||a.id.localeCompare(b.id));
    const selected=[];let fresh=0;const variantConcepts=new Map();
    for(const item of rows){
      if(item.fresh&&fresh>=newLimit)continue;
      if(item.reason==='variant'&&(variantConcepts.get(item.concept)||0)>=2)continue;
      if(item.fresh)fresh++;
      if(item.reason==='variant')variantConcepts.set(item.concept,(variantConcepts.get(item.concept)||0)+1);
      const {id,skill,concept,reason,lesson}=item;selected.push({id,skill,concept,reason,lesson});if(selected.length===limit)break;
    }
    return selected;
  }
  const personalized=Object.freeze({plan:personalizedPlan});
  // 0.8 — a transparent, local-only forgetting-risk model. This is a
  // scheduling aid, not calibrated recall probability or a change to v3 due dates.
  const dayMs=DAY_MS;
  const halfLifeMin=0.25,halfLifeMax=180;
  const clampStability=x=>Math.max(halfLifeMin,Math.min(halfLifeMax,x));
  const memoryPool=(stage,lesson)=>practicePool(stage,lesson,true);
  function memoryProfile(history,{stage='beginner',lesson=12,now=Date.now()}={}){
    if(!['beginner','expanded'].includes(stage)||!Number.isInteger(lesson)||lesson<1||lesson>12||!Number.isFinite(now))throw new RangeError('Invalid memory profile bounds');
    const pool=memoryPool(stage,lesson),obs=observed(pool,history,now),items=new Map(),concepts=new Map();
    const bucket=()=>({attempts:0,unassisted:0,failed:0,assisted:0,accuracy:null});
    const periods=Object.fromEntries([7,30,90].map(days=>[days,{...bucket(),previous:bucket()}]));
    const add=(b,o)=>{b.attempts++;b.unassisted+=Number(o.correct&&!o.assisted);b.failed+=Number(!o.correct);b.assisted+=Number(o.assisted);b.accuracy=b.unassisted/b.attempts;};
    for(const o of obs){
      const old=items.get(o.key),good=o.correct&&!o.assisted,gap=old?Math.max(0,(o.time-old.last)/dayMs):0;
      // Same-day repetitions do not expand estimated stability. Delayed recall
      // raises it conservatively; errors reset it; assisted success is not recall.
      let stability=old?.stability??halfLifeMin;
      if(!good)stability=o.assisted?Math.min(stability,0.5):halfLifeMin;
      else if(!old)stability=1;
      else if(gap>=1)stability=clampStability(Math.max(stability,Math.min(gap*1.5,stability*2.5)));
      const item={id:o.key,concept:o.spec.concept,skill:o.spec.skill,lesson:o.spec.lesson??0,last:o.time,stability,
        attempts:(old?.attempts||0)+1,delayedSuccesses:(old?.delayedSuccesses||0)+Number(gap>=1&&good),
        lastUnassisted:good,lastOutcome:good?'unassisted':o.assisted?'assisted':'incorrect'};
      items.set(o.key,item);
      for(const days of [7,30,90]){const age=(now-o.time)/dayMs;if(age<days)add(periods[days],o);else if(age<2*days)add(periods[days].previous,o);}
    }
    const observedItems=[...items.values()].map(item=>{
      const age=Math.max(0,(now-item.last)/dayMs);
      // The score is a relative review priority, never an externally validated probability.
      const risk=item.lastUnassisted?1-Math.pow(2,-age/item.stability):1;
      const c=concepts.get(item.concept)||{concept:item.concept,attempted:0,unresolved:0,delayed:0,riskSum:0,recognition:0,production:0};
      c.attempted++;c[item.skill]++;c.unresolved+=Number(!item.lastUnassisted);c.delayed+=Number(item.delayedSuccesses>0);c.riskSum+=risk;concepts.set(item.concept,c);
      return {...item,risk};
    });
    const conceptRows=[...concepts.values()].map(({riskSum,...c})=>({...c,risk:riskSum/c.attempted})).sort((a,b)=>b.unresolved-a.unresolved||b.risk-a.risk||a.concept.localeCompare(b.concept));
    // Contrast groups are only weak-target clusters; without recording responses
    // we cannot identify which wrong glyph the learner actually selected.
    const groups=[['nu-me',['ぬ','め','ヌ','メ']],['ne-re-wa',['ね','れ','わ','ネ','レ','ワ']],['ru-ro',['る','ろ','ル','ロ']],['voiced',['ぎょ','じょ','ぎゅ','じゅ','ギョ','ジョ','ギュ','ジュ']],['shi-tsu',['シ','ツ']],['so-n',['ソ','ン']]];
    const lastGlyph=new Map(),glyphEvents=new Set();
    // Canonical glyph keys and idempotent observations keep this diagnostic
    // consistent with the exercise memory view, even after sync/import.
    for(const e of history.filter(e=>e&&e.kind==='answer'&&identifier(e.id)&&lookup(e.x)&&typeof e.ok==='boolean'&&Number.isFinite(e.time)&&e.time>=0&&e.time<=now).sort((a,b)=>a.time-b.time)){
      if(glyphEvents.has(e.id))continue;glyphEvents.add(e.id);
      const card=lookup(e.x);if(stage==='beginner'&&card.script==='katakana')continue;
      lastGlyph.set(card.glyph,e);
    }
    const contrastGroups=groups.map(([id,glyphs])=>({id,glyphs:glyphs.filter(g=>lastGlyph.has(g)),weak:glyphs.filter(g=>lastGlyph.has(g)&&(!lastGlyph.get(g).ok||lastGlyph.get(g).rate==='hard'||lastGlyph.get(g).assisted===true)&&lastGlyph.get(g).time>=now-30*dayMs)})).filter(g=>g.weak.length);
    return {stage,lesson,now,items:observedItems,concepts:conceptRows,periods,contrastGroups,available:pool.filter(e=>!content.isRetired(e.id)).length,seen:items.size};
  }
  function memoryPlan(history,{reviews={},stage='beginner',lesson=12,now=Date.now(),minutes=10,signals=[]}={}){
    if(![5,10,15,30].includes(minutes))throw new RangeError('Unsupported study duration');
    const limit=minutes,newLimit=Math.min(5,Math.ceil(minutes/2)),profile=memoryProfile(history,{stage,lesson,now});
    const base=personalizedPlan(history,{reviews,stage,lesson,now,limit:30,newLimit,signals});
    const itemRisk=new Map(profile.items.map(x=>[x.id,x.risk])),pool=new Map(memoryPool(stage,lesson).map(e=>[e.id,e]));
    // Maintain explicit priorities, then choose highest relative risk; reserve
    // room for both skills when both are eligible without introducing extra new items.
    const weight={error:0,variant:1,due:2,new:3};
    const sorted=base.slice().sort((a,b)=>weight[a.reason]-weight[b.reason]||(itemRisk.get(b.id)||0)-(itemRisk.get(a.id)||0)||a.lesson-b.lesson||a.id.localeCompare(b.id));
    const estimate=e=>e.type==='listening'?2:e.domain==='reading'?1.5:e.format==='text'?1:.5;
    const planned=[];let estimatedMinutes=0,usedFresh=0;
    for(const item of sorted){
      const cost=estimate(pool.get(item.id)),fresh=['new','variant'].includes(item.reason);
      if(estimatedMinutes+cost>minutes||planned.length>=limit||fresh&&usedFresh>=newLimit)continue;
      if(fresh)usedFresh++;
      planned.push({...item,risk:itemRisk.get(item.id)??null,estimatedMinutes:cost});estimatedMinutes+=cost;
    }
    // If both skills are eligible and a session had only one, replace the
    // lowest-priority selected item if the alternate fits the same budget.
    if(planned.length>=2&&new Set(planned.map(e=>e.skill)).size===1){
      const last=planned.at(-1),other=sorted.find(e=>e.skill!==last.skill&&!planned.some(p=>p.id===e.id)&&weight[e.reason]<=weight[last.reason]+1&&estimatedMinutes-last.estimatedMinutes+estimate(pool.get(e.id))<=minutes&&(!['new','variant'].includes(e.reason)||usedFresh-Number(['new','variant'].includes(last.reason))<newLimit));
      if(other){planned.pop();estimatedMinutes-=last.estimatedMinutes;const cost=estimate(pool.get(other.id));planned.push({...other,risk:itemRisk.get(other.id)??null,estimatedMinutes:cost});estimatedMinutes+=cost;}
    }
    return {minutes,estimatedMinutes,items:planned,profile};
  }
  const memory=Object.freeze({profile:memoryProfile,plan:memoryPlan});
  // Transfer evidence uses explicit linked contexts, never inferred similarity.
  // A 24 h interval is a pragmatic indicator, not proof of unseen content or JLPT readiness.
  function transferProfile(history,{stage='beginner',lesson=12,now=Date.now()}={}){
    if(!Array.isArray(history)||!['beginner','expanded'].includes(stage)||!cfLesson(lesson)||!Number.isFinite(now)||now<0)throw new TypeError('Invalid transfer scope or history');
    const pairs=content.variants({stage}).filter(v=>v.lesson<=lesson&&!content.isRetired(v.id));
    const known=new Map(pairs.flatMap(v=>[[v.id,v.skill],[v.of,v.skill]]));
    const seen=new Set(),byKey=new Map();
    const observations=history.map((e,i)=>({e,i})).filter(({e})=>e&&['answer','exposure'].includes(e.kind)&&identifier(e.id)&&known.has(e.x)&&Number.isFinite(e.time)&&e.time>=0&&e.time<=now&&
      (e.kind==='exposure'||typeof e.ok==='boolean'&&(e.method===undefined||e.method==='kf-'+known.get(e.x)))).sort((a,b)=>a.e.time-b.e.time||a.i-b.i);
    for(const {e,i} of observations){
      if(seen.has(e.id))continue;seen.add(e.id);
      // Exam answers and explicit exposures interrupt the interval, but cannot create practice evidence.
      const outcome=e.kind==='exposure'||e.exam===true?'exposure':!e.ok?'incorrect':e.rate==='hard'||e.assisted===true?'assisted':
        ['good','easy'].includes(e.rate)||e.rate===undefined&&e.assisted===false?'clean':'unconfirmed';
      if(!byKey.has(e.x))byKey.set(e.x,[]);byKey.get(e.x).push({time:e.time,order:i,key:e.x,outcome});
    }
    const rows=pairs.map(v=>{
      const sequence=[...(byKey.get(v.of)||[]),...(byKey.get(v.id)||[])].sort((a,b)=>a.time-b.time||a.order-b.order);
      let source=null,variant=null,lastExposure=null,variantExposed=false,firstDelayedAt=null,lastDelayedAt=null,lastDelayedSeq=-1,lastDisruption=-1,sourceAttempts=0,variantAttempts=0;
      for(const [seq,e] of sequence.entries()){
        const isVariant=e.key===v.id,practice=e.outcome!=='exposure';
        if(practice){
          if(isVariant){
            // Source must already have an independent clean observation. Any logged
            // answer or explicit exposure to either target interrupts the delay.
            if(e.outcome==='clean'&&source?.outcome==='clean'&&lastExposure!==null&&e.time-lastExposure>=DAY_MS){
              if(!variantExposed)firstDelayedAt=e.time;
              lastDelayedAt=e.time;lastDelayedSeq=seq;
            }
            variant={outcome:e.outcome,time:e.time};variantAttempts++;
          }else{source={outcome:e.outcome,time:e.time};sourceAttempts++;}
          if(e.outcome!=='clean')lastDisruption=seq;
        }
        if(isVariant)variantExposed=true;
        lastExposure=e.time;
      }
      const bothClean=source?.outcome==='clean'&&variant?.outcome==='clean';
      const weak=[source,variant].some(e=>e&&['incorrect','assisted'].includes(e.outcome));
      const unconfirmed=[source,variant].some(e=>e?.outcome==='unconfirmed');
      const delayedCurrent=bothClean&&lastDelayedSeq>lastDisruption&&lastDelayedAt!==null;
      const sourceRetired=content.isRetired(v.of);
      const readyForFirst=!sourceRetired&&source?.outcome==='clean'&&!variantExposed&&lastExposure!==null&&now-lastExposure>=DAY_MS;
      const state=weak?'reinforce':unconfirmed?'unconfirmed':bothClean?'both-clean':source?'source-only':variant?'variant-only':'unseen';
      return {id:v.id,sourceId:v.of,concept:v.concept,lesson:v.lesson,skill:v.skill,state,source,variant,sourceAttempts,variantAttempts,
        variantExposed,sourceRetired,firstDelayedAt,lastDelayedAt,delayedCurrent,readyForFirst,lastExposure};
    });
    const summarize=rows=>({available:rows.length,observed:rows.filter(r=>r.source||r.variant).length,bothClean:rows.filter(r=>r.state==='both-clean').length,
      reinforce:rows.filter(r=>r.state==='reinforce').length,unconfirmed:rows.filter(r=>r.state==='unconfirmed').length,
      firstDelayed:rows.filter(r=>r.firstDelayedAt!==null).length,delayedCurrent:rows.filter(r=>r.delayedCurrent).length,readyForFirst:rows.filter(r=>r.readyForFirst).length});
    const candidates=rows.filter(r=>r.readyForFirst).sort((a,b)=>a.lastExposure-b.lastExposure||a.lesson-b.lesson||a.id.localeCompare(b.id)).map(r=>({id:r.id,sourceId:r.sourceId,lesson:r.lesson,skill:r.skill}));
    return {stage,lesson,now,minDelayHours:24,totals:summarize(rows),skills:Object.fromEntries(['recognition','production'].map(skill=>[skill,summarize(rows.filter(r=>r.skill===skill))])),rows,candidates};
  }
  const transfer=Object.freeze({profile:transferProfile});

  // Opt-in editorial contrast diagnostics. An exact choice is interpreted only
  // during feedback; historical events contain outcomes, never raw learner text.
  const diagnosticRows = [["l01.identity.1","Tema frente a objeto y destino",["l01.identity.3"],["を","を marca un objeto directo; aquí se presenta el tema de una identidad."],["に","En esta identidad se marca el tema, no un destino."]],["l01.possession.2","Orden de la relación nominal",["l01.possession.3","l01.possession.4"],["Una universidad de la biblioteca","A の B describe B mediante A: primero la universidad, luego la biblioteca."],["Un libro universitario","としょかん significa biblioteca, no libro; の relaciona los dos nombres."]],["l02.demonstratives.1","Distancia del demostrativo",["l02.demonstratives.3","l02.demonstratives.4"],["このほん","この corresponde a algo cercano al hablante; aquí el libro está junto al interlocutor."],["あのほん","あの corresponde a algo alejado de ambos; aquí está junto al interlocutor."]],["l02.negation.1","Negación de un sustantivo",["l02.negation.3"],["せんせいません","ません se añade a la base de un verbo; せんせい es un sustantivo."],["せんせいくないです","くない niega un adjetivo en い; せんせい es un sustantivo."]],["l03.object-place.1","Lugar donde ocurre una acción",["l03.object-place.3"],["に","に puede marcar localización de existencia o destino; aquí se indica dónde sucede la acción."],["が","が marca el sujeto; el parque es el lugar donde se corre."]],["l03.time-destination.1","Partícula de hora concreta",["l03.time-destination.3"],["を","を marca objeto directo, no la hora concreta de levantarse."],["で","で puede marcar el lugar de una acción, no esta hora concreta."]],["l04.existence.2","Existencia de seres vivos",["l04.existence.4"],["あります","Para la existencia de una persona o animal se usa います, no あります."],["いきます","いきます indica ir; la frase describe que hay un gato en casa."]],["l04.past-polite.1","Tiempo pasado cortés",["l04.past-polite.3","l04.past-polite.4"],["きのうかきます","きのう sitúa la acción en el pasado; ます no marca pasado."],["きのうかきません","ません niega en no pasado; la frase pide un pasado afirmativo."]],["l05.i-adjectives.1","Negación de adjetivos en い",["l05.i-adjectives.3"],["さむいじゃない","La negación corta regular de un adjetivo い sustituye la い final por くない."],["さむない","Falta く en la forma negativa estándar que se practica aquí."]],["l05.na-adjectives.1","Adjetivo な delante de nombre",["l05.na-adjectives.3"],["い","しずか es adjetivo な; no se convierte en adjetivo い."],["の","Aquí しずか modifica al nombre como adjetivo な."]],["l06.te-form.1","Forma て de verbos en く",["@kf:verb.kiku.te","l06.te-form.4"],["かって","Para かく, el cambio regular es く → いて; いく es una excepción."],["かくて","No se añade て directamente a la forma de diccionario."]],["l06.permission.1","Permiso frente a prohibición y petición",["l06.permission.3","l06.permission.4"],["すわってはいけません","Esta forma indica prohibición; la pregunta pide permiso."],["すわってください","Esta forma pide a alguien que se siente; no solicita permiso."]],["l07.progressive.1","Acción en curso frente a pasado y futuro",["l07.progressive.3","l07.progressive.4"],["あしたほんをよみます","あした sitúa la acción mañana; no describe una acción en curso."],["きのうほんをよみました","きのう y ました describen una acción pasada."]],["l07.adjective-link.1","Enlace de adjetivos en い",["l07.adjective-link.3"],["いで","El adjetivo い enlaza sustituyendo su い final por くて."],["な","な enlaza ciertos adjetivos con un nombre, no dos adjetivos aquí."]],["l08.short-negative.1","Negativo corto de verbo terminado en う",["@kf:verb.au.negative","l08.short-negative.3"],["かあない","En verbos godan que terminan en う, la negación cambia う por わ antes de ない."],["かうない","No se añade ない directamente a la forma de diccionario de este verbo."]],["l08.quotations.1","Cita de pensamiento con と",["l08.quotations.3"],["あめがふるにおもいます","El contenido de un pensamiento se introduce con と."],["あめがふってください","ください formula una petición, no una opinión."]],["l09.short-past.1","Pasado corto de verbos en む",["@kf:verb.nomu.past","l09.short-past.3"],["よみた","Para よむ, el pasado corto regular termina en んだ."],["よんで","よんで es la forma て; el pasado corto es distinto."]],["l09.not-yet.2","Ya frente a todavía no",["l09.not-yet.3","l09.not-yet.4"],["まだついていません","まだ con negación indica que la llegada aún no ha ocurrido."],["まだつきませんでした","La opción es negativa en pasado, no la afirmación de que ya llegó."]],["l10.comparison.2","Dirección de la comparación",["l10.comparison.3","l10.comparison.4"],["El gato","より introduce el referente de comparación; のほうが marca el lado descrito como mayor."],["Ambos por igual","La construcción compara diferencias, no igualdad."]],["l10.superlative-change.1","Cambio de estado con adjetivo en い",["l10.superlative-change.3","l10.superlative-change.4"],["さむになりました","Con un adjetivo い, se usa la forma en く antes de なる."],["さむいになりました","に se usa con nombres y adjetivos な; el adjetivo い va en く."]],["l11.desire.1","Deseo frente a hecho o acción pasada",["l11.desire.3","l11.desire.4"],["みずをのみます","ます expresa una acción no pasada; no expresa por sí solo deseo."],["みずをのみました","ました sitúa la acción en pasado; no expresa deseo."]],["l11.experience.1","Experiencia frente a intención y acción en curso",["l11.experience.3","l11.experience.4"],["きょうとにいくつもりです","つもりです expresa una intención, no una experiencia anterior."],["きょうとにいっています","ています describe acción o estado según el contexto; no expresa haber visitado alguna vez por sí solo."]],["l12.explanation.2","Explicación nominal con なんです",["l12.explanation.3","l12.explanation.4"],["んですな","El nombre やすみ requiere な antes de んです en esta construcción."],["ですん","El orden de la forma explicativa nominal es な + んです."]],["l12.obligation.1","Obligación frente a ausencia de necesidad",["l12.obligation.3","l12.obligation.4"],["べんきょうしなくてもいいです","Esta opción indica que no es necesario estudiar, no que sea obligatorio."],["べんきょうしたことがあります","Esta opción expresa una experiencia anterior, no una obligación."]]];
  const diagnosticId=key=>key.startsWith('@kf:')?key:'@kf:g1.'+key;
  const diagnosticCatalog=new Map([...curriculumRows,...verbRows].map(e=>[e.id,e]));
  const diagnosticRules=new Map();
  for(const [key,focus,targets,...patterns] of diagnosticRows){
    const id=diagnosticId(key),source=diagnosticCatalog.get(id),ids=targets.map(diagnosticId);
    if(!source||source.format!=='choice'||content.isRetired(id)||diagnosticRules.has(id)||!ids.length||new Set(ids).size!==ids.length||
      ids.some(x=>{const target=diagnosticCatalog.get(x);return !target||target.id===id||target.concept!==source.concept||target.lesson!==source.lesson||target.stage!==source.stage||target.skill!=='production'||content.isRetired(x);}))throw new Error('Invalid diagnostic targets '+id);
    const cases=patterns.map(([label,explanation])=>{
      const option=source.options.find(o=>o.label===label);
      if(!option||source.answers.includes(option.id)||!explanation||/[\p{Script=Han}\p{Script=Katakana}]/u.test(explanation))throw new Error('Invalid diagnostic distractor '+id);
      return Object.freeze({option:option.id,explanation});
    });
    if(cases.length!==source.options.length-source.answers.length||new Set(cases.map(c=>c.option)).size!==cases.length)throw new Error('Incomplete diagnostic contrast '+id);
    diagnosticRules.set(id,Object.freeze({id,focus,concept:source.concept,lesson:source.lesson,skill:source.skill,targets:Object.freeze(ids),cases:Object.freeze(cases)}));
  }
  function diagnosticExplain(id,response,{stage='beginner'}={}){
    if(!['beginner','expanded'].includes(stage))throw new RangeError('Invalid diagnostic stage');
    const rule=diagnosticRules.get(id);if(!rule||typeof response!=='string')return null;
    const match=rule.cases.find(c=>c.option===response);
    return match?{id,focus:rule.focus,lesson:rule.lesson,concept:rule.concept,message:match.explanation,targets:[...rule.targets],evidence:'selected-distractor'}:null;
  }
  // Strict outcome contract: a source attempt is not evidence of its selected
  // distractor after the response is discarded. Exams/skips cannot award success.
  function diagnosticProfile(history,{stage='beginner',lesson=12,now=Date.now(),reviews={},reserved=[],limit=4}={}){
    if(!Array.isArray(history)||!['beginner','expanded'].includes(stage)||!cfLesson(lesson)||!Number.isFinite(now)||now<0||!reviews||typeof reviews!=='object'||!Array.isArray(reserved)||!Number.isInteger(limit)||limit<1||limit>10)throw new TypeError('Invalid diagnostic scope');
    const all=[...diagnosticRules.values()].filter(r=>r.lesson<=lesson),known=new Map(all.flatMap(r=>[r.id,...r.targets]).map(id=>[id,diagnosticCatalog.get(id)])),seen=new Set(),latest=new Map(),counts=new Map();
    const entries=history.map((e,i)=>({e,i})).filter(({e})=>e&&e.kind==='answer'&&e.exam!==true&&identifier(e.id)&&known.has(e.x)&&Number.isFinite(e.time)&&e.time>=0&&e.time<=now&&typeof e.ok==='boolean'&&
      (e.method===undefined||e.method==='kf-'+known.get(e.x).skill)).sort((a,b)=>a.e.time-b.e.time||a.i-b.i);
    for(const {e} of entries){
      if(seen.has(e.id))continue;seen.add(e.id);
      const outcome=!e.ok?'incorrect':e.assisted===true||e.rate==='hard'?'assisted':['good','easy'].includes(e.rate)||e.rate===undefined&&e.assisted===false?'clean':'unconfirmed';
      latest.set(e.x,{time:e.time,outcome});counts.set(e.x,(counts.get(e.x)||0)+1);
    }
    const blocked=new Set(reserved),get=id=>reviews instanceof Map?reviews.get(id):Object.hasOwn(reviews,id)?reviews[id]:undefined;
    const rows=all.flatMap(r=>{
      const source=latest.get(r.id);if(!source||source.time<now-30*DAY_MS||!['incorrect','assisted'].includes(source.outcome))return [];
      const targets=r.targets.map(id=>{const last=latest.get(id),review=get(id);const fresh=!last&&!review, due=Number.isFinite(review?.due)&&review.due<=now;return {id,skill:'production',latest:last?.outcome??'unseen',eligible:!blocked.has(id)&&(fresh||due)&&!(last?.outcome==='clean'&&last.time>=source.time)};});
      // A practice recommendation is not a diagnosis of a misconception.
      return [{id:r.id,focus:r.focus,lesson:r.lesson,concept:r.concept,outcome:source.outcome,attempts:counts.get(r.id),last:source.time,targets}];
    }).sort((a,b)=>Number(b.outcome==='incorrect')-Number(a.outcome==='incorrect')||b.last-a.last||a.lesson-b.lesson||a.id.localeCompare(b.id));
    const selected=[],used=new Set();
    for(const row of rows)for(const t of row.targets)if(t.eligible&&!used.has(t.id)&&selected.length<limit){used.add(t.id);selected.push({id:t.id,sourceId:row.id,concept:row.concept,lesson:row.lesson,skill:t.skill,focus:row.focus,reason:'observed-difficulty'});break;}
    return {stage,lesson,available:all.length,observed:all.filter(r=>latest.has(r.id)).length,rows,selected};
  }
  const diagnostics=Object.freeze({catalogue:()=>[...diagnosticRules.values()].map(({cases,...r})=>({...r,targets:[...r.targets]})),explain:diagnosticExplain,profile:diagnosticProfile});
  // Cumulative observations cover the 144 immutable course anchors, not
  // raw answer counts or the changing size of the factory exercise bank.
  const assessmentHorizons=Object.freeze([1,7,30]);
  function assessmentScope(stage,lesson,now){
    if(!['beginner','expanded'].includes(stage)||!cfLesson(lesson)||!Number.isFinite(now)||now<0)throw new TypeError('Invalid assessment scope');
    return curriculumCatalogue({stage}).filter(q=>q.lesson<=lesson&&!content.isRetired(q.id));
  }
  function assessmentProfile(history,{stage='beginner',lesson=12,now=Date.now()}={}){
    const pool=assessmentScope(stage,lesson,now);
    if(!Array.isArray(history))throw new TypeError('Invalid assessment history');
    const known=new Map(pool.map(q=>[q.id,q])),seen=new Set(),byKey=new Map();
    const events=history.filter(e=>e&&['answer','exposure'].includes(e.kind)&&identifier(e.id)&&known.has(e.x)&&Number.isFinite(e.time)&&e.time>=0&&e.time<=now&&
      (e.kind==='exposure'||typeof e.ok==='boolean'&&(e.method===undefined||e.method==='kf-'+known.get(e.x).skill))).slice().sort((a,b)=>a.time-b.time||(a.id<b.id?-1:a.id>b.id?1:0));
    for(const e of events){
      if(seen.has(e.id))continue;seen.add(e.id);
      if(!byKey.has(e.x))byKey.set(e.x,[]);
      const outcome=e.kind==='exposure'?'exposure':e.exam===true?(e.ok?'exposure':'exam-incorrect'):!e.ok?'incorrect':e.assisted===true||e.rate==='hard'?'assisted':['good','easy'].includes(e.rate)||e.rate===undefined&&e.assisted===false?'clean':'unconfirmed';
      byKey.get(e.x).push({time:e.time,outcome});
    }
    const rows=pool.map(q=>{
      let latest=null,lastExposure=null,attempts=0,disrupted=-1;
      const horizons=Object.fromEntries(assessmentHorizons.map(d=>[d,{attempts:0,successes:0,lastAttempt:null,lastSuccess:null,successSeq:-1}]));
      for(const [seq,e] of (byKey.get(q.id)||[]).entries()){
        const practice=!['exposure','exam-incorrect'].includes(e.outcome);
        if(practice){
          if(latest?.outcome==='clean'&&lastExposure!==null){
            const interval=e.time-lastExposure;
            for(const d of assessmentHorizons)if(interval>=d*DAY_MS){
              const h=horizons[d];h.attempts++;h.lastAttempt=e.time;
              if(e.outcome==='clean'){h.successes++;h.lastSuccess=e.time;h.successSeq=seq;}
            }
          }
          latest={time:e.time,outcome:e.outcome};attempts++;
          if(e.outcome!=='clean')disrupted=seq;
        }else if(e.outcome==='exam-incorrect'){disrupted=seq;}
        lastExposure=e.time;
      }
      const result=Object.fromEntries(assessmentHorizons.map(d=>{
        const {successSeq,...h}=horizons[d];
        const current=latest?.outcome==='clean'&&successSeq>disrupted&&h.lastSuccess!==null;
        const eligible=latest?.outcome==='clean'&&lastExposure!==null&&now-lastExposure>=d*DAY_MS;
        return [d,{...h,current,eligible}];
      }));
      return {id:q.id,concept:q.concept,lesson:q.lesson,skill:q.skill,latest,lastExposure,attempts,horizons:result};
    });
    const summarize=items=>({available:items.length,practiced:items.filter(x=>x.latest).length,clean:items.filter(x=>x.latest?.outcome==='clean').length,
      weak:items.filter(x=>['incorrect','assisted'].includes(x.latest?.outcome)).length,unconfirmed:items.filter(x=>x.latest?.outcome==='unconfirmed').length,
      horizons:Object.fromEntries(assessmentHorizons.map(d=>[d,{observed:items.filter(x=>x.horizons[d].attempts>0).length,
        confirmed:items.filter(x=>x.horizons[d].current).length,eligible:items.filter(x=>x.horizons[d].eligible).length,
        attempts:items.reduce((sum,x)=>sum+x.horizons[d].attempts,0),successes:items.reduce((sum,x)=>sum+x.horizons[d].successes,0)}])),
      recognition:items.filter(x=>x.skill==='recognition'&&x.latest?.outcome==='clean').length,
      production:items.filter(x=>x.skill==='production'&&x.latest?.outcome==='clean').length});
    return {stage,lesson,now,rows,total:summarize(rows),skills:Object.fromEntries(['recognition','production'].map(skill=>[skill,summarize(rows.filter(r=>r.skill===skill))])),lessons:Array.from({length:lesson},(_,i)=>({lesson:i+1,...summarize(rows.filter(x=>x.lesson===i+1))})),
      concepts:curriculumIndex.filter(x=>x.lesson<=lesson).map(c=>({id:c.id,lesson:c.lesson,label:c.label,...summarize(rows.filter(x=>x.concept===c.id))}))};
  }
  // Optional cumulative practice. No target is considered new or credited
  // just for selection. Prefer breadth (lessons/concepts), then alternate
  // recognition and production, then oldest actual exposure.
  function assessmentPlan(history,{stage='beginner',lesson=12,now=Date.now(),horizon=7,limit=12,reviews={},reserved=[]}={}){
    if(!assessmentHorizons.includes(horizon)||!Number.isInteger(limit)||limit<1||limit>30||!reviews||typeof reviews!=='object'||!Array.isArray(reserved))throw new TypeError('Invalid cumulative practice bounds');
    const profile=assessmentProfile(history,{stage,lesson,now}),blocked=new Set(reserved);
    const get=id=>reviews instanceof Map?reviews.get(id):Object.hasOwn(reviews,id)?reviews[id]:undefined;
    const pool=profile.rows.filter(r=>r.horizons[horizon].eligible&&!blocked.has(r.id)&&(!get(r.id)||Number.isFinite(get(r.id).due)&&get(r.id).due<=now));
    const selected=[],lessonCounts=new Map(),conceptCounts=new Map(),skillCounts={recognition:0,production:0};
    const count=(m,x)=>m.get(x)||0;
    while(pool.length&&selected.length<limit){
      pool.sort((a,b)=>count(lessonCounts,a.lesson)-count(lessonCounts,b.lesson)||count(conceptCounts,a.concept)-count(conceptCounts,b.concept)||skillCounts[a.skill]-skillCounts[b.skill]||
        a.lastExposure-b.lastExposure||a.lesson-b.lesson||a.id.localeCompare(b.id));
      const q=pool.shift();selected.push({id:q.id,lesson:q.lesson,concept:q.concept,skill:q.skill,horizon,reason:'delayed-cumulative-recall'});
      lessonCounts.set(q.lesson,count(lessonCounts,q.lesson)+1);conceptCounts.set(q.concept,count(conceptCounts,q.concept)+1);skillCounts[q.skill]++;
    }
    return {stage,lesson,horizon,eligible:profile.total.horizons[horizon].eligible,available:pool.length+selected.length,selected,coveredLessons:[...lessonCounts.keys()].sort((a,b)=>a-b),skills:skillCounts};
  }
  const assessment=Object.freeze({horizons:()=>assessmentHorizons.slice(),profile:assessmentProfile,plan:assessmentPlan});
  // Read-only, aggregate projection for KotobaBridge and other readers.
  // Never fabricates exposure or practice, and does not expose event or anchor IDs.
  function readingConcepts(concepts){
    if(!Array.isArray(concepts)||concepts.length>curriculumIndex.length)
      throw new TypeError('Expected unique known curriculum concept IDs');
    const requested=Array.from(concepts); // Materialize holes as undefined; never return sparse rows.
    if(new Set(requested).size!==requested.length||requested.some(id=>typeof id!=='string'||!curriculumIndex.some(c=>c.id===id)))
      throw new TypeError('Expected unique known curriculum concept IDs');
    return requested;
  }
  function readingBridgeProfile(history,{concepts,stage='beginner',lesson=12,now=Date.now()}={}){
    const requested=readingConcepts(concepts);
    const profile=assessmentProfile(history,{stage,lesson,now});
    const rowsById=new Map(profile.concepts.map(c=>[c.id,c]));
    return {schemaVersion:'1.0.0',stage,lesson,concepts:requested.map(id=>{
      const c=curriculumIndex.find(x=>x.id===id),sum=rowsById.get(id);
      if(!sum)return {id,lesson:c.lesson,label:c.label,status:'out-of-scope'};
      const rows=profile.rows.filter(r=>r.concept===id);
      return {id,lesson:c.lesson,label:c.label,status:'in-scope',available:sum.available,
        practiced:sum.practiced,clean:sum.clean,weak:sum.weak,unconfirmed:sum.unconfirmed,
        recognitionClean:sum.recognition,recognitionAvailable:rows.filter(r=>r.skill==='recognition').length,
        productionClean:sum.production,productionAvailable:rows.filter(r=>r.skill==='production').length,
        delayed7Confirmed:sum.horizons[7].confirmed};
    })};
  }
  // Read-only candidate plan for explicitly selected concepts. Existing scheduler
  // dates, current reservations and the canonical curriculum are authoritative.
  function readingBridgePlan(history,{concepts,stage='beginner',lesson=12,now=Date.now(),reviews={},reserved=[],limit=6,newLimit=3}={}){
    const requested=new Set(readingConcepts(concepts));
    if(!Number.isInteger(limit)||limit<1||limit>6||!Number.isInteger(newLimit)||newLimit<0||newLimit>limit||
      !reviews||typeof reviews!=='object'||Array.isArray(reviews)||!Array.isArray(reserved)||reserved.length>10000||
      Array.from(reserved).some(id=>typeof id!=='string'||!id.length||id.length>200))
      throw new TypeError('Invalid reading practice bounds');
    const blocked=new Set(reserved),profile=assessmentProfile(history,{stage,lesson,now});
    const has=id=>reviews instanceof Map?reviews.has(id):Object.hasOwn(reviews,id);
    const get=id=>reviews instanceof Map?reviews.get(id):reviews[id];
    let reservedCount=0,waitingCount=0,unavailableCount=0;
    const pool=[];
    for(const row of profile.rows){
      if(!requested.has(row.concept))continue;
      if(blocked.has(row.id)){reservedCount++;continue;}
      if(has(row.id)){
        const review=get(row.id);
        if(!review||!Number.isFinite(review.due)||review.due<0){unavailableCount++;continue;}
        if(review.due>now){waitingCount++;continue;}
        const outcome=row.latest?.outcome;
        const reason=['incorrect','assisted'].includes(outcome)?'weak-due':outcome==='unconfirmed'?'unconfirmed-due':'due';
        pool.push({...row,due:review.due,fresh:false,rank:reason==='weak-due'?0:reason==='unconfirmed-due'?1:2,reason});
      }else if(!row.latest){
        pool.push({...row,due:now,fresh:true,rank:3,reason:'unpracticed'});
      }else unavailableCount++; // History without a schedule is not evidence that a review is due.
    }
    const available=pool.length,selected=[],conceptCount=new Map(),skillCount=new Map();
    const count=(m,key)=>m.get(key)||0;
    let newCount=0;
    while(selected.length<limit){
      const eligible=pool.filter(x=>!x.fresh||newCount<newLimit);
      if(!eligible.length)break;
      eligible.sort((a,b)=>a.rank-b.rank||count(conceptCount,a.concept)-count(conceptCount,b.concept)||
        count(skillCount,a.skill)-count(skillCount,b.skill)||a.due-b.due||a.lesson-b.lesson||
        (a.id<b.id?-1:a.id>b.id?1:0));
      const q=eligible[0];pool.splice(pool.indexOf(q),1);newCount+=Number(q.fresh);
      selected.push({id:q.id,concept:q.concept,lesson:q.lesson,skill:q.skill,reason:q.reason});
      conceptCount.set(q.concept,count(conceptCount,q.concept)+1);skillCount.set(q.skill,count(skillCount,q.skill)+1);
    }
    return {schemaVersion:'1.0.0',stage,lesson,selected,available,newCount,reservedCount,waitingCount,unavailableCount,
      outOfScope:[...requested].filter(id=>curriculumIndex.find(c=>c.id===id).lesson>lesson)};
  }
  const readingBridge=Object.freeze({profile:readingBridgeProfile,plan:readingBridgePlan});
  // Interoperability is metadata and explicit read-only requests, never a new
  // grading, learner-history or scheduling protocol. Keep mapping version 1
  // pinned to the exact authored KotobaBridge 0.4/0.5 inventory.
  const interopSchemaVersion='1.0.0',interopCurriculum='kanaforge-genki-aligned-g1';
  const interopMapping=Object.freeze([
    'g1.l01.identity','g1.l02.demonstratives','g1.l02.location','g1.l03.polite-verbs',
    'g1.l04.existence','g1.l04.past-polite','g1.l05.i-adjectives','g1.l05.na-adjectives',
    'g1.l06.te-form','g1.l07.adjective-link','g1.l08.dictionary','g1.l08.short-negative','g1.l09.short-past'
  ]);
  const interopMappingIds=new Set(interopMapping);
  const integratedMapping=Object.freeze([...new Set([...interopMapping,
    'g1.l01.questions','g1.l01.possession','g1.l02.negation','g1.l05.likes','g1.l06.permission','g1.l06.sequence-reason','g1.l07.progressive',
    'g1.l10.comparison','g1.l10.superlative-change','g1.l10.intention','g1.l11.desire','g1.l11.examples','g1.l11.experience','g1.l12.explanation','g1.l12.advice','g1.l12.obligation'])].sort());
  if(integratedMapping.length!==29||integratedMapping.some(id=>!curriculumIndex.some(c=>c.id===id)))throw Error('Integrated mapping mismatch');
  const bundlePrefix='@kf:cue.bundle.v1.';
  const maskOf=ids=>ids.reduce((m,id)=>m+2**integratedMapping.indexOf(id),0);
  const maskHex=n=>n.toString(16).padStart(8,'0');
  const mappingLessons=integratedMapping.map(id=>curriculumIndex.find(c=>c.id===id).lesson);
  function bundleBits(id){
    if(typeof id!=='string'||id.length!==bundlePrefix.length+17||!id.startsWith(bundlePrefix))return null;
    const match=/^([0-9a-f]{8})\.([0-9a-f]{8})$/u.exec(id.slice(bundlePrefix.length));
    if(!match)return null;
    const focus=parseInt(match[1],16),exposed=parseInt(match[2],16);
    if(focus<1||exposed<1||focus>=2**integratedMapping.length||exposed>=2**integratedMapping.length||(focus&exposed)!==focus)return null;
    let count=0;for(let f=focus;f;f&=f-1)count++;if(count>12)return null;
    return {focus,exposed};
  }
  function decodeBundleCue(id){
    const bits=bundleBits(id);if(!bits)return null;
    const {focus,exposed}=bits,focusConceptIds=integratedMapping.filter((_,i)=>Boolean(focus&2**i)),exposedConceptIds=integratedMapping.filter((_,i)=>Boolean(exposed&2**i));
    let lesson=1;for(let i=0;i<integratedMapping.length;i++)if(exposed&2**i)lesson=Math.max(lesson,mappingLessons[i]);
    return {id,focusConceptIds,exposedConceptIds,lesson,stage:'beginner',skill:'recognition'};
  }


  const contextLimitations=Object.freeze([
    'Explicit candidate associations only, not a diagnosis of a difficulty.',
    'No text, candidate identity, spans, learner history or practice credit is included.'
  ]);
  if(interopMapping.some(id=>!curriculumIndex.some(c=>c.id===id)))throw Error('Interop mapping references an unknown curriculum concept');
  function interopPlain(value){return value!==null&&typeof value==='object'&&!Array.isArray(value)&&
    (Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null);}
  function interopOptions(value,keys){
    if(!interopPlain(value)||Reflect.ownKeys(value).some(k=>typeof k!=='string'||!keys.includes(k)))throw new TypeError('Invalid interoperability options');
    // Snapshot only own enumerable data properties: no inherited overrides or
    // getters that return different validation/selection values on reread.
    const result=Object.create(null);for(const k of Reflect.ownKeys(value)){
      const d=Object.getOwnPropertyDescriptor(value,k);if(!d||!d.enumerable||!Object.hasOwn(d,'value'))throw new TypeError('Expected enumerable data properties');result[k]=d.value;
    }return result;
  }
  function interopDenseArray(value,max){
    if(!Array.isArray(value)||value.length>max||Reflect.ownKeys(value).length!==value.length+1)throw new TypeError('Expected bounded dense JSON array');
    const result=[];for(let i=0;i<value.length;i++){
      const d=Object.getOwnPropertyDescriptor(value,String(i));if(!d||!d.enumerable||!Object.hasOwn(d,'value'))throw new TypeError('Expected dense array data properties');result.push(d.value);
    }return result;
  }
  function interopExport(options={}){
    const {stage='beginner',maxLesson=12}=interopOptions(options,['stage','maxLesson']);
    if(!['beginner','expanded'].includes(stage)||!cfLesson(maxLesson))throw new TypeError('Invalid curriculum export scope');
    const anchors=curriculumCatalogue({stage}).filter(q=>q.lesson<=maxLesson&&!content.isRetired(q.id));
    const lessons=curriculumLessons().filter(l=>l.lesson<=maxLesson).map(l=>({lesson:l.lesson,label:l.label,
      concepts:l.concepts.map(c=>({id:c.id,label:c.label,anchors:anchors.filter(q=>q.concept===c.id).map(q=>({id:q.id,skill:q.skill,stage:q.stage,format:q.format}))}))}));
    return {schemaVersion:interopSchemaVersion,curriculum:interopCurriculum,curriculumVersion:'1.0.0',engineVersion:version,stage,maxLesson,
      counts:{lessons:lessons.length,concepts:lessons.reduce((n,l)=>n+l.concepts.length,0),anchors:anchors.length},lessons};
  }
  function interopContextMapping(){return {mappingVersion:'1.0.0',curriculum:interopCurriculum,conceptIds:[...interopMapping]};}
  function interopValidateContext(raw){
    const keys=['schemaVersion','mappingVersion','selectionCount','conceptIds','limitations'];
    const req=interopOptions(raw,keys);
    if(Object.keys(req).length!==keys.length||keys.some(k=>!Object.hasOwn(req,k))||req.schemaVersion!=='1.0.0'||req.mappingVersion!=='1.0.0'||
      !Number.isInteger(req.selectionCount)||req.selectionCount<0||req.selectionCount>12||!Array.isArray(req.conceptIds)||req.conceptIds.length>interopMapping.length||
      !Array.isArray(req.limitations)||req.limitations.length!==contextLimitations.length)throw new TypeError('Unsupported or malformed context request v1');
    const conceptIds=interopDenseArray(req.conceptIds,interopMapping.length),limitations=interopDenseArray(req.limitations,contextLimitations.length);
    if(new Set(conceptIds).size!==conceptIds.length||conceptIds.some(id=>typeof id!=='string'||!interopMappingIds.has(id))||
      (req.selectionCount===0)!==(conceptIds.length===0)||conceptIds.length>2*req.selectionCount||
      limitations.some((v,i)=>v!==contextLimitations[i]))throw new TypeError('Context request does not match supported mapping v1');
    return {schemaVersion:'1.0.0',mappingVersion:'1.0.0',selectionCount:req.selectionCount,conceptIds:conceptIds.sort(),limitations:[...contextLimitations]};
  }
  function interopPlanContext(history,request,options={}){
    const validated=interopValidateContext(request);
    const opts=interopOptions(options,['stage','lesson','now','reviews','reserved','limit','newLimit']);
    // Recompute with current host state; the returned plan does not authorize
    // any exercise, or reserve, credit or schedule a target.
    return readingBridgePlan(history,{...opts,concepts:validated.conceptIds});
  }
  const interop=Object.freeze({exportCurriculum:interopExport,contextMapping:interopContextMapping,validateContextRequest:interopValidateContext,planContext:interopPlanContext});
  // 0.28: opt-in, manually reviewed bidirectional context reinforcement.
  // Route membership expresses a practice association, NOT equivalence of
  // skills, automatic diagnosis, transfer evidence or learner mastery.
  const reinforcementRows=[
    ['distance',2,'Demostrativos de lugar: あそこ',['@kf:g1.l02.location.2'],['@kf:cf.p270.dialogue.station-directions.q2']],
    ['routine-nonpast',3,'Acciones en no pasado cortés',['@kf:g1.l03.polite-verbs.2'],['@kf:cf.p270.grammar.school-routine.r1']],
    ['routine-negative',3,'Negativo cortés de verbos',['@kf:g1.l03.polite-verbs.1','@kf:g1.l03.polite-verbs.3','@kf:verb.taberu.polite-negative'],['@kf:cf.p270.grammar.school-routine.p1']],
    ['past-affirmative',4,'Acciones pasadas afirmativas',['@kf:g1.l04.past-polite.1','@kf:g1.l04.past-polite.3'],['@kf:cf.p270.dialogue.yesterday-library.q1']],
    ['past-negative',4,'Pasado negativo cortés',['@kf:g1.l04.past-polite.4','@kf:verb.nomu.polite-past-negative'],['@kf:cf.p270.grammar.library-past.r1','@kf:cf.p270.grammar.library-past.p1','@kf:cf.p270.dialogue.yesterday-library.q2']],
    ['te-mu',6,'Forma て de verbos en む',['@kf:g1.l06.te-form.2','@kf:verb.nomu.te'],['@kf:cf.p270.grammar.cafe-request.p1']],
    ['ongoing-recognition',7,'Reconocer acciones en curso',['@kf:g1.l07.progressive.1'],['@kf:cf.p270.grammar.home-progressive.r1','@kf:cf.p270.dialogue.home-phone.q1','@kf:cf.p270.dialogue.home-phone.q2']],
    ['ongoing-production',7,'Producir una acción en curso cortés',['@kf:g1.l07.progressive.3'],['@kf:cf.p270.grammar.home-progressive.p1']]
  ].map(([id,lesson,focus,foundations,contexts])=>cfFreeze({id,lesson,focus,foundations,contexts}));
  const reinforcementItems=new Map();
  for(const route of reinforcementRows)for(const [kind,ids] of [['foundation',route.foundations],['context',route.contexts]])for(const id of ids){
    const exercise=exam.item(id);
    if(!exercise||content.isRetired(id)||exercise.lesson!==route.lesson||exercise.stage!=='beginner'||reinforcementItems.has(id)||(kind==='context')!==id.startsWith('@kf:cf.p270.'))throw Error('Invalid contextual reinforcement route: '+route.id+' / '+id);
    reinforcementItems.set(id,{exercise,kind});
  }
  const reinforcementCatalogue=()=>reinforcementRows.map(r=>({...r,foundations:[...r.foundations],contexts:[...r.contexts]}));
  const reinforceLimitations=Object.freeze([
    'Explicit editorial associations between related, distinct exercises; not a diagnosis of a misconception or proof of transfer.',
    'Only recent practice outcomes guide this proposal. Exams and exposures do not create or clear practice weakness.',
    'No response text, learner credit, reservation or scheduling is written. Recompute with current host state before practice.'
  ]);
  // Only read the relevant own data fields. Other history fields, including
  // free-text responses, are never accessed or copied into the proposal.
  function reinforcementEvent(raw,known,now,retention=false){
    if(!interopPlain(raw))return null;
    const event=Object.create(null);
    for(const key of ['id','kind','x','time','ok','rate','assisted','method','exam']){
      const d=Object.getOwnPropertyDescriptor(raw,key);
      if(d){if(!d.enumerable||!Object.hasOwn(d,'value'))return null;event[key]=d.value;}
    }
    const {id,kind,x,time,ok,rate,assisted,method,exam:examination}=event,item=known.get(x);
    if(!identifier(id)||!item||!Number.isSafeInteger(time)||time<0||time>now||!(['answer','exposure'].includes(kind)||retention&&kind==='skip'))return null;
    if(kind==='exposure'||kind==='skip')return {id,x,time,outcome:'exposure'};
    if(typeof ok!=='boolean'||(method!==undefined&&method!=='kf-'+item.exercise.skill)||
       (assisted!==undefined&&typeof assisted!=='boolean')||(examination!==undefined&&typeof examination!=='boolean')||
       (rate!==undefined&&!['again','hard','good','easy'].includes(rate)))return null;
    if(examination===true)return {id,x,time,outcome:retention&&!ok?'exam-incorrect':'exposure'};
    // Contradictory/legacy success is deliberately not clean evidence.
    const outcome=!ok?(rate===undefined||rate==='again'?'incorrect':'unconfirmed'):rate==='again'?'unconfirmed':assisted===true||rate==='hard'?'assisted':
      ['good','easy'].includes(rate)||rate===undefined&&assisted===false?'clean':'unconfirmed';
    return {id,x,time,outcome};
  }
  function reinforcementObservation(history,known,now){
    const byId=new Map(),conflicts=new Set(),conflictAt=new Map(),seen=new Set();
    function quarantine(e){seen.add(e.x);conflictAt.set(e.x,Math.max(conflictAt.get(e.x)??-1,e.time));}
    for(const raw of interopDenseArray(history,50000)){
      const e=reinforcementEvent(raw,known,now);if(!e)continue;
      if(conflicts.has(e.id)){quarantine(e);continue;}
      const previous=byId.get(e.id);
      if(previous&&(previous.x!==e.x||previous.time!==e.time||previous.outcome!==e.outcome)){
        // Conflicting sync IDs must not resurrect an earlier failure or make
        // a previously exposed target appear fresh. Retain uncertainty until
        // an independent later valid practice observation supersedes it.
        quarantine(previous);quarantine(e);byId.delete(e.id);conflicts.add(e.id);continue;
      }
      if(!previous)byId.set(e.id,e);
    }
    const latest=new Map();
    for(const e of byId.values()){
      seen.add(e.x);if(e.outcome==='exposure')continue;
      const last=latest.get(e.x);
      if(!last||e.time>last.time)latest.set(e.x,{time:e.time,outcome:e.outcome});
      else if(e.time===last.time&&e.outcome!==last.outcome)latest.set(e.x,{time:e.time,outcome:'unconfirmed'});
    }
    for(const [x,time] of conflictAt)if(!latest.has(x)||latest.get(x).time<=time)latest.set(x,{time,outcome:'unconfirmed'});
    return {latest,seen,conflicts:conflicts.size};
  }
  function reinforcementPlan(history,options={}){
    const o=interopOptions(options,['stage','lesson','now','reviews','reserved','limit','newLimit']);
    const {stage='beginner',lesson=12,now=Date.now(),reviews={},reserved=[],limit=6,newLimit:requestedNewLimit}=o;
    // Validate before deriving a default: Math.min on an untrusted object
    // would otherwise execute its valueOf coercion hook.
    if(!['beginner','expanded'].includes(stage)||!cfLesson(lesson)||!Number.isSafeInteger(now)||now<0||
       !Number.isInteger(limit)||limit<1||limit>8||!(interopPlain(reviews)||reviews instanceof Map))throw new TypeError('Invalid contextual reinforcement bounds');
    const newLimit=requestedNewLimit===undefined?Math.min(3,limit):requestedNewLimit;
    if(!Number.isInteger(newLimit)||newLimit<0||newLimit>limit)throw new TypeError('Invalid contextual reinforcement bounds');
    const reservedIds=interopDenseArray(reserved,10000);
    if(reservedIds.some(id=>!identifier(id)))throw new TypeError('Invalid contextual reinforcement reservations');
    const blocked=new Set(reservedIds),routes=reinforcementRows.filter(r=>r.lesson<=lesson);
    const known=new Map(routes.flatMap(r=>[...r.foundations,...r.contexts].map(id=>[id,reinforcementItems.get(id)])));
    // Deduplicate across every known route, not only the requested lesson.
    const evidence=reinforcementObservation(history,reinforcementItems,now),{latest,seen}=evidence;
    const activeRoutes=new Set(),pool=[],eligible=new Set(),states={reserved:new Set(),waiting:new Set(),unavailable:new Set(),recovered:new Set()};
    function reviewState(id){
      let has,review;
      if(reviews instanceof Map){has=Map.prototype.has.call(reviews,id);if(has)review=Map.prototype.get.call(reviews,id);}
      else{const d=Object.getOwnPropertyDescriptor(reviews,id);has=!!d;if(has&&d.enumerable&&Object.hasOwn(d,'value'))review=d.value;}
      if(!has)return seen.has(id)?{reason:'unavailable'}:{reason:'new',due:now};
      const d=interopPlain(review)?Object.getOwnPropertyDescriptor(review,'due'):null;
      if(!d?.enumerable||!Object.hasOwn(d,'value')||!Number.isSafeInteger(d.value)||d.value<0)return {reason:'unavailable'};
      return d.value>now?{reason:'waiting'}:{reason:'due',due:d.value};
    }
    const weak=last=>last&&last.time>=now-30*DAY_MS&&['incorrect','assisted'].includes(last.outcome);
    for(const route of routes){
      for(const [sources,targets,targetKind] of [[route.foundations,route.contexts,'context'],[route.contexts,route.foundations,'foundation']]){
        for(const sourceId of sources){
          const source=latest.get(sourceId);if(!weak(source))continue;
          activeRoutes.add(route.id);
          for(const id of targets){
            if(blocked.has(id)){states.reserved.add(id);continue;}
            const last=latest.get(id);
            if(last?.outcome==='clean'&&last.time>=source.time){states.recovered.add(id);continue;}
            const state=reviewState(id);if(!['new','due'].includes(state.reason)){states[state.reason].add(id);continue;}
            const e=known.get(id).exercise;eligible.add(id);
            pool.push({routeId:route.id,sourceId,id,targetKind,lesson:route.lesson,skill:e.skill,
              outcome:source.outcome,reason:state.reason,time:source.time,due:state.due});
          }
        }
      }
    }
    // Recent unassisted failures first, then assisted; respect due/new and
    // choose at most one target per route to avoid a narrowly repetitive plan.
    const cmp=(a,b)=>a<b?-1:a>b?1:0;
    pool.sort((a,b)=>Number(b.outcome==='incorrect')-Number(a.outcome==='incorrect')||b.time-a.time||
      Number(b.reason==='due')-Number(a.reason==='due')||a.due-b.due||a.lesson-b.lesson||
      cmp(a.routeId,b.routeId)||cmp(a.id,b.id)||cmp(a.sourceId,b.sourceId));
    const selected=[],usedRoutes=new Set(),usedIds=new Set();let newCount=0;
    for(const row of pool){
      if(selected.length>=limit)break;
      if(usedRoutes.has(row.routeId)||usedIds.has(row.id)||row.reason==='new'&&newCount>=newLimit)continue;
      usedRoutes.add(row.routeId);usedIds.add(row.id);newCount+=Number(row.reason==='new');
      const {time,due,...proposal}=row;selected.push(proposal);
    }
    // Counts describe unique target IDs. An eligible target is not also
    // counted as blocked if another weak source has a newer observation.
    const counted=new Set(eligible),counts=Object.fromEntries(Object.entries(states).map(([name,ids])=>{let count=0;for(const id of ids)if(!counted.has(id)){counted.add(id);count++;}return [name+'Count',count];}));
    return {schemaVersion:'1.0.0',stage,lesson,openRoutes:activeRoutes.size,available:eligible.size,newCount,
      ...counts,conflictingEvents:evidence.conflicts,selected,limitations:[...reinforceLimitations]};
  }
  const reinforcement=Object.freeze({catalogue:reinforcementCatalogue,plan:reinforcementPlan});
  // 0.29: a separate read-only contextual assessment on the 25 existing
  // curated route targets. No modification of the immutable 144 anchors.
  const contextualLimitations=Object.freeze([
    'Distinct foundation and context targets in eight editorial routes, not formal examination, proficiency or proof of transfer.',
    'Delayed evidence requires prior clean practice on that exact target and an elapsed interval without recorded exposure anywhere in its route.',
    'Exams, exposures, ambiguous simultaneous records and sync conflicts cannot award clean delayed evidence. Unlogged exposure remains unknown.',
    'No raw responses, event identifiers, review timestamps, learner credit or scheduling changes are returned.'
  ]);
  const contextPlanLimitations=Object.freeze([
    'Previously clean contextual targets only; a due schedule and elapsed route interval are required.',
    'Suggestions are not assessment results, reservations or grades. Recompute with current host state before practice.'
  ]);
  function contextScope(stage,lesson,now){
    if(!['beginner','expanded'].includes(stage)||!cfLesson(lesson)||!Number.isSafeInteger(now)||now<0)throw new TypeError('Invalid contextual assessment scope');
    return reinforcementRows.filter(r=>r.lesson<=lesson);
  }
  // Normalize all known route events before scoping so duplicate IDs cannot
  // escape detection across lessons. Quarantine every conflicting timestamp
  // instead of allowing an ambiguous copy to contribute an opportunity.
  // 0.30.1: a credible mapped encounter with malformed grade metadata is
  // not invisible. Preserve its exposure and uncertainty without scoring.
  // Legacy reinforcement and assessment APIs keep their original normalizer.
  function retentionEvent(raw,known,now){
    const normalized=reinforcementEvent(raw,known,now,true);
    if(normalized){
      if(normalized.outcome==='incorrect'&&Object.getOwnPropertyDescriptor(raw,'assisted')?.value===true)
        normalized.outcome='assisted';
      return normalized;
    }
    if(!interopPlain(raw))return null;
    const fields=Object.create(null);
    for(const k of ['id','kind','x','time']){
      const d=Object.getOwnPropertyDescriptor(raw,k);
      if(!d?.enumerable||!Object.hasOwn(d,'value'))return null;
      fields[k]=d.value;
    }
    const {id,kind,x,time}=fields;
    if(!known.has(x)||!identifier(id)||!['answer','exposure','skip'].includes(kind)||!Number.isSafeInteger(time)||time<0||time>now)return null;
    return {id,x,time,outcome:kind==='answer'?'unconfirmed':'exposure'};
  }
  function contextTimeline(history,now,known=reinforcementItems,normalize=retentionEvent,strictSameTime=false,mergeExposureOnly=false){
    const events=new Map(),conflicts=new Set(),byItem=new Map();
    function add(e,outcome=e.outcome){
      if(!byItem.has(e.x))byItem.set(e.x,new Map());
      const times=byItem.get(e.x);
      if(!times.has(e.time))times.set(e.time,new Set());
      else if(strictSameTime&&!(mergeExposureOnly&&outcome==='exposure'&&times.get(e.time).size===1&&times.get(e.time).has('exposure')))times.get(e.time).add('conflict'); // distinct canonical identities at the same target/time
      times.get(e.time).add(outcome);
    }
    for(const raw of interopDenseArray(history,50000)){
      const e=normalize(raw,known,now,true);
      if(!e)continue;
      if(conflicts.has(e.id)){add(e,'conflict');continue;}
      const prior=events.get(e.id);
      if(prior&&(prior.x!==e.x||prior.time!==e.time||prior.outcome!==e.outcome)){
        events.delete(e.id);conflicts.add(e.id);add(prior,'conflict');add(e,'conflict');continue;
      }
      if(!prior)events.set(e.id,e);
    }
    for(const e of events.values())add(e);
    return {byItem,conflictingEvents:conflicts.size};
  }
  const contextHorizonRows=()=>Object.fromEntries(assessmentHorizons.map(d=>[d,{attempts:0,successes:0,current:false,eligible:false}]));
  function contextAssessmentState(history,{stage,lesson,now},strictSameTime=false){
    const routes=contextScope(stage,lesson,now),timeline=contextTimeline(history,now,strictSameTime?strictEvidenceKnown:reinforcementItems,retentionEvent,strictSameTime,strictSameTime);
    const rows=[],routeRows=[],routeExposure=new Map();let ambiguousBuckets=0;
    for(const route of routes){
      const ids=[...route.foundations,...route.contexts],states=new Map(),routeTimes=new Map();
      for(const id of ids){
        const {exercise,kind}=reinforcementItems.get(id);
        states.set(id,{id,routeId:route.id,lesson:route.lesson,kind,skill:exercise.skill,state:'unseen',attempts:0,observations:0,horizons:contextHorizonRows()});
        for(const [time,outcomes] of timeline.byItem.get(id)||[]){
          if(!routeTimes.has(time))routeTimes.set(time,new Map());
          routeTimes.get(time).set(id,outcomes);
        }
      }
      // A mapped concept cue interrupts elapsed time without becoming a
      // scored route target. Historical standalone evaluation is unchanged.
      if(strictSameTime)for(const id of strictCueIds.get(competencyRouteConcept[route.id])||[])for(const [time,outcomes] of timeline.byItem.get(id)||[]){
        if(!routeTimes.has(time))routeTimes.set(time,new Map());routeTimes.get(time).set(id,outcomes);
      }
      let lastExposure=null;
      for(const [time,group] of [...routeTimes].sort((a,b)=>a[0]-b[0])){
        // When related items share a timestamp there is no trustworthy
        // chronological separation; either answer may follow another cue.
        const interval=lastExposure===null||group.size>1?0:time-lastExposure;
        for(const [id,outcomes] of group){
          const row=states.get(id);if(!row)continue;row.observations++;
          if(row.state==='unseen')row.state='exposed';
          const ambiguous=outcomes.size!==1||outcomes.has('conflict');
          if(ambiguous){
            ambiguousBuckets++;row.state='unconfirmed';
            for(const h of Object.values(row.horizons))h.current=false;
            continue;
          }
          const outcome=outcomes.values().next().value;
          if(outcome==='exposure')continue;
          if(outcome==='exam-incorrect'||outcome==='unconfirmed'){
            // Failed exam or uninterpretable grade is not a scored practice
            // attempt; it invalidates stale clean evidence until reacquired.
            row.state='unconfirmed';
            for(const h of Object.values(row.horizons))h.current=false;
            continue;
          }
          // Independent opportunity requires previous clean practice of
          // this exact item, not just another item in its route.
          if(row.state==='clean'&&['clean','incorrect'].includes(outcome))for(const days of assessmentHorizons)if(interval>=days*DAY_MS){
            const h=row.horizons[days];h.attempts++;
            if(outcome==='clean'){h.successes++;h.current=true;}
          }
          row.attempts++;row.state=outcome;
          if(outcome!=='clean')for(const h of Object.values(row.horizons))h.current=false;
        }
        lastExposure=time;
      }
      routeExposure.set(route.id,lastExposure);
      for(const row of states.values()){
        for(const days of assessmentHorizons)row.horizons[days].eligible=row.state==='clean'&&lastExposure!==null&&now-lastExposure>=days*DAY_MS;
        rows.push(row);
      }
      const foundations=route.foundations.map(id=>states.get(id)),contexts=route.contexts.map(id=>states.get(id));
      routeRows.push({id:route.id,lesson:route.lesson,pairedClean:foundations.some(r=>r.state==='clean')&&contexts.some(r=>r.state==='clean'),
        foundations:summarizeContextAssessment(foundations),contexts:summarizeContextAssessment(contexts)});
    }
    return {rows,routeRows,routeExposure,conflictingEvents:timeline.conflictingEvents,ambiguousBuckets};
  }
  function summarizeContextAssessment(rows){
    return {available:rows.length,observed:rows.filter(r=>r.observations>0).length,practiced:rows.filter(r=>r.attempts>0).length,
      clean:rows.filter(r=>r.state==='clean').length,weak:rows.filter(r=>['incorrect','assisted'].includes(r.state)).length,
      unconfirmed:rows.filter(r=>r.state==='unconfirmed').length,
      horizons:Object.fromEntries(assessmentHorizons.map(d=>[d,{observed:rows.filter(r=>r.horizons[d].attempts>0).length,
        confirmed:rows.filter(r=>r.horizons[d].current).length,eligible:rows.filter(r=>r.horizons[d].eligible).length,
        attempts:rows.reduce((n,r)=>n+r.horizons[d].attempts,0),successes:rows.reduce((n,r)=>n+r.horizons[d].successes,0)}]))};
  }
  function contextAssessmentProfile(history,options={}){
    const {stage='beginner',lesson=12,now=Date.now()}=interopOptions(options,['stage','lesson','now']);
    const {rows,routeRows,conflictingEvents,ambiguousBuckets}=contextAssessmentState(history,{stage,lesson,now});
    const foundations=rows.filter(r=>r.kind==='foundation'),contexts=rows.filter(r=>r.kind==='context');
    return {schemaVersion:'1.0.0',stage,lesson,horizons:assessmentHorizons.slice(),pairedCleanRoutes:routeRows.filter(r=>r.pairedClean).length,
      foundations:summarizeContextAssessment(foundations),contexts:summarizeContextAssessment(contexts),
      contextSkills:Object.fromEntries(['recognition','production'].map(skill=>[skill,summarizeContextAssessment(contexts.filter(r=>r.skill===skill))])),
      conflictingEvents,ambiguousBuckets,routes:routeRows,rows,limitations:[...contextualLimitations]};
  }
  function contextAssessmentPlan(history,options={}){
    const {stage='beginner',lesson=12,now=Date.now(),horizon=7,limit=8,reviews={},reserved=[]}=interopOptions(options,['stage','lesson','now','horizon','limit','reviews','reserved']);
    if(!assessmentHorizons.includes(horizon)||!Number.isInteger(limit)||limit<1||limit>12||
       !(interopPlain(reviews)||reviews instanceof Map))throw new TypeError('Invalid contextual assessment plan bounds');
    const reservedIds=interopDenseArray(reserved,10000);
    if(reservedIds.some(id=>!identifier(id)))throw new TypeError('Invalid contextual assessment reservations');
    const {rows,routeExposure}=contextAssessmentState(history,{stage,lesson,now});
    const eligible=rows.filter(r=>r.kind==='context'&&r.horizons[horizon].eligible);
    const blocked=new Set(reservedIds),pool=[];
    let reservedCount=0,waitingCount=0,unavailableCount=0;
    for(const row of eligible){
      if(blocked.has(row.id)){reservedCount++;continue;}
      let review;
      if(reviews instanceof Map)review=Map.prototype.get.call(reviews,row.id);
      else{
        const d=Object.getOwnPropertyDescriptor(reviews,row.id);
        if(d?.enumerable&&Object.hasOwn(d,'value'))review=d.value;
      }
      const due=interopPlain(review)?Object.getOwnPropertyDescriptor(review,'due'):null;
      // These are previously practiced targets. No schedule means unknown,
      // not automatically due. Never invoke caller accessors or coercion.
      if(!due?.enumerable||!Object.hasOwn(due,'value')||!Number.isSafeInteger(due.value)||due.value<0){unavailableCount++;continue;}
      if(due.value>now){waitingCount++;continue;}
      pool.push({...row,due:due.value,exposure:routeExposure.get(row.routeId)});
    }
    const available=pool.length,selected=[],routeCounts=new Map(),lessonCounts=new Map(),skills={recognition:0,production:0};
    const count=(m,key)=>m.get(key)||0,cmp=(a,b)=>a<b?-1:a>b?1:0;
    while(pool.length&&selected.length<limit){
      pool.sort((a,b)=>count(lessonCounts,a.lesson)-count(lessonCounts,b.lesson)||
        count(routeCounts,a.routeId)-count(routeCounts,b.routeId)||skills[a.skill]-skills[b.skill]||
        a.exposure-b.exposure||a.due-b.due||a.lesson-b.lesson||cmp(a.id,b.id));
      const q=pool.shift();selected.push({id:q.id,routeId:q.routeId,lesson:q.lesson,skill:q.skill,horizon,reason:'delayed-contextual-recall'});
      routeCounts.set(q.routeId,count(routeCounts,q.routeId)+1);lessonCounts.set(q.lesson,count(lessonCounts,q.lesson)+1);skills[q.skill]++;
    }
    return {schemaVersion:'1.0.0',stage,lesson,horizon,eligible:eligible.length,available,reservedCount,waitingCount,unavailableCount,
      selected,coveredRoutes:[...routeCounts.keys()].sort(),skills,limitations:[...contextPlanLimitations]};
  }
  const contextAssessment=Object.freeze({horizons:()=>assessmentHorizons.slice(),profile:contextAssessmentProfile,plan:contextAssessmentPlan});
  // 0.30: held-out contextual probes are deliberately isolated from all
  // ordinary practice, curriculum and exam pools. Each uses two explicit
  // same-skill prerequisites rather than assuming coverage implies transfer.
  const novelDefinitions=[
    ['distance','@kf:g1.l02.location.2','@kf:cf.p270.dialogue.station-directions.q2',
      'En una tienda, preguntas por el paraguas. Te responden: かさは あそこです。 ¿Dónde está?',
      ['Allí, lejos de ambos','Aquí, junto al interlocutor','Ahí, cerca de ti'],0,
      'あそこ señala un lugar lejos de ambos interlocutores.'],
    ['routine-nonpast','@kf:g1.l03.polite-verbs.2','@kf:cf.p270.grammar.school-routine.r1',
      'Tu compañera dice: まいあさ ろくじに おちゃを のみます。 ¿Qué cuenta?',
      ['Que ayer tomó té a las seis','Que toma té a las seis cada mañana','Que nunca toma té por la mañana'],1,
      'まいあさ significa cada mañana; のみます es no pasado cortés.'],
    ['routine-negative','@kf:g1.l03.polite-verbs.3','@kf:cf.p270.grammar.school-routine.p1',
      'Hoy no ves una película. Completa solo el verbo cortés negativo no pasado de みる: きょうは えいがを ___。',
      ['みません'],null,'みる (ichidan) usa み + ません para el negativo cortés no pasado.'],
    ['past-affirmative','@kf:g1.l04.past-polite.1','@kf:cf.p270.dialogue.yesterday-library.q1',
      'Al hablar de ayer, alguien dice: きのう くつを かいました。 ¿Qué hizo?',
      ['Comprará zapatos','No compró zapatos','Compró zapatos'],2,
      'かいました es pasado cortés afirmativo de かう; きのう significa ayer.'],
    ['past-negative','@kf:g1.l04.past-polite.4','@kf:cf.p270.grammar.library-past.p1',
      'Ayer no bebiste agua. Completa solo el verbo のむ en pasado cortés negativo: きのうは みずを ___。',
      ['のみませんでした'],null,'のむ: のみ + ませんでした expresa que no se realizó la acción en el pasado.'],
    ['te-mu','@kf:verb.nomu.te','@kf:cf.p270.grammar.cafe-request.p1',
      'En una visita, ves que alguien está cansado y le pides que descanse. Completa solo la forma て de やすむ: ここで ___ ください。',
      ['やすんで'],null,'Los godan terminados en む forman て con んで; やすんでください es una petición.'],
    ['ongoing-recognition','@kf:g1.l07.progressive.1','@kf:cf.p270.grammar.home-progressive.r1',
      'Llamas a una amiga y dice: いま べんきょうしています。 ¿Qué está haciendo?',
      ['Va a estudiar mañana','Está estudiando','Ya terminó de estudiar'],1,
      'べんきょうしています describe aquí una actividad en curso: estudiar.'],
    ['ongoing-production','@kf:g1.l07.progressive.3','@kf:cf.p270.grammar.home-progressive.p1',
      'Estás hablando con un amigo en este momento. Completa solo la forma cortés て + います de はなす: いま ともだちと ___。',
      ['はなしています'],null,'はなす → はなして + います expresa aquí la actividad en curso.']
  ];
  const novelFamily=routeId=>routeId.startsWith('routine-')?'polite-nonpast':routeId.startsWith('past-')?'polite-past':
    routeId.startsWith('ongoing-')?'ongoing':routeId;
  const novelProbes=new Map(),novelKnown=new Map(reinforcementItems);
  for(const [routeId,foundation,context,prompt,answers,correct,explanation] of novelDefinitions){
    const route=reinforcementRows.find(r=>r.id===routeId),skill=correct===null?'production':'recognition';
    if(!route||!route.foundations.includes(foundation)||!route.contexts.includes(context)||
      [foundation,context].some(id=>reinforcementItems.get(id).exercise.skill!==skill))throw Error('Invalid novel probe prerequisites: '+routeId);
    const id='@kf:probe.p300.'+routeId,choices=answers.map((label,i)=>({id:'opt-'+i,label}));
    const exercise=defineExercise({id,concept:reinforcementItems.get(foundation).exercise.concept,lesson:route.lesson,stage:'beginner',skill,
      type:skill==='recognition'?'reading':'conjugation',domain:skill==='recognition'?'reading':'conjugation',difficulty:2,prompt,
      format:skill==='recognition'?'choice':'text',...(correct===null?{normalizer:'ja',answers}:{options:choices,answers:[choices[correct].id]}),
      hint:'Solo después de la primera respuesta: revisa la terminación verbal o el contexto.',explanation});
    if(exam.item(id)||novelProbes.has(id))throw Error('Novel probe leaked into existing bank: '+id);
    const item=cfFreeze({id,routeId,family:novelFamily(routeId),lesson:route.lesson,skill,foundation,context,exercise});
    novelProbes.set(id,item);novelKnown.set(id,{exercise,kind:'probe'});
  }
  // 0.34: independently authored second-situation probes. The original
  // eight probes and all ordinary banks remain byte-for-byte unchanged.
  const scenarioDefinitions=[
    ['distance','market-stall','En el mercado preguntan: りんごは どこですか。 El vendedor contesta: りんごは あそこです。 ¿Qué indica?',
      ['Las manzanas están aquí, cerca del vendedor','Las manzanas están allí, lejos de ambos','Las manzanas están ahí, cerca del comprador'],1,
      'あそこ señala un lugar lejos de ambos interlocutores.'],
    ['routine-nonpast','evening-reading','Dos vecinos hablan de su rutina. A: まいばん なんじに ほんを よみますか。 B: くじに よみます。 ¿Qué cuenta B?',
      ['Lee a las nueve cada noche','Ayer leyó a las nueve','No lee por la noche'],0,
      'まいばん establece una rutina, くじ es las nueve y よみます es no pasado cortés.'],
    ['routine-negative','cafe-drink','En una cafetería decides no tomar té hoy. Completa solo el verbo cortés negativo no pasado de のむ: きょうは おちゃを ___。',
      ['のみません'],null,'のむ es godan; su base cortés es のみ y el negativo no pasado termina en ません.'],
    ['past-affirmative','ticket-counter','Dos amigos hablan del viaje de ayer. A: きのう えきで なにを かいましたか。 B: きっぷを かいました。 ¿Qué hizo B?',
      ['No compró un billete','Comprará un billete mañana','Compró un billete'],2,
      'きっぷ es billete y かいました expresa el pasado cortés afirmativo de かう.'],
    ['past-negative','bookshop-yesterday','Ayer fuiste a una librería, pero no compraste un libro. Completa solo el verbo かう en pasado cortés negativo: きのうは ほんを ___。',
      ['かいませんでした'],null,'かう usa かい como base cortés y ませんでした para el pasado negativo.'],
    ['ongoing-production','reading-room','Te llaman mientras lees una revista. Completa solo la forma cortés て + います de よむ: いま ざっしを ___。',
      ['よんでいます'],null,'よむ es godan; よんで + います expresa aquí la actividad en curso con いま.']
  ];
  const scenarioProbes=new Map();
  for(const [routeId,scene,prompt,answers,correct,explanation] of scenarioDefinitions){
    const base=novelProbes.get('@kf:probe.p300.'+routeId);
    if(!base)throw Error('Missing scenario prerequisites: '+routeId);
    const id='@kf:probe.p340.'+routeId,skill=correct===null?'production':'recognition',
      choices=answers.map((label,i)=>({id:'opt-'+i,label}));
    if(base.skill!==skill||exam.item(id)||novelProbes.has(id)||scenarioProbes.has(id))throw Error('Invalid isolated scenario probe: '+id);
    const exercise=defineExercise({id,concept:base.exercise.concept,lesson:base.lesson,stage:'beginner',skill,
      type:skill==='recognition'?'reading':'conjugation',domain:skill==='recognition'?'reading':'conjugation',difficulty:2,prompt,
      format:skill==='recognition'?'choice':'text',...(correct===null?{normalizer:'ja',answers}:{options:choices,answers:[choices[correct].id]}),
      hint:'Solo después de la primera respuesta: revisa la situación y la forma verbal o demostrativa.',explanation});
    const item=cfFreeze({id,routeId,family:base.family,scene,lesson:base.lesson,skill,foundation:base.foundation,context:base.context,exercise});
    scenarioProbes.set(id,item);
    // New observed scenarios are cues for old family intervals, never new
    // old-probe denominators. Histories without new IDs behave identically.
    novelKnown.set(id,{exercise,kind:'probe'});
  }
  // New productive probes live in a separate catalogue; no ordinary/exam
  // enrollment and no addition to older assessment denominators.
  const productionDefinitions=[
    ['routine-negative','breakfast','En el desayuno dices que hoy no comes pan. Escribe solo el verbo cortés negativo no pasado de たべる (comer): きょうは パンを ___。',['たべません','食べません'],'たべる es ichidan: たべ + ません.','ichidan','negative-nonpast'],
    ['routine-negative','post-office','En correos dices que hoy no escribes una carta. Escribe solo el verbo cortés negativo no pasado de かく (escribir): きょうは てがみを ___。',['かきません','書きません'],'かく es godan: かき + ません.','godan-k','negative-nonpast'],
    ['past-negative','holiday-morning','Hablas de ayer: no te levantaste a las seis. Escribe solo el verbo cortés negativo pasado de おきる (levantarse): きのうは ろくじに ___。',['おきませんでした','起きませんでした'],'おきる es ichidan: おき + ませんでした.','ichidan','negative-past'],
    ['past-negative','music-yesterday','Cuentas que ayer no escuchaste música. Escribe solo el verbo cortés negativo pasado de きく (escuchar): きのうは おんがくを ___。',['ききませんでした','聞きませんでした'],'きく es godan: きき + ませんでした.','godan-k','negative-past'],
    ['te-mu','letter','Pides a alguien que lea esta carta. Escribe solo la forma て de よむ (leer): この てがみを ___ ください。',['よんで','読んで'],'よむ termina en む y forma て con んで.','godan-m','te-mu'],
    ['te-mu','directions','Indicas a un visitante que avance recto. Escribe solo la forma て de すすむ (avanzar): まっすぐ ___ ください。',['すすんで','進んで'],'すすむ termina en む y forma て con んで.','godan-m','te-mu'],
    ['ongoing-production','bus-stop','Te llaman mientras esperas el autobús. Escribe solo la forma cortés て + います de まつ (esperar): いま バスを ___。',['まっています','待っています'],'まつ forma て como まって; まっています expresa aquí una acción en curso.','godan-t','progressive'],
    ['ongoing-production','shower','Estás duchándote en este momento. Escribe solo la forma cortés て + います de あびる (ducharse): いま シャワーを ___。',['あびています','浴びています'],'あびる es ichidan: あびて + います.','ichidan','progressive']
  ];
  const productiveProbes=new Map();
  for(const [routeId,scene,prompt,answers,explanation,verbClass,target] of productionDefinitions){
    const base=novelProbes.get('@kf:probe.p300.'+routeId),id='@kf:probe.p470.'+routeId+'.'+scene;
    if(!base||base.skill!=='production'||exam.item(id)||novelProbes.has(id)||scenarioProbes.has(id)||productiveProbes.has(id))throw Error('Invalid productive probe: '+id);
    const exercise=defineExercise({id,concept:base.exercise.concept,lesson:base.lesson,stage:'beginner',skill:'production',type:'conjugation',domain:'conjugation',difficulty:2,prompt,format:'text',normalizer:'ja',answers,hint:'Solo después de la primera respuesta: revisa la clase verbal y la terminación.',explanation});
    const item=cfFreeze({id,routeId,family:base.family,scene,lesson:base.lesson,skill:'production',foundation:base.foundation,context:base.context,verbClass,target,exercise});
    productiveProbes.set(id,item);
    novelKnown.set(id,{exercise,kind:'probe'});
  }
  // Separately versioned coverage catalogue. New IDs are canonical holdout
  // outcomes, never members of the legacy novel/scenario/productive banks.
  const expandedDefinitions=[
    ['dictionary-form','g1.l08.dictionary',8,'@kf:g1.l08.dictionary.3','@kf:g1.l08.dictionary.4',[
      ['market','En el mercado: かいます (comprar). Escribe solo la forma de diccionario.', ['かう','買う'],'godan-w'],
      ['morning','En una conversación sobre la rutina: おきます (levantarse). Escribe solo la forma de diccionario.', ['おきる','起きる'],'ichidan'],
      ['weekend','Un amigo habla de sus planes: します (hacer). Escribe solo la forma de diccionario.', ['する'],'irregular-suru']]],
    ['short-negative','g1.l08.short-negative',8,'@kf:g1.l08.short-negative.3','@kf:g1.l08.short-negative.4',[
      ['library','En el club de lectura, dices informalmente que no lees. Escribe solo el negativo corto no pasado de よむ (leer).', ['よまない','読まない'],'godan-m'],
      ['shower','En casa dices informalmente que no te duchas. Escribe solo el negativo corto no pasado de あびる (ducharse).', ['あびない','浴びない'],'ichidan'],
      ['visit','Un amigo no viene hoy. Escribe solo el negativo corto no pasado de くる (venir).', ['こない','来ない'],'irregular-kuru']]],
    ['short-past-affirmative','g1.l09.short-past',9,'@kf:g1.l09.short-past.3','@kf:verb.nomu.past',[
      ['postcard','Ayer escribiste una postal. Escribe solo el pasado corto afirmativo de かく (escribir).', ['かいた','書いた'],'godan-k'],
      ['cinema','Ayer viste una película. Escribe solo el pasado corto afirmativo de みる (ver).', ['みた','見た'],'ichidan'],
      ['journey','Ayer fuiste a la estación. Escribe solo el pasado corto afirmativo de いく (ir).', ['いった','行った'],'irregular-iku']]]
  ];
  const expandedProbes=new Map(),expandedRoutes=[];
  for(const [routeId,concept,lesson,foundation,context,items] of expandedDefinitions){
    if(foundation===context||[foundation,context].some(id=>{const q=exam.item(id);return !q||q.lesson!==lesson||q.skill!=='production'||q.stage!=='beginner'||content.isRetired(id);}))throw Error('Invalid expanded prerequisite');
    const probes=[];
    for(const [scene,prompt,answers,verbClass] of items){
      const id='@kf:probe.p490.'+routeId+'.'+scene;
      if(exam.item(id)||novelProbes.has(id)||scenarioProbes.has(id)||productiveProbes.has(id)||expandedProbes.has(id))throw Error('Duplicate expanded probe');
      const exercise=defineExercise({id,concept,lesson,stage:'beginner',skill:'production',type:'conjugation',domain:'conjugation',difficulty:2,prompt,format:'text',normalizer:'ja',answers,
        hint:'Solo tras responder: revisa la clase verbal y la terminación solicitada.',explanation:'Forma revisada: '+answers[0]+'.'});
      expandedProbes.set(id,cfFreeze({id,routeId,concept,family:routeId,scene,lesson,skill:'production',foundation,context,verbClass,target:routeId,exercise}));probes.push(id);
    }
    expandedRoutes.push(cfFreeze({routeId,concept,family:routeId,lesson,skill:'production',foundation,context,probes}));
  }
  // V2 productive coverage adds four grammar routes without changing
  // p490 or any existing question/grade/denominator contract.
  const grammarProductionDefinitions=[
    ['i-adjective-inflection','g1.l05.i-adjectives',5,'@kf:g1.l05.i-adjectives.3','@kf:g1.l05.i-adjectives.4',[
      ['shop','En la tienda describes algo que no es caro. Escribe solo el negativo corto no pasado de たかい (caro).',['たかくない','高くない'],'i-negative'],
      ['weather','Dices que hoy no hace frío. Escribe solo el negativo corto no pasado de さむい (frío).',['さむくない','寒くない'],'i-negative'],
      ['meal','Ayer la comida estaba deliciosa. Escribe solo el pasado corto afirmativo de おいしい (delicioso).',['おいしかった'],'i-past'],
      ['trip','El viaje fue bueno. Escribe solo el pasado corto afirmativo de いい (bueno).',['よかった','良かった'],'i-irregular-past']]],
    ['na-adjective-use','g1.l05.na-adjectives',5,'@kf:g1.l05.na-adjectives.3','@kf:g1.l05.na-adjectives.4',[
      ['shop','Describe una tienda famosa. Usa ゆうめい (famoso) y みせ (tienda); escribe solo adjetivo + な + sustantivo, sin espacios.',['ゆうめいなみせ','有名な店'],'na-attributive'],
      ['person','Describe una persona amable. Usa しんせつ (amable) y ひと (persona); escribe solo adjetivo + な + sustantivo, sin espacios.',['しんせつなひと','親切な人'],'na-attributive'],
      ['room','La habitación estaba limpia. Escribe solo el predicado pasado cortés afirmativo de きれい (limpio), sin sujeto.',['きれいでした'],'na-polite-past'],
      ['festival','El festival era animado. Escribe solo el predicado pasado cortés afirmativo de にぎやか (animado), sin sujeto.',['にぎやかでした'],'na-polite-past']]],
    ['preference-expression','g1.l05.likes',5,'@kf:g1.l05.likes.3','@kf:g1.l05.likes.4',[
      ['lunch','Dices que te gusta el sushi. Usa すし (sushi), が y la forma cortés afirmativa de すき; escribe sin sujeto ni espacios.',['すしがすきです','寿司が好きです'],'preference-affirmative'],
      ['pets','Dices que te gustan los gatos. Usa ねこ (gato), が y la forma cortés afirmativa de すき; escribe sin sujeto ni espacios.',['ねこがすきです','猫が好きです'],'preference-affirmative'],
      ['music','Dices que te gusta la música. Usa おんがく (música), が y la forma cortés afirmativa de すき; escribe sin sujeto ni espacios.',['おんがくがすきです','音楽が好きです'],'preference-affirmative'],
      ['films','Dices que te gustan las películas. Usa えいが (película), が y la forma cortés afirmativa de すき; escribe sin sujeto ni espacios.',['えいががすきです','映画が好きです'],'preference-affirmative']]],
    ['comparison-expression','g1.l10.comparison',10,'@kf:g1.l10.comparison.3','@kf:g1.l10.comparison.4',[
      ['commute','En este trayecto el tren es más rápido que el autobús. Usa バス, でんしゃ, はやい y el patrón AよりBのほうが...です. Escribe la frase sin espacios.',['バスよりでんしゃのほうがはやいです','バスより電車のほうが速いです'],'comparison-quality'],
      ['seasons','La primavera es más cálida que el invierno. Usa ふゆ, はる, あたたかい y el patrón AよりBのほうが...です. Escribe sin espacios.',['ふゆよりはるのほうがあたたかいです','冬より春のほうが暖かいです'],'comparison-quality'],
      ['hobby','Prefieres las montañas al mar. Usa うみ, やま, すき y el patrón AよりBのほうが...です. Escribe sin sujeto ni espacios.',['うみよりやまのほうがすきです','海より山のほうが好きです'],'comparison-preference'],
      ['drink','Prefieres el café al agua. Usa みず, コーヒー, すき y el patrón AよりBのほうが...です. Escribe sin sujeto ni espacios.',['みずよりコーヒーのほうがすきです','水よりコーヒーのほうが好きです'],'comparison-preference']]]
  ];
  const grammarProductionProbes=new Map(),grammarProductionRoutes=[];
  for(const [routeId,concept,lesson,foundation,context,items] of grammarProductionDefinitions){
    if(foundation===context||[foundation,context].some(id=>{const q=exam.item(id);return !q||q.lesson!==lesson||q.skill!=='production'||q.stage!=='beginner'||q.concept!==concept||content.isRetired(id);}))throw Error('Invalid grammar production prerequisite');
    const probes=[];
    for(const [scene,prompt,answers,task] of items){
      const id='@kf:probe.p500.'+routeId+'.'+scene;
      if(exam.item(id)||novelProbes.has(id)||scenarioProbes.has(id)||productiveProbes.has(id)||expandedProbes.has(id)||grammarProductionProbes.has(id))throw Error('Duplicate grammar production probe');
      const exercise=defineExercise({id,concept,lesson,stage:'beginner',skill:'production',type:'recall',domain:'grammar',difficulty:3,prompt,format:'text',normalizer:'ja',answers,
        hint:'Solo tras responder: revisa la construcción y la terminación solicitadas.',explanation:'Forma revisada: '+answers[0]+'.'});
      grammarProductionProbes.set(id,cfFreeze({id,routeId,concept,family:routeId,scene,lesson,skill:'production',foundation,context,task,exercise}));probes.push(id);
    }
    grammarProductionRoutes.push(cfFreeze({routeId,concept,family:routeId,lesson,skill:'production',foundation,context,probes}));
  }
  // Whole-construction tasks across coherent beginner and later lesson groups.
  // Keep the 0.50 V2 route inventory and all ordinary bank IDs unchanged.
  const integratedDefinitions=[
    ['question-construction','g1.l01.questions',1,[
      ['classmate','Pregunta «¿Es médico?». Usa いしゃ y el registro cortés con partícula final; escribe solo sustantivo + cópula + partícula.',['いしゃですか','医者ですか'],'copular-question'],
      ['tourist','Pregunta «¿Es japonés?». Usa にほんじん; escribe solo sustantivo + cópula cortés + partícula.',['にほんじんですか','日本人ですか'],'copular-question'],
      ['desk','Pregunta «¿Qué es esto?». Usa これ, は, なん (qué) y la cópula cortés con か.',['これはなんですか','これは何ですか'],'wh-question'],
      ['visitor','Pregunta «¿Quién es aquella persona?». Usa あのひと, は, だれ y la cópula cortés con か.',['あのひとはだれですか','あの人はだれですか'],'wh-question']]],
    ['possession-expression','g1.l01.possession',1,[
      ['library','Escribe «mi libro»: わたし (yo), posesión con の y ほん.',['わたしのほん','私の本'],'possessive'],
      ['station','Escribe «el reloj de Tanaka»: たなかさん y とけい con の.',['たなかさんのとけい','田中さんの時計'],'possessive'],
      ['home','Escribe «el coche de mi madre»: はは y くるま con の.',['ははのくるま','母の車'],'possessive'],
      ['class','Escribe «la mochila del profesor»: せんせい y かばん con の.',['せんせいのかばん','先生のかばん'],'possessive']]],
    ['nominal-negation-addition','g1.l02.negation',2,[
      ['museum','Di «no es una escuela». Usa がっこう y la negación cortés ではありません; solo predicado.',['がっこうではありません','学校ではありません'],'nominal-negative'],
      ['clinic','Di «no es médico». Usa いしゃ y la negación cortés conversacional じゃないです; solo predicado.',['いしゃじゃないです','医者じゃないです'],'nominal-negative'],
      ['class','Di «yo también soy estudiante». Usa わたし, も, がくせい y cópula cortés.',['わたしもがくせいです','私も学生です'],'additive'],
      ['shopping','Di «esto también es un libro». Usa これ, も, ほん y cópula cortés.',['これもほんです','これも本です'],'additive']]],
    ['permission-request','g1.l06.permission',6,[
      ['desk','Pide permiso para sentarte: usa すわる y la construcción て + もいいですか; solo verbo y terminación.',['すわってもいいですか','座ってもいいですか'],'permission'],
      ['museum','Pide permiso para sacar una foto: usa とる y la construcción て + もいいですか; solo verbo y terminación.',['とってもいいですか','撮ってもいいですか'],'permission'],
      ['room','Pide que cierren: usa しめる y la construcción て + ください; solo verbo y terminación.',['しめてください','閉めてください'],'request'],
      ['office','Pide que escriban: usa かく y la construcción て + ください; solo verbo y terminación.',['かいてください','書いてください'],'request']]],
    ['superlative-change','g1.l10.superlative-change',10,[
      ['shop','Expresa «el más barato» como predicado cortés con いちばん y やすい. Sin sujeto.',['いちばんやすいです','一番安いです'],'superlative'],
      ['transport','Expresa «el más rápido» como predicado cortés con いちばん y はやい (velocidad). Sin sujeto.',['いちばんはやいです','一番速いです'],'superlative'],
      ['weather','Expresa «se volvió frío» usando さむい y なる en pasado cortés. Solo predicado.',['さむくなりました','寒くなりました'],'i-change'],
      ['library','Expresa «se volvió silencioso» usando しずか y なる en pasado cortés. Solo predicado.',['しずかになりました','静かになりました'],'na-change']]],
    ['intention-tsumori','g1.l10.intention',10,[
      ['vacation','Expresa «tengo intención de viajar». Usa りょこうする y つもりです; solo predicado.',['りょこうするつもりです','旅行するつもりです'],'affirmative-intention'],
      ['evening','Expresa «tengo intención de volver a casa». Usa かえる (regresar) y つもりです; solo predicado.',['かえるつもりです','帰るつもりです'],'affirmative-intention'],
      ['budget','Expresa «tengo intención de no comprar». Usa かう en negativo corto y つもりです; solo predicado.',['かわないつもりです','買わないつもりです'],'negative-intention'],
      ['weekend','Expresa «tengo intención de no trabajar». Usa はたらく en negativo corto y つもりです; solo predicado.',['はたらかないつもりです','働かないつもりです'],'negative-intention']]],
    ['desire-tai','g1.l11.desire',11,[
      ['restaurant','Expresa «quiero beber». Usa のむ y la forma afirmativa no pasada cortés de たい; solo predicado.',['のみたいです','飲みたいです'],'affirmative-desire'],
      ['music','Expresa «quiero escuchar». Usa きく (escuchar) y la forma afirmativa no pasada cortés de たい; solo predicado.',['ききたいです','聞きたいです'],'affirmative-desire'],
      ['morning','Expresa «no quiero levantarme». Usa おきる y たい en negativo no pasado cortés; solo predicado.',['おきたくないです','起きたくないです'],'negative-desire'],
      ['journey','Expresa «quería ir». Usa いく y たい en pasado afirmativo cortés; solo predicado.',['いきたかったです','行きたかったです'],'past-desire']]],
    ['examples-tari','g1.l11.examples',11,[
      ['home','Di «hago cosas como leer y escribir». Usa よむ y かく, en ese orden, con たり y cierre cortés no pasado. Sin objetos, espacios ni coma.',['よんだりかいたりします','読んだり書いたりします'],'tari-nonpast'],
      ['sport','Di «hago cosas como nadar y correr». Usa およぐ y はしる, en ese orden, con たり y cierre cortés no pasado. Sin espacios ni coma.',['およいだりはしったりします','泳いだり走ったりします'],'tari-nonpast'],
      ['travel','Di «hice cosas como comprar y sacar fotos». Usa かう y とる (fotografiar), en ese orden, con たり y cierre cortés pasado. Solo verbos, sin espacios ni coma.',['かったりとったりしました','買ったり撮ったりしました'],'tari-past'],
      ['weekend','Di «hice cosas como descansar y dormir». Usa やすむ y ねる, en ese orden, con たり y cierre cortés pasado. Sin espacios ni coma.',['やすんだりねたりしました','休んだり寝たりしました'],'tari-past']]],
    ['experience-koto','g1.l11.experience',11,[
      ['travel','Expresa «he viajado alguna vez». Usa りょこうする, su pasado corto y ことがあります. Solo predicado.',['りょこうしたことがあります','旅行したことがあります'],'past-experience'],
      ['pool','Expresa «he nadado alguna vez». Usa およぐ, su pasado corto y ことがあります. Solo predicado.',['およいだことがあります','泳いだことがあります'],'past-experience'],
      ['music','Expresa «nunca he cantado». Usa うたう, su pasado corto y ことがありません. Solo predicado.',['うたったことがありません','歌ったことがありません'],'negative-experience'],
      ['restaurant','Expresa «nunca he cocinado». Usa りょうりする, su pasado corto y ことがありません. Solo predicado.',['りょうりしたことがありません','料理したことがありません'],'negative-experience']]],
    ['explanation-n','g1.l12.explanation',12,[
      ['weather','Explica «es que hace frío». Usa さむい y la terminación explicativa cortés contraída んです. Solo predicado.',['さむいんです','寒いんです'],'i-explanation'],
      ['study','Explica «es que estudio». Usa べんきょうする y んです. Solo predicado.',['べんきょうするんです','勉強するんです'],'verb-explanation'],
      ['room','Explica «es que es silencioso». Usa しずか y la terminación explicativa cortés contraída con な. Solo predicado.',['しずかなんです','静かなんです'],'na-explanation'],
      ['schedule','Explica «es que es domingo». Usa にちようび y la terminación explicativa cortés contraída con な. Solo predicado.',['にちようびなんです','日曜日なんです'],'noun-explanation']]],
    ['advice-excess','g1.l12.advice',12,[
      ['health','Aconseja «es mejor descansar». Usa やすむ en pasado corto y ほうがいいです. Solo predicado.',['やすんだほうがいいです','休んだほうがいいです','休んだ方がいいです'],'affirmative-advice'],
      ['road','Aconseja «es mejor no correr». Usa はしる en negativo corto y ほうがいいです. Solo predicado.',['はしらないほうがいいです','走らないほうがいいです','走らない方がいいです'],'negative-advice'],
      ['lunch','Expresa «comí demasiado». Usa たべる + すぎる en pasado cortés. Solo predicado.',['たべすぎました','食べすぎました'],'verb-excess'],
      ['shop','Expresa «es demasiado caro». Usa たかい + すぎる en presente cortés. Solo predicado.',['たかすぎます','高すぎます'],'adjective-excess']]],
    ['obligation-no-need','g1.l12.obligation',12,[
      ['office','Expresa «tengo que escribir». Usa かく + la construcción de obligación cortés なければなりません. Solo predicado.',['かかなければなりません','書かなければなりません'],'obligation'],
      ['school','Expresa «tengo que estudiar». Usa べんきょうする + la construcción de obligación cortés なくてはいけません. Solo predicado.',['べんきょうしなくてはいけません','勉強しなくてはいけません'],'obligation'],
      ['holiday','Expresa «no hace falta comprar». Usa かう + なくてもいいです. Solo predicado.',['かわなくてもいいです','買わなくてもいいです'],'no-need'],
      ['meeting','Expresa «no hace falta venir». Usa くる + なくてもいいです. Solo predicado.',['こなくてもいいです','来なくてもいいです'],'no-need']]]
  ];
  const integratedProbes=new Map(),integratedRoutes=[];
  for(const [routeId,concept,lesson,items] of integratedDefinitions){
    const foundation='@kf:'+concept+'.3',context='@kf:'+concept+'.4',probes=[];
    if([foundation,context].some(id=>{const q=exam.item(id);return !q||q.skill!=='production'||q.lesson!==lesson||q.concept!==concept||q.stage!=='beginner'||content.isRetired(id)}))throw Error('Integrated prerequisite mismatch');
    for(const [scene,prompt,answers,task] of items){
      const id='@kf:probe.p510.'+routeId+'.'+scene;
      if(exam.item(id)||novelProbes.has(id)||scenarioProbes.has(id)||productiveProbes.has(id)||expandedProbes.has(id)||grammarProductionProbes.has(id)||integratedProbes.has(id))throw Error('Duplicate integrated probe');
      const exercise=defineExercise({id,concept,lesson,stage:'beginner',skill:'production',type:'recall',domain:'grammar',difficulty:3,prompt,format:'text',normalizer:'ja',answers,hint:'Solo tras responder: revisa la construcción solicitada.',explanation:'Forma revisada: '+answers[0]+'.'});
      integratedProbes.set(id,cfFreeze({id,routeId,concept,family:routeId,scene,lesson,skill:'production',foundation,context,task,exercise}));probes.push(id);
    }
    integratedRoutes.push(cfFreeze({routeId,concept,family:routeId,lesson,skill:'production',foundation,context,probes}));
  }
  const allHoldoutProbes=()=>[...novelProbes.values(),...scenarioProbes.values(),...productiveProbes.values()];
  const findHoldout=id=>novelProbes.get(id)??scenarioProbes.get(id)??productiveProbes.get(id)??expandedProbes.get(id)??grammarProductionProbes.get(id)??integratedProbes.get(id);
  const novelLimitations=Object.freeze([
    'Eight held-out editorial probes, not a standardized transfer test or JLPT score.',
    'A qualifying first recorded independent answer needs clean same-skill prerequisites and a recorded family-wide exposure gap; unlogged exposure is unknown.',
    'Any prior recorded probe exposure consumes novelty; repeated practice never changes first-outcome evidence.',
    'Opt-in suggestions and outcome-only summaries; no automatic credit, reservation or scheduling.'
  ]);
  const novelCatalog=()=>[...novelProbes.values()].map(({exercise,...row})=>({...row}));
  const novelItem=id=>novelProbes.has(id)?JSON.parse(JSON.stringify(novelProbes.get(id).exercise)):null;
  function novelQuestion(id){
    const p=novelProbes.get(id);if(!p)return null;
    const {exercise:e}=p;
    return {id:e.id,lesson:e.lesson,skill:e.skill,format:e.format,prompt:e.prompt,...(e.options?{options:e.options.map(o=>({...o}))}:{})};
  }
  function novelGrade(id,response,options={}){
    const p=novelProbes.get(id),{assisted}=interopOptions(options,['assisted']);
    if(!p||typeof assisted!=='boolean')throw new TypeError('Known probe and explicit assistance flag required');
    return gradeExercise(p.exercise,response,{assisted});
  }
  function novelEvent(raw,known,now){
    const e=retentionEvent(raw,known,now);
    if(!e||!novelProbes.has(e.x))return e;
    if(['clean','incorrect'].includes(e.outcome)){
      // For a new holdout result require explicit unassisted reporting,
      // not a legacy success or unknown assistance flag.
      const d=Object.getOwnPropertyDescriptor(raw,'assisted');
      if(d?.value===true)e.outcome='assisted';
      else if(d?.value!==false)e.outcome='unconfirmed';
    }
    return e;
  }
  const novelHorizons=(interval)=>assessmentHorizons.filter(d=>interval>=d*DAY_MS);
  function novelState(history,{stage,lesson,now},strictConceptCues=false,includeDelay=false){
    contextScope(stage,lesson,now);
    const timeline=contextTimeline(history,now,strictConceptCues?strictEvidenceKnown:novelKnown,novelEvent,true,strictConceptCues),rows=[];
    for(const probe of novelProbes.values()){
      if(probe.lesson>lesson)continue;
      const familyRoutes=reinforcementRows.filter(r=>novelFamily(r.id)===probe.family),times=new Map(),states=new Map();
      const familyIds=[...familyRoutes.flatMap(r=>[...r.foundations,...r.contexts]),...allHoldoutProbes().filter(p=>p.family===probe.family).map(p=>p.id)];
      if(strictConceptCues)for(const id of strictCueIds.get(competencyRouteConcept[probe.routeId])||[])if(!familyIds.includes(id))familyIds.push(id);
      for(const id of familyIds){
        for(const [time,outcomes] of timeline.byItem.get(id)||[]){
          if(!times.has(time))times.set(time,new Map());
          times.get(time).set(id,outcomes);
        }
      }
      let last=null,firstOutcome='unseen',qualifiedHorizons=[],observations=0;
      const ready=()=>states.get(probe.foundation)==='clean'&&states.get(probe.context)==='clean';
      for(const [time,group] of [...times].sort((a,b)=>a[0]-b[0])){
        const target=group.get(probe.id),interval=last===null||group.size>1?0:time-last;
        // Evaluate the probe before updating same-time prerequisite records.
        if(target){
          observations++;
          if(observations===1){
            firstOutcome=target.size!==1||target.has('conflict')?'unconfirmed':target.values().next().value;
            if(firstOutcome==='exam-incorrect')firstOutcome='exposure';
            if(ready()&&['clean','incorrect'].includes(firstOutcome))qualifiedHorizons=novelHorizons(interval);
          }
        }
        for(const [id,outcomes] of group){
          if(id===probe.id)continue;
          const outcome=outcomes.size!==1||outcomes.has('conflict')?'unconfirmed':outcomes.values().next().value;
          if(outcome==='exposure')continue;
          states.set(id,outcome==='exam-incorrect'?'unconfirmed':outcome);
        }
        last=time;
      }
      const eligibleHorizons=observations===0&&ready()&&last!==null?novelHorizons(now-last):[];
      rows.push({id:probe.id,routeId:probe.routeId,family:probe.family,lesson:probe.lesson,skill:probe.skill,observations,firstOutcome,
        qualifiedHorizons,eligibleHorizons,...(includeDelay?{preparedElapsedMs:observations===0&&ready()&&last!==null?now-last:null}:{})});
    }
    return {rows,conflictingEvents:timeline.conflictingEvents};
  }
  function novelSummary(rows){
    return {available:rows.length,seen:rows.filter(r=>r.observations>0).length,
      horizons:Object.fromEntries(assessmentHorizons.map(d=>[d,{eligible:rows.filter(r=>r.eligibleHorizons.includes(d)).length,
        attempted:rows.filter(r=>r.qualifiedHorizons.includes(d)).length,passed:rows.filter(r=>r.qualifiedHorizons.includes(d)&&r.firstOutcome==='clean').length}]))};
  }
  function novelProfile(history,options={}){
    const {stage='beginner',lesson=12,now=Date.now()}=interopOptions(options,['stage','lesson','now']);
    const {rows,conflictingEvents}=novelState(history,{stage,lesson,now});
    return {schemaVersion:'1.0.0',stage,lesson,horizons:[...assessmentHorizons],totals:novelSummary(rows),
      skills:Object.fromEntries(['recognition','production'].map(skill=>[skill,novelSummary(rows.filter(r=>r.skill===skill))])),
      conflictingEvents,rows,limitations:[...novelLimitations]};
  }
  function novelPlan(history,options={}){
    const {stage='beginner',lesson=12,now=Date.now(),horizon=7,limit=4,reserved=[]}=interopOptions(options,['stage','lesson','now','horizon','limit','reserved']);
    if(!assessmentHorizons.includes(horizon)||!Number.isInteger(limit)||limit<1||limit>8)throw new TypeError('Invalid novel assessment plan bounds');
    const ids=interopDenseArray(reserved,10000);
    if(ids.some(id=>!identifier(id)))throw new TypeError('Invalid reservations');
    const blocked=new Set(ids),{rows}=novelState(history,{stage,lesson,now});
    // Reservations are exposure risks for the entire related family, regardless
    // of which generation of holdout or mapped practice created them.
    const eligible=rows.filter(r=>r.eligibleHorizons.includes(horizon)),pool=eligible.filter(r=>![...holdoutFamilyIds.get(r.family)].some(id=>blocked.has(id)));
    const selected=[],lessons=new Map(),families=new Set(),skills={recognition:0,production:0},available=pool.length;
    const cmp=(a,b)=>a<b?-1:a>b?1:0;
    while(pool.length&&selected.length<limit){
      pool.sort((a,b)=>(lessons.get(a.lesson)||0)-(lessons.get(b.lesson)||0)||skills[a.skill]-skills[b.skill]||a.lesson-b.lesson||cmp(a.id,b.id));
      const q=pool.shift();if(families.has(q.family))continue;families.add(q.family);selected.push({id:q.id,routeId:q.routeId,family:q.family,lesson:q.lesson,skill:q.skill,horizon,reason:'first-recorded-context-probe'});
      lessons.set(q.lesson,(lessons.get(q.lesson)||0)+1);skills[q.skill]++;
    }
    return {schemaVersion:'1.0.0',stage,lesson,horizon,eligible:eligible.length,available,reservedCount:eligible.length-available,
      selected,skills,limitations:[...novelLimitations]};
  }
  const novelAssessment=Object.freeze({catalogue:novelCatalog,item:novelItem,question:novelQuestion,grade:novelGrade,profile:novelProfile,plan:novelPlan});
  // New opt-in portable contracts. The existing interop API and old histories
  // are intentionally untouched. These are validators, not authentication.
  const stackUuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  const stackId=x=>typeof x==='string'&&x.length===36&&stackUuid.test(x);
  const stackTime=x=>Number.isSafeInteger(x)&&x>=0;
  function stackExact(raw,keys){
    const value=interopOptions(raw,keys);
    if(Object.keys(value).length!==keys.length||keys.some(k=>!Object.hasOwn(value,k)))throw new TypeError('Missing portable contract fields');
    return value;
  }
  function validateHandoff(raw){
    const e=stackExact(raw,['schemaVersion','kind','requestId','createdAt','source','curriculum','curriculumVersion','context']);
    if(e.schemaVersion!=='1.0.0'||e.kind!=='practice-context'||!stackId(e.requestId)||!stackTime(e.createdAt)||
      !['reader','game'].includes(e.source)||e.curriculum!==interopCurriculum||e.curriculumVersion!=='1.0.0')throw new TypeError('Invalid practice handoff');
    return {schemaVersion:'1.0.0',kind:'practice-context',requestId:e.requestId,createdAt:e.createdAt,source:e.source,
      curriculum:interopCurriculum,curriculumVersion:'1.0.0',context:interopValidateContext(e.context)};
  }
  // Snapshot only fields that the existing planner reads. Reject incompatible
  // copies before its historical first-copy behavior can pick an arbitrary one.
  function handoffHistory(history,now,strictAnchors=true){
    const anchors=new Map(curriculumCatalogue({stage:'expanded'}).map(q=>[q.id,q]));
    const keys=['id','kind','x','time','ok','rate','assisted','exam','method'],byId=new Map(),rows=[];
    for(const raw of interopDenseArray(history,50000)){
      if(raw===null)continue;
      if(!interopPlain(raw))throw new TypeError('Invalid host history record');
      const e={};
      for(const key of keys){
        const d=Object.getOwnPropertyDescriptor(raw,key);
        if(!d)continue;
        if(!d.enumerable||!Object.hasOwn(d,'value')||
          (d.value!==null&&!['undefined','string','number','boolean'].includes(typeof d.value)))throw new TypeError('Invalid host history data property');
        e[key]=d.value;
      }
      if(e.kind==='skip')e.kind='exposure'; // no answer, but logged exposure
      const anchor=anchors.get(e.x);
      if(strictAnchors&&anchor&&['answer','exposure'].includes(e.kind)){
        if(!identifier(e.id)||!stackTime(e.time)||e.time>now||
          e.kind==='answer'&&(typeof e.ok!=='boolean'||(e.method!==undefined&&e.method!=='kf-'+anchor.skill)||
          (e.assisted!==undefined&&typeof e.assisted!=='boolean')||(e.exam!==undefined&&typeof e.exam!=='boolean')||
          (e.rate!==undefined&&(!['again','hard','good','easy'].includes(e.rate)||e.ok===(e.rate==='again')))))
          throw new TypeError('Unreconciled anchor history');
      }
      if(typeof e.id==='string'&&e.id.length){
        // Fixed key order; undefined and missing fields have the same legacy
        // meaning. No JSON coercion of nonfinite numbers.
        const f=keys.map(k=>e[k]),prior=byId.get(e.id);
        if(prior){
          if(!f.every((x,i)=>Object.is(x,prior[i])))throw new TypeError('Conflicting host history identity');
          continue;
        }
        byId.set(e.id,f);
      }
      rows.push(e);
    }
    return rows;
  }
  function handoffOptions(options){
    const o=interopOptions(options,['stage','lesson','now','reviews','reserved','limit','newLimit']);
    if(Object.hasOwn(o,'now')&&!stackTime(o.now))throw new TypeError('Invalid host clock');
    if(Object.hasOwn(o,'reserved'))o.reserved=interopDenseArray(o.reserved,10000);
    if(Object.hasOwn(o,'reviews')){
      const reviews=o.reviews;
      if(!(reviews instanceof Map||interopPlain(reviews)))throw new TypeError('Invalid host reviews');
      // Only canonical anchor reviews affect this planner. Do not enumerate
      // or read other host values (including free text or accessors).
      const copy=Object.create(null);
      for(const q of curriculumCatalogue({stage:'expanded'})){
        let r,has=false;
        if(reviews instanceof Map){has=Map.prototype.has.call(reviews,q.id);if(has)r=Map.prototype.get.call(reviews,q.id);}
        else{
          const d=Object.getOwnPropertyDescriptor(reviews,q.id);
          if(d){if(!d.enumerable||!Object.hasOwn(d,'value'))throw new TypeError('Invalid host review property');has=true;r=d.value;}
        }
        if(!has)continue;
        if(!interopPlain(r)){copy[q.id]=null;continue;}
        const due=Object.getOwnPropertyDescriptor(r,'due');
        if(due&&(!due.enumerable||!Object.hasOwn(due,'value')))throw new TypeError('Invalid review due property');
        copy[q.id]={due:due?.value};
      }
      o.reviews=copy;
    }
    return o;
  }
  function planHandoff(history,raw,options={}){
    const e=validateHandoff(raw),opts=handoffOptions(options);
    opts.now=opts.now??Date.now();
    const proposal=interopPlanContext(handoffHistory(history,opts.now),e.context,opts);
    return {schemaVersion:'1.0.0',kind:'practice-proposal',requestId:e.requestId,proposal};
  }
  // New event envelopes only: do not reinterpret, migrate or reject legacy
  // stored histories. Active ordinary targets and separate holdouts are pinned.
  const portableOrdinary=new Map([...starterExercises('expanded'),...curriculumCatalogue({stage:'expanded'}),...advanced.catalogue({stage:'expanded'})]
    .filter(q=>!content.isRetired(q.id)).map(q=>[q.id,q]));
  const readingCueKnown=new Map(interopMapping.map(concept=>{
    const c=curriculumIndex.find(x=>x.id===concept),id='@kf:cue.reader.'+concept;
    return [id,Object.freeze({id,concept,lesson:c.lesson,stage:'beginner',skill:'recognition'})];
  }));
  const portableLimits=Object.freeze({handoffHistory:50000,outcomeBatch:2048});
  function canonicalOutcome(raw,now){
    const e=stackExact(raw,['schemaVersion','kind','curriculum','curriculumVersion','stage','lesson','purpose','event']);
    if(e.schemaVersion!=='1.0.0'||e.kind!=='learning-outcome'||e.curriculum!==interopCurriculum||e.curriculumVersion!=='1.0.0'||
      !['beginner','expanded'].includes(e.stage)||!cfLesson(e.lesson)||!['practice','exam','holdout'].includes(e.purpose))throw new TypeError('Invalid outcome envelope');
    const event=interopOptions(e.event,['id','kind','x','time','ok','rate','assisted']);
    if(!stackId(event.id)||!['answer','exposure','skip'].includes(event.kind)||typeof event.x!=='string'||!stackTime(event.time)||event.time>now)
      throw new TypeError('Invalid outcome identity or clock');
    const probe=findHoldout(event.x),readerCue=readingCueKnown.get(event.x),bundle=decodeBundleCue(event.x),q=probe?.exercise??portableOrdinary.get(event.x)??readerCue??bundle;
    if(bundle&&(event.kind!=='exposure'||e.purpose!=='practice'||e.stage!=='beginner'||e.lesson!==bundle.lesson))throw new TypeError('Integrated bundle permits one canonical exposure only');
    if(readerCue&&(event.kind!=='exposure'||e.purpose!=='practice'))throw new TypeError('Reader cues permit exposure only');
    if(!q||Boolean(probe)!==(e.purpose==='holdout')||(e.purpose==='exam'&&!currentExamIds.has(q.id))||
      (q.lesson??1)>e.lesson||e.stage==='beginner'&&q.stage!=='beginner')throw new TypeError('Outcome target outside declared scope or purpose');
    const base={id:event.id,kind:event.kind,x:event.x,time:event.time===0?0:event.time};
    if(event.kind==='answer'){
      if(Object.keys(event).length!==7||typeof event.ok!=='boolean'||typeof event.assisted!=='boolean'||
         !(event.ok?(event.assisted?event.rate==='hard':['good','easy'].includes(event.rate)):event.rate==='again'))
        throw new TypeError('Inconsistent outcome grade or assistance');
      Object.assign(base,{ok:event.ok,rate:event.rate,assisted:event.assisted});
    }else if(Object.keys(event).length!==4)throw new TypeError('Exposure or skip must not include a grade');
    return {envelope:{schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:interopCurriculum,curriculumVersion:'1.0.0',
      stage:e.stage,lesson:e.lesson,purpose:e.purpose,event:base},
      historyEvent:base.kind==='answer'?{...base,method:'kf-'+q.skill,exam:e.purpose==='exam'}:{...base,kind:'exposure'}};
  }
  function validateOutcome(raw,options={}){
    const {now=Date.now()}=interopOptions(options,['now']);
    if(!stackTime(now))throw new TypeError('Invalid host clock');
    return canonicalOutcome(raw,now).envelope;
  }
  function normalizeOutcomeBatch(batch,options={}){
    const {now=Date.now()}=interopOptions(options,['now']);
    if(!stackTime(now))throw new TypeError('Invalid host clock');
    const records=new Map();let duplicates=0;
    for(const raw of interopDenseArray(batch,portableLimits.outcomeBatch)){
      const item=canonicalOutcome(raw,now),id=item.envelope.event.id,prior=records.get(id);
      if(prior){
        if(JSON.stringify(prior.envelope)!==JSON.stringify(item.envelope))throw new TypeError('Conflicting portable outcome identity');
        duplicates++;continue;
      }
      records.set(id,item);
    }
    const sorted=[...records.values()].sort((a,b)=>a.historyEvent.time-b.historyEvent.time||(a.historyEvent.id<b.historyEvent.id?-1:a.historyEvent.id>b.historyEvent.id?1:0));
    return {schemaVersion:'1.0.0',events:sorted.map(r=>r.historyEvent),duplicates};
  }
  // Host-owned per-learner ledger: no I/O, no authorization, no silent eviction.
  const OUTCOME_LEDGER_LIMIT=50000;
  function emptyOutcomeLedger(){
    return {schemaVersion:'1.0.0',kind:'outcome-ledger',outcomes:[]};
  }
  function readOutcomeLedger(previous,now){
    const ledger=stackExact(previous,['schemaVersion','kind','outcomes']);
    if(ledger.schemaVersion!=='1.0.0'||ledger.kind!=='outcome-ledger')throw new TypeError('Invalid outcome ledger');
    const records=new Map();
    for(const raw of interopDenseArray(ledger.outcomes,OUTCOME_LEDGER_LIMIT)){
      const item=canonicalOutcome(raw,now),id=item.envelope.event.id;
      if(records.has(id))throw new TypeError('Duplicate identity in persisted ledger');
      records.set(id,item);
    }
    return records;
  }
  const compareOutcomeRecords=(a,b)=>a.historyEvent.time-b.historyEvent.time||(a.historyEvent.id<b.historyEvent.id?-1:a.historyEvent.id>b.historyEvent.id?1:0);
  function historyFromLedger(previous,options={}){
    const {now=Date.now()}=interopOptions(options,['now']);
    if(!stackTime(now))throw new TypeError('Invalid host clock');
    return [...readOutcomeLedger(previous,now).values()].sort(compareOutcomeRecords).map(x=>x.historyEvent);
  }
  function reconcileOutcomeBatch(previous,batch,options={}){
    const {now=Date.now()}=interopOptions(options,['now']);
    if(!stackTime(now))throw new TypeError('Invalid host clock');
    const records=readOutcomeLedger(previous,now),additions=[];let duplicates=0;
    const identical=(a,b)=>JSON.stringify(a.envelope)===JSON.stringify(b.envelope);
    for(const raw of interopDenseArray(batch,portableLimits.outcomeBatch)){
      const item=canonicalOutcome(raw,now),id=item.envelope.event.id,prior=records.get(id);
      if(prior){
        if(!identical(prior,item))throw new TypeError('Conflicting portable outcome identity');
        duplicates++;continue;
      }
      if(records.size>=OUTCOME_LEDGER_LIMIT)throw new RangeError('Outcome ledger capacity exceeded');
      records.set(id,item);additions.push(item);
    }
    return {schemaVersion:'1.0.0',ledger:{schemaVersion:'1.0.0',kind:'outcome-ledger',outcomes:[...records.values()].sort(compareOutcomeRecords).map(x=>x.envelope)},
      events:additions.sort(compareOutcomeRecords).map(x=>x.historyEvent),duplicates};
  }
  function contractInfo(){
    return {schemaVersion:'1.0.0',curriculum:interopCurriculum,curriculumVersion:'1.0.0',mapping:interopContextMapping(),
      handoffVersion:'1.0.0',outcomeVersion:'1.0.0',currentExamBank:currentBank,limits:{...portableLimits,outcomeLedger:OUTCOME_LEDGER_LIMIT}};
  }
  // Compatibility is explicit and descriptive; it never authenticates the
  // running binary, authorizes a host, or changes the existing v1 handoff.
  const bridgeContractKeys=['course','contextRequest','practiceHandoff','reader','gamePack','grammarV1','grammarV2','dialogue'];
  const bridgeVersion=x=>typeof x==='string'&&x.length<=20&&!/[^0-9.]/u.test(x)&&/^[0-9]{1,6}\.[0-9]{1,6}\.[0-9]{1,6}$/u.test(x);
  const bridgeIdentifier=x=>typeof x==='string'&&x.length>=1&&x.length<=80&&!/[^a-z0-9.-]/u.test(x)&&/^[a-z0-9]/u.test(x);
  function checkBridgeManifest(raw,options){
    const {engineVersion,transport}=stackExact(options,['engineVersion','transport']);
    if(!bridgeVersion(engineVersion)||!['reader','game'].includes(transport))throw new TypeError('Explicit bridge engine pin and transport required');
    const m=stackExact(raw,['schemaVersion','kind','engine','engineVersion','curriculumVersion','mapping','contracts','limits']);
    if(m.schemaVersion!=='1.0.0'||m.kind!=='bridge-consumer-manifest'||m.engine!=='kotobabridge'||!bridgeVersion(m.engineVersion)||!bridgeVersion(m.curriculumVersion))throw new TypeError('Unsupported bridge manifest');
    const map=stackExact(m.mapping,['mappingVersion','curriculum','conceptIds']),contracts=stackExact(m.contracts,bridgeContractKeys),limits=stackExact(m.limits,['handoffBytes']);
    const ids=interopDenseArray(map.conceptIds,64);
    if(!bridgeVersion(map.mappingVersion)||!bridgeIdentifier(map.curriculum)||!ids.length||new Set(ids).size!==ids.length||!ids.every(bridgeIdentifier)||!bridgeContractKeys.every(key=>bridgeVersion(contracts[key]))||!Number.isSafeInteger(limits.handoffBytes)||limits.handoffBytes<1||limits.handoffBytes>1048576)throw new TypeError('Invalid bridge manifest metadata');
    const issues=[];
    if(m.engineVersion!==engineVersion)issues.push('engine-version');
    if(m.curriculumVersion!=='1.0.0'||map.curriculum!==interopCurriculum)issues.push('curriculum');
    if(map.mappingVersion!=='1.0.0')issues.push('mapping-version');
    if(ids.length!==interopMapping.length||ids.some(id=>!interopMappingIds.has(id)))issues.push('mapping-membership');
    if(contracts.contextRequest!=='1.0.0')issues.push('context-request');
    if(contracts.practiceHandoff!=='1.0.0')issues.push('practice-handoff');
    if(transport==='reader'&&(contracts.course!=='1.0.0'||contracts.reader!=='1.0.0'))issues.push('reader');
    if(transport==='game'&&contracts.gamePack!=='1.0.0')issues.push('game-pack');
    if(limits.handoffBytes!==4096)issues.push('handoff-limit');
    return {schemaVersion:'1.0.0',transport,expectedEngineVersion:engineVersion,actualEngineVersion:m.engineVersion,compatible:issues.length===0,issues};
  }
  // Explicit negotiation before consuming a handoff or reading learner state.
  // This is a compatibility check, not authentication or a grant of credit.
  function planCompatibleHandoff(history,rawHandoff,manifest,options){
    return planCheckedHandoff(history,rawHandoff,manifest,options);
  }
  function planCheckedHandoff(history,rawHandoff,manifest,options,maximumCreatedAt){
    const {engineVersion,transport,practice}=stackExact(options,['engineVersion','transport','practice']);
    if(!bridgeVersion(engineVersion)||!['reader','game'].includes(transport)||!interopPlain(practice))throw new TypeError('Explicit bridge engine pin, transport and practice options required');
    const unavailable=(reason,compatibility=null)=>({schemaVersion:'1.0.0',status:'unavailable',reason,compatibility,proposal:null});
    let compatibility;
    try{compatibility=checkBridgeManifest(manifest,{engineVersion,transport});}
    catch(e){if(!(e instanceof TypeError))throw e;return unavailable('invalid-manifest');}
    if(!compatibility.compatible)return unavailable('incompatible-manifest',compatibility);
    let handoff;
    try{handoff=validateHandoff(rawHandoff);}
    catch(e){if(!(e instanceof TypeError||e instanceof RangeError))throw e;return unavailable('invalid-handoff',compatibility);}
    if(handoff.source!==transport)return unavailable('transport-mismatch',compatibility);
    if(maximumCreatedAt!==undefined&&handoff.createdAt>maximumCreatedAt)return unavailable('invalid-handoff',compatibility);
    return {schemaVersion:'1.0.0',status:'ready',reason:null,compatibility,proposal:planHandoff(history,handoff,practice)};
  }
  // Editorial preview intentionally has no learner history/schedule/reservation
  // inputs. A v1 reader handoff remains a topic suggestion, never a grade.
  function planEditorialHandoff(rawHandoff,manifest,options){
    const {engineVersion,stage='beginner',lesson=12,now,limit=4}=interopOptions(options,['engineVersion','stage','lesson','now','limit']);
    contextScope(stage,lesson,now);
    if(!bridgeVersion(engineVersion)||!Number.isInteger(limit)||limit<1||limit>6)throw new TypeError('Invalid editorial preview bounds');
    return planCheckedHandoff([],rawHandoff,manifest,{engineVersion,transport:'reader',practice:{stage,lesson,now,limit,newLimit:limit}},now);
  }
  // Unified, read-only competence evidence. Stable curriculum anchors,
  // curated routes and held-out probes are disjoint denominators, not one score.
  const competencyRouteConcept=Object.freeze({
    distance:'g1.l02.location','routine-nonpast':'g1.l03.polite-verbs','routine-negative':'g1.l03.polite-verbs',
    'past-affirmative':'g1.l04.past-polite','past-negative':'g1.l04.past-polite',
    'te-mu':'g1.l06.te-form','ongoing-recognition':'g1.l07.progressive','ongoing-production':'g1.l07.progressive',
    'dictionary-form':'g1.l08.dictionary','short-negative':'g1.l08.short-negative','short-past-affirmative':'g1.l09.short-past',
    'i-adjective-inflection':'g1.l05.i-adjectives','na-adjective-use':'g1.l05.na-adjectives','preference-expression':'g1.l05.likes','comparison-expression':'g1.l10.comparison'
  });
  const competencyAnchors=new Map(curriculumCatalogue({stage:'expanded'}).map(q=>[q.id,{exercise:q}]));
  const competencyKnown=new Map([...reinforcementItems,...novelKnown,...competencyAnchors]);
  for(const route of reinforcementRows){
    const c=competencyRouteConcept[route.id];
    if(!c||!curriculumIndex.some(q=>q.id===c&&q.lesson===route.lesson)||
       !route.foundations.some(id=>competencyAnchors.get(id)?.exercise.concept===c)||
       route.foundations.some(id=>competencyAnchors.has(id)&&competencyAnchors.get(id).exercise.concept!==c))
      throw Error('Unreconciled competency route mapping: '+route.id);
  }
  function competencyCatalogue(options={}){
    const {stage='beginner',lesson=12}=interopOptions(options,['stage','lesson']);
    const anchors=assessmentScope(stage,lesson,0);
    return curriculumIndex.filter(c=>c.lesson<=lesson).map(c=>{
      const routes=reinforcementRows.filter(r=>competencyRouteConcept[r.id]===c.id);
      const routeIds=routes.map(r=>r.id),a=anchors.filter(q=>q.concept===c.id);
      return {id:c.id,lesson:c.lesson,label:c.label,anchors:a.map(q=>({id:q.id,skill:q.skill})),
        routeIds,contexts:routes.flatMap(r=>r.contexts.map(id=>({id,skill:reinforcementItems.get(id).exercise.skill,routeId:r.id}))),
        holdouts:[...novelProbes.values()].filter(p=>routeIds.includes(p.routeId)).map(p=>({id:p.id,skill:p.skill,routeId:p.routeId}))};
    });
  }
  function competencyEvent(raw,known,now){
    const e=retentionEvent(raw,known,now);
    if(e&&competencyAnchors.has(e.x)&&['clean','incorrect'].includes(e.outcome)&&
       Object.getOwnPropertyDescriptor(raw,'assisted')?.value!==false)e.outcome='unconfirmed';
    return e;
  }
  function competencyAnchorState(c,timeline,now,strictConceptCues=false){
    const rows=c.anchors.map(a=>({id:a.id,skill:a.skill,state:'unseen',attempts:0,observations:0,horizons:contextHorizonRows()}));
    const states=new Map(rows.map(r=>[r.id,r]));
    const relevant=new Set([...states.keys(),...c.routeIds.flatMap(id=>{
      const r=reinforcementRows.find(x=>x.id===id);return [...r.foundations,...r.contexts];
    }),...c.holdouts.map(h=>h.id),...[...scenarioProbes.values(),...productiveProbes.values()].filter(p=>c.routeIds.includes(p.routeId)).map(p=>p.id)]);
    if(strictConceptCues)for(const id of strictCueIds.get(c.id)||[])relevant.add(id);
    const times=new Map();let last=null,ambiguous=0;
    for(const id of relevant)for(const [time,outcomes] of timeline.byItem.get(id)||[]){
      if(!times.has(time))times.set(time,new Map());times.get(time).set(id,outcomes);
    }
    for(const [time,group] of [...times].sort((a,b)=>a[0]-b[0])){
      const interval=last===null||group.size>1?0:time-last;
      for(const [id,outcomes] of group){
        const row=states.get(id);if(!row)continue;
        row.observations++;if(row.state==='unseen')row.state='exposed';
        if(outcomes.size!==1||outcomes.has('conflict')){
          ambiguous++;row.state='unconfirmed';for(const h of Object.values(row.horizons))h.current=false;continue;
        }
        const outcome=outcomes.values().next().value;
        if(outcome==='exposure')continue;
        if(outcome==='unconfirmed'||outcome==='exam-incorrect'){
          row.state='unconfirmed';for(const h of Object.values(row.horizons))h.current=false;continue;
        }
        if(row.state==='clean'&&['clean','incorrect'].includes(outcome))for(const d of assessmentHorizons)if(interval>=d*DAY_MS){
          const h=row.horizons[d];h.attempts++;
          if(outcome==='clean'){h.successes++;h.current=true;}
        }
        row.attempts++;row.state=outcome;
        if(outcome!=='clean')for(const h of Object.values(row.horizons))h.current=false;
      }
      last=time;
    }
    for(const row of rows)for(const d of assessmentHorizons)row.horizons[d].eligible=row.state==='clean'&&last!==null&&now-last>=d*DAY_MS;
    return {rows,ambiguous};
  }
  function competencyProfile(history,options={}){
    const scope=interopOptions(options,['stage','lesson','now']);
    return competencyEvidence(history,scope);
  }
  function competencyEvidence(history,{stage='beginner',lesson=12,now=Date.now()},strictSameTime=false){
    if(!stackTime(now))throw new TypeError('Invalid host clock');
    const catalogue=competencyCatalogue({stage,lesson});
    // A single data-only snapshot ensures identical source data for every
    // dimension; replay conflicts fail the whole view rather than looking clean.
    const snapshot=handoffHistory(history,now,false).map(e=>{
      // Legacy good/again without a recorded assistance flag was accepted
      // by the standalone contextual evaluator. The unified view requires
      // explicitly independent observations in all three dimensions.
      // Project only credible known answers to an unconfirmed observation,
      // not storage changes or fabricated incorrect grades.
      const normalized=retentionEvent(e,competencyKnown,now);
      if(normalized&&['clean','incorrect'].includes(normalized.outcome)&&e.assisted!==false)
        return {...e,ok:undefined};
      return e;
    });
    const timeline=contextTimeline(snapshot,now,strictSameTime?strictEvidenceKnown:competencyKnown,competencyEvent,strictSameTime,strictSameTime);
    const contextual=contextAssessmentState(snapshot,{stage,lesson,now},strictSameTime),novel=novelState(snapshot,{stage,lesson,now},strictSameTime);
    const contextRows=contextual.rows.filter(r=>r.kind==='context');
    const aggregate=(a,c,h)=>Object.fromEntries(['recognition','production'].map(skill=>[skill,{
      foundation:summarizeContextAssessment(a.filter(r=>r.skill===skill)),
      context:summarizeContextAssessment(c.filter(r=>r.skill===skill)),
      holdout:novelSummary(h.filter(r=>r.skill===skill))
    }]));
    let ambiguousBuckets=0;const anchorRows=[];
    const concepts=catalogue.map(c=>{
      const {rows,ambiguous}=competencyAnchorState(c,timeline,now,strictSameTime);ambiguousBuckets+=ambiguous;anchorRows.push(...rows);
      const context=contextRows.filter(r=>c.routeIds.includes(r.routeId)),holdout=novel.rows.filter(r=>c.routeIds.includes(r.routeId));
      return {id:c.id,lesson:c.lesson,label:c.label,routeIds:c.routeIds,skills:aggregate(rows,context,holdout)};
    });
    return {schemaVersion:'1.0.0',stage,lesson,horizons:[...assessmentHorizons],concepts,
      skills:aggregate(anchorRows,contextRows,novel.rows),ambiguousAnchorBuckets:ambiguousBuckets,
      limitations:['Foundation, context and held-out evidence have separate denominators; zero available means not assessed, not failed.',
        'Recognition and production are separate; an observation is not proficiency or a JLPT score.',
        'Independent evidence across all dimensions requires explicit unaided outcomes; foundation intervals use mapped concept-wide cues, context and holdout retain route/family rules.',
        'Read-only data from trusted host history; no grades, schedules, persistence or automatic credit are written.']};
  }
  const competency=Object.freeze({catalogue:competencyCatalogue,profile:competencyProfile});
  const scenarioLimitations=Object.freeze([
    'Six isolated everyday probes, not a standardized proficiency or JLPT score.',
    'A first qualified outcome needs explicit unaided clean same-skill prerequisites and a recorded family/concept-wide exposure gap; unlogged exposure is unknown.',
    'Any prior recorded encounter consumes novelty; duplicate identity conflicts reject the whole view and simultaneous related events cannot qualify.',
    'Read-only suggestions and outcome evidence; no automatic credit, reservation, scheduling or persistence.'
  ]);
  const scenarioCatalogue=()=>[...scenarioProbes.values()].map(({exercise,...row})=>({...row,concept:competencyRouteConcept[row.routeId]}));
  function scenarioQuestion(id){
    const p=scenarioProbes.get(id);if(!p)return null;
    const {exercise:e}=p;
    return {id:e.id,lesson:e.lesson,skill:e.skill,format:e.format,prompt:e.prompt,...(e.options?{options:e.options.map(o=>({...o}))}:{})};
  }
  function scenarioGrade(id,response,options={}){
    const p=scenarioProbes.get(id),{assisted}=interopOptions(options,['assisted']);
    if(!p||typeof assisted!=='boolean')throw new TypeError('Known scenario probe and explicit assistance flag required');
    return gradeExercise(p.exercise,response,{assisted});
  }
  // Existing mapped anchors, current ordinary targets with the canonical
  // concept, curated route targets, and both generations of holdouts are
  // recorded cues. Preserve source evidence and never read raw responses.
  const scenarioKnown=new Map([...portableOrdinary].map(([id,exercise])=>[id,{exercise}]));
  for(const [id,value] of novelKnown)scenarioKnown.set(id,value);
  const holdoutFamilyIds=new Map();
  for(const probe of allHoldoutProbes()){
    const concept=competencyRouteConcept[probe.routeId],ids=new Set();
    for(const [id,q] of portableOrdinary)if(q.concept===concept)ids.add(id);
    for(const route of reinforcementRows)if(novelFamily(route.id)===probe.family)for(const id of [...route.foundations,...route.contexts])ids.add(id);
    for(const p of allHoldoutProbes())if(p.family===probe.family)ids.add(p.id);
    const family=holdoutFamilyIds.get(probe.family)??new Set();
    for(const id of ids)family.add(id);
    holdoutFamilyIds.set(probe.family,family);
  }
  const scenarioFamilyIds=new Map([...scenarioProbes.values()].map(p=>[p.family,holdoutFamilyIds.get(p.family)]));
  const scenarioRelated=new Set([...scenarioFamilyIds.values()].flatMap(ids=>[...ids]));
  function scenarioState(history,{stage,lesson,now},strictConceptCues=false,includeDelay=false){
    contextScope(stage,lesson,now);
    // Reject conflicting IDs across the whole host snapshot, including
    // unrelated known/unknown targets. Do not silently drop corrupt mapped
    // encounters, or turn a previously observed probe into a novel one.
    const snapshot=handoffHistory(history,now,false),byItem=new Map();
    for(const raw of snapshot){
      if(!(strictConceptCues?strictScenarioRelated:scenarioRelated).has(raw.x))continue;
      if(!identifier(raw.id)||!stackTime(raw.time)||raw.time>now||!['answer','exposure','skip'].includes(raw.kind))throw new TypeError('Unreconciled scenario history');
      const e=retentionEvent(raw,scenarioKnown,now);
      if(!e)throw new TypeError('Unreconciled scenario encounter');
      if(['clean','incorrect'].includes(e.outcome)&&(raw.assisted!==false||!(e.outcome==='clean'?['good','easy'].includes(raw.rate):raw.rate==='again')))e.outcome='unconfirmed';
      if(!byItem.has(e.x))byItem.set(e.x,[]);
      byItem.get(e.x).push(e);
    }
    const rows=[];
    for(const probe of scenarioProbes.values()){
      if(probe.lesson>lesson)continue;
      const times=new Map(),states=new Map();
      for(const id of (strictConceptCues?strictScenarioFamilies:scenarioFamilyIds).get(probe.family))for(const e of byItem.get(id)||[]){
        if(!times.has(e.time))times.set(e.time,[]);
        times.get(e.time).push(e);
      }
      let last=null,firstOutcome='unseen',qualifiedHorizons=[],observations=0;
      const ready=()=>states.get(probe.foundation)==='clean'&&states.get(probe.context)==='clean';
      for(const [time,events] of [...times].sort((a,b)=>a[0]-b[0])){
        const target=events.filter(e=>e.x===probe.id);
        const interval=last===null||events.length!==1?0:time-last;
        if(target.length){
          if(observations===0){
            firstOutcome=target.length!==1&&!(strictConceptCues&&target.every(e=>e.outcome==='exposure'))?'unconfirmed':target[0].outcome;
            if(firstOutcome==='exam-incorrect')firstOutcome='exposure';
            if(ready()&&['clean','incorrect'].includes(firstOutcome))qualifiedHorizons=novelHorizons(interval);
          }
          observations+=target.length;
        }
        // Same-time prerequisite updates never precede evaluation of a probe.
        for(const id of [probe.foundation,probe.context]){
          const matching=events.filter(e=>e.x===id);
          if(!matching.length||strictConceptCues&&matching.every(e=>e.outcome==='exposure'))continue;
          if(matching.length!==1){states.set(id,'unconfirmed');continue;}
          const outcome=matching[0].outcome;
          if(outcome!=='exposure')states.set(id,outcome==='exam-incorrect'?'unconfirmed':outcome);
        }
        last=time;
      }
      rows.push({id:probe.id,routeId:probe.routeId,family:probe.family,scene:probe.scene,concept:competencyRouteConcept[probe.routeId],lesson:probe.lesson,skill:probe.skill,
        observations,firstOutcome,qualifiedHorizons,eligibleHorizons:observations===0&&ready()&&last!==null?novelHorizons(now-last):[],...(includeDelay?{preparedElapsedMs:observations===0&&ready()&&last!==null?now-last:null}:{})});
    }
    return rows;
  }
  function scenarioProfile(history,options={}){
    const {stage='beginner',lesson=12,now=Date.now()}=interopOptions(options,['stage','lesson','now']);
    const rows=scenarioState(history,{stage,lesson,now});
    return {schemaVersion:'1.0.0',stage,lesson,horizons:[...assessmentHorizons],totals:novelSummary(rows),
      skills:Object.fromEntries(['recognition','production'].map(skill=>[skill,novelSummary(rows.filter(r=>r.skill===skill))])),rows,limitations:[...scenarioLimitations]};
  }
  function scenarioPlan(history,options={}){
    const {stage='beginner',lesson=12,now=Date.now(),horizon=7,limit=4,reserved=[]}=interopOptions(options,['stage','lesson','now','horizon','limit','reserved']);
    if(!assessmentHorizons.includes(horizon)||!Number.isInteger(limit)||limit<1||limit>6)throw new TypeError('Invalid scenario assessment bounds');
    const ids=interopDenseArray(reserved,10000);
    if(ids.some(id=>!identifier(id)))throw new TypeError('Invalid scenario reservations');
    const blocked=new Set(ids),rows=scenarioState(history,{stage,lesson,now}),eligible=rows.filter(r=>r.eligibleHorizons.includes(horizon));
    const pool=eligible.filter(r=>![...scenarioFamilyIds.get(r.family)].some(id=>blocked.has(id))),available=pool.length;
    // Six fixed candidates: exhaustively choose the maximum number of
    // distinct families, then minimize recognition/production imbalance.
    // Greedy choice can consume a mixed-skill family before a later
    // single-skill family, producing avoidable imbalance. First equal
    // optimum follows deterministic lesson/ID order. Order the chosen
    // subset to alternate skills when possible, without changing its score.
    const order=(a,b)=>a.lesson-b.lesson||(a.id<b.id?-1:a.id>b.id?1:0);
    pool.sort(order);let best=[],bestDelta=Infinity;
    function search(i,chosen,families,recognition){
      const delta=Math.abs(2*recognition-chosen.length);
      if(chosen.length>best.length||chosen.length===best.length&&delta<bestDelta){best=[...chosen];bestDelta=delta;}
      if(i===pool.length||chosen.length===limit)return;
      const q=pool[i];if(!families.has(q.family)){
        families.add(q.family);chosen.push(q);search(i+1,chosen,families,recognition+(q.skill==='recognition'?1:0));chosen.pop();families.delete(q.family);
      }
      search(i+1,chosen,families,recognition);
    }
    search(0,[],new Set(),0);
    const selected=[],skills={recognition:0,production:0};
    while(best.length){
      best.sort((a,b)=>skills[a.skill]-skills[b.skill]||order(a,b));
      const q=best.shift();selected.push({id:q.id,routeId:q.routeId,family:q.family,scene:q.scene,concept:q.concept,lesson:q.lesson,skill:q.skill,horizon,reason:'first-recorded-scenario-probe'});
      skills[q.skill]++;
    }
    return {schemaVersion:'1.0.0',stage,lesson,horizon,eligible:eligible.length,available,reservedCount:eligible.length-available,selected,skills,limitations:[...scenarioLimitations]};
  }
  const scenarioAssessment=Object.freeze({catalogue:scenarioCatalogue,question:scenarioQuestion,grade:scenarioGrade,profile:scenarioProfile,plan:scenarioPlan});

  // 0.35: read-only, outcome-based reinforcement across stable grammar concepts.
  // Do not turn a selected distractor, reading cue, exam or holdout exposure
  // into a diagnosis, score or new practice event. Topic membership is authored.
  const grammarAdaptiveLimitations=Object.freeze([
    'Recent item-level practice outcomes suggest reinforcement, not a diagnosis of a misconception or proficiency.',
    'Recognition and production are separate; an independent clean result only resolves the same item. Exams, skips and held-out probes do not create or clear practice difficulty.',
    'Uses trusted host history, review due times and explicit reservations; no new credit, reservation, scheduling or persistence.'
  ]);
  const grammarAdaptiveConcepts=new Map(curriculumIndex.map(c=>[c.id,{concept:c.id,lesson:c.lesson,focus:c.label,items:new Map()}]));
  const grammarAdaptiveKnown=new Map();
  function grammarAdaptiveAdd(concept,id,kind){
    const group=grammarAdaptiveConcepts.get(concept),q=portableOrdinary.get(id);
    if(!group||!q||q.lesson!==group.lesson||q.stage!=='beginner'||!['recognition','production'].includes(q.skill)||novelProbes.has(id)||scenarioProbes.has(id)||productiveProbes.has(id))throw Error('Invalid adaptive grammar target: '+id);
    const prior=grammarAdaptiveKnown.get(id);
    if(prior&&prior.concept!==concept)throw Error('Conflicting adaptive grammar target: '+id);
    if(!prior){const item=Object.freeze({id,concept,lesson:group.lesson,skill:q.skill,kind});group.items.set(id,item);grammarAdaptiveKnown.set(id,{...item,exercise:q});}
  }
  for(const [id,{exercise:q}] of competencyAnchors)grammarAdaptiveAdd(q.concept,id,'anchor');
  for(const rule of diagnosticRules.values())for(const id of [rule.id,...rule.targets])grammarAdaptiveAdd(rule.concept,id,'contrast-practice');
  for(const route of reinforcementRows){const concept=competencyRouteConcept[route.id];for(const id of route.foundations)grammarAdaptiveAdd(concept,id,'route-foundation');for(const id of route.contexts)grammarAdaptiveAdd(concept,id,'context');}
  for(const c of grammarAdaptiveConcepts.values())if(!['recognition','production'].every(skill=>[...c.items.values()].some(q=>q.skill===skill)))throw Error('Missing adaptive skill scope: '+c.concept);
  function grammarAdaptiveCatalogue(options={}){
    const {stage='beginner',lesson=12}=interopOptions(options,['stage','lesson']);contextScope(stage,lesson,0);
    return [...grammarAdaptiveConcepts.values()].filter(c=>c.lesson<=lesson).map(c=>({concept:c.concept,lesson:c.lesson,focus:c.focus,items:[...c.items.values()].map(q=>({...q}))}));
  }
  // Explicit outcome normalization for the new view only. Both a wrong answer
  // and a correct answer with help are evidence of possible difficulty;
  // a malformed/ambiguous observation is never a clean or a scored failure.
  function grammarAdaptiveOutcome(e,q){
    if(e.kind==='exposure'||e.kind==='skip'||e.exam===true)return 'exposure';
    if(e.exam!==undefined&&e.exam!==false||e.method!==undefined&&e.method!=='kf-'+q.skill||typeof e.ok!=='boolean'||typeof e.assisted!=='boolean')return 'unconfirmed';
    if(e.ok&&e.assisted===false&&['good','easy'].includes(e.rate))return 'clean';
    if(e.ok===false&&e.rate==='again')return e.assisted?'assisted':'incorrect';
    if(e.ok&&e.assisted&&e.rate==='hard')return 'assisted';
    return 'unconfirmed';
  }
  function grammarAdaptiveState(history,{stage,lesson,now}){
    contextScope(stage,lesson,now);
    const snapshot=handoffHistory(history,now,false),byItem=new Map();
    for(const e of snapshot){
      const q=grammarAdaptiveKnown.get(e.x);if(!q)continue;
      if(!identifier(e.id)||/[^A-Za-z0-9_@.:-]/u.test(e.id)||!stackTime(e.time)||e.time>now||!['answer','exposure','skip'].includes(e.kind))throw new TypeError('Unreconciled adaptive grammar history');
      if(!byItem.has(e.x))byItem.set(e.x,new Map());const times=byItem.get(e.x);
      if(!times.has(e.time))times.set(e.time,[]);times.get(e.time).push(grammarAdaptiveOutcome(e,q));
    }
    const rows=[],items=new Map(),lastOutcomes=new Map();
    for(const c of grammarAdaptiveConcepts.values()){
      if(c.lesson>lesson)continue;
      for(const q of c.items.values()){
        let lastExposureAt=null,lastObservationAt=null,outcome='unseen';
        for(const [time,events] of [...(byItem.get(q.id)||[])].sort((a,b)=>a[0]-b[0])){
          lastExposureAt=time;
          if(events.every(x=>x==='exposure'))continue;
          lastObservationAt=time;outcome=events.length===1?events[0]:'unconfirmed';
        }
        const state=lastObservationAt===null?lastExposureAt===null?'unseen':'exposure-only':lastObservationAt<now-30*DAY_MS?'stale':outcome;
        items.set(q.id,{...q,state,lastObservationAt,lastExposureAt});lastOutcomes.set(q.id,outcome);
      }
      for(const skill of ['recognition','production']){
        const members=[...c.items.values()].filter(q=>q.skill===skill).map(q=>items.get(q.id));
        const counts=Object.fromEntries(['incorrect','assisted','clean','unconfirmed','stale','unseen','exposure-only'].map(status=>[status,members.filter(x=>x.state===status).length]));
        const status=counts.incorrect+counts.assisted>0?'needs-reinforcement':counts.unconfirmed>0?'unconfirmed':counts.clean>0?'no-current-difficulty':'insufficient-evidence';
        rows.push({concept:c.concept,lesson:c.lesson,focus:c.focus,skill,status,counts,items:members});
      }
    }
    return {rows,items,lastOutcomes};
  }
  function grammarAdaptiveProfile(history,options={}){
    const {stage='beginner',lesson=12,now=Date.now()}=interopOptions(options,['stage','lesson','now']);
    const {rows}=grammarAdaptiveState(history,{stage,lesson,now});
    const totals=Object.fromEntries(['recognition','production'].map(skill=>[skill,{available:rows.filter(r=>r.skill===skill).length,needsReinforcement:rows.filter(r=>r.skill===skill&&r.status==='needs-reinforcement').length,unconfirmed:rows.filter(r=>r.skill===skill&&r.status==='unconfirmed').length}]));
    return {schemaVersion:'1.0.0',stage,lesson,lookbackDays:30,totals,rows,limitations:[...grammarAdaptiveLimitations]};
  }
  function grammarAdaptivePlan(history,options={}){
    const {stage='beginner',lesson=12,now=Date.now(),reviews={},reserved=[],limit=6,newLimit:given}=interopOptions(options,['stage','lesson','now','reviews','reserved','limit','newLimit']);
    if(!Number.isInteger(limit)||limit<1||limit>8||!(reviews instanceof Map||interopPlain(reviews)))throw new TypeError('Invalid adaptive grammar options');
    const newLimit=given===undefined?Math.min(limit,3):given;if(!Number.isInteger(newLimit)||newLimit<0||newLimit>limit)throw new TypeError('Invalid adaptive new limit');
    const reservedIds=interopDenseArray(reserved,10000);if(reservedIds.some(id=>!identifier(id)||/[^A-Za-z0-9_@.:-]/u.test(id)))throw new TypeError('Invalid adaptive reservations');
    const {rows}=grammarAdaptiveState(history,{stage,lesson,now});
    return grammarAdaptivePlanFromRows(rows,{stage,lesson,now,reviews,limit,newLimit,blocked:new Set(reservedIds)});
  }
  // Internal planner for one validated, immutable-by-convention state snapshot.
  // Cumulative planning may compare several equal-quality assessment allocations.
  function adaptiveReviewState(q,reviews,now){
      let has=false,value;
      if(reviews instanceof Map){has=Map.prototype.has.call(reviews,q.id);if(has)value=Map.prototype.get.call(reviews,q.id);}
      else{const d=Object.getOwnPropertyDescriptor(reviews,q.id);has=!!d;if(d?.enumerable&&Object.hasOwn(d,'value'))value=d.value;}
      if(!has)return q.lastExposureAt===null?{reason:'new',due:now}:null;
      const d=interopPlain(value)?Object.getOwnPropertyDescriptor(value,'due'):null;
      return d?.enumerable&&Object.hasOwn(d,'value')&&stackTime(d.value)&&d.value<=now?{reason:'due',due:d.value}:null;
  }
  function grammarAdaptivePlanFromRows(rows,{stage,lesson,now,reviews,limit,newLimit,blocked}){
    const holdoutConcepts=new Set();blocked=new Set(blocked);for(const id of [...blocked]){const probe=findHoldout(id);if(probe)holdoutConcepts.add((grammarProductionProbes.has(id)||integratedProbes.has(id))?probe.concept:competencyRouteConcept[probe.routeId]);if(productiveProbes.has(id))for(const cue of productiveCueFamilyIds.get(probe.family))blocked.add(cue);if(expandedProbes.has(id))for(const cue of expandedCueIds.get(probe.family))blocked.add(cue);if(grammarProductionProbes.has(id))for(const cue of v2CueIds.get(probe.family))blocked.add(cue);if(integratedProbes.has(id))for(const cue of integratedCueIds.get(probe.family))blocked.add(cue);}
    const cmp=(a,b)=>a<b?-1:a>b?1:0;
    const pool=[];
    for(const row of rows){
      if(row.status!=='needs-reinforcement'||holdoutConcepts.has(row.concept))continue;
      const weak=row.items.filter(q=>['incorrect','assisted'].includes(q.state));
      for(const source of weak)for(const target of row.items){
        if(blocked.has(target.id)||target.state==='clean'&&target.lastObservationAt>=source.lastObservationAt)continue;
        const r=adaptiveReviewState(target,reviews,now);if(!r)continue;
        pool.push({id:target.id,concept:row.concept,lesson:row.lesson,skill:row.skill,sourceId:source.id,difficulty:source.state,reason:r.reason,due:r.due,time:source.lastObservationAt,alternate:source.id!==target.id});
      }
    }
    const selected=[],usedConcepts=new Set(),usedSkills=new Set(),usedIds=new Set();let newCount=0;
    // Incorrect before assisted; among similarly difficult observations,
    // prioritize uncovered concepts, diverse items, due, and recency.
    while(selected.length<limit){
      const candidates=pool.filter(x=>!usedIds.has(x.id)&&!usedSkills.has(x.concept+'|'+x.skill)&&(x.reason!=='new'||newCount<newLimit));if(!candidates.length)break;
      candidates.sort((a,b)=>Number(b.difficulty==='incorrect')-Number(a.difficulty==='incorrect')||Number(usedConcepts.has(a.concept))-Number(usedConcepts.has(b.concept))||Number(b.alternate)-Number(a.alternate)||Number(b.reason==='due')-Number(a.reason==='due')||b.time-a.time||a.due-b.due||a.lesson-b.lesson||cmp(a.concept,b.concept)||cmp(a.id,b.id)||cmp(a.sourceId,b.sourceId));
      // Preserve a scarce new-item slot for another weak concept/skill that
      // has no due alternative. Only substitute a due target of the same
      // difficulty in the chosen group, never downgrade an incorrect signal.
      let pick=candidates[0];
      if(pick.reason==='new'&&newLimit-newCount<limit-selected.length){
        const group=x=>x.concept+'|'+x.skill,chosen=group(pick),dueGroups=new Set(candidates.filter(x=>x.reason==='due').map(group));
        const otherNewOnly=new Set(candidates.filter(x=>group(x)!==chosen&&x.reason==='new'&&!dueGroups.has(group(x))).map(group));
        if(otherNewOnly.size>=newLimit-newCount){
          const substitute=candidates.find(x=>group(x)===chosen&&x.reason==='due'&&x.difficulty===pick.difficulty);
          if(substitute)pick=substitute;
        }
      }
      const {time,due,alternate,...proposal}=pick;selected.push(proposal);usedIds.add(proposal.id);usedSkills.add(proposal.concept+'|'+proposal.skill);usedConcepts.add(proposal.concept);newCount+=Number(proposal.reason==='new');
    }
    return {schemaVersion:'1.0.0',stage,lesson,lookbackDays:30,available:new Set(pool.map(q=>q.id)).size,newCount,selected,limitations:[...grammarAdaptiveLimitations]};
  }
  const grammarAdaptive=Object.freeze({catalogue:grammarAdaptiveCatalogue,profile:grammarAdaptiveProfile,plan:grammarAdaptivePlan});

  // Catalogue-only cue association used exclusively by the opt-in report.
  // Stable concept mappings include diagnostic targets whose ordinary
  // exercise's internal label differs from the curriculum ID.
  const strictEvidenceKnown=new Map([...portableOrdinary].map(([id,exercise])=>[id,{exercise}]));
  for(const [id,value] of novelKnown)strictEvidenceKnown.set(id,value);
  const strictCueIds=new Map(curriculumIndex.map(c=>[c.id,new Set(grammarAdaptiveConcepts.get(c.id).items.keys())]));
  for(const [id,q] of portableOrdinary)strictCueIds.get(q.concept)?.add(id);
  for(const route of reinforcementRows)for(const id of [...route.foundations,...route.contexts])strictCueIds.get(competencyRouteConcept[route.id]).add(id);
  for(const p of allHoldoutProbes())strictCueIds.get(competencyRouteConcept[p.routeId]).add(p.id);
  const strictScenarioFamilies=new Map();
  for(const p of [...scenarioProbes.values(),...productiveProbes.values()]){
    const ids=strictScenarioFamilies.get(p.family)??new Set(holdoutFamilyIds.get(p.family));
    for(const id of strictCueIds.get(competencyRouteConcept[p.routeId]))ids.add(id);
    strictScenarioFamilies.set(p.family,ids);
  }
  // Conservative exact-answer overlap audit. Scenario novelty is not
  // lexical novelty; a different normal practice item may reveal the same
  // target form. Expand only the new assessment's risk catalogue.
  const productiveCueFamilyIds=new Map(),productiveCueAudit=new Map();
  const normalizedKeys=q=>q.format==='text'&&q.normalizer==='ja'?new Set(q.answers.map(a=>normalizeResponse(a,'ja'))):new Set();
  const ordinaryKeys=new Map([...portableOrdinary].map(([id,q])=>[id,normalizedKeys(q)]));
  const olderKeys=new Map([...novelProbes.values(),...scenarioProbes.values()].map(q=>[q.id,normalizedKeys(q.exercise)]));
  const allKeys=new Map();
  for(const p of productiveProbes.values()){
    const keys=normalizedKeys(p.exercise),prompt=normalizeResponse(p.exercise.prompt,'ja');
    if(keys.size!==p.exercise.answers.length||[...keys].some(key=>!key||prompt.includes(key)||allKeys.has(key)))throw Error('Productive answer overlap or leak within catalogue');
    for(const key of keys)allKeys.set(key,p.id);
    const matching=source=>[...source].filter(([,other])=>[...keys].some(k=>other.has(k))).map(([id])=>id);
    const ordinary=matching(ordinaryKeys),older=matching(olderKeys),base=strictScenarioFamilies.get(p.family);
    const family=productiveCueFamilyIds.get(p.family)??new Set(base);
    for(const id of [...ordinary,...older])family.add(id);
    productiveCueFamilyIds.set(p.family,family);
    productiveCueAudit.set(p.id,Object.freeze({ordinaryAnswerOverlaps:ordinary.length,olderProbeAnswerOverlaps:older.length,additionalAnswerCues:[...new Set([...ordinary,...older])].filter(id=>!base.has(id)).length}));
  }
  const strictScenarioRelated=new Set([...strictScenarioFamilies.values()].flatMap(ids=>[...ids]));
  // A report from one validated cumulative portable ledger, not a replay
  // delta or arbitrary host events. Keep overlapping signals and independent
  // evidence dimensions disjoint; no total score or implicit credit.
  function cumulativeEvidenceProfile(ledger,options={}){
    const {stage='beginner',lesson=12,now=Date.now()}=interopOptions(options,['stage','lesson','now']);
    contextScope(stage,lesson,now);
    const history=historyFromLedger(ledger,{now}),scope={stage,lesson,now};
    const competence=competencyEvidence(history,scope,true),adaptive=grammarAdaptiveProfile(history,scope),scenarios=scenarioState(history,scope,true);
    const adaptiveRows=new Map(adaptive.rows.map(r=>[r.concept+'|'+r.skill,r]));
    const rows=competence.concepts.flatMap(c=>['recognition','production'].map(skill=>{
      const a=adaptiveRows.get(c.id+'|'+skill),d=c.skills[skill];
      if(!a)throw Error('Missing adaptive evidence row');
      return {concept:c.id,lesson:c.lesson,skill,
        adaptive:{status:a.status,counts:{...a.counts}},
        foundation:d.foundation,context:d.context,holdout:d.holdout,
        scenario:novelSummary(scenarios.filter(r=>r.concept===c.id&&r.skill===skill))};
    }));
    return {schemaVersion:'1.0.0',stage,lesson,asOf:now,ledgerEvents:history.length,horizons:[...assessmentHorizons],rows,
      limitations:['Canonical cumulative ledger only; host is responsible for trust, consent, real grading and unlogged exposures.',
        'Recognition and production and each evidence dimension remain separate; adaptive counts overlap ordinary targets, and horizons are nested, not additive.',
        'Zero available means not assessed; no overall proficiency score, learning credit, reservation or scheduling is written.',
        'Same-time distinct identities are unconfirmed for independent evidence; known same-concept cues reset elapsed intervals.']};
  }
  // One read-only session plan: independent first probes take explicitly
  // budgeted slots, and ordinary reinforcement cannot cue those probes.
  // The host still has to commit actual exposures/outcomes and replan.
  function cumulativeEvidencePlan(ledger,options={}){return coordinatedPlan(ledger,options,false);}
  function cumulativeProgressionPlan(ledger,options={}){return coordinatedPlan(ledger,options,true);}
  function cumulativeLongitudinalPlan(ledger,options){return coordinatedPlan(ledger,options,true,true);}
  function cumulativeItineraryPlan(ledger,options){return coordinatedPlan(ledger,options,true,true,true);}
  function cumulativeTutorPlan(ledger,options){return coordinatedPlan(ledger,options,true,true,true,true);}
  function cumulativeStudyCyclePlan(ledger,options){return coordinatedPlan(ledger,options,true,true,true,true,true);}
  function coordinatedPlan(ledger,options,progressive,longitudinal=false,itinerary=false,tutor=false,cycle=false){
    const common=['stage','lesson','now','limit','assessmentLimit','newLimit','reviews','reserved'];
    const o=interopOptions(options,cycle?[...common,'minimumHorizon','protectWaiting','recoveryLimit','introductionLimit','gapLimit','cycleGoal']:tutor?[...common,'minimumHorizon','protectWaiting','recoveryLimit','introductionLimit','gapLimit','weeklyGoal']:itinerary?[...common,'minimumHorizon','protectWaiting','recoveryLimit','introductionLimit']:longitudinal?[...common,'minimumHorizon','protectWaiting','recoveryLimit']:progressive?[...common,'minimumHorizon','protectWaiting']:[...common,'horizon']);
    if(longitudinal&&!stackTime(o.now))throw new TypeError('Explicit longitudinal host clock required');
    const {stage='beginner',lesson=12,now=Date.now(),limit=6,assessmentLimit:givenAssessment,newLimit:givenNew,reviews={},reserved=[]}=o;
    const horizon=progressive?(o.minimumHorizon===undefined?7:o.minimumHorizon):(o.horizon===undefined?7:o.horizon);
    const protectWaiting=progressive?(o.protectWaiting===undefined?true:o.protectWaiting):false;
    if(typeof protectWaiting!=='boolean')throw new TypeError('Invalid progression waiting policy');
    contextScope(stage,lesson,now);
    if(!assessmentHorizons.includes(horizon)||!Number.isInteger(limit)||limit<1||limit>8||!(reviews instanceof Map||interopPlain(reviews)))throw new TypeError('Invalid cumulative plan bounds');
    const assessmentLimit=givenAssessment===undefined?Math.min(limit,2):givenAssessment,newLimit=givenNew===undefined?Math.min(limit,3):givenNew;
    if(!Number.isInteger(assessmentLimit)||assessmentLimit<0||assessmentLimit>Math.min(limit,4)||!Number.isInteger(newLimit)||newLimit<0||newLimit>limit)throw new TypeError('Invalid cumulative plan quotas');
    const recoveryLimit=longitudinal?(o.recoveryLimit===undefined?Math.min(limit,2):o.recoveryLimit):0;
    if(!Number.isInteger(recoveryLimit)||recoveryLimit<0||recoveryLimit>limit)throw new TypeError('Invalid longitudinal recovery quota');
    const introductionLimit=itinerary?(o.introductionLimit===undefined?Math.min(limit,3,newLimit):o.introductionLimit):0;
    if(!Number.isInteger(introductionLimit)||introductionLimit<0||introductionLimit>newLimit)throw new TypeError('Invalid itinerary introduction quota');
    const gapLimit=tutor?(o.gapLimit===undefined?Math.min(limit,2):o.gapLimit):0;
    if(!Number.isInteger(gapLimit)||gapLimit<0||gapLimit>limit)throw new TypeError('Invalid tutor gap quota');
    let goal=tutor&&!cycle?interopOptions(o.weeklyGoal,['weekStart','recognition','production']):null;
    const cycleGoal=cycle?interopOptions(o.cycleGoal,['start','weeks','recognition','production','recognitionWeeklyCap','productionWeeklyCap']):null;
    if(cycle&&(!stackTime(cycleGoal.start)||cycleGoal.start>now||!Number.isInteger(cycleGoal.weeks)||cycleGoal.weeks<2||cycleGoal.weeks>6||
      now-cycleGoal.start>=cycleGoal.weeks*7*DAY_MS||!['recognition','production','recognitionWeeklyCap','productionWeeklyCap'].every(k=>Number.isInteger(cycleGoal[k])&&cycleGoal[k]>=0&&cycleGoal[k]<=6*lesson)))throw new TypeError('Invalid study cycle goal or window');
    if(tutor&&!cycle&&(!stackTime(goal.weekStart)||goal.weekStart>now||now-goal.weekStart>=7*DAY_MS||
      !['recognition','production'].every(skill=>Number.isInteger(goal[skill])&&goal[skill]>=0&&goal[skill]<=6*lesson)))throw new TypeError('Invalid tutor weekly goal or window');
    const reservations=interopDenseArray(reserved,10000);
    if(reservations.some(id=>!identifier(id)||/[^A-Za-z0-9_@.:-]/u.test(id)))throw new TypeError('Invalid cumulative reservations');
    const blocked=new Set(reservations.filter(id=>strictEvidenceKnown.has(id)||grammarProductionProbes.has(id)||integratedProbes.has(id))),history=historyFromLedger(ledger,{now}),scope={stage,lesson,now};
    const risk=p=>new Set([...(holdoutFamilyIds.get(p.family)||[]),...(strictCueIds.get(competencyRouteConcept[p.routeId])||[]),...(strictScenarioFamilies.get(p.family)||[]),...(productiveProbes.has(p.id)?productiveCueFamilyIds.get(p.family):[]),...(expandedProbes.has(p.id)?expandedCueIds.get(p.family):[]),...(grammarProductionProbes.has(p.id)?v2CueIds.get(p.family):[]),...(integratedProbes.has(p.id)?integratedCueIds.get(p.family):[])]);
    // A held-out reservation protects the full related concept/family even
    // when it is not eligible or selected by the current planner.
    for(const id of [...blocked]){
      const p=findHoldout(id);
      if(p)for(const cue of risk(p))blocked.add(cue);
    }
    const compare=(a,b)=>a.lesson-b.lesson||(a.id<b.id?-1:a.id>b.id?1:0);
    const probes=assessmentLimit===0?[]:[...novelState(history,scope,true,progressive).rows.map(p=>({...p,kind:'holdout'})),...scenarioState(history,scope,true,progressive).map(p=>({...p,kind:'scenario'}))];
    const waiting=progressive?probes.filter(p=>p.preparedElapsedMs!==null&&p.preparedElapsedMs<horizon*DAY_MS).sort(compare).map(p=>{
      if(protectWaiting)for(const id of risk(p))blocked.add(id);
      return {id:p.id,kind:p.kind,concept:competencyRouteConcept[p.routeId],routeId:p.routeId,lesson:p.lesson,skill:p.skill,
        remainingMs:horizon*DAY_MS-p.preparedElapsedMs,protectedByPolicy:protectWaiting};
    }):[];
    const pool=probes.filter(p=>p.eligibleHorizons.includes(horizon))
      .map(p=>({...p,concept:competencyRouteConcept[p.routeId],risk:risk(p),horizon:progressive?Math.max(...p.eligibleHorizons):horizon}))
      .filter(p=>![...p.risk].some(id=>blocked.has(id))).sort(compare);
    // Protect prepared mature opportunities even if quota or balance defers
    // them. This is a practice-only exclusion, not an assessment exclusion.
    const practiceProtected=new Set(blocked);
    if(progressive&&protectWaiting)for(const p of probes)
      if(p.eligibleHorizons.includes(horizon))for(const id of risk(p))practiceProtected.add(id);
    // Four slots at most from fourteen fixed probes; exact bounded subset
    // selection, first maximize breadth, then skill and probe-kind balance.
    let best=[],bestSkill=Infinity,bestKind=Infinity,bestDelay=-1,tied=[];
    function search(i,chosen){
      const skill=Math.abs(2*chosen.filter(p=>p.skill==='recognition').length-chosen.length);
      const kind=Math.abs(2*chosen.filter(p=>p.kind==='holdout').length-chosen.length);
      // A 30-day observation has priority over all shorter opportunities
      // among otherwise equally balanced sets. At most four picks.
      const delay=progressive?5*chosen.filter(p=>p.horizon===30).length+chosen.filter(p=>p.horizon===7).length:0;
      const better=chosen.length>best.length||chosen.length===best.length&&(skill<bestSkill||skill===bestSkill&&(kind<bestKind||kind===bestKind&&delay>bestDelay));
      if(better){best=[...chosen];bestSkill=skill;bestKind=kind;bestDelay=delay;tied=[];}
      // Only record complete candidate subsets; recording at every recursive
      // node would duplicate the same subset once per skipped suffix.
      if(i===pool.length||chosen.length===assessmentLimit){
        if(chosen.length===best.length&&skill===bestSkill&&kind===bestKind&&delay===bestDelay)tied.push([...chosen]);
        return;
      }
      const p=pool[i];
      if(!chosen.some(q=>q.concept===p.concept||q.family===p.family||q.risk.has(p.id)||p.risk.has(q.id))){
        chosen.push(p);search(i+1,chosen);chosen.pop();
      }
      search(i+1,chosen);
    }
    search(0,[]);
    const practiceSlots=limit-best.length;
    let plan={selected:[],newCount:0},adaptiveRows=[],lastOutcomes=new Map();
    // Do not sacrifice assessment breadth or balance. Among otherwise equal
    // allocations, maximize useful practice under the original due/new quotas.
    // Reuse a single state snapshot; equal cue sets share a computed result.
    if(practiceSlots){
      const state=grammarAdaptiveState(history,scope),{rows}=state,memo=new Map();adaptiveRows=rows;lastOutcomes=state.lastOutcomes;
      for(const allocation of tied){
        const cues=new Set(practiceProtected);for(const p of allocation)for(const id of p.risk)cues.add(id);
        const key=JSON.stringify([...cues].sort());let candidate=memo.get(key);
        if(!candidate){candidate=grammarAdaptivePlanFromRows(rows,{...scope,reviews,blocked:cues,limit:practiceSlots,newLimit:Math.min(newLimit,practiceSlots)});memo.set(key,candidate);}
        if(allocation===tied[0]||candidate.selected.length>plan.selected.length){best=allocation;plan=candidate;}
        if(plan.selected.length===practiceSlots)break;
      }
    }else if(itinerary){const state=grammarAdaptiveState(history,scope);adaptiveRows=state.rows;lastOutcomes=state.lastOutcomes;}
    const assessment=best.map(p=>({id:p.id,kind:p.kind,concept:p.concept,routeId:p.routeId,lesson:p.lesson,skill:p.skill,horizon:p.horizon,reason:'first-recorded-independent-probe'}));
    if(longitudinal){
      // Recovery fills only unused ordinary slots. It cannot change the
      // assessment allocation, active-difficulty plan or new-item quota.
      const cues=new Set(practiceProtected);for(const p of best)for(const id of p.risk)cues.add(id);
      const recovery=longitudinalRecovery(adaptiveRows,lastOutcomes,plan.selected,cues,reviews,now,Math.min(recoveryLimit,practiceSlots-plan.selected.length));
      // Descriptive, conditional elapsed-time windows, not reservations or
      // forecast grades. Probes can count in several nested horizons.
      const windows=assessmentLimit===0?[]:assessmentHorizons.map(h=>{
        const prepared=probes.filter(p=>p.preparedElapsedMs!==null),below=prepared.filter(p=>p.preparedElapsedMs<h*DAY_MS);
        return {horizon:h,atOrAbove:prepared.length-below.length,below:below.length,
          nextInMs:below.length?Math.min(...below.map(p=>h*DAY_MS-p.preparedElapsedMs)):null};
      });
      if(itinerary){
        const cycleProgress=cycle?studyCycleProgress(history,adaptiveRows,cycleGoal,now):null;
        if(cycle)goal={weekStart:cycleProgress.weekStart,recognition:cycleProgress.recognition.weeklyTarget,production:cycleProgress.production.weeklyTarget};
        const weekly=tutor?weeklyAnchorProgress(history,adaptiveRows,goal):null;
        const gaps=tutor?tutorGaps(adaptiveRows,lastOutcomes,plan.selected,recovery,cues,reviews,now,weekly,Math.min(gapLimit,practiceSlots-plan.selected.length-recovery.length)):[];
        const {coverage,nextLesson,introductions}=itineraryAnchors(adaptiveRows,plan.selected,[...recovery,...gaps],cues,reviews,scope,Math.min(introductionLimit,newLimit-plan.newCount,practiceSlots-plan.selected.length-recovery.length-gaps.length));
        if(tutor){const session={schemaVersion:'1.0.0',kind:'cumulative-tutor-plan',stage,lesson,asOf:now,ledgerEvents:history.length,minimumHorizon:horizon,protectWaiting,
          limit,assessmentLimit,newLimit,recoveryLimit,introductionLimit,gapLimit,assessment,practice:plan.selected,newCount:plan.newCount,waiting,recovery,windows,coverage,nextLesson,introductions,totalNewCount:plan.newCount+introductions.length,gaps,weekly,
          limitations:['Weekly targets count distinct scoped anchors with at least one unambiguous ordinary answer in the explicit window, not correctness, mastery or JLPT readiness.',
            'Assessment, active reinforcement and credible stale recovery retain priority. Gaps fill spare slots before unseen introductions; no new quota is spent on encountered anchors.',
            'Suggestions never award weekly progress, schedule reviews or write learner state; host review timing, reservations and prepared-probe cue protection apply.']};
        if(cycle)return {schemaVersion:'1.0.0',kind:'cumulative-study-cycle-plan',cycle:cycleProgress,session,
          limitations:['Cycle progress counts distinct scoped anchors with unambiguous ordinary answers, not correctness or mastery. Weekly repeats do not add cycle credit.',
            'Weekly effort targets divide the cycle shortfall at the start of the current week across remaining weeks, capped by explicit host limits. Repeats may satisfy effort but not distinct cycle coverage.',
            'Only elapsed weeks are reported. No forecasts, automatic catch-up, grades, session schedule or learner-state writes.']};
        return session;}
        return {schemaVersion:'1.0.0',kind:'cumulative-itinerary-plan',stage,lesson,asOf:now,ledgerEvents:history.length,minimumHorizon:horizon,protectWaiting,
          limit,assessmentLimit,newLimit,recoveryLimit,introductionLimit,assessment,practice:plan.selected,newCount:plan.newCount,waiting,recovery,windows,coverage,nextLesson,introductions,totalNewCount:plan.newCount+introductions.length,
          limitations:['Read-only scoped beginner curriculum itinerary; anchor encounters and observations are coverage, never mastery, readiness or JLPT certification.',
            'Assessment, active reinforcement and credible stale recovery preserve their previous allocation. Introductions fill spare session and new-item quota at the earliest lesson with unseen anchors.',
            'Reservations, explicit due reviews and prepared-probe cue protection apply. Windows are conditional; replan after actual host encounters, review or reservation changes.']};
      }
      return {schemaVersion:'1.0.0',kind:'cumulative-longitudinal-plan',stage,lesson,asOf:now,ledgerEvents:history.length,
        minimumHorizon:horizon,protectWaiting,limit,assessmentLimit,newLimit,recoveryLimit,assessment,practice:plan.selected,newCount:plan.newCount,waiting,recovery,windows,
        limitations:['Read-only canonical ledger and explicit host clock; windows describe prepared unseen probes, not scheduling availability or forecasts.',
          'Recovery fills unused slots with explicitly due stale ordinary observations, without inferring forgotten knowledge or replacing current difficulty practice.',
          'Prepared probe cue protection and reservations apply; nested horizons are not additive credits. Replan after actual encounters or host changes.']};
    }
    if(progressive)return {schemaVersion:'1.0.0',kind:'cumulative-progression-plan',stage,lesson,asOf:now,ledgerEvents:history.length,minimumHorizon:horizon,protectWaiting,limit,assessmentLimit,newLimit,assessment,practice:plan.selected,newCount:plan.newCount,waiting,
      limitations:['Canonical ledger only; each first probe is a single opportunity, and longer horizons also satisfy shorter horizons, not additional credits.',
        'Prepared probes below the time floor or awaiting a slot are protected from planned practice when the policy is enabled and assessment quota is positive; unlogged exposures remain unknown.',
        'No real reservations, grades or scheduling writes; recompute after each actual encounter or reservation change.']};
    return {schemaVersion:'1.0.0',stage,lesson,asOf:now,ledgerEvents:history.length,horizon,limit,assessmentLimit,newLimit,
      assessment,practice:plan.selected,newCount:plan.newCount,
      limitations:['Canonical cumulative ledger only; actual learner encounters, host trust and consent are required.',
        'Assessment suggestions are unscored first-probe opportunities; selected and reserved probes protect their related concepts and families against planned practice cues.',
        'No scheduling, reservations, grades or proficiency score are written; replan after any actual encounter or reservation change.']};
  }
  function longitudinalRecovery(rows,lastOutcomes,practice,blocked,reviews,now,limit){
    if(!limit)return [];
    const key=q=>q.concept+'|'+q.skill,groups=new Set(practice.map(key)),concepts=new Set(practice.map(q=>q.concept)),ids=new Set(practice.map(q=>q.id)),pool=[];
    for(const row of rows){
      if(groups.has(key(row))||['needs-reinforcement','unconfirmed'].includes(row.status))continue;
      for(const q of row.items){
        if(q.state!=='stale'||!['clean','incorrect','assisted'].includes(lastOutcomes.get(q.id))||blocked.has(q.id)||ids.has(q.id))continue;
        const r=adaptiveReviewState(q,reviews,now);
        if(r?.reason!=='due')continue;
        pool.push({id:q.id,concept:row.concept,lesson:row.lesson,skill:row.skill,reason:'stale-due',elapsedMs:now-q.lastObservationAt,due:r.due,priority:row.status==='insufficient-evidence'?0:1});
      }
    }
    const result=[],cmp=(a,b)=>a<b?-1:a>b?1:0;
    while(result.length<limit){
      const available=pool.filter(q=>!groups.has(key(q))&&!ids.has(q.id));if(!available.length)break;
      available.sort((a,b)=>a.priority-b.priority||Number(concepts.has(a.concept))-Number(concepts.has(b.concept))||a.due-b.due||b.elapsedMs-a.elapsedMs||a.lesson-b.lesson||cmp(a.id,b.id));
      const {priority,due,...pick}=available[0];result.push(pick);groups.add(key(pick));concepts.add(pick.concept);ids.add(pick.id);
    }
    return result;
  }
  function itineraryAnchors(rows,practice,recovery,blocked,reviews,{stage,lesson,now},limit){
    const anchors=rows.flatMap(row=>row.items.filter(q=>q.kind==='anchor'));
    const skills=['recognition','production'],coverage=[];
    for(let n=1;n<=lesson;n++){
      const bySkill=Object.fromEntries(skills.map(skill=>{
        const items=anchors.filter(q=>q.lesson===n&&q.skill===skill),encountered=items.filter(q=>q.lastExposureAt!==null).length,observed=items.filter(q=>q.lastObservationAt!==null).length;
        return [skill,{available:items.length,encountered,observed,unseen:items.length-encountered}];
      }));
      coverage.push({lesson:n,...bySkill});
    }
    const nextLesson=coverage.find(row=>skills.some(skill=>row[skill].unseen>0))?.lesson??null;
    const introductions=[];
    if(!limit||nextLesson===null)return {coverage,nextLesson,introductions};
    const key=q=>q.concept+'|'+q.skill,occupied=new Set([...practice,...recovery].map(key)),used=new Set([...practice,...recovery].map(q=>q.concept));
    const currentDifficulty=new Set(rows.filter(r=>['needs-reinforcement','unconfirmed'].includes(r.status)).map(key));
    const pool=anchors.filter(q=>q.lesson===nextLesson&&q.lastExposureAt===null&&!blocked.has(q.id)&&!occupied.has(key(q))&&!currentDifficulty.has(key(q))&&adaptiveReviewState(q,reviews,now)?.reason==='new');
    const counts=new Map(),skillCounts=Object.fromEntries(skills.map(skill=>[skill,coverage[nextLesson-1][skill].encountered]));
    for(const q of anchors)if(q.lesson===nextLesson&&q.lastExposureAt!==null)counts.set(q.concept,(counts.get(q.concept)||0)+1);
    const cmp=(a,b)=>a<b?-1:a>b?1:0;
    while(introductions.length<limit){
      const available=pool.filter(q=>!occupied.has(key(q)));if(!available.length)break;
      available.sort((a,b)=>Number(used.has(a.concept))-Number(used.has(b.concept))||(counts.get(a.concept)||0)-(counts.get(b.concept)||0)||skillCounts[a.skill]-skillCounts[b.skill]||cmp(a.id,b.id));
      const q=available[0];introductions.push({id:q.id,concept:q.concept,lesson:q.lesson,skill:q.skill,reason:'unseen-curriculum-anchor'});occupied.add(key(q));used.add(q.concept);counts.set(q.concept,(counts.get(q.concept)||0)+1);skillCounts[q.skill]++;
    }
    return {coverage,nextLesson,introductions};
  }
  // Single canonical evidence projection shared by weekly and cycle views.
  function anchorObservationTimes(history,rows,start){
    const anchors=new Map(rows.flatMap(r=>r.items.filter(q=>q.kind==='anchor').map(q=>[q.id,q]))),times=new Map();
    for(const e of history){
      const q=anchors.get(e.x);if(!q||e.time<start)continue;
      if(!times.has(q.id))times.set(q.id,new Map());const byTime=times.get(q.id);
      if(!byTime.has(e.time))byTime.set(e.time,[]);byTime.get(e.time).push(grammarAdaptiveOutcome(e,q));
    }
    const result=[];
    for(const [id,byTime] of times)for(const [time,events] of byTime)if(events.length===1&&['clean','incorrect','assisted'].includes(events[0]))result.push({id,time,skill:anchors.get(id).skill});
    return result;
  }
  // Window uses elapsed milliseconds and an explicit host start, never local calendar or wall clock.
  function weeklyAnchorProgress(history,rows,goal){
    const seen={recognition:new Set(),production:new Set()};
    for(const e of anchorObservationTimes(history,rows,goal.weekStart))seen[e.skill].add(e.id);
    const measure=skill=>({target:goal[skill],observed:seen[skill].size,remaining:Math.max(0,goal[skill]-seen[skill].size)});
    return {weekStart:goal.weekStart,recognition:measure('recognition'),production:measure('production')};
  }
  function studyCycleProgress(history,rows,goal,now){
    const duration=7*DAY_MS,weekIndex=Math.floor((now-goal.start)/duration),weekStart=goal.start+weekIndex*duration,weeksRemaining=goal.weeks-weekIndex;
    const skills=['recognition','production'],observations=anchorObservationTimes(history,rows,goal.start);
    const weekly=Array.from({length:weekIndex+1},()=>({recognition:new Set(),production:new Set()}));
    for(const e of observations)weekly[Math.floor((e.time-goal.start)/duration)][e.skill].add(e.id);
    const counts=[],seen={recognition:new Set(),production:new Set()};
    for(const [index,week] of weekly.entries()){
      const row={week:index+1};
      for(const skill of skills){
        const first=[...week[skill]].filter(id=>!seen[skill].has(id));
        for(const id of week[skill])seen[skill].add(id);
        row[skill]={observed:week[skill].size,firstObserved:first.length};
      }
      counts.push(row);
    }
    const measure=skill=>{
      const observed=seen[skill].size,firstThisWeek=counts.at(-1)[skill].firstObserved,before=observed-firstThisWeek,
        target=goal[skill],weeklyCap=goal[skill+'WeeklyCap'],remainingAtWeekStart=Math.max(0,target-before);
      return {target,observed,remaining:Math.max(0,target-observed),observedBeforeWeek:before,firstObservedThisWeek:firstThisWeek,weeklyCap,
        weeklyTarget:Math.min(weeklyCap,Math.ceil(remainingAtWeekStart/weeksRemaining)),
        unallocatedAtWeekStart:Math.max(0,remainingAtWeekStart-weeklyCap*weeksRemaining)};
    };
    return {start:goal.start,weeks:goal.weeks,currentWeek:weekIndex+1,weekStart,weeksRemaining,recognition:measure('recognition'),production:measure('production'),elapsedWeeks:counts};
  }
  function tutorGaps(rows,lastOutcomes,practice,recovery,blocked,reviews,now,weekly,limit){
    if(!limit)return [];
    const key=q=>q.concept+'|'+q.skill,occupied=new Set([...practice,...recovery].map(key)),used=new Set([...practice,...recovery].map(q=>q.concept)),pool=[];
    for(const row of rows){
      if(row.status==='needs-reinforcement'||occupied.has(key(row)))continue;
      for(const q of row.items){
        if(q.kind!=='anchor'||blocked.has(q.id)||q.lastExposureAt===null)continue;
        const reason=q.lastObservationAt===null?'encounter-without-observation':lastOutcomes.get(q.id)==='unconfirmed'?'unconfirmed-observation':null;
        if(!reason)continue;
        const hasReview=reviews instanceof Map?Map.prototype.has.call(reviews,q.id):Object.hasOwn(reviews,q.id);
        const review=adaptiveReviewState(q,reviews,now);
        if(hasReview&&review?.reason!=='due')continue;
        pool.push({id:q.id,concept:q.concept,lesson:q.lesson,skill:q.skill,reason,review:hasReview?'due':'untracked',elapsedMs:now-q.lastExposureAt});
      }
    }
    const out=[],skillPicks={recognition:0,production:0},cmp=(a,b)=>a<b?-1:a>b?1:0;
    const remaining=q=>Math.max(0,weekly[q.skill].remaining-skillPicks[q.skill]);
    while(out.length<limit){
      const eligible=pool.filter(q=>!occupied.has(key(q)));if(!eligible.length)break;
      eligible.sort((a,b)=>remaining(b)-remaining(a)||Number(used.has(a.concept))-Number(used.has(b.concept))||Number(b.review==='due')-Number(a.review==='due')||b.elapsedMs-a.elapsedMs||a.lesson-b.lesson||cmp(a.id,b.id));
      const q=eligible[0];out.push(q);occupied.add(key(q));used.add(q.concept);skillPicks[q.skill]++;
    }
    return out;
  }
  // Reviewed structural review relationships, not experimentally validated
  // learning prerequisites or gates. Every edge points to an earlier
  // canonical concept. Bundled concepts may have several distinct bases.
  const prerequisiteDefinitions=[
    ['l01.identity',[]],
    ['l01.questions',[['l01.identity','polite-predicate']]],
    ['l01.possession',[['l01.identity','nominal-predicate']]],
    ['l02.demonstratives',[['l01.identity','nominal-predicate']]],
    ['l02.negation',[['l01.identity','polite-predicate']]],
    ['l02.location',[['l02.demonstratives','deictic-reference'],['l01.questions','question-form']]],
    ['l03.polite-verbs',[]],
    ['l03.object-place',[['l03.polite-verbs','verb-predicate']]],
    ['l03.time-destination',[['l03.polite-verbs','verb-predicate']]],
    ['l04.existence',[['l02.location','location-reference'],['l03.polite-verbs','verb-predicate']]],
    ['l04.past-polite',[['l03.polite-verbs','polite-inflection'],['l01.identity','nominal-predicate']]],
    ['l04.relative-place',[['l04.existence','existence-predicate'],['l01.possession','nominal-link']]],
    ['l05.i-adjectives',[['l01.identity','topic-predicate']]],
    ['l05.na-adjectives',[['l01.identity','nominal-predicate']]],
    ['l05.likes',[['l05.na-adjectives','adjectival-predicate']]],
    ['l06.te-form',[['l03.polite-verbs','verb-class-inflection']]],
    ['l06.permission',[['l06.te-form','te-construction']]],
    ['l06.sequence-reason',[['l06.te-form','te-construction'],['l03.polite-verbs','verb-predicate']]],
    ['l07.progressive',[['l06.te-form','te-construction']]],
    ['l07.adjective-link',[['l05.i-adjectives','adjective-inflection'],['l05.na-adjectives','adjectival-predicate']]],
    ['l07.purpose',[['l03.polite-verbs','verb-stem'],['l03.time-destination','destination']]],
    ['l08.dictionary',[['l03.polite-verbs','verb-class-inflection']]],
    ['l08.short-negative',[['l08.dictionary','plain-inflection']]],
    ['l08.quotations',[['l08.dictionary','plain-predicate'],['l08.short-negative','negative-inflection']]],
    ['l09.short-past',[['l08.dictionary','plain-inflection'],['l06.te-form','shared-sound-change']]],
    ['l09.modification',[['l08.dictionary','plain-predicate'],['l09.short-past','plain-inflection']]],
    ['l09.not-yet',[['l09.short-past','past-inflection'],['l07.progressive','te-construction']]],
    ['l10.comparison',[['l05.i-adjectives','adjectival-predicate'],['l05.na-adjectives','adjectival-predicate']]],
    ['l10.superlative-change',[['l05.i-adjectives','adjective-inflection'],['l05.na-adjectives','adjectival-predicate']]],
    ['l10.intention',[['l08.dictionary','plain-predicate'],['l08.short-negative','negative-inflection']]],
    ['l11.desire',[['l03.polite-verbs','verb-stem']]],
    ['l11.examples',[['l09.short-past','past-inflection']]],
    ['l11.experience',[['l09.short-past','past-inflection']]],
    ['l12.explanation',[['l08.dictionary','plain-predicate'],['l09.short-past','past-inflection'],['l05.na-adjectives','nominal-link']]],
    ['l12.advice',[['l09.short-past','past-inflection'],['l08.short-negative','negative-inflection'],['l03.polite-verbs','verb-stem']]],
    ['l12.obligation',[['l08.short-negative','negative-inflection']]]
  ];
  const prerequisiteIds=new Map(curriculumIndex.map((c,i)=>[c.id,i])),prerequisiteNodes=new Map();
  for(const [suffix,edges] of prerequisiteDefinitions){
    const id='g1.'+suffix,c=curriculumIndex[prerequisiteIds.get(id)];
    if(!c||prerequisiteNodes.has(id))throw Error('Invalid prerequisite concept: '+id);
    const prerequisites=edges.map(([suffix,reason])=>({id:'g1.'+suffix,reason}));
    if(new Set(prerequisites.map(q=>q.id)).size!==prerequisites.length||prerequisites.some(q=>!prerequisiteIds.has(q.id)||prerequisiteIds.get(q.id)>=prerequisiteIds.get(id)))throw Error('Invalid prerequisite DAG: '+id);
    prerequisiteNodes.set(id,{id,lesson:c.lesson,prerequisites});
  }
  if(prerequisiteNodes.size!==curriculumIndex.length)throw Error('Incomplete prerequisite graph');
  const prerequisiteLimitations=[
    'Authored structural review relationships, not empirical prerequisites or a lock on curriculum progression.',
    'Direct and transitive review targets use scoped canonical anchors only. Recognition and production remain independent.',
    'Evidence categories describe actual recorded observations; absence, age or contradiction does not prove a learning deficiency.',
    'No exercises, cue scheduling, grades, mastery, diagnosis or state writes. The protected tutor remains the session planner.'
  ];
  function prerequisiteGraph(){
    return {schemaVersion:'1.0.0',kind:'curriculum-prerequisite-graph',curriculum:interopCurriculum,curriculumVersion:'1.0.0',
      nodes:[...prerequisiteNodes.values()].map(q=>({...q,prerequisites:q.prerequisites.map(e=>({...e}))})),limitations:[...prerequisiteLimitations]};
  }
  function reviewPrerequisites(ledger,options){
    const o=interopOptions(options,['now','lesson','targets','limit']),{now,lesson=12,limit=6}=o;
    contextScope('beginner',lesson,now);
    if(!Number.isInteger(limit)||limit<1||limit>12)throw new TypeError('Invalid prerequisite focus limit');
    const targets=interopDenseArray(o.targets,8);
    if(!targets.length||new Set(targets).size!==targets.length||targets.some(id=>typeof id!=='string'||!prerequisiteNodes.has(id)||prerequisiteNodes.get(id).lesson>lesson))throw new TypeError('Invalid scoped prerequisite targets');
    targets.sort((a,b)=>prerequisiteIds.get(a)-prerequisiteIds.get(b));
    const history=historyFromLedger(ledger,{now}),{rows,lastOutcomes}=grammarAdaptiveState(history,{stage:'beginner',lesson,now});
    const closure=new Map();
    for(const target of targets){
      const distances=new Map(),queue=prerequisiteNodes.get(target).prerequisites.map(e=>[e.id,1]);
      for(let i=0;i<queue.length;i++){
        const [id,distance]=queue[i];if(distances.has(id))continue;distances.set(id,distance);
        for(const e of prerequisiteNodes.get(id).prerequisites)queue.push([e.id,distance+1]);
      }
      for(const [id,distance] of distances){
        if(!closure.has(id))closure.set(id,[]);
        closure.get(id).push({targetId:target,distance});
      }
    }
    const statuses=['needs-reinforcement','unconfirmed','insufficient-evidence','stale-evidence','recent-observations'];
    function evidence(row){
      const anchors=row.items.filter(q=>q.kind==='anchor'),counts={available:anchors.length,clean:0,incorrect:0,assisted:0,unconfirmed:0,stale:0,unseen:0,exposureOnly:0};
      for(const q of anchors){const state=q.state==='stale'&&lastOutcomes.get(q.id)==='unconfirmed'?'unconfirmed':q.state==='exposure-only'?'exposureOnly':q.state;counts[state]++;}
      const status=counts.incorrect+counts.assisted?'needs-reinforcement':counts.unconfirmed?'unconfirmed':counts.unseen+counts.exposureOnly?'insufficient-evidence':counts.stale?'stale-evidence':'recent-observations';
      return {status,counts};
    }
    const report=[];
    for(const [id,relations] of closure){
      const node=prerequisiteNodes.get(id),distance=Math.min(...relations.map(r=>r.distance));
      for(const skill of ['recognition','production']){
        const row=rows.find(r=>r.concept===id&&r.skill===skill);
        report.push({id,lesson:node.lesson,skill,distance,relations:relations.map(r=>({...r})),...evidence(row)});
      }
    }
    report.sort((a,b)=>a.lesson-b.lesson||prerequisiteIds.get(a.id)-prerequisiteIds.get(b.id)||Number(a.skill==='production')-Number(b.skill==='production'));
    // Equal urgency and distance: diversify concept and skill before
    // falling back to canonical order; never displace stronger evidence.
    const pool=report.filter(r=>r.status!=='recent-observations'),attention=[],used=new Set(),skills={recognition:0,production:0};
    while(pool.length&&attention.length<limit){
      pool.sort((a,b)=>statuses.indexOf(a.status)-statuses.indexOf(b.status)||a.distance-b.distance||Number(used.has(a.id))-Number(used.has(b.id))||skills[a.skill]-skills[b.skill]||a.lesson-b.lesson||prerequisiteIds.get(a.id)-prerequisiteIds.get(b.id)||Number(a.skill==='production')-Number(b.skill==='production'));
      const {id,skill,status}=pool.shift();attention.push({id,skill,status});used.add(id);skills[skill]++;
    }
    return {schemaVersion:'1.0.0',kind:'curriculum-prerequisite-review',curriculum:interopCurriculum,lesson,asOf:now,ledgerEvents:history.length,targets,limit,rows:report,attention,limitations:[...prerequisiteLimitations]};
  }
  // Reviewed links from selected distractors to structural antecedents.
  // The chosen contrast is observable; its psychological cause is not.
  const conceptualContrastDefinitions=[
    ['l09.short-past.1','よんで','l06.te-form'],
    ['l10.superlative-change.1','さむになりました','l05.i-adjectives'],
    ['l10.superlative-change.1','さむいになりました','l05.i-adjectives'],
    ['l11.desire.1','みずをのみます','l03.polite-verbs'],
    ['l11.desire.1','みずをのみました','l03.polite-verbs']
  ],conceptualContrastLinks=new Map();
  function prerequisiteContains(from,to){
    return prerequisiteNodes.get(from).prerequisites.some(e=>e.id===to||prerequisiteContains(e.id,to));
  }
  for(const [suffix,label,prior] of conceptualContrastDefinitions){
    const id='@kf:g1.'+suffix,target='g1.'+prior,rule=diagnosticRules.get(id),item=grammarAdaptiveKnown.get(id),option=item?.exercise.options?.find(o=>o.label===label);
    if(!rule||!option||!rule.cases.some(c=>c.option===option.id)||!prerequisiteContains(item.concept,target))throw Error('Invalid conceptual contrast '+id);
    conceptualContrastLinks.set(id+'|'+option.id,target);
  }
  const conceptualLimitations=[
    'Current response is graded against one canonical ordinary anchor; this is feedback, not durable learner evidence or a psychological diagnosis.',
    'A reviewed distractor identifies an explicit contrast only. Prerequisite links and independently observed earlier difficulty cannot establish causation.',
    'Only canonical ledger observations by skill are used for prerequisite evidence. Missing, stale or conflicting evidence is a reason to check, not a confirmed deficit.',
    'Focus is an advisory list of concepts and skills, not exercise allocation, assessment, mastery, automatic credit or state writes.'
  ];
  function diagnoseConceptualResponse(ledger,options){
    const o=interopOptions(options,['now','lesson','itemId','response','assisted','limit']),{now,lesson=12,itemId,response,assisted=false,limit=4}=o;
    contextScope('beginner',lesson,now);
    if(typeof itemId!=='string'||typeof assisted!=='boolean'||!Number.isInteger(limit)||limit<1||limit>8)throw new TypeError('Invalid conceptual review options');
    const item=grammarAdaptiveKnown.get(itemId);
    if(!item||item.kind!=='anchor'||item.lesson>lesson||content.isRetired(itemId))throw new TypeError('Expected scoped canonical ordinary anchor');
    const spec=item.exercise;
    if(spec.format==='choice'){
      if(typeof response!=='string'||!spec.options.some(q=>q.id===response))throw new TypeError('Expected canonical selected option');
    }else if(spec.format==='text'){
      if(typeof response!=='string'||response.length>512||!normalizeResponse(response,spec.normalizer)||/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(response))throw new TypeError('Expected nonempty bounded response');
    }else throw new TypeError('Unsupported conceptual anchor format');
    const grade=gradeExercise(spec,response,{assisted}),review=reviewPrerequisites(ledger,{now,lesson,targets:[item.concept],limit:1});
    const result=grade.correct?(assisted?'assisted-correct':'correct'):(assisted?'assisted-incorrect':'incorrect');
    const explanation=grade.correct?null:diagnosticExplain(itemId,response),related=explanation?conceptualContrastLinks.get(itemId+'|'+response)||null:null;
    const contrast=explanation?{evidence:'selected-distractor',focus:explanation.focus,message:explanation.message,relatedPrerequisite:related}:null;
    const focus=[];
    if(result!=='correct'){
      focus.push({id:item.concept,skill:item.skill,reason:grade.correct?'current-assisted':'current-incorrect'});
      const statuses=['needs-reinforcement','unconfirmed','insufficient-evidence','stale-evidence'];
      const candidates=review.rows.filter(r=>r.skill===item.skill&&statuses.includes(r.status)).sort((a,b)=>statuses.indexOf(a.status)-statuses.indexOf(b.status)||a.distance-b.distance||prerequisiteIds.get(a.id)-prerequisiteIds.get(b.id));
      for(const row of candidates.slice(0,limit-1))focus.push({id:row.id,skill:row.skill,reason:row.status==='needs-reinforcement'?'prior-observed-difficulty':'check-prerequisite-evidence'});
    }
    return {schemaVersion:'1.0.0',kind:'conceptual-response-review',curriculum:interopCurriculum,lesson,asOf:now,ledgerEvents:review.ledgerEvents,item:{id:itemId,concept:item.concept,lesson:item.lesson,skill:item.skill},result,contrast,prerequisites:review.rows,limit,focus,limitations:[...conceptualLimitations]};
  }
  const reinforcementLimitations=[
    'Advisory follow-up uses the unchanged protected tutor, not a second exercise scheduler. No new credit, grades, forecasts or ledger changes.',
    'The reviewed item and potentially cued assessment families are reserved before planning; deferred priorities remain advisory, never forced into a session.',
    'Current answer feedback is not committed evidence. A host must reconcile real outcomes and replan for subsequent sessions.'
  ];
  function planConceptualReinforcement(ledger,options){
    const o=interopOptions(options,['now','lesson','itemId','response','assisted','limit','sessionOptions']);
    const {sessionOptions,...diagnosticOptions}=o,review=diagnoseConceptualResponse(ledger,diagnosticOptions);
    const sessionInput=interopOptions(sessionOptions,['limit','assessmentLimit','newLimit','reviews','reserved','minimumHorizon','recoveryLimit','introductionLimit','gapLimit','weeklyGoal']);
    const reserved=interopDenseArray(sessionInput.reserved===undefined?[]:sessionInput.reserved,10000);
    if(reserved.some(id=>!identifier(id)||/[^A-Za-z0-9_@.:-]/u.test(id)))throw new TypeError('Invalid conceptual reinforcement reservations');
    const protectedConcepts=[...new Set([review.item.concept,...(review.contrast?.relatedPrerequisite?[review.contrast.relatedPrerequisite]:[])])];
    // The just-reviewed item (and explicit antecedent mentioned in feedback)
    // can cue independent probes even if the answer is not yet committed.
    const probes=[...novelProbes.values(),...scenarioProbes.values()].filter(p=>protectedConcepts.includes(competencyRouteConcept[p.routeId])||
      [...(holdoutFamilyIds.get(p.family)||[]),...(strictCueIds.get(competencyRouteConcept[p.routeId])||[]),...(strictScenarioFamilies.get(p.family)||[])].includes(review.item.id));
    const exclusions=[...new Set([...reserved,review.item.id,...probes.map(p=>p.id)])];
    const session=cumulativeTutorPlan(ledger,{...sessionInput,now:review.asOf,lesson:review.lesson,stage:'beginner',protectWaiting:true,reserved:exclusions});
    const selected=[...session.practice,...session.recovery,...session.gaps,...session.introductions];
    const recommendations=review.focus.map(f=>{
      const row=review.prerequisites.find(r=>r.id===f.id&&r.skill===f.skill);
      const action=f.reason==='current-incorrect'?(review.contrast?'review-current-contrast':'review-current-response'):f.reason==='current-assisted'?'practice-without-help':f.reason==='prior-observed-difficulty'?'reinforce-observed-prerequisite':row?.status==='unconfirmed'?'clarify-conflicting-evidence':row?.status==='stale-evidence'?'refresh-stale-evidence':'check-missing-evidence';
      const plannedIds=selected.filter(q=>q.concept===f.id&&q.skill===f.skill).map(q=>q.id);
      return {id:f.id,skill:f.skill,action,disposition:plannedIds.length?'included-by-tutor':'deferred-by-tutor',plannedIds};
    });
    return {schemaVersion:'1.0.0',kind:'conceptual-reinforcement-plan',review,protectedConcepts,session,recommendations,limitations:[...reinforcementLimitations]};
  }
  const recoveryReviewLimitations=[
    'Historical ledger view only: a difficulty is a recorded ordinary anchor error or assisted answer, not an inferred misconception.',
    'Recovery requires a clean correction of the difficulty anchor, then a different clean same-skill anchor after the selected quiet interval since the last known concept cue.',
    'Exams, exposures, skips, held-out responses and other-skill events do not validate recovery; known concept cues reset the interval. Simultaneous conflicting observations are unconfirmed.',
    'Validation describes recorded observations, not mastery, JLPT readiness, a guarantee of retention or a causal diagnosis. No exercise scheduling, credit, persistence or forecasts.'
  ];
  function reviewConceptualRecovery(ledger,options){
    const o=interopOptions(options,['now','lesson','targets','minimumHorizon']),{now,lesson=12,minimumHorizon=7}=o;
    contextScope('beginner',lesson,now);
    if(!assessmentHorizons.includes(minimumHorizon))throw new TypeError('Invalid recovery horizon');
    const scoped=curriculumIndex.filter(c=>c.lesson<=lesson).map(c=>c.id);
    const targets=o.targets===undefined?scoped:interopDenseArray(o.targets,36);
    if(!targets.length||new Set(targets).size!==targets.length||targets.some(id=>typeof id!=='string'||!scoped.includes(id)))throw new TypeError('Invalid recovery targets');
    targets.sort((a,b)=>prerequisiteIds.get(a)-prerequisiteIds.get(b));
    const selected=new Set(targets),records=[...readOutcomeLedger(ledger,now).values()].sort(compareOutcomeRecords),byConcept=new Map(targets.map(id=>[id,new Map()]));
    // Reuse the tutor's canonical cue catalogue rather than assume that
    // an exercise can only be associated with its own internal concept label.
    const cues=new Map();
    for(const id of targets)for(const x of strictCueIds.get(id)||[]){if(!cues.has(x))cues.set(x,new Set());cues.get(x).add(id);}
    for(const {envelope} of records){
      const e=envelope.event,known=grammarAdaptiveKnown.get(e.x),probe=findHoldout(e.x),concept=known?.concept??(probe?competencyRouteConcept[probe.routeId]:portableOrdinary.get(e.x)?.concept);
      const associations=new Set(cues.get(e.x)||[]);if(selected.has(concept))associations.add(concept);
      for(const id of associations){
        const times=byConcept.get(id);if(!times.has(e.time))times.set(e.time,[]);
        const anchor=known?.kind==='anchor'&&known.concept===id&&envelope.purpose==='practice'&&e.kind==='answer';
        times.get(e.time).push({e,known,anchor});
      }
    }
    const interval=minimumHorizon*DAY_MS,rows=[];
    for(const id of targets)for(const skill of ['recognition','production']){
      let lastCueAt=null,difficultyAt=null,difficultyItem=null,difficultyKind=null,correctionAt=null,validationAt=null,validationItem=null,unconfirmedAt=null,episodes=0,validatedEpisodes=0,relapses=0,episodeValidated=false;
      const ambiguousItems=new Set();
      for(const [time,events] of byConcept.get(id)){
        const relevant=events.filter(r=>r.anchor&&r.known.skill===skill);
        if(relevant.length>1){
          // Do not choose an ordering for simultaneous ordinary observations.
          for(const r of relevant)ambiguousItems.add(r.e.x);unconfirmedAt=time;correctionAt=null;validationAt=null;validationItem=null;
        }else if(relevant.length===1){
          const {e}=relevant[0],same=events.filter(r=>r.e.x===e.x);
          if(same.length>1){ambiguousItems.add(e.x);unconfirmedAt=time;correctionAt=null;validationAt=null;validationItem=null;}
          else {
            // A clean answer on another anchor cannot erase unresolved
            // conflicting observations. Resolve each affected anchor separately.
            ambiguousItems.delete(e.x);if(!ambiguousItems.size)unconfirmedAt=null;
            if(!e.ok||e.assisted){
              if(difficultyAt===null||episodeValidated){episodes++;if(episodeValidated)relapses++;}
              episodeValidated=false;difficultyAt=time;difficultyItem=e.x;difficultyKind=e.assisted?'assisted':'incorrect';correctionAt=null;validationAt=null;validationItem=null;
            }else if(difficultyAt!==null&&!ambiguousItems.size){
              if(e.x===difficultyItem&&correctionAt===null&&time>difficultyAt){correctionAt=time;}
              else if(correctionAt!==null&&e.x!==difficultyItem&&time>correctionAt&&events.length===1&&lastCueAt!==null&&time-lastCueAt>=interval){
                validationAt=time;validationItem=e.x;
                if(!episodeValidated){validatedEpisodes++;episodeValidated=true;}
              }
            }
          }
        }
        // Every mapped event, even exam/other skill/exposure, may have cued
        // the concept. A later clean distinct anchor must wait again.
        lastCueAt=time;
      }
      const elapsed=lastCueAt===null?null:now-lastCueAt;
      let status,remainingMs=null;
      if(unconfirmedAt!==null)status='unconfirmed';
      else if(difficultyAt===null)status='no-difficulty-observed';
      else if(correctionAt===null)status='needs-correction';
      else if(validationAt!==null)status=now-validationAt>30*DAY_MS?'stale-validation':'validated';
      else {remainingMs=Math.max(0,interval-elapsed);status=remainingMs?'waiting':'eligible-for-check';}
      rows.push({id,lesson:prerequisiteNodes.get(id).lesson,skill,status,episodes,validatedEpisodes,relapses,difficulty:difficultyAt===null?null:{itemId:difficultyItem,at:difficultyAt,kind:difficultyKind},correctionAt,validation:validationAt===null?null:{itemId:validationItem,at:validationAt},unconfirmedAt,lastCueAt,remainingMs});
    }
    return {schemaVersion:'1.0.0',kind:'conceptual-recovery-review',curriculum:interopCurriculum,lesson,asOf:now,ledgerEvents:records.length,minimumHorizon,targets,rows,limitations:[...recoveryReviewLimitations]};
  }
  const recoveryAttentionLimitations=[
    'Advisory follow-up only, based on the canonical recovery review. No exercises, scheduling, credit, predicted relapse or state changes.',
    'Unresolved conflicts and observed renewed difficulty precede ordinary checks. Quiet windows are shown separately and must not be interpreted as implicit practice targets.',
    'A stale validation may require a new quiet interval after a known cue. Absence of a recommendation does not establish mastery.'
  ];
  function planConceptualRecoveryReview(ledger,options){
    const o=interopOptions(options,['now','lesson','targets','minimumHorizon','limit']),{limit=6,...reviewOptions}=o;
    if(!Number.isInteger(limit)||limit<1||limit>12)throw new TypeError('Invalid recovery attention limit');
    const review=reviewConceptualRecovery(ledger,reviewOptions),attention=[],waiting=[];
    const interval=review.minimumHorizon*DAY_MS;
    for(const row of review.rows){
      const {id,skill,status,relapses,lastCueAt}=row;
      if(status==='no-difficulty-observed'||status==='validated')continue;
      if(status==='waiting'||status==='stale-validation'){
        const remainingMs=status==='waiting'?row.remainingMs:Math.max(0,interval-(review.asOf-lastCueAt));
        if(remainingMs>0){waiting.push({id,skill,action:status==='waiting'?'preserve-quiet-window':'wait-before-retention-recheck',remainingMs});continue;}
      }
      const action=status==='unconfirmed'?'clarify-conflict':status==='needs-correction'?(row.difficulty.kind==='assisted'?'practice-without-help':relapses?'reinforce-renewed-difficulty':'review-recorded-error'):status==='stale-validation'?'recheck-stale-validation':'delayed-independent-check';
      attention.push({id,skill,status,action,relapses});
    }
    const priority=r=>r.status==='unconfirmed'?0:r.status==='needs-correction'?(r.relapses?1:2):r.status==='stale-validation'?3:4;
    attention.sort((a,b)=>priority(a)-priority(b)||prerequisiteIds.get(a.id)-prerequisiteIds.get(b.id)||Number(a.skill==='production')-Number(b.skill==='production'));
    waiting.sort((a,b)=>a.remainingMs-b.remainingMs||prerequisiteIds.get(a.id)-prerequisiteIds.get(b.id)||Number(a.skill==='production')-Number(b.skill==='production'));
    return {schemaVersion:'1.0.0',kind:'conceptual-recovery-attention',review,limit,attention:attention.slice(0,limit),waiting,limitations:[...recoveryAttentionLimitations]};
  }
  // Paired first-encounter evidence over existing isolated probe IDs. No
  // catalogue additions, wire changes or implicit credit to other planners.
  const transferPairs=[...scenarioProbes.values()].map(second=>{
    const first=novelProbes.get('@kf:probe.p300.'+second.routeId);
    if(!first||first.skill!==second.skill||first.foundation!==second.foundation||first.context!==second.context)throw Error('Incompatible transfer pair');
    return Object.freeze({routeId:second.routeId,concept:competencyRouteConcept[second.routeId],family:second.family,lesson:second.lesson,skill:second.skill,foundation:second.foundation,context:second.context,probes:Object.freeze([first.id,second.id])});
  });
  const unpairedTransfer=[...novelProbes.values()].filter(p=>!transferPairs.some(q=>q.routeId===p.routeId)).map(p=>p.routeId);
  const transferLimitations=[
    'Six existing authored pairs, each with two distinct recorded probe IDs and situations; first recorded encounters only. Unrecorded exposure is unknown.',
    'Both same-skill prerequisite items need clean ordinary practice and a quiet interval since the last mapped family/concept cue. Exposure, simultaneous related events, and assistance do not qualify.',
    'Two qualifying clean first responses constitute limited paired-context evidence, not broad generalization, mastery, JLPT readiness, or a score. Repeated answers never upgrade novelty.',
    'Read-only ledger review; no persisted data, automatic grades, reservations, or teaching credit.'
  ];
  function reviewPairedTransfer(ledger,options,pairs,maxRoutes,cueFamilies=strictScenarioFamilies){
    const o=interopOptions(options,['now','lesson','minimumHorizon','routes']),{now,lesson=12,minimumHorizon=7}=o;
    contextScope('beginner',lesson,now);
    if(!assessmentHorizons.includes(minimumHorizon))throw new TypeError('Invalid transfer horizon');
    const scope=pairs.filter(p=>p.lesson<=lesson),routes=o.routes===undefined?scope.map(p=>p.routeId):interopDenseArray(o.routes,maxRoutes);
    if(o.routes!==undefined&&!routes.length||new Set(routes).size!==routes.length||routes.some(r=>typeof r!=='string'||!scope.some(p=>p.routeId===r)))throw new TypeError('Invalid transfer routes');
    const records=[...readOutcomeLedger(ledger,now).values()].sort(compareOutcomeRecords),rows=[],interval=minimumHorizon*DAY_MS;
    for(const p of scope.filter(p=>routes.includes(p.routeId))){
      const cueIds=cueFamilies.get(p.family),times=new Map(),states=new Map(),attempts=new Map(p.probes.map(id=>[id,{id,firstAt:null,observations:0,firstOutcome:'unseen',qualified:false,quietBeforeMs:null,reason:'unseen'}]));
      for(const {envelope} of records){const e=envelope.event;if(!cueIds.has(e.x))continue;if(!times.has(e.time))times.set(e.time,[]);times.get(e.time).push(envelope);}
      let lastCueAt=null;
      const prepared=()=>states.get(p.foundation)==='clean'&&states.get(p.context)==='clean';
      for(const [time,events] of times){
        for(const [id,row] of attempts){
          const matching=events.filter(q=>q.event.x===id);
          if(!matching.length)continue;
          if(row.observations===0){
            row.firstAt=time;row.quietBeforeMs=lastCueAt===null?null:time-lastCueAt;
            const e=matching[0].event;
            row.firstOutcome=matching.length!==1?'unconfirmed':e.kind!=='answer'?'exposure':e.assisted?'assisted':e.ok?'clean':'incorrect';
            row.reason=matching.length!==1?'conflicting-first-observation':events.length!==1?'simultaneous-related-cue':!['clean','incorrect'].includes(row.firstOutcome)?'not-independent-answer':!prepared()?'prerequisites-missing-or-unclean':row.quietBeforeMs===null||row.quietBeforeMs<interval?'quiet-interval-too-short':'qualified';
            row.qualified=row.reason==='qualified';
          }
          row.observations+=matching.length;
        }
        // Evaluate probes before changing prerequisites; only actual clean
        // ordinary practice is accepted. Exams/skips/exposure reset quiet
        // time but cannot by themselves create preparation evidence.
        for(const id of [p.foundation,p.context]){
          const matching=events.filter(q=>q.event.x===id);
          if(!matching.length)continue;
          const answers=matching.filter(q=>q.event.kind==='answer');
          if(!answers.length)continue;
          // An exam cannot create preparation, but explicit failure or
          // assistance invalidates an older clean prerequisite. Ambiguous
          // simultaneous answers must not choose the most favorable copy.
          if(matching.length!==1||answers.some(q=>!q.event.ok||q.event.assisted)){states.set(id,'unclean');continue;}
          if(answers[0].purpose==='practice')states.set(id,'clean');
        }
        lastCueAt=time;
      }
      const probes=[...attempts.values()],qualified=probes.filter(x=>x.qualified),passed=qualified.filter(x=>x.firstOutcome==='clean').length;
      const status=qualified.length===2?(passed===2?'paired-clean':passed===1?'mixed-first-outcomes':'paired-incorrect'):qualified.length===1?'single-qualified':probes.some(x=>x.observations)?'no-qualified-first-outcome':'unseen';
      const waitingMs=prepared()&&lastCueAt!==null?Math.max(0,interval-(now-lastCueAt)):null;
      rows.push({routeId:p.routeId,concept:p.concept,family:p.family,lesson:p.lesson,skill:p.skill,prerequisites:{foundation:p.foundation,context:p.context,prepared:prepared()},lastCueAt,waitingMs,probes,status,qualified:qualified.length,passed});
    }
    return {lesson,asOf:now,ledgerEvents:records.length,minimumHorizon,rows};
  }
  function reviewContextTransfer(ledger,options){
    const review=reviewPairedTransfer(ledger,options,transferPairs,6),unpaired=unpairedTransfer.filter(id=>reinforcementRows.find(r=>r.id===id).lesson<=review.lesson);
    return {schemaVersion:'1.0.0',kind:'paired-context-transfer-review',curriculum:interopCurriculum,...review,unpairedRoutes:unpaired,limitations:[...transferLimitations]};
  }
  // Editorial contrast inventory: describe what actually varies, not
  // a psychometric estimate of generalization or memory.
  const transferVariations=Object.freeze({
    'distance':'shared-demonstrative-changed-setting',
    'routine-nonpast':'changed-verb-and-routine',
    'routine-negative':'changed-verb-class',
    'past-affirmative':'shared-verb-changed-object-and-setting',
    'past-negative':'changed-verb-same-polite-pattern',
    'ongoing-production':'changed-verb-te-pattern'
  });
  const transferAuditLimitations=[
    'Paired evidence is bounded to the authored variation; shared targets may be recognized through memorized cues. No mechanical-memorization diagnosis or score.',
    'Only unseen recorded probe IDs may be suggested. One candidate per family, explicit related reservations block candidates. A consumed probe never becomes novel again.',
    'A clean pair older than 30 days needs a new authored context, not a repeat. Missing new contexts are reported, not manufactured or scheduled.',
    'Suggestions are read-only and require recomputation before delivery. No new grades, automatic credit, hidden learner information or persistence.'
  ];
  function auditContextTransfer(ledger,options){
    const o=interopOptions(options,['now','lesson','minimumHorizon','routes','reserved','limit']),{reserved=[],limit=4,...reviewOptions}=o;
    if(!Number.isInteger(limit)||limit<1||limit>6)throw new TypeError('Invalid transfer audit limit');
    const ids=interopDenseArray(reserved,10000);
    if(ids.some(id=>!identifier(id)))throw new TypeError('Invalid transfer reservation');
    const blocked=new Set(ids),review=reviewContextTransfer(ledger,reviewOptions),rows=[],pool=[];
    for(const row of review.rows){
      const unseen=row.probes.filter(q=>q.observations===0),variation=transferVariations[row.routeId],shared=variation.startsWith('shared-');
      const repeatObservations=row.probes.reduce((n,q)=>n+Math.max(0,q.observations-1),0);
      const evidence=row.status==='paired-clean'?(shared?'paired-clean-shared-target':'paired-clean-changed-target'):'not-paired-clean';
      let action,candidateId=null;
      if(!row.prerequisites.prepared)action='refresh-prerequisites';
      else if(unseen.length){
        if([...strictScenarioFamilies.get(row.family)].some(id=>blocked.has(id)))action='reserved-related-family';
        else if(row.waitingMs!==0)action='preserve-quiet-window';
        else {action='eligible-unseen-check';pool.push({row,probe:unseen[0].id});}
      }else if(row.status==='paired-clean'&&review.asOf-Math.max(...row.probes.map(q=>q.firstAt))<=30*DAY_MS)action='paired-evidence-observed';
      else action='new-authored-context-needed';
      rows.push({routeId:row.routeId,variation,repeatObservations,evidence,action,candidateId});
    }
    const selected=[],families=new Set();
    pool.sort((a,b)=>b.row.passed-a.row.passed||b.row.qualified-a.row.qualified||a.row.lesson-b.row.lesson||(a.row.routeId<b.row.routeId?-1:a.row.routeId>b.row.routeId?1:0));
    for(const q of pool){
      const entry=rows.find(x=>x.routeId===q.row.routeId);
      if(families.has(q.row.family)||selected.length===limit){entry.action='deferred-by-bounds';continue;}
      families.add(q.row.family);entry.candidateId=q.probe;selected.push({routeId:q.row.routeId,id:q.probe,family:q.row.family,skill:q.row.skill});
    }
    return {schemaVersion:'1.0.0',kind:'paired-context-transfer-audit',review,limit,rows,selected,limitations:[...transferAuditLimitations]};
  }
  const productivePairs=[...new Set([...productiveProbes.values()].map(q=>q.routeId))].map(routeId=>{
    const candidates=[...productiveProbes.values()].filter(p=>p.routeId===routeId),[a,b]=candidates;
    if(candidates.length!==2||a.foundation!==b.foundation||a.context!==b.context||a.target!==b.target||a.scene===b.scene)throw Error('Invalid productive pair');
    return Object.freeze({routeId,concept:competencyRouteConcept[routeId],family:a.family,lesson:a.lesson,skill:'production',foundation:a.foundation,context:a.context,probes:Object.freeze(candidates.map(q=>q.id))});
  });
  const productiveLimitations=[
    'Eight isolated authored text-production probes in four new pairs; familiar procedures in distinct contexts, not a standardized proficiency test.',
    'First recorded encounter only, same-skill prerequisites and quiet intervals use all known mapped cues, including earlier probe generations. Unrecorded exposure is unknown.',
    'No options or accepted answers in question/catalogue payloads. Grade only after response; record exposure if a question is viewed without an answer. Host is responsible for preserving novelty.',
    'No automatic learning credit or actual reservation. Old assessment denominators and ordinary/exam banks are unchanged. Recompute plan against current ledger before delivery.'
  ];
  function productiveCatalogue(){return [...productiveProbes.values()].map(({id,routeId,family,scene,lesson,skill})=>({id,routeId,family,scene,lesson,skill}));}
  function productiveQuestion(id){
    const p=productiveProbes.get(id);if(!p)return null;
    const {exercise:e}=p;return {id:e.id,lesson:e.lesson,skill:e.skill,format:e.format,prompt:e.prompt};
  }
  function productiveGrade(id,response,options){
    const p=productiveProbes.get(id),{assisted}=interopOptions(options,['assisted']);
    if(!p||typeof assisted!=='boolean')throw new TypeError('Known productive probe and explicit assistance flag required');
    // A one-verb completion should not accept a string assembled from
    // punctuation-separated fragments. NFC handles decomposed kana; only
    // outer whitespace and authored kana/kanji spellings are tolerated.
    const normalized=typeof response==='string'&&response.length<=512?response.normalize('NFC').trim():null;
    const valid=normalized!==null&&p.exercise.answers.some(answer=>answer.normalize('NFC')===normalized);
    return gradeExercise(p.exercise,valid?normalized:null,{assisted});
  }
  function productiveReview(ledger,options){
    return {schemaVersion:'1.0.0',kind:'productive-context-transfer-review',curriculum:interopCurriculum,...reviewPairedTransfer(ledger,options,productivePairs,4,productiveCueFamilyIds),limitations:[...productiveLimitations]};
  }
  function productivePlan(ledger,options){
    const o=interopOptions(options,['now','lesson','minimumHorizon','routes','reserved','limit']),{reserved=[],limit=4,...reviewOptions}=o;
    if(!Number.isInteger(limit)||limit<1||limit>4)throw new TypeError('Invalid productive limit');
    const ids=interopDenseArray(reserved,10000);if(ids.some(id=>!identifier(id)))throw new TypeError('Invalid productive reservations');
    const review=productiveReview(ledger,reviewOptions),blocked=new Set(ids),families=new Set(),selected=[];
    const pool=review.rows.filter(r=>r.prerequisites.prepared&&r.waitingMs===0&&r.probes.some(p=>p.observations===0)&&![...productiveCueFamilyIds.get(r.family)].some(id=>blocked.has(id)));
    pool.sort((a,b)=>b.passed-a.passed||b.qualified-a.qualified||a.lesson-b.lesson||(a.routeId<b.routeId?-1:1));
    for(const row of pool){if(selected.length===limit)break;if(families.has(row.family))continue;families.add(row.family);selected.push({id:row.probes.find(p=>p.observations===0).id,routeId:row.routeId,family:row.family,skill:'production'});}
    return {schemaVersion:'1.0.0',kind:'productive-context-transfer-plan',review,limit,selected,limitations:[...productiveLimitations]};
  }
  function productiveCatalogueAudit(){
    const rows=productivePairs.map(r=>{
      const probes=r.probes.map(id=>productiveProbes.get(id)),sameClass=probes[0].verbClass===probes[1].verbClass,base=strictScenarioFamilies.get(r.family),risk=productiveCueFamilyIds.get(r.family);
      return {routeId:r.routeId,family:r.family,target:probes[0].target,lesson:r.lesson,
        comparability:sameClass?'same-class-different-lexeme':'cross-class-contrast',difficulty:'editorial-only',
        mappedCueCount:base.size,extendedCueCount:risk.size,
        items:probes.map(p=>({id:p.id,verbClass:p.verbClass,declaredDifficulty:p.exercise.difficulty,acceptedSpellings:p.exercise.answers.length,...productiveCueAudit.get(p.id)}))};
    });
    return {schemaVersion:'1.0.0',kind:'productive-context-catalogue-audit',rows,limitations:[
      'Editorial comparison: same task target, text format, supplied dictionary form and gloss. Different conjugation classes or lexemes are not calibrated for equal difficulty.',
      'Exact normalized answer overlaps in ordinary/older text items are recorded cue risks, not proof of memorization. Additional cues block new productive checks and explicit related reservations.',
      'No answer strings, prompt text, empirical difficulty estimate or learner credit. Audit is for host/editorial use, not a question presentation.'
    ]};
  }
  // Cross-generation review: the legacy pair APIs remain unchanged.
  const longitudinalRoutes=productivePairs.map(r=>{
    const candidates=allHoldoutProbes().filter(q=>q.routeId===r.routeId&&q.skill==='production');
    if(candidates.some(q=>q.foundation!==r.foundation||q.context!==r.context||q.family!==r.family||q.lesson!==r.lesson)||new Set(candidates.map(q=>q.id)).size!==candidates.length)throw Error('Incompatible longitudinal probes');
    return {...r,probes:candidates.map(q=>q.id)};
  });
  const longitudinalCueIds=new Map();
  for(const r of longitudinalRoutes){
    const ids=new Set(productiveCueFamilyIds.get(r.family));
    for(const id of r.probes){
      const keys=normalizedKeys(findHoldout(id).exercise);
      for(const [other,answers] of [...ordinaryKeys,...olderKeys])if([...keys].some(key=>answers.has(key)))ids.add(other);
    }
    longitudinalCueIds.set(r.family,ids);
  }
  const longitudinalLimitations=[
    'Fifteen existing production probe IDs across four routes and three generations. Distinct first recorded encounters only; repeated success cannot restore novelty.',
    'Every qualifying first answer requires clean same-skill prerequisites and a recorded 1, 7 or 30 day quiet interval since mapped cues, including known exact answer overlaps. Unrecorded exposure is unknown.',
    'Horizon counts are nested, not additive. Clean span is elapsed time between distinct qualified first successes, not an uninterrupted retention interval. No calibrated difficulty, mastery, JLPT score, learning credit or scheduling.'
  ];
  function summarizeLongitudinal(probes,days){
    const eligible=probes.filter(p=>p.qualifiedHorizons.includes(days)),clean=eligible.filter(p=>p.firstOutcome==='clean');
    const firstCleanAt=clean.length?Math.min(...clean.map(p=>p.firstAt)):null,lastCleanAt=clean.length?Math.max(...clean.map(p=>p.firstAt)):null;
    return {days,qualified:eligible.length,passed:clean.length,firstCleanAt,lastCleanAt,cleanSpanMs:firstCleanAt===null?null:lastCleanAt-firstCleanAt};
  }
  function reviewLongitudinalSet(ledger,options,routes,cues,kind,limitations){
    const review=reviewPairedTransfer(ledger,options,routes,routes.length,cues);
    const rows=review.rows.map(({status,qualified,passed,probes,...row})=>{
      const annotated=probes.map(p=>({...p,generation:p.id.split('.')[1],qualifiedHorizons:['qualified','quiet-interval-too-short'].includes(p.reason)&&p.quietBeforeMs!==null?assessmentHorizons.filter(d=>p.quietBeforeMs>=d*DAY_MS):[]}));
      const horizons=assessmentHorizons.map(d=>summarizeLongitudinal(annotated,d)),selected=horizons.find(h=>h.days===review.minimumHorizon);
      const {days,...summary}=selected;
      return {...row,probes:annotated,horizons,...summary,observed:annotated.filter(p=>p.observations>0).length,
        status:qualified===0?'no-qualified':passed===0?'qualified-errors-only':passed!==qualified?'mixed-qualified':passed===1?'single-clean':'multiple-clean'};
    });
    return {schemaVersion:'1.0.0',kind,curriculum:interopCurriculum,...review,rows,limitations:[...limitations]};
  }
  function reviewProductiveLongitudinal(ledger,options){
    return reviewLongitudinalSet(ledger,options,longitudinalRoutes,longitudinalCueIds,'productive-longitudinal-review',longitudinalLimitations);
  }
  const expandedAllRoutes=[...longitudinalRoutes,...expandedRoutes],expandedCueIds=new Map(),expandedAllProbes=[...allHoldoutProbes(),...expandedProbes.values()];
  const expandedKeys=new Map(expandedAllProbes.map(p=>[p.id,normalizedKeys(p.exercise)]));
  const expandedAnswerUse=new Map();
  for(const p of expandedProbes.values()){
    const keys=expandedKeys.get(p.id),prompt=normalizeResponse(p.exercise.prompt,'ja');
    if(!keys.size||[...keys].some(k=>!k||prompt.includes(k)||expandedAnswerUse.has(k)))throw Error('Expanded answer overlap or leak');
    for(const key of keys)expandedAnswerUse.set(key,p.id);
  }
  // The initial exact-answer audit misses a different question whose
  // visible prompt/choice contains the target form (e.g. おきる in an
  // unrelated short-negative prompt). Screen authored presentation text,
  // not learner response text; conservative substring risks, not parsing.
  const expandedPresentation=new Map([...portableOrdinary,...expandedAllProbes.map(p=>[p.id,p.exercise])].map(([id,q])=>[
    id,[q.prompt,...(q.options??[]).map(o=>o.label),...(q.tokens??[]).map(o=>o.label)].map(x=>normalizeResponse(x,'ja')).filter(Boolean)
  ]));
  const expandedRiskStats=new Map(),keySources=[...ordinaryKeys,...expandedKeys];
  for(const r of expandedAllRoutes){
    const base=new Set([...(longitudinalCueIds.get(r.family)??strictCueIds.get(r.concept)),r.foundation,r.context,...r.probes]);
    const exact=new Set(),visible=new Set(),targetKeys=new Set(r.probes.flatMap(id=>[...expandedKeys.get(id)]));
    for(const [other,keys] of keySources)if([...targetKeys].some(key=>keys.has(key)))exact.add(other);
    for(const [other,texts] of expandedPresentation)if(texts.some(text=>[...targetKeys].some(key=>text.includes(key))))visible.add(other);
    const original=new Set([...base,...exact]),ids=new Set([...original,...visible]);
    expandedCueIds.set(r.family,ids);
    expandedRiskStats.set(r.routeId,{mappedCueCount:base.size,exactAnswerCueCount:exact.size,visibleTextCueCount:visible.size,
      addedVisibleCueCount:[...visible].filter(id=>!original.has(id)).length,totalCueCount:ids.size});
  }
  const expandedLimitations=[
    'Seven productive routes, 24 distinct holdout IDs across four generations; only nine new authored probes. Older report denominators remain unchanged.',
    'Each new route has two distinct same-skill productive prerequisites, immutable first encounters and 1/7/30-day known cue gaps including exact answers and conservative visible prompt/choice/token overlaps.',
    'The horizon counts are nested; no score, mastery, psychometric equivalence, automatic practice credit or schedule. Unknown exposures remain unknown.'
  ];
  function coverageCatalogue(){
    return [...expandedProbes.values()].map(({id,routeId,concept,family,scene,lesson,skill})=>({id,routeId,concept,family,scene,lesson,skill}));
  }
  function coverageQuestion(id){
    const q=expandedProbes.get(id)?.exercise;return q?{id:q.id,lesson:q.lesson,skill:q.skill,format:q.format,prompt:q.prompt}:null;
  }
  function coverageGrade(id,response,options){
    const q=expandedProbes.get(id)?.exercise,{assisted}=interopOptions(options,['assisted']);
    if(!q||typeof assisted!=='boolean')throw new TypeError('Known expanded probe and explicit assistance flag required');
    const normalized=typeof response==='string'&&response.length<=512?response.normalize('NFC').trim():null;
    const valid=normalized!==null&&q.answers.some(a=>a.normalize('NFC')===normalized);
    return gradeExercise(q,valid?normalized:null,{assisted});
  }
  function coverageReview(ledger,options){
    return reviewLongitudinalSet(ledger,options,expandedAllRoutes,expandedCueIds,'productive-coverage-review',expandedLimitations);
  }
  function coverageCatalogueAudit(){
    const covered=new Set(expandedAllRoutes.map(r=>r.concept));
    const rows=expandedAllRoutes.map(r=>{
      const probes=r.probes.map(id=>findHoldout(id)),fresh=probes.filter(p=>expandedProbes.has(p.id)),ids=expandedCueIds.get(r.family);
      return {routeId:r.routeId,concept:r.concept,lesson:r.lesson,contexts:probes.length,newContexts:fresh.length,
        comparison:fresh.length?'cross-class-editorial':'legacy-editorial',difficulty:'not-calibrated',
        verbClasses:[...new Set(fresh.map(p=>p.verbClass))],...expandedRiskStats.get(r.routeId),
        otherRouteCues:expandedAllRoutes.filter(q=>q.routeId!==r.routeId&&q.probes.some(id=>ids.has(id))).map(q=>q.routeId)};
    });
    return {schemaVersion:'1.0.0',kind:'productive-coverage-catalogue-audit',coveredConcepts:curriculumIndex.filter(c=>covered.has(c.id)).map(c=>c.id),
      uncoveredConcepts:curriculumIndex.filter(c=>!covered.has(c.id)).map(c=>c.id),rows,limitations:[
        'Authored coverage only: seven concepts within the current beginner curriculum, not calibrated JLPT coverage or equal difficulty. New routes vary lexical items and conjugation classes.',
        'Exact accepted text and visible normalized prompt/choice/token substrings are conservative known cues. Substrings may overblock; hints, explanations, unlogged exposure and paraphrases are not exhaustively detected.',
        'Directed other-route cue associations are not interchangeable competencies. Counts contain no answer strings or prompts and grant no credit.'
      ]};
  }
  const productiveCoverage=Object.freeze({catalogue:coverageCatalogue,question:coverageQuestion,grade:coverageGrade,review:coverageReview,audit:coverageAudit,auditCatalogue:coverageCatalogueAudit});
  const longitudinalAuditLimitations=[
    'Stability is a bounded observation rule, not inferred durable mastery: at least two distinct qualified first successes, a requested elapsed span, and latest independent evidence no older than 30 days.',
    'Unresolved later conflicts, later incorrect or assisted productive probe responses and mixed first outcomes remain visible; a repeat cannot erase them or renew independent evidence.',
    'Recommendations are advisory only. Existing unseen IDs are finite; no new context is synthesized, reserved or scheduled. Recompute from the current canonical ledger.'
  ];
  function auditLongitudinalSet(ledger,options,reviewFn,cueMap,kind){
    const o=interopOptions(options,['now','lesson','minimumHorizon','routes','minimumSpanDays']),{minimumSpanDays=30,...reviewOptions}=o;
    if(![7,30,90].includes(minimumSpanDays))throw new TypeError('Invalid longitudinal span');
    const review=reviewFn(ledger,reviewOptions),records=[...readOutcomeLedger(ledger,review.asOf).values()].sort(compareOutcomeRecords);
    const rows=review.rows.map(row=>{
      const ids=new Set(row.probes.map(p=>p.id)),family=cueMap.get(row.family),times=new Map();
      for(const {envelope} of records){
        const e=envelope.event;if(row.lastCleanAt===null||e.time<=row.lastCleanAt||!family.has(e.x))continue;
        if(!times.has(e.time))times.set(e.time,[]);times.get(e.time).push(e);
      }
      let laterConflictGroups=0,laterDifficultyObservations=0,lastLaterIssueAt=null;
      for(const [time,events] of times){
        const own=events.filter(e=>ids.has(e.x));if(!own.length)continue;
        // A later ambiguous related group is not ordered, and no positive
        // tie-break can erase an explicit negative or assisted answer.
        if(events.length>1){laterConflictGroups++;lastLaterIssueAt=time;}
        const difficulties=own.filter(e=>e.kind==='answer'&&(!e.ok||e.assisted)).length;
        if(difficulties){laterDifficultyObservations+=difficulties;lastLaterIssueAt=time;}
      }
      const unseen=row.probes.filter(p=>p.observations===0).length,
        repeatObservations=row.probes.reduce((n,p)=>n+Math.max(0,p.observations-1),0),
        independentAgeMs=row.lastCleanAt===null?null:review.asOf-row.lastCleanAt;
      let status;
      if(laterConflictGroups)status='later-conflict';
      else if(laterDifficultyObservations)status='later-difficulty';
      else if(row.status==='mixed-qualified')status='mixed-first-outcomes';
      else if(!row.qualified)status='no-qualified-evidence';
      else if(!row.passed)status='qualified-errors-only';
      else if(!row.prerequisites.prepared)status='prerequisite-refresh';
      else if(row.passed<2)status='insufficient-independent-evidence';
      else if(row.cleanSpanMs<minimumSpanDays*DAY_MS)status='short-span';
      else if(independentAgeMs>30*DAY_MS)status='stale-evidence';
      else status='spaced-clean-evidence';
      const action=!row.prerequisites.prepared?'refresh-prerequisites':status==='later-conflict'?'clarify-later-conflict':status==='later-difficulty'||status==='mixed-first-outcomes'||status==='qualified-errors-only'?'review-recorded-difficulty':status==='spaced-clean-evidence'?'spaced-evidence-observed':!unseen?'new-authored-context-needed':row.waitingMs!==0?'preserve-quiet-window':'eligible-unseen-context';
      return {routeId:row.routeId,independentAgeMs,unseen,repeatObservations,laterConflictGroups,laterDifficultyObservations,lastLaterIssueAt,status,action};
    });
    return {schemaVersion:'1.0.0',kind,review,minimumSpanDays,freshnessDays:30,rows,limitations:[...longitudinalAuditLimitations]};
  }
  function auditProductiveLongitudinal(ledger,options){
    return auditLongitudinalSet(ledger,options,reviewProductiveLongitudinal,longitudinalCueIds,'productive-longitudinal-audit');
  }
  function coverageAudit(ledger,options){
    return auditLongitudinalSet(ledger,options,coverageReview,expandedCueIds,'productive-coverage-audit');
  }
  const v2Routes=[...expandedAllRoutes,...grammarProductionRoutes],v2CueIds=new Map(),v2RiskStats=new Map(),v2AllProbes=[...expandedAllProbes,...grammarProductionProbes.values()];
  const v2Keys=new Map(v2AllProbes.map(p=>[p.id,normalizedKeys(p.exercise)])),v2AnswerUse=new Map(expandedAnswerUse);
  for(const p of grammarProductionProbes.values()){
    const keys=v2Keys.get(p.id),prompt=normalizeResponse(p.exercise.prompt,'ja');
    if(!keys.size||[...keys].some(k=>!k||prompt.includes(k)||v2AnswerUse.has(k)))throw Error('Grammar production answer overlap or leak');
    for(const key of keys)v2AnswerUse.set(key,p.id);
  }
  const v2Presentation=new Map([...expandedPresentation,...[...grammarProductionProbes.values()].map(p=>[p.id,[normalizeResponse(p.exercise.prompt,'ja')]])]);
  for(const r of v2Routes){
    const base=new Set([...(expandedCueIds.get(r.family)??strictCueIds.get(r.concept)),r.foundation,r.context,...r.probes]);
    const exact=new Set(),visible=new Set(),keys=new Set(r.probes.flatMap(id=>[...v2Keys.get(id)]));
    for(const [other,answers] of [...ordinaryKeys,...v2Keys])if([...keys].some(key=>answers.has(key)))exact.add(other);
    for(const [other,texts] of v2Presentation)if(texts.some(text=>[...keys].some(key=>text.includes(key))))visible.add(other);
    // Comparison preference probes rehearse the preference predicate, but
    // a simple preference does not rehearse comparative ordering.
    const shared=r.routeId==='preference-expression'?['@kf:probe.p500.comparison-expression.hobby','@kf:probe.p500.comparison-expression.drink',...([...portableOrdinary].filter(([id,q])=>q.concept==='g1.l10.comparison'&&JSON.stringify(q).match(/好き|すき/u)).map(([id])=>id))]:[];
    const reader='@kf:cue.reader.'+r.concept,ids=new Set([...base,...exact,...visible,...shared,...(readingCueKnown.has(reader)?[reader]:[])]);
    v2CueIds.set(r.family,ids);v2RiskStats.set(r.routeId,{mappedCueCount:base.size,exactAnswerCueCount:exact.size,visibleTextCueCount:visible.size,totalCueCount:ids.size,readerCue:readingCueKnown.has(reader)});
  }
  const v2Limitations=[
    'Forty distinct productive holdouts across eleven routes and five generations. Sixteen new grammar prompts; older coverage and all legacy bank denominators remain unchanged.',
    'First independent recorded encounters only, clean same-skill prerequisites and 1/7/30-day known exposure gaps including explicit reader cue events. Unlogged exposure is unknown.',
    'No calibrated difficulty, full concept mastery, automatic credit, reservation or scheduling. Horizon counts are nested; observed clean span is not causal evidence of continuous retention.'
  ];
  function coverageV2Catalogue(){return [...expandedProbes.values(),...grammarProductionProbes.values()].map(({id,routeId,concept,family,scene,lesson,skill})=>({id,routeId,concept,family,scene,lesson,skill}));}
  function coverageV2Question(id){const q=grammarProductionProbes.get(id)?.exercise??expandedProbes.get(id)?.exercise;return q?{id:q.id,lesson:q.lesson,skill:q.skill,format:q.format,prompt:q.prompt}:null;}
  function coverageV2Grade(id,response,options){
    if(expandedProbes.has(id))return coverageGrade(id,response,options);
    const q=grammarProductionProbes.get(id)?.exercise,{assisted}=interopOptions(options,['assisted']);
    if(!q||typeof assisted!=='boolean')throw new TypeError('Known V2 probe and explicit assistance flag required');
    const normalized=typeof response==='string'&&response.length<=512?response.normalize('NFC').trim():null;
    return gradeExercise(q,normalized!==null&&q.answers.some(a=>a.normalize('NFC')===normalized)?normalized:null,{assisted});
  }
  function coverageV2Review(ledger,options){return reviewLongitudinalSet(ledger,options,v2Routes,v2CueIds,'productive-coverage-v2-review',v2Limitations);}
  function coverageV2Audit(ledger,options){return auditLongitudinalSet(ledger,options,coverageV2Review,v2CueIds,'productive-coverage-v2-audit');}
  const journeyLimitations=[
    'Read-only bounded recommendations based on the canonical ledger. A selected item is not reserved, delivered, graded or credited by this function.',
    'Prepared unseen routes across the lesson preserve mapped quiet windows even outside the requested routes; cross-route cue conflicts are deferred. Recompute before delivery and log exposures/answers.',
    'Explicit reader cue events record confirmed concept exposure, never exercise completion. Host supplies stable unique event IDs and commits through reconcileOutcomeBatch before recommendations.'
  ];
  function coverageReservations(reserved){
    const reservations=interopDenseArray(reserved,10000);
    if(reservations.some(x=>!identifier(x))||new Set(reservations).size!==reservations.length)throw new TypeError('Invalid coverage reservations');
    return reservations;
  }
  function planCoverageSet(ledger,options,{routes:routeSet,allProbes,cues,reviewFn,auditFn,kind,limitations,maxLimit,defaultLimit}){
    const o=interopOptions(options,['now','lesson','minimumHorizon','routes','reserved','limit']),{reserved=[],limit=defaultLimit,...reviewOptions}=o;
    if(!Number.isInteger(limit)||limit<1||limit>maxLimit)throw new TypeError('Invalid coverage plan budget');
    const reservations=coverageReservations(reserved),blocked=new Set(reservations);
    for(const id of reservations){const p=allProbes.find(q=>q.id===id);if(p)for(const cue of cues.get(p.family)??strictCueIds.get(competencyRouteConcept[p.routeId])??[])blocked.add(cue);}
    const audit=auditFn(ledger,reviewOptions),review=audit.review,all=review.rows;
    const global=reviewOptions.routes===undefined?all:reviewFn(ledger,{now:review.asOf,lesson:review.lesson,minimumHorizon:review.minimumHorizon}).rows;
    const protectedRoutes=global.filter(r=>r.prerequisites.prepared&&r.probes.some(p=>!p.observations));
    const pool=[],rows=[];
    for(const r of all){
      const a=audit.rows.find(q=>q.routeId===r.routeId),unseen=r.probes.filter(p=>!p.observations),risk=cues.get(r.family);
      let action=a.action,ids=[];
      if([...blocked].some(id=>risk.has(id)))action='reserved-related-cue';
      else if(action==='refresh-prerequisites'){ids=[r.prerequisites.foundation,r.prerequisites.context];}
      else if(action==='eligible-unseen-context'&&unseen.length){ids=[unseen[0].id];}
      // A prepared waiting route is protected even when no assessment is due.
      const candidates=ids.filter(id=>!protectedRoutes.some(q=>q.routeId!==r.routeId&&cues.get(q.family).has(id)));
      if(ids.length&&!candidates.length)action='protected-other-quiet-window';
      rows.push({routeId:r.routeId,action,waitingMs:r.waitingMs,unseen:unseen.length,selectedIds:[]});
      for(const id of candidates)pool.push({id,routeId:r.routeId,concept:r.concept,family:r.family,purpose:id.startsWith('@kf:probe.')?'holdout':'practice'});
    }
    pool.sort((a,b)=>Number(b.purpose==='holdout')-Number(a.purpose==='holdout')||routeSet.findIndex(r=>r.routeId===a.routeId)-routeSet.findIndex(r=>r.routeId===b.routeId));
    const selected=[];
    for(const c of pool){
      if(selected.length===limit)break;
      if(selected.some(q=>q.id===c.id||q.routeId!==c.routeId&&(cues.get(c.family).has(q.id)||cues.get(q.family).has(c.id)))){
        const row=rows.find(r=>r.routeId===c.routeId);if(!row.selectedIds.length)row.action='deferred-by-cue-conflict';continue;
      }
      selected.push(c);const row=rows.find(r=>r.routeId===c.routeId);if(row.action==='deferred-by-cue-conflict')row.action=c.purpose==='holdout'?'eligible-unseen-context':'refresh-prerequisites';row.selectedIds.push(c.id);
    }
    for(const row of rows)if(!row.selectedIds.length&&pool.some(c=>c.routeId===row.routeId)&&row.action!=='deferred-by-cue-conflict')row.action='deferred-by-budget';
    return {schemaVersion:'1.0.0',kind,asOf:review.asOf,lesson:review.lesson,minimumHorizon:review.minimumHorizon,ledgerEvents:review.ledgerEvents,limit,rows,selected,limitations:[...limitations]};
  }
  function coverageV2Plan(ledger,options){return planCoverageSet(ledger,options,{routes:v2Routes,allProbes:v2AllProbes,cues:v2CueIds,reviewFn:coverageV2Review,auditFn:coverageV2Audit,kind:'productive-coverage-v2-plan',limitations:journeyLimitations,maxLimit:6,defaultLimit:4});}
  function planReadingJourney(ledger,rawHandoff,manifest,options){
    const o=interopOptions(options,['now','lesson','engineVersion','eventIds','minimumHorizon','limit','reserved']),
      {now,lesson=12,engineVersion,eventIds,minimumHorizon=7,limit=4,reserved=[]}=o;
    contextScope('beginner',lesson,now);
    if(!assessmentHorizons.includes(minimumHorizon)||!Number.isInteger(limit)||limit<1||limit>6)throw new TypeError('Invalid reading journey bounds');
    coverageReservations(reserved);
    const preview=planEditorialHandoff(rawHandoff,manifest,{now,lesson,engineVersion,limit});
    const unavailable=reason=>({schemaVersion:'1.0.0',kind:'reading-productive-journey',status:'unavailable',reason,requestId:null,concepts:[],uncovered:[],exposures:[],plan:null,limitations:[...journeyLimitations]});
    if(preview.status!=='ready')return unavailable(preview.reason);
    const h=validateHandoff(rawHandoff),concepts=h.context.conceptIds,ids=interopDenseArray(eventIds,64);
    if(ids.length!==concepts.length||new Set(ids).size!==ids.length||ids.some(id=>!stackId(id)))throw new TypeError('Stable distinct reader exposure IDs required');
    if(concepts.some(c=>readingCueKnown.get('@kf:cue.reader.'+c).lesson>lesson))return unavailable('concept-outside-lesson');
    const routes=v2Routes.filter(r=>concepts.includes(r.concept)&&r.lesson<=lesson).map(r=>r.routeId),uncovered=concepts.filter(c=>!v2Routes.some(r=>r.concept===c));
    const records=readOutcomeLedger(ledger,now),exposures=[];
    for(const [i,c] of concepts.entries()){
      const raw={schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:interopCurriculum,curriculumVersion:'1.0.0',stage:'beginner',lesson:readingCueKnown.get('@kf:cue.reader.'+c).lesson,purpose:'practice',
        event:{id:ids[i],kind:'exposure',x:'@kf:cue.reader.'+c,time:h.createdAt}};
      const expected=canonicalOutcome(raw,now).envelope,prior=records.get(ids[i]);
      if(prior&&JSON.stringify({...prior.envelope,lesson:expected.lesson})!==JSON.stringify(expected))throw new TypeError('Conflicting reader exposure identity');
      if(!prior)exposures.push(expected);
    }
    const status=exposures.length?'record-exposure-first':routes.length?'ready':'no-covered-route';
    return {schemaVersion:'1.0.0',kind:'reading-productive-journey',status,reason:null,requestId:h.requestId,concepts:[...concepts],uncovered,exposures,
      plan:status==='ready'?coverageV2Plan(ledger,{now,lesson,minimumHorizon,limit,reserved,routes}):null,limitations:[...journeyLimitations]};
  }
  function auditCoverageV2Catalogue(){
    return {schemaVersion:'1.0.0',kind:'productive-coverage-v2-catalogue-audit',difficulty:'not-calibrated',
      coveredConcepts:[...new Set(v2Routes.map(r=>r.concept))],uncoveredConcepts:curriculumIndex.map(c=>c.id).filter(c=>!v2Routes.some(r=>r.concept===c)),
      routes:v2Routes.map(r=>({routeId:r.routeId,concept:r.concept,lesson:r.lesson,holdouts:r.probes.length,...v2RiskStats.get(r.routeId),
        tasks:[...new Set(r.probes.map(id=>grammarProductionProbes.get(id)?.task??'legacy-production'))],
        otherRouteCues:v2Routes.filter(q=>q.routeId!==r.routeId).map(q=>({routeId:q.routeId,count:q.probes.filter(id=>v2CueIds.get(r.family).has(id)).length})).filter(q=>q.count)}))};
  }
  // Dedicated integrated generation; retain all V2 wire shapes and inventory.
  const integratedAllRoutes=[...v2Routes,...integratedRoutes],integratedAllProbes=[...v2AllProbes,...integratedProbes.values()];
  const integratedKeys=new Map([...v2Keys,...[...integratedProbes.values()].map(p=>[p.id,normalizedKeys(p.exercise)])]);
  const allHeldKeys=new Set([...v2Keys.values()].flatMap(k=>[...k]));
  for(const p of integratedProbes.values()){
    const keys=integratedKeys.get(p.id),prompt=normalizeResponse(p.exercise.prompt,'ja');
    if(!keys.size||[...keys].some(k=>!k||prompt.includes(k)||allHeldKeys.has(k)))throw Error('Integrated holdout answer overlap/leak: '+p.id);
    for(const key of keys)allHeldKeys.add(key);
  }
  const integratedPresentation=new Map([...v2Presentation,...[...integratedProbes.values()].map(p=>[p.id,[normalizeResponse(p.exercise.prompt,'ja')]])]);
  const integratedCueIds=new Map(),integratedRiskStats=new Map(),integratedItems=new Map(),integratedAnchorIds=new Set();
  // Explicit subconstruction overlap: directed links, not interchangeable
  // skills. Ordinary items are already mapped by exact answers/presentation.
  const linkedCueConcepts={
    'g1.l05.likes':['g1.l10.comparison'],
    'g1.l05.i-adjectives':['g1.l10.superlative-change','g1.l12.advice'],
    'g1.l05.na-adjectives':['g1.l10.superlative-change','g1.l12.explanation'],
    'g1.l06.te-form':['g1.l06.permission'],
    'g1.l09.short-past':['g1.l11.examples','g1.l11.experience','g1.l12.advice'],
    'g1.l08.short-negative':['g1.l10.intention','g1.l12.advice','g1.l12.obligation'],
    'g1.l08.dictionary':['g1.l10.intention','g1.l12.explanation'],
    'g1.l12.obligation':['g1.l06.permission']
  };
  function addBundleMembership(set,concept,related=[]){
    // Decode only the new namespace; old set members and order are unchanged.
    const riskMask=maskOf([...new Set([concept,...related])]);
    Object.defineProperty(set,'has',{value(id){if(Set.prototype.has.call(this,id))return true;const b=bundleBits(id);return !!b&&Boolean(b.exposed&riskMask);}});
    return set;
  }
  for(const r of integratedAllRoutes){
    const base=new Set([...(v2CueIds.get(r.family)??strictCueIds.get(r.concept)),r.foundation,r.context,...r.probes]);
    const exact=new Set(),visible=new Set(),keys=new Set(r.probes.flatMap(id=>[...integratedKeys.get(id)]));
    for(const [id,answers] of [...ordinaryKeys,...integratedKeys])if([...keys].some(key=>answers.has(key)))exact.add(id);
    for(const [id,texts] of integratedPresentation)if(texts.some(text=>[...keys].some(key=>text.includes(key))))visible.add(id);
    // Deliberately conservative at the explicit construction-family level,
    // but do not blanket-link unrelated ordinary vocabulary.
    const relationConcepts=linkedCueConcepts[r.concept]??[],linked=integratedAllRoutes.filter(q=>relationConcepts.includes(q.concept)).flatMap(q=>[q.foundation,q.context,...q.probes]);
    const ids=addBundleMembership(new Set([...base,...exact,...visible,...linked]),r.concept,relationConcepts);
    integratedCueIds.set(r.family,ids);integratedRiskStats.set(r.routeId,{mappedCueCount:base.size,exactAnswerCueCount:exact.size,visibleTextCueCount:visible.size,linkedCueCount:linked.length,totalCueCount:ids.size});
    for(const id of [r.foundation,r.context]){integratedAnchorIds.add(id);integratedItems.set(id,portableOrdinary.get(id));}
    for(const id of r.probes)integratedItems.set(id,findHoldout(id).exercise);
  }
  // Existing V2 evidence also observes new confirmed reading bundles without
  // changing old authored denominators or legacy-only histories. For the new
  // construction families, use the integrated API rather than V2.
  for(const r of v2Routes){
    const set=v2CueIds.get(r.family),extended=integratedCueIds.get(r.family);
    Object.defineProperty(set,'has',{value(id){return Set.prototype.has.call(this,id)||((typeof id==='string'&&(id.startsWith(bundlePrefix)||integratedProbes.has(id)))&&extended.has(id));}});
  }
  const integratedReviewLimits=[
    'Twenty-three productive routes over 88 distinct first-encounter probes; 48 new authored contexts. Evidence is not a calibrated JLPT or mastery score.',
    'Only clean same-skill prerequisites and 1/7/30-day known cue gaps qualify. Confirmed bundles cue all associated concepts, including unselected ones; unlogged exposure remains unknown.',
    'Exact and visible answer overlap plus explicit directed construction links are conservative, not exhaustive. Repeat answers cannot restore novelty; dates alone do not prove continuous retention.'
  ];
  const integratedPlanLimits=[
    'Advisory bounded plan only. Recompute before showing questions; record one actual answer or exposure per encounter. No automatic credit, reservation or scheduling.',
    'Prepared unseen routes in the lesson are protected globally, including unselected routes. Related reservations and incompatible selections are deferred; the host may need an explicit choice.',
    'One reading request UUID identifies one canonical exposure including focus and possible-exposure concept sets; confirm the receipt in the ledger before planning.'
  ];
  function integratedContract(){return {schemaVersion:'1.0.0',kind:'integrated-learning-consumer',engine:'kanaforge',engineVersion:version,curriculum:interopCurriculum,curriculumVersion:'1.0.0',mappingVersion:'3.0.0',conceptIds:[...integratedMapping],limits:{selections:12,handoffBytes:4096,planItems:12}};}
  function integratedCatalogue(){return integratedAllRoutes.flatMap(r=>r.probes.map(id=>{const p=findHoldout(id);return {id,routeId:r.routeId,concept:r.concept,family:r.family,lesson:r.lesson,scene:p.scene??p.target??id.split('.').at(-1),skill:'production',generation:id.split('.')[1],task:p.task??'legacy-production'};}));}
  function integratedReview(ledger,options){return reviewLongitudinalSet(ledger,options,integratedAllRoutes,integratedCueIds,'integrated-productive-review',integratedReviewLimits);}
  function integratedAudit(ledger,options){return auditLongitudinalSet(ledger,options,integratedReview,integratedCueIds,'integrated-productive-audit');}
  function integratedPlan(ledger,options){return planCoverageSet(ledger,options,{routes:integratedAllRoutes,allProbes:integratedAllProbes,cues:integratedCueIds,reviewFn:integratedReview,auditFn:integratedAudit,kind:'integrated-productive-plan',limitations:integratedPlanLimits,maxLimit:12,defaultLimit:6});}
  function integratedQuestion(id){
    const q=integratedItems.get(id);if(!q)return null;
    return {id,lesson:q.lesson,skill:q.skill,format:q.format,prompt:q.prompt,...(q.options?{options:q.options.map(({id,label})=>({id,label}))}:{}),...(q.tokens?{tokens:q.tokens.map(({id,label})=>({id,label}))}:{})};
  }
  function integratedGrade(id,response,options){
    const q=integratedItems.get(id),{assisted}=stackExact(options,['assisted']);
    if(!q||typeof assisted!=='boolean')throw TypeError('Known integrated item and explicit assistance required');
    // All integrated items are text tasks; do not coerce hostile objects.
    response=typeof response==='string'&&response.length<=512?response:null;
    if(integratedProbes.has(id)){
      const norm=typeof response==='string'&&response.length<=512?response.normalize('NFC').trim():null;
      return gradeExercise(q,norm!==null&&q.answers.some(a=>a.normalize('NFC')===norm)?norm:null,{assisted});
    }
    if(grammarProductionProbes.has(id)||expandedProbes.has(id))return coverageV2Grade(id,response,{assisted});
    if(productiveProbes.has(id))return productiveGrade(id,response,{assisted});
    if(scenarioProbes.has(id))return scenarioGrade(id,response,{assisted});
    if(novelProbes.has(id))return novelGrade(id,response,{assisted});
    return gradeExercise(q,response,{assisted});
  }
  function integratedOutcome(id,options,response,answer){
    const q=integratedItems.get(id),o=stackExact(options,answer?['eventId','time','now','assisted']:['eventId','time','now']);
    if(!q||!stackId(o.eventId)||!stackTime(o.now)||!stackTime(o.time)||o.time>o.now||answer&&typeof o.assisted!=='boolean')throw TypeError('Invalid integrated encounter');
    const grade=answer?integratedGrade(id,response,{assisted:o.assisted}):null;
    const raw={schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:interopCurriculum,curriculumVersion:'1.0.0',stage:'beginner',lesson:q.lesson,purpose:integratedAnchorIds.has(id)?'practice':'holdout',
      event:{id:o.eventId,kind:answer?'answer':'exposure',x:id,time:o.time,...(answer?{ok:grade.correct,rate:grade.rate,assisted:grade.assisted}:{})}};
    const outcome=canonicalOutcome(raw,o.now).envelope;
    return answer?{grade,outcome}:outcome;
  }
  function validatedConceptSet(raw,max){
    const x=interopDenseArray(raw,max);
    if(!x.length||new Set(x).size!==x.length||x.some(id=>!integratedMapping.includes(id))||x.some((id,i)=>i>0&&x[i-1]>=id))throw TypeError('Noncanonical integrated concept set');return x;
  }
  function integratedJourney(ledger,raw,manifest,options){
    const o=interopOptions(options,['now','lesson','engineVersion','minimumHorizon','limit','reserved']),{now,lesson=12,engineVersion,minimumHorizon=7,limit=6,reserved=[]}=o;
    contextScope('beginner',lesson,now);coverageReservations(reserved);
    if(!bridgeVersion(engineVersion)||!assessmentHorizons.includes(minimumHorizon)||!Number.isInteger(limit)||limit<1||limit>12)throw TypeError('Invalid integrated journey bounds/pin');
    const unavailable=reason=>({schemaVersion:'1.0.0',kind:'integrated-reading-journey',status:'unavailable',reason,requestId:null,focusConceptIds:[],exposedConceptIds:[],uncovered:[],exposure:null,plan:null,limitations:[...integratedPlanLimits]});
    let m,h,focus,exposed;
    try{
      m=stackExact(manifest,['schemaVersion','kind','engine','engineVersion','curriculum','curriculumVersion','mappingVersion','conceptIds','limits']);
      const ids=validatedConceptSet(m.conceptIds,29),limits=stackExact(m.limits,['selections','handoffBytes']);
      if(m.schemaVersion!=='1.0.0'||m.kind!=='integrated-learning-manifest'||m.engine!=='kotobabridge'||m.engineVersion!==engineVersion||m.curriculum!==interopCurriculum||m.curriculumVersion!=='1.0.0'||m.mappingVersion!=='3.0.0'||ids.length!==29||limits.selections!==12||limits.handoffBytes!==4096)return unavailable('incompatible-manifest');
    }catch(e){if(e instanceof TypeError)return unavailable('invalid-manifest');throw e;}
    try{
      h=stackExact(raw,['schemaVersion','kind','engineVersion','curriculum','curriculumVersion','mappingVersion','requestId','createdAt','focusConceptIds','exposedConceptIds']);
      focus=validatedConceptSet(h.focusConceptIds,12);exposed=validatedConceptSet(h.exposedConceptIds,29);
      if(h.schemaVersion!=='1.0.0'||h.kind!=='integrated-reading-context'||h.engineVersion!==engineVersion||h.curriculum!==interopCurriculum||h.curriculumVersion!=='1.0.0'||h.mappingVersion!=='3.0.0'||!stackId(h.requestId)||!stackTime(h.createdAt)||h.createdAt>now||focus.some(id=>!exposed.includes(id)))return unavailable('invalid-handoff');
    }catch(e){if(e instanceof TypeError)return unavailable('invalid-handoff');throw e;}
    if(focus.some(id=>curriculumIndex.find(c=>c.id===id).lesson>lesson))return unavailable('concept-outside-lesson');
    const x=bundlePrefix+maskHex(maskOf(focus))+'.'+maskHex(maskOf(exposed)),b=decodeBundleCue(x);
    const expected=canonicalOutcome({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:interopCurriculum,curriculumVersion:'1.0.0',stage:'beginner',lesson:b.lesson,purpose:'practice',event:{id:h.requestId,kind:'exposure',x,time:h.createdAt}},now).envelope;
    const prior=readOutcomeLedger(ledger,now).get(h.requestId);
    if(prior&&JSON.stringify(prior.envelope)!==JSON.stringify(expected))throw TypeError('Conflicting integrated reading identity');
    const routes=integratedAllRoutes.filter(r=>focus.includes(r.concept)).map(r=>r.routeId),uncovered=focus.filter(id=>!integratedAllRoutes.some(r=>r.concept===id));
    const status=!prior?'record-exposure-first':routes.length?'ready':'no-covered-route';
    return {schemaVersion:'1.0.0',kind:'integrated-reading-journey',status,reason:null,requestId:h.requestId,focusConceptIds:[...focus],exposedConceptIds:[...exposed],uncovered,exposure:prior?null:expected,
      plan:status==='ready'?integratedPlan(ledger,{now,lesson,minimumHorizon,limit,reserved,routes}):null,limitations:[...integratedPlanLimits]};
  }
  function integratedCoverageAudit(){
    const covered=new Set(integratedAllRoutes.map(r=>r.concept));
    return {schemaVersion:'1.0.0',kind:'integrated-catalogue-audit',difficulty:'not-calibrated',
      coveredConcepts:curriculumIndex.map(c=>c.id).filter(id=>covered.has(id)),uncoveredConcepts:curriculumIndex.map(c=>c.id).filter(id=>!covered.has(id)),
      mappedConceptIds:[...integratedMapping],routes:integratedAllRoutes.map(r=>({routeId:r.routeId,concept:r.concept,lesson:r.lesson,holdouts:r.probes.length,...integratedRiskStats.get(r.routeId),
        tasks:[...new Set(r.probes.map(id=>findHoldout(id).task??'legacy-production'))],
        otherRouteCues:integratedAllRoutes.filter(q=>q.routeId!==r.routeId).map(q=>({routeId:q.routeId,count:q.probes.filter(id=>integratedCueIds.get(r.family).has(id)).length})).filter(q=>q.count)}))};
  }
  const integratedLearning=Object.freeze({contractInfo:integratedContract,catalogue:integratedCatalogue,auditCatalogue:integratedCoverageAudit,
    question:integratedQuestion,grade:integratedGrade,review:integratedReview,audit:integratedAudit,plan:integratedPlan,journey:integratedJourney,
    answerOutcome:(id,response,options)=>integratedOutcome(id,options,response,true),exposureOutcome:(id,options)=>integratedOutcome(id,options,null,false)});
  const productiveCoverageV2=Object.freeze({auditCatalogue:auditCoverageV2Catalogue,catalogue:coverageV2Catalogue,question:coverageV2Question,grade:coverageV2Grade,review:coverageV2Review,audit:coverageV2Audit,plan:coverageV2Plan,planReadingJourney});
  const productiveAssessment=Object.freeze({catalogue:productiveCatalogue,question:productiveQuestion,grade:productiveGrade,review:productiveReview,plan:productivePlan,auditCatalogue:productiveCatalogueAudit,reviewLongitudinal:reviewProductiveLongitudinal,auditLongitudinal:auditProductiveLongitudinal});
  const cumulativeEvidence=Object.freeze({profile:cumulativeEvidenceProfile,plan:cumulativeEvidencePlan,planProgression:cumulativeProgressionPlan,planLongitudinal:cumulativeLongitudinalPlan,planItinerary:cumulativeItineraryPlan,planTutor:cumulativeTutorPlan,planStudyCycle:cumulativeStudyCyclePlan,prerequisiteGraph,reviewPrerequisites,diagnoseConceptualResponse,planConceptualReinforcement,reviewConceptualRecovery,planConceptualRecoveryReview,reviewContextTransfer,auditContextTransfer});
  const stackIntegration=Object.freeze({contractInfo,checkBridgeManifest,planCompatibleHandoff,planEditorialHandoff,validateHandoff,planHandoff,validateOutcome,normalizeOutcomeBatch,emptyOutcomeLedger,reconcileOutcomeBatch,historyFromLedger});
  return Object.freeze({version,catalogue,cards,lookup,checkAnswer,plan,phonetics,exercises,learning,curriculum,advanced,conjugation,listening,exam,personalized,coursePath,memory,content,transfer,diagnostics,assessment,readingBridge,interop,reinforcement,contextAssessment,novelAssessment,stackIntegration,competency,scenarioAssessment,productiveAssessment,productiveCoverage,productiveCoverageV2,integratedLearning,grammarAdaptive,cumulativeEvidence});
})();
if(typeof module==='object'&&module.exports)module.exports=KanaForge;
