/* KanaForge 0.2.0 — dependency-free kana catalogue, checking and practice planning. */
const KanaForge = (() => {
  'use strict';
  const version = '0.2.0';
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
      const c=chars[i],pair=c+(chars[i+1]||''), pairCard=byGlyph.get(pair), single=byGlyph.get(c);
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
  return Object.freeze({version,catalogue,cards,lookup,checkAnswer,plan,phonetics});
})();
if(typeof module==='object'&&module.exports)module.exports=KanaForge;
