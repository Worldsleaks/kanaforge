/* KanaForge 0.9.0 — dependency-free kana catalogue, checking and practice planning. */
const KanaForge = (() => {
  'use strict';
  const version = '0.9.0';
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
    const packMeta=[],packIds=new Set(),lexemeKeys=new Set(),glossKeys=new Set(),conceptIds=new Map(curriculumIndex.map(c=>[c.id,c.lesson])),records=new Set(),items=[],words=[],concepts=[],passages=[],dialogs=[],labels=new Map(),origins=new Map(),promptKeys=new Set();
    const reserve=(pack,row,kind)=>{const path=pack.id+'/'+kind+'/'+(row?.id||'?');if(!row||!cfSlug(row.id)||!cfLesson(row.lesson))cfFail(path,'invalid stable ID or lesson');const id=pack.id+'.'+kind+'.'+row.id;if(records.has(id))cfFail(path,'duplicate ID');records.add(id);return {id,path};};
    const put=(spec,origin)=>{const e=defineExercise(spec);const key=cfKey(e.prompt);if(promptKeys.has(key))cfFail(e.id,'duplicate exercise prompt');promptKeys.add(key);items.push(e);origins.set(e.id,origin);return e;};
    for(const pack of packs){
      cfFields(pack,['schema','id','title','words','concepts','passages','dialogues'],'pack');
      if(pack.schema!==contentSchema||!cfSlug(pack.id)||!cfText(pack.title)||packIds.has(pack.id))cfFail('pack','invalid schema, ID, title or duplicate pack');packIds.add(pack.id);packMeta.push(Object.freeze({id:pack.id,title:pack.title}));
      if(!['words','concepts','passages','dialogues'].every(k=>pack[k]===undefined||cfArray(pack[k],1500)))cfFail(pack.id,'invalid or oversized record list');
      const rows=(pack.words||[]).map(row=>{
        const {id,path}=reserve(pack,row,'word');cfFields(row,['id','lesson','category','reading','written','meaning','alternatives','note'],path);
        if(!cfSlug(row.category)||!cfKana(row.reading)||!cfText(row.meaning)||row.written!==undefined&&(!cfText(row.written,80)||!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(row.written))||row.note!==undefined&&!cfText(row.note,240))cfFail(path,'invalid vocabulary fields');
        if(row.alternatives!==undefined&&(!cfArray(row.alternatives,8)||row.alternatives.some(x=>!cfKana(x))||new Set([row.reading,...row.alternatives].map(cfKey)).size!==row.alternatives.length+1))cfFail(path,'invalid alternate spellings');
        // Bare kana recognition cannot distinguish homophones without context.
        const keys=[row.reading,...(row.alternatives||[])].map(r=>cfKey(toHiragana(r))),gloss=cfKey(row.meaning);
        if(keys.some(key=>lexemeKeys.has(key)))cfFail(path,'ambiguous or duplicate bare reading');if(glossKeys.has(gloss))cfFail(path,'duplicate Spanish recall cue');keys.forEach(k=>lexemeKeys.add(k));glossKeys.add(gloss);
        const stage=cfStage([row.reading,...(row.alternatives||[])],undefined,path),concept='cf.'+id;
        const result=cfFreeze({...row,id:concept,sourceId:row.id,pack:pack.id,stage,alternatives:[...(row.alternatives||[])]});labels.set(concept,row.meaning);words.push(result);return result;
      });
      // Only this immutable pack supplies distractors; adding later packs cannot
      // change an already published item's options or answer order.
      for(const row of rows){
        const base='@kf:'+row.id,prior=rows.filter(w=>w.id!==row.id&&w.lesson<=row.lesson&&w.stage===row.stage);
        const choices=prior.slice().sort((a,b)=>Number(a.category===row.category)-Number(b.category===row.category)||cfHash(row.id+'|'+a.id)-cfHash(row.id+'|'+b.id)||a.id.localeCompare(b.id)).slice(0,3);
        if(choices.length<2)cfFail(row.id,'at least three vocabulary cues at or before this lesson per stage are needed');
        const fields={type:'vocabulary',concept:row.id,lesson:row.lesson,domain:'vocabulary',stage:row.stage,explanation:row.reading+' — '+row.meaning+'.'+(row.note?' '+row.note:''),hint:'Recuerda esta ficha de vocabulario.'};
        put({...fields,id:base+'.meaning',skill:'recognition',format:'choice',prompt:'¿Qué significa '+row.reading+'?',difficulty:1,...cfOptions(base+'.meaning',row.meaning,choices.map(w=>w.meaning),row.id)},row.id);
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
        const japanese=kind==='dialogue'?row.turns.map(t=>t.speaker+'：'+t.japanese).join('\n'):row.japanese;
        if(!cfText(japanese,320)||!/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(japanese))cfFail(path,'invalid reading');
        const concept='cf.'+id,stage=cfStage([japanese,...row.questions.flatMap(q=>[q?.prompt||'',q?.correct||'',...(Array.isArray(q?.distractors)?q.distractors:[])])],undefined,path),questionIds=new Set();
        const record=cfFreeze({id:concept,sourceId:row.id,lesson:row.lesson,title:row.title,japanese,translation:row.translation,stage,pack:pack.id,...(kind==='dialogue'?{turns:row.turns.map(t=>({...t}))}:{})});(kind==='dialogue'?dialogs:passages).push(record);labels.set(concept,row.title);
        for(const q of row.questions){cfFields(q,['id','prompt','correct','distractors','evidence'],path);if(!cfSlug(q.id)||questionIds.has(q.id)||!cfText(q.prompt,160)||!cfText(q.evidence,240))cfFail(path,'invalid reading question');questionIds.add(q.id);const exerciseId='@kf:'+concept+'.'+q.id;put({id:exerciseId,type:'reading',domain:'reading',concept,lesson:row.lesson,stage,skill:'recognition',format:'choice',prompt:japanese+'\n'+q.prompt,hint:'Busca la información explícita en '+(kind==='dialogue'?'el diálogo.':'el texto.'),explanation:q.evidence,difficulty:Math.min(3,1+Math.floor((row.lesson-1)/4)),...cfOptions(exerciseId,q.correct,q.distractors,path)},concept);}
      };
      for(const row of pack.passages||[])addText(row,'passage');for(const row of pack.dialogues||[])addText(row,'dialogue');
    }
    // Same-lesson references are allowed but may not form dependency cycles.
    const graph=new Map(concepts.map(c=>[c.id,c.prerequisites])),visiting=new Set(),visited=new Set();
    function visit(id){if(visiting.has(id))cfFail(id,'cyclic prerequisite');if(visited.has(id)||!graph.has(id))return;visiting.add(id);for(const dep of graph.get(id))visit(dep);visiting.delete(id);visited.add(id);}for(const id of graph.keys())visit(id);
    function select(rows,{stage='beginner',lesson,concept}={}){if(!['beginner','expanded','both'].includes(stage)||lesson!==undefined&&!cfLesson(lesson)||concept!==undefined&&!identifier(concept))throw new RangeError('Invalid content selection');return rows.filter(r=>(stage!=='beginner'||r.stage==='beginner')&&(lesson===undefined||r.lesson===lesson)&&(concept===undefined||(r.concept||r.id)===concept));}
    const list=filter=>select(items,filter);
    const lookup=new Map([...words,...concepts,...passages,...dialogs].map(r=>[r.id,r]));
    const coverage=({stage='expanded'}={})=>Array.from({length:12},(_,i)=>{const lesson=i+1,f={stage,lesson};const exercises=list(f);return {lesson,words:select(words,f).length,concepts:select(concepts,f).length,passages:select(passages,f).length,dialogues:select(dialogs,f).length,exercises:exercises.length,recognition:exercises.filter(e=>e.skill==='recognition').length,production:exercises.filter(e=>e.skill==='production').length};});
    return Object.freeze({schema:contentSchema,packs:()=>packMeta.slice(),catalogue:list,words:filter=>select(words,filter),concepts:filter=>select(concepts,filter),passages:filter=>select(passages,filter),dialogues:filter=>select(dialogs,filter),record:id=>lookup.get(id)||null,label:id=>labels.get(id)||null,origin:id=>origins.get(id)||null,coverage});
  }
  // @CONTENT_PACKS_START@
  const contentPacks=[{"schema":1,"id":"p090","title":"Content Factory · Presentaciones","words":[{"id":"office","lesson":1,"category":"places","reading":"じむしょ","written":"事務所","meaning":"oficina administrativa"},{"id":"reception","lesson":1,"category":"places","reading":"うけつけ","written":"受付","meaning":"recepción (mostrador)"},{"id":"visitor","lesson":1,"category":"people","reading":"おきゃくさん","written":"お客さん","meaning":"cliente o visitante"},{"id":"surname","lesson":1,"category":"people","reading":"みょうじ","written":"名字","meaning":"apellido"},{"id":"age","lesson":1,"category":"people","reading":"ねんれい","written":"年齢","meaning":"edad"},{"id":"address","lesson":1,"category":"people","reading":"じゅうしょ","written":"住所","meaning":"dirección postal"},{"id":"nationality","lesson":1,"category":"people","reading":"こくせき","written":"国籍","meaning":"nacionalidad"},{"id":"occupation","lesson":1,"category":"people","reading":"しょくぎょう","written":"職業","meaning":"profesión"},{"id":"teacher","lesson":1,"category":"people","reading":"きょうし","written":"教師","meaning":"docente (profesión)"},{"id":"student-school","lesson":1,"category":"people","reading":"せいと","written":"生徒","meaning":"alumno de una escuela"},{"id":"classmate","lesson":1,"category":"people","reading":"どうきゅうせい","written":"同級生","meaning":"compañero de clase"},{"id":"greeting","lesson":1,"category":"expressions","reading":"あいさつ","written":"挨拶","meaning":"saludo"}],"concepts":[{"id":"greetings","lesson":1,"title":"Saludos según el momento","explanation":"おはようございます es un saludo de mañana; こんにちは se usa comúnmente durante el día; こんばんは, por la tarde-noche.","prerequisites":["g1.l01.identity"],"recognition":[{"id":"r","prompt":"Llegas a clase a las ocho de la mañana. ¿Qué saludo cortés usarías?","correct":"おはようございます","distractors":["こんばんは","おやすみなさい"],"hint":"Saludas al empezar la mañana."}],"production":[{"id":"p","prompt":"Escribe el saludo de tarde-noche que empieza por こん:","answers":["こんばんは"],"hint":"Termina en は, que se pronuncia wa."}]}],"passages":[{"id":"office-card","lesson":1,"title":"Una tarjeta de presentación","japanese":"わたしは さとうです。きょうしです。","translation":"Soy Sato. Soy docente.","questions":[{"id":"job","prompt":"¿Cuál es su profesión?","correct":"Docente","distractors":["Médico","Estudiante"],"evidence":"きょうしです: es docente."}]}]}];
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
      activities:advancedRows.filter(e=>e.lesson===l.lesson&&(stage!=='beginner'||e.stage==='beginner')).length,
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
  const examBank090=Object.freeze([...examBank070,...contentRows]);
  const examBanks=Object.freeze({"g1-060":examBank060,"g1-070":examBank070,"cf-090":examBank090});
  const currentBank="cf-090";
  const examBank=examBanks[currentBank];
  const examById=new Map(examBank.map(e=>[e.id,e]));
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
      const options=pool.filter(e=>e.domain===d&&!seen.has(e.id));
      options.sort((a,b)=>Number(!!a.audioText&&audios.has(a.audioText))-Number(!!b.audioText&&audios.has(b.audioText))||Math.abs(a.difficulty-levels[d])-Math.abs(b.difficulty-levels[d])||Number(concepts.has(a.concept))-Number(concepts.has(b.concept))||examHash(config.seed,a.id,detail.length)-examHash(config.seed,b.id,detail.length)||a.id.localeCompare(b.id));
      return options[0]||null;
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
  function personalizedPlan(history,{reviews={},stage='beginner',lesson=12,now=Date.now(),limit=10,newLimit=5,signals=[]}={}){
    if(!Number.isInteger(lesson)||lesson<1||lesson>12||!['beginner','expanded'].includes(stage)||!Number.isInteger(limit)||limit<1||limit>30||!Number.isInteger(newLimit)||newLimit<0||newLimit>30||!reviews||typeof reviews!=='object')throw new RangeError('Invalid personalized practice bounds');
    const pool=[...starterExercises(stage),...examPool({stage,lesson,bank:currentBank})],obs=observed(pool,history,now),latest=new Map(),risk=new Map(),formRisk=new Map();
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
      return {id:e.id,skill:e.skill,concept:e.concept,lesson:e.lesson??0,reason,related,fresh,due:r?.due??Infinity};
    }).filter(e=>e.reason);
    rows.sort((a,b)=>({error:0,variant:1,due:2,new:3}[a.reason]-{error:0,variant:1,due:2,new:3}[b.reason])||b.related-a.related||a.due-b.due||a.lesson-b.lesson||a.id.localeCompare(b.id));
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
  const memoryPool=(stage,lesson)=>[...starterExercises(stage),...examPool({stage,lesson,bank:currentBank})];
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
    const lastGlyph=new Map();
    for(const e of history.filter(e=>e&&e.kind==='answer'&&lookup(e.x)&&typeof e.ok==='boolean'&&Number.isFinite(e.time)&&e.time<=now).sort((a,b)=>a.time-b.time)){
      if(stage==='beginner'&&lookup(e.x).script==='katakana')continue;
      lastGlyph.set(e.x,e);
    }
    const contrastGroups=groups.map(([id,glyphs])=>({id,glyphs:glyphs.filter(g=>lastGlyph.has(g)),weak:glyphs.filter(g=>lastGlyph.has(g)&&(!lastGlyph.get(g).ok||lastGlyph.get(g).rate==='hard')&&lastGlyph.get(g).time>=now-30*dayMs)})).filter(g=>g.weak.length);
    return {stage,lesson,now,items:observedItems,concepts:conceptRows,periods,contrastGroups,available:pool.length,seen:items.size};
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

  return Object.freeze({version,catalogue,cards,lookup,checkAnswer,plan,phonetics,exercises,learning,curriculum,advanced,conjugation,listening,exam,personalized,coursePath,memory,content});
})();
if(typeof module==='object'&&module.exports)module.exports=KanaForge;
