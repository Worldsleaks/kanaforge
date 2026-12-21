'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.resolve(__dirname,'..'),enginePath=path.join(dir,'index.cjs');
const files=fs.readdirSync(path.join(dir,'content/packs')).filter(f=>f.endsWith('.json')).sort();
const packs=files.map(f=>JSON.parse(fs.readFileSync(path.join(dir,'content/packs',f),'utf8')));
const runtime=fs.readFileSync(path.join(__dirname,'content-runtime.js'),'utf8');
const region=runtime.replace(/  \/\/ @CONTENT_PACKS_START@[\s\S]*?  \/\/ @CONTENT_PACKS_END@/,()=>`  // @CONTENT_PACKS_START@\n  const contentPacks=${JSON.stringify(packs)};\n  // @CONTENT_PACKS_END@`);
const source=fs.readFileSync(enginePath,'utf8');
const marker=/  \/\/ @CONTENT_FACTORY_START@[\s\S]*?  \/\/ @CONTENT_FACTORY_END@/;
if(!marker.test(source))throw Error('Missing Content Factory region');
const result=source.replace(marker,()=>`  // @CONTENT_FACTORY_START@\n${region.trimEnd()}\n  // @CONTENT_FACTORY_END@`);
const context=vm.createContext({});vm.runInContext(result,context,{timeout:30000});
const coverage=vm.runInContext('JSON.stringify(KanaForge.content.coverage())',context);
if(process.argv.includes('--check')){if(source!==result)throw Error('Generated content is stale. Run npm run build:content.');}
else fs.writeFileSync(enginePath,result);
console.log(JSON.stringify({packs:files.length,coverage:JSON.parse(coverage)},null,2));
