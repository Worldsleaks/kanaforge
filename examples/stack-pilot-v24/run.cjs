'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration,P=k.productiveCoverageV2,D=86400000,start=100*D,kb=require(path.resolve(process.argv[2],'src','bridge.cjs'));
a.equal(k.version,'0.51.0');a.equal(kb.VERSION,'0.26.1');a.deepEqual(kb.consumerManifest().mapping,S.contractInfo().mapping);
const text=['この店は高いです。この部屋は静かです。','この店は高い。この店は高くありません。','この部屋は静かだ。この部屋は静かでした。','私はお茶が好きです。わたしはおちゃが好きだ。','バスより電車のほうが速いです。電車のほうがバスより速いです。','雨が降っているので、家にいます。雨が降っています。だから、家にいます。','この店は高いです。','この店は高くない。'];
const source={schemaVersion:'1.0.0',passageId:'studio.'+'a'.repeat(48),turns:text.map((text,i)=>({id:'s'+i,speaker:i===6?'b':'a',text}))},report=kb.analyzeDiscourseVariants(source),packet=kb.buildPassagePacket(source);
a.ok(report.comparisons.length>=5);a.ok(report.units.every(q=>q.status==='reviewed'));
const pick=(surface,id)=>{const h=packet.pack.lines[0].hints.find(h=>h.surface===surface);const candidateIndex=h.candidates.findIndex(c=>c.id===id);a.ok(candidateIndex>=0);return {lineId:'s0',matchIndex:h.index,candidateIndex};};
const confirmation={schemaVersion:'1.0.0',packetDigest:packet.packetDigest,requestId:'00000000-0000-4000-8000-000000000001',createdAt:start,selections:[pick('高い','kb.lex.takai-price'),pick('静か','kb.lex.shizuka')]};
const hand=kb.passageHandoff(source,confirmation);a.deepEqual(hand.context.conceptIds,['g1.l05.i-adjectives','g1.l05.na-adjectives']);
a.throws(()=>kb.passageHandoff({...source,turns:source.turns.map((t,i)=>i===0?{...t,text:t.text+' '}:t)},confirmation),/stale/);
const manifest=kb.consumerManifest(),uuid=n=>'50100000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),o={lesson:5,engineVersion:kb.VERSION,eventIds:[uuid(1),uuid(2)],minimumHorizon:30,limit:4};
let ledger=S.emptyOutcomeLedger(),n=2;const commit=(events,now)=>{ledger=S.reconcileOutcomeBatch(ledger,events,{now}).ledger;},journey=(now)=>P.planReadingJourney(ledger,hand,manifest,{...o,now}),routeIds=['i-adjective-inflection','na-adjective-use'],review=now=>P.review(ledger,{now,lesson:5,minimumHorizon:30,routes:routeIds}),audit=now=>P.audit(ledger,{now,lesson:5,minimumHorizon:30,routes:routeIds});
a.equal(P.planReadingJourney(ledger,report,manifest,{...o,now:start}).reason,'invalid-handoff');
let pending=journey(start);a.equal(pending.status,'record-exposure-first');a.equal(pending.plan,null);commit(pending.exposures,start);a.ok(review(start).rows.every(r=>!r.prerequisites.prepared));
const event=(id,g,time,purpose)=>({schemaVersion:'1.0.0',kind:'learning-outcome',curriculum:'kanaforge-genki-aligned-g1',curriculumVersion:'1.0.0',stage:'beginner',lesson:5,purpose,event:{id:uuid(++n),kind:'answer',x:id,time,ok:g.correct,rate:g.rate,assisted:g.assisted}});
function practice(id,at){const q=k.exam.item(id),g=k.exercises.grade(q,q.answers[0],{assisted:false});a.equal(g.correct,true);commit([event(id,g,at,'practice')],at);}
const prep=journey(start).plan.selected;a.equal(prep.length,4);for(const [i,p] of prep.entries())practice(p.id,start+i+1);
const ans={'shop':'たかくない','weather':'さむくない','meal':'おいしかった','trip':'よかった'},na={'shop':'ゆうめいなみせ','person':'しんせつなひと','room':'きれいでした','festival':'にぎやかでした'};
function answer(id,at,wrong=false){const scene=id.split('.').at(-1),value=wrong?'いいかった':(id.includes('i-adjective')?ans:na)[scene],g=P.grade(id,value,{assisted:false});a.equal(g.correct,!wrong);commit([event(id,g,at,'holdout')],at);}
a.equal(journey(start+30*D).plan.selected.length,0);
for(const day of [30,60,91]){
 const at=start+day*D+4,plan=journey(at).plan.selected;a.equal(plan.length,2,JSON.stringify(plan));for(const p of plan)answer(p.id,at);
 if(day===60)a.ok(audit(at).rows.every(r=>r.status==='spaced-clean-evidence'));
}
const first=review(start+91*D+4).rows[0].probes[0].id;answer(first,start+92*D,true);a.equal(audit(start+92*D).rows[0].status,'later-difficulty');a.equal(review(start+92*D).rows[0].passed,3);
const i=review(start+93*D).rows[0];practice(i.prerequisites.foundation,start+93*D);practice(i.prerequisites.context,start+93*D+1);
const at=start+123*D+1; a.equal(audit(at).rows[0].status,'later-difficulty');a.equal(review(at).rows[0].waitingMs,0);
const fourth=review(at).rows[0].probes.find(p=>p.observations===0);answer(fourth.id,at);
a.equal(audit(at).rows[0].status,'spaced-clean-evidence');a.equal(audit(at).rows[1].status,'stale-evidence');a.equal(review(at).rows[0].passed,4);
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,turns:8,simulatedDays:123,actualGradedPrerequisites:6,actualNewProductionProbes:7,actualLaterIncorrectRepeat:1,explicitReaderExposures:2,staleSourceRejected:true,readingNotCredit:true,independentRecovery:true,otherRouteStale:true}));
