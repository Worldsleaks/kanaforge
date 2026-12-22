'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('./index.cjs'),old=require(path.resolve(process.argv[2],'index.cjs')),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
a.equal(old.version,'0.43.0');a.equal(k.version,'0.43.1');a.deepEqual(E.prerequisiteGraph(),old.cumulativeEvidence.prerequisiteGraph());
const nodes=E.prerequisiteGraph().nodes,anchors=k.grammarAdaptive.catalogue().flatMap(c=>c.items.filter(q=>q.kind==='anchor')),status=['needs-reinforcement','unconfirmed','insufficient-evidence','stale-evidence','recent-observations'];
let seed=1234567;const rand=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n;
const pick=(xs)=>xs[rand(xs.length)];
for(let i=0;i<240;i++){
 const events=[],lesson=1+rand(12),scoped=nodes.filter(n=>n.lesson<=lesson),targets=[...new Set(Array.from({length:1+rand(8)},()=>pick(scoped).id))],limit=1+rand(12),opts={now:T,lesson,targets,limit};
 for(let j=0;j<60;j++){const q=pick(anchors),r=rand(5),kind=r===0?'exposure':r===1?'skip':'answer',grade=r===2?{ok:false,rate:'again',assisted:false}:r===3?{ok:true,rate:'hard',assisted:true}:{ok:true,rate:'good',assisted:false};events.push({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:'47000000-0000-4000-8000-'+(j+1).toString(16).padStart(12,'0'),kind,x:q.id,time:T-rand(60)*D,...(kind==='answer'?grade:{})}});}
 const ledger=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger,previous=old.cumulativeEvidence.reviewPrerequisites(ledger,opts),current=E.reviewPrerequisites(ledger,opts),{attention,...report}=current,{attention:prior,...baseline}=previous;
 a.deepEqual(report,baseline);a.equal(attention.length,prior.length);a.deepEqual(current,E.reviewPrerequisites(ledger,{...opts,targets:[...targets].reverse()}));
 const rank=q=>{const r=current.rows.find(r=>r.id===q.id&&r.skill===q.skill);a.ok(r);a.equal(r.status,q.status);return status.indexOf(r.status)*100+r.distance;};a.deepEqual(attention.map(rank),prior.map(rank));a.equal(new Set(attention.map(q=>q.id+'|'+q.skill)).size,attention.length);
 for(const row of current.rows){const q=anchors.filter(q=>q.concept===row.id&&q.skill===row.skill);a.equal(q.length,2);const counts={available:2,clean:0,incorrect:0,assisted:0,unconfirmed:0,stale:0,unseen:0,exposureOnly:0};for(const item of q){const relevant=events.filter(e=>e.event.x===item.id).map(e=>e.event),answers=relevant.filter(e=>e.kind==='answer');if(!answers.length){counts[relevant.length?'exposureOnly':'unseen']++;continue;}const last=Math.max(...answers.map(e=>e.time)),same=relevant.filter(e=>e.time===last);const x=same[0];counts[same.length!==1?'unconfirmed':last<T-30*D?'stale':x.assisted?'assisted':x.ok?'clean':'incorrect']++;}a.deepEqual(row.counts,counts);}
}
console.log('240 exact prerequisite evidence histories; independent anchor oracle and unchanged attention urgency/distance');
