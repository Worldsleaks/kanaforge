'use strict';
// Single-writer synthetic fixture only; not a production persistence API.
// Only operate inside the fresh temporary directory created by run.cjs.
const fs=require('node:fs'),path=require('node:path');
const S=require('../../index.cjs').stackIntegration;
const MAX=1024*1024;
function read(file,now){
 const fd=fs.openSync(file,'r');
 try{
  const stat=fs.fstatSync(fd);
  if(!stat.isFile()||stat.size<1||stat.size>MAX)throw Error('Invalid fixture snapshot size');
  const bytes=Buffer.alloc(stat.size);
  let offset=0;
  while(offset<bytes.length){const got=fs.readSync(fd,bytes,offset,bytes.length-offset,null);if(!got)throw Error('Truncated snapshot');offset+=got;}
  const extra=Buffer.alloc(1);if(fs.readSync(fd,extra,0,1,null)!==0)throw Error('Snapshot changed');
  const decoded=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
  const canonical=S.reconcileOutcomeBatch(JSON.parse(decoded),[],{now}).ledger;
  // This fixture writes only its own compact canonical bytes. Reject other
  // encodings/order/whitespace and decoded duplicate keys, never reset state.
  if(!Buffer.from(JSON.stringify(canonical),'utf8').equals(bytes))throw Error('Non-canonical fixture snapshot');
  return canonical;
 }finally{fs.closeSync(fd);}
}
function syncDirectory(file){
 const fd=fs.openSync(path.dirname(file),'r');try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
}
function save(file,ledger,phase='normal'){
 const next=file+'.new',data=Buffer.from(JSON.stringify(ledger),'utf8');
 if(data.length>MAX)throw Error('Fixture snapshot too large');
 if(phase==='before-write')process.exit(71);
 const fd=fs.openSync(next,'wx',0o600);
 try{fs.writeFileSync(fd,data);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
 if(phase==='before-rename')process.exit(72);
 fs.renameSync(next,file);syncDirectory(file);
 if(phase==='after-rename')process.exit(73);
}
function deliver(file,batch,now,phase){
 const previous=read(file,now),result=S.reconcileOutcomeBatch(previous,batch,{now});
 if(result.events.length)save(file,result.ledger,phase);
 return result;
}
if(require.main===module){
 const [file,phase,clock]=process.argv.slice(2);
 if(!['normal','before-write','before-rename','after-rename'].includes(phase))throw Error('Invalid fixture phase');
 const {batch}=JSON.parse(fs.readFileSync(0,'utf8'));
 console.log(JSON.stringify(deliver(file,batch,Number(clock),phase)));
}
module.exports={read,save,deliver};
