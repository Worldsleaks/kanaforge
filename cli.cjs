#!/usr/bin/env node
'use strict';
const k = require('./index.cjs');
const [command, ...args] = process.argv.slice(2);
try {
  if(command==='list') console.log(JSON.stringify(k.catalogue(args[0]||'hiragana'),null,2));
  else if(command==='check') {
    if(args.length<2)throw Error('check GLYPH ANSWER [reading|dictation]');
    const correct=k.checkAnswer(args[0],args[1],args[2]||'reading');
    console.log(JSON.stringify({correct})); process.exitCode=correct?0:1;
  } else if(command==='conjugate'){if(args.length!==2)throw Error('conjugate VERB FORM');console.log(JSON.stringify({answer:k.conjugation.conjugate(args[0],args[1])}));}
  else if(command==='verbs')console.log(JSON.stringify({verbs:k.conjugation.verbs(),forms:k.conjugation.forms()},null,2));
  else if(command==='exam'){const config=k.exam.create([],{lesson:args[0]?Number(args[0]):12,length:args[1]?Number(args[1]):20});console.log(JSON.stringify({config,state:k.exam.replay(config)},null,2));}
  else if(command==='export-curriculum'){if(args.length>2||args[0]!==undefined&&!/^(?:[1-9]|1[0-2])$/.test(args[0]))throw Error('export-curriculum [MAX_LESSON 1-12] [beginner|expanded]');console.log(JSON.stringify(k.interop.exportCurriculum({maxLesson:args[0]===undefined?12:Number(args[0]),stage:args[1]===undefined?'beginner':args[1]}),null,2));}
  else if(command==='curriculum')console.log(JSON.stringify(k.curriculum.catalogue(args[0]?{lesson:Number(args[0])}:{}),null,2));
  else if(command==='content'){const lesson=args[0]?Number(args[0]):undefined;console.log(JSON.stringify({words:k.content.words({lesson,stage:'expanded'}),concepts:k.content.concepts({lesson,stage:'expanded'}),passages:k.content.passages({lesson,stage:'expanded'}),dialogues:k.content.dialogues({lesson,stage:'expanded'}),audio:k.content.audio?.({lesson,stage:'expanded'})||[],sounds:k.content.sounds?.({lesson,stage:'expanded'})||[],kanji:k.content.kanji({lesson,stage:'expanded'})},null,2));}
  else if(command==='audio-manifest'){console.log(JSON.stringify(k.content.audioManifest({stage:'expanded'}),null,2));}
  else if(command==='coverage'){console.log(JSON.stringify(k.content.coverage(),null,2));}
  else if(command==='lessons')console.log(JSON.stringify(k.curriculum.lessons(),null,2));
  else if(command==='exercises')console.log(JSON.stringify(k.exercises.starter(args[0]||'beginner'),null,2));
  else if(command==='analyze'){if(!args.length)throw Error('analyze KANA');console.log(JSON.stringify(k.phonetics.analyze(args.join(' ')),null,2));}
  else if(command==='plan')console.log(JSON.stringify(k.plan({script:args[0]||'hiragana',limit:args[1]===undefined?10:Number(args[1])}),null,2));
  else {console.log('KanaForge '+k.version+'\nlist [hiragana|katakana|both]\ncheck GLYPH ANSWER [reading|dictation]\nexercises [beginner|expanded]\ncontent [LESSON]\ncoverage\naudio-manifest\nlessons\ncurriculum [LESSON 1-12]\nexport-curriculum [MAX_LESSON 1-12] [beginner|expanded]\nverbs\nconjugate VERB FORM\nexam [LESSON 1-12] [15|20|30]\nanalyze KANA\nplan [hiragana|katakana|both] [LIMIT]'); if(command&&command!=='--help')process.exitCode=2;}
} catch(e){console.error(e.message);process.exitCode=2;}
