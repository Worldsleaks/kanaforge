'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('./index.cjs'),old=require(path.resolve(process.argv[2],'index.cjs')),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=200*D;
a.equal(old.version,'0.46.0');a.equal(k.version,'0.48.1');
const good={ok:true,rate:'good',assisted:false},wrong={ok:false,rate:'again',assisted:false},help={ok:true,rate:'hard',assisted:true};
const rows=E.reviewContextTransfer(S.emptyOutcomeLedger(),{now:T}).rows;
let seed=461,firstClean=0,both=0,unqualified=0,examFix=0;const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n;
for(let i=0;i<240;i++){
 const r=rows[i%6],h=[1,7,30][rand(3)],start=T-(2*h+3)*D,events=[],[p,q]=rand(2)?r.probes:r.probes.slice().reverse();
 const add=(id,time,g=good,kind='answer',purpose=id.startsWith('@kf:probe.')?'holdout':'practice')=>events.push({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'46100000-0000-4000-8000-'+(events.length+1).toString(16).padStart(12,'0'),kind,x:id,time,...(kind==='answer'?g:{})}});
 add(r.prerequisites.foundation,start-D);add(r.prerequisites.context,start);
 const mode=i%8,at=start+h*D;let expectedFirst=true,expectedSecond=true,first=good,second=good;
 if(mode===1){add(p.id,at,wrong);first=wrong;}
 else if(mode===2){add(p.id,at,good,'skip');expectedFirst=false;}
 else if(mode===3){add(p.id,at,help);expectedFirst=false;}
 else if(mode===4){add(p.id,at-1);expectedFirst=false;}
 else add(p.id,at);
 let next=at+h*D;
 if(mode===5){add(r.prerequisites.foundation,at,wrong,'answer','exam');expectedFirst=false;expectedSecond=false;examFix++;}
 if(mode===6){add(p.id,at+D);expectedSecond=false;}
 if(mode===7){second=wrong;}
 add(q.id,next,second);
 const opts={now:T,minimumHorizon:h,routes:[r.routeId]},l=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now:T}).ledger,report=E.reviewContextTransfer(l,opts),row=report.rows[0],audit=E.auditContextTransfer(l,opts);
 a.equal(row.probes.find(x=>x.id===p.id).qualified,expectedFirst);a.equal(row.probes.find(x=>x.id===q.id).qualified,expectedSecond);a.equal(row.qualified,Number(expectedFirst)+Number(expectedSecond));a.equal(row.passed,Number(expectedFirst&&first.ok)+Number(expectedSecond&&second.ok));
 if(mode!==5)a.deepEqual(report,old.cumulativeEvidence.reviewContextTransfer(l,opts));else a.equal(old.cumulativeEvidence.reviewContextTransfer(l,opts).rows[0].probes.find(x=>x.id===q.id).qualified,true);
 a.deepEqual(E.auditContextTransfer({...l,outcomes:[...l.outcomes].reverse()},opts),audit);a.deepEqual(audit.selected,[]);a.equal(audit.rows[0].repeatObservations,mode===6?1:0);
 if(!row.qualified)unqualified++;if(row.qualified===2)both++;if(expectedFirst&&first.ok)firstClean++;
}
console.log(JSON.stringify({histories:240,exactParityOutsideExamFix:true,independentTimeAndFirstOutcomeOracle:true,firstClean,bothQualified:both,noQualified:unqualified,examFix}));
