'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('./index.cjs'),old=require(path.resolve(process.argv[2],'index.cjs')),S=k.stackIntegration,E=k.cumulativeEvidence,D=86400000,T=200*D;
a.equal(old.version,'0.45.0');a.equal(k.version,'0.49.1');
const concepts=k.grammarAdaptive.catalogue(),good={ok:true,rate:'good',assisted:false},wrong={ok:false,rate:'again',assisted:false},help={ok:true,rate:'hard',assisted:true};
let seed=0x451;const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n;let validations=0,relapses=0,waiting=0;
for(let i=0;i<240;i++){
 const c=concepts[rand(concepts.length)],skill=rand(2)?'recognition':'production',anchors=c.items.filter(q=>q.kind==='anchor'),[q0,q1]=anchors.filter(q=>q.skill===skill),other=anchors.find(q=>q.skill!==skill),h=[1,7,30][rand(3)],start=T-100*D,events=[];
 function add(q,time,grade=good,kind='answer',purpose='practice'){events.push({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:12,purpose,event:{id:'4d000000-0000-4000-8000-'+(events.length+1).toString(16).padStart(12,'0'),kind,x:q.id,time,...(kind==='answer'?grade:{})}});}
 add(q0,start,rand(2)?wrong:help);add(q0,start+D);
 const cue=start+2*D;add(other,cue,good,rand(2)?'exposure':'skip');const early=rand(3)===0,check=cue+h*D-(early?1:0);add(q1,check);
 const relapse=!early&&rand(3)===0;if(relapse)add(q1,check+D,wrong);
 const now=relapse?check+D:early?check:check+rand(40)*D;
 const ledger=S.reconcileOutcomeBatch(S.emptyOutcomeLedger(),events,{now}).ledger,opts={now,lesson:c.lesson,targets:[c.concept],minimumHorizon:h},r=E.reviewConceptualRecovery(ledger,opts),row=r.rows.find(x=>x.skill===skill),previous=old.cumulativeEvidence.reviewConceptualRecovery(ledger,opts),p=E.planConceptualRecoveryReview(ledger,{...opts,limit:2});
 a.deepEqual(r,previous);a.deepEqual(p.review,r);a.equal(row.episodes,relapse?2:1);a.equal(row.validatedEpisodes,early?0:1);a.equal(row.relapses,relapse?1:0);
 if(relapse){a.equal(row.status,'needs-correction');a.equal(p.attention[0].action,'reinforce-renewed-difficulty');relapses++;}
 else if(early){a.equal(row.status,'waiting');a.equal(row.remainingMs,h*D);a.equal(p.waiting[0].remainingMs,h*D);waiting++;}
 else{a.equal(row.status,now-check>30*D?'stale-validation':'validated');a.equal(row.validation.at,check);a.equal(row.validation.itemId,q1.id);validations++;}
 const shuffled={...ledger,outcomes:[...ledger.outcomes].reverse()};a.deepEqual(E.reviewConceptualRecovery(shuffled,opts),r);a.deepEqual(E.planConceptualRecoveryReview(shuffled,{...opts,limit:2}),p);
 a.equal(r.rows.find(x=>x.skill!==skill).status,'no-difficulty-observed');
}
a.ok(validations&&relapses&&waiting);console.log(JSON.stringify({histories:240,exactRecoveryParity:true,independentTimeOracle:true,validations,relapses,waiting}));
