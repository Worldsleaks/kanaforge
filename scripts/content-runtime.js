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
  const contentPacks=[];
  // @CONTENT_PACKS_END@
  const content=Object.freeze({...compileContent(contentPacks),compile:compileContent});
