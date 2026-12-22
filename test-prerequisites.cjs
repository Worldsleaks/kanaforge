'use strict';
const t=require('node:test'),a=require('node:assert/strict'),k=require('./index.cjs'),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=60*D;
const graph=E.prerequisiteGraph(),nodes=graph.nodes,by=new Map(nodes.map(n=>[n.id,n])),id=s=>'g1.'+s;
const anchors=(concept,skill)=>k.grammarAdaptive.catalogue().find(c=>c.concept===concept).items.filter(q=>q.kind==='anchor'&&q.skill===skill);
const evt=(q,n,time,kind='answer',grade={ok:true,rate:'good',assisted:false})=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose:'practice',event:{id:'46000000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),kind,x:q.id,time,...(kind==='answer'?grade:{})}});
const ledger=events=>S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger;
function oracle(target){
 const d=new Map();function visit(id,distance){if((d.get(id)??Infinity)<=distance)return;d.set(id,distance);for(const e of by.get(id).prerequisites)visit(e.id,distance+1);}
 for(const e of by.get(target).prerequisites)visit(e.id,1);return d;
}
t('0.43 authored complete DAG, shortest paths, immutable detached read-only views',()=>{
 a.equal(nodes.length,36);a.equal(nodes.reduce((n,q)=>n+q.prerequisites.length,0),52);a.deepEqual(nodes.map(q=>q.id),k.grammarAdaptive.catalogue().map(q=>q.concept));
 for(const n of nodes){for(const e of n.prerequisites)a.ok(nodes.indexOf(by.get(e.id))<nodes.indexOf(n));const d=oracle(n.id),r=E.reviewPrerequisites(S.emptyOutcomeLedger(),{now:T,lesson:n.lesson,targets:[n.id]});a.equal(r.rows.length,2*d.size);for(const row of r.rows){a.equal(row.distance,d.get(row.id));a.deepEqual(row.relations,[{targetId:n.id,distance:row.distance}]);a.equal(row.status,'insufficient-evidence');a.equal(row.counts.unseen,2);}a.ok(r.attention.length<=6);}
 const clone=E.prerequisiteGraph();clone.nodes[0].id='changed';a.deepEqual(graph,E.prerequisiteGraph());
});
t('0.43 canonical evidence and independent skill: exact retention boundary, exposure, conflict, incorrect, assisted',()=>{
 const target=id('l11.desire'),base=id('l03.polite-verbs'),[r0,r1]=anchors(base,'recognition'),[p0,p1]=anchors(base,'production');
 const review=events=>E.reviewPrerequisites(ledger(events),{now:T,targets:[target]});
 const get=(r,s)=>r.rows.find(q=>q.skill===s);
 let r=review([evt(r0,1,T-30*D),evt(r1,2,T),evt(p0,3,T,'exposure'),evt(p1,4,T,'answer',{ok:false,rate:'again',assisted:false})]);a.equal(get(r,'recognition').status,'recent-observations');a.equal(get(r,'production').status,'needs-reinforcement');a.equal(get(r,'production').counts.exposureOnly,1);a.equal(get(r,'production').counts.incorrect,1);
 r=review([evt(r0,1,T-30*D-1),evt(r1,2,T),evt(p0,3,T,'answer',{ok:true,rate:'hard',assisted:true}),evt(p1,4,T)]);a.equal(get(r,'recognition').status,'stale-evidence');a.equal(get(r,'production').counts.assisted,1);a.equal(r.attention[0].skill,'production');
 r=review([evt(r0,1,T-40*D),evt(r0,2,T-40*D,'answer',{ok:false,rate:'again',assisted:false}),evt(r1,3,T)]);a.equal(get(r,'recognition').status,'unconfirmed');a.equal(get(r,'recognition').counts.unconfirmed,1);
});
t('0.43 bounded scope, multiple targets and no mutation',()=>{
 const l=S.emptyOutcomeLedger(),targets=[id('l12.advice'),id('l11.desire')],opts={now:T,targets,limit:2},r=E.reviewPrerequisites(l,opts);
 a.equal(r.rows.length,2*new Set(targets.flatMap(s=>[...oracle(s).keys()])).size);a.deepEqual(targets,[id('l12.advice'),id('l11.desire')]);a.equal(r.attention.length,2);a.equal(l.outcomes.length,0);
 for(const row of r.rows){a.deepEqual(row.relations, r.targets.flatMap(id=>oracle(id).has(row.id)?[{targetId:id,distance:oracle(id).get(row.id)}]:[]));a.equal(row.distance,Math.min(...row.relations.map(x=>x.distance)));}
 for(const bad of [{targets:[]},{targets:[targets[0],targets[0]]},{targets:['unknown']},{targets:Array(9).fill(targets[0])},{targets:Array(1)},{lesson:1},{limit:0},{limit:13},{now:undefined},{now:NaN},{extra:true}])a.throws(()=>E.reviewPrerequisites(l,{...opts,...bad}),TypeError);
 a.deepEqual(r,E.reviewPrerequisites(l,{...opts,targets:[...targets].reverse()}));
});
t('0.44.1 equal priority review expands distinct concepts and balances skills',()=>{
 const targets=[id('l12.advice')],r=E.reviewPrerequisites(S.emptyOutcomeLedger(),{now:T,targets,limit:3});
 a.equal(new Set(r.attention.map(q=>q.id)).size,3);a.equal(new Set(r.attention.map(q=>q.skill)).size,2);
 const base=id('l08.short-negative'),p=anchors(base,'production')[0],weak=ledger([evt(p,1,T,'answer',{ok:false,rate:'again',assisted:false})]),r2=E.reviewPrerequisites(weak,{now:T,targets,limit:1});
 a.deepEqual(r2.attention,[{id:base,skill:'production',status:'needs-reinforcement'}]);
});
