'use strict';
const a=require('node:assert/strict'),path=require('node:path'),k=require('../../index.cjs'),S=k.stackIntegration,P=k.integratedLearning,D=86400000,start=100*D,kb=require(path.resolve(process.argv[2],'src','bridge.cjs'));
a.equal(k.version,'0.51.0');a.equal(kb.VERSION,'0.27.0');a.deepEqual(kb.integratedManifest().conceptIds,P.contractInfo().conceptIds);
const text=['これは何ですか。これは私の本です。','来年、日本へ行くつもりです。','日本へ行きたいです。','本を読んだり、音楽を聞いたりします。','すしを食べたことがあります。','明日は休みなんです。','早く寝たほうがいいです。','薬を飲まなくてはいけません。'];
const source={schemaVersion:'1.0.0',passageId:'studio.'+'a'.repeat(48),turns:text.map((text,i)=>({id:'s'+i,speaker:i%2?'b':'a',text}))},packet=kb.buildLearningPacket(source),manifest=kb.integratedManifest();
const concepts=['g1.l01.questions','g1.l01.possession','g1.l10.intention','g1.l11.desire','g1.l11.experience','g1.l12.explanation'].sort(),idx=concepts.map(id=>packet.candidates.find(c=>c.conceptId===id&&c.source==='reviewed-clause').index);
const uuid=n=>'51100000-0000-4000-8000-'+n.toString(16).padStart(12,'0'),o={lesson:12,engineVersion:kb.VERSION,minimumHorizon:30,limit:12};
const confirmation={schemaVersion:'1.0.0',packetDigest:packet.packetDigest,candidateIndices:idx,requestId:uuid(1),createdAt:start};
const hand=kb.learningHandoff(source,confirmation);a.deepEqual(hand.focusConceptIds,concepts);a.ok(hand.exposedConceptIds.includes('g1.l11.examples'));a.ok(hand.exposedConceptIds.includes('g1.l12.obligation'));
a.throws(()=>kb.learningHandoff({...source,turns:source.turns.map((t,i)=>i===0?{...t,text:t.text+' '}:t)},confirmation),/stale/);
let ledger=S.emptyOutcomeLedger(),n=1,prepCount=0,probes=0;const commit=(events,now)=>{ledger=S.reconcileOutcomeBatch(ledger,events,{now}).ledger;},journey=(now,h=hand)=>P.journey(ledger,h,manifest,{...o,now}),routeIds=P.review(ledger,{now:start}).rows.filter(r=>concepts.includes(r.concept)).map(r=>r.routeId),review=now=>P.review(ledger,{now,lesson:12,minimumHorizon:30,routes:routeIds}),audit=now=>P.audit(ledger,{now,lesson:12,minimumHorizon:30,routes:routeIds});
function answer(id,value,at,correct=true){const x=P.answerOutcome(id,value,{eventId:uuid(++n),time:at,now:at,assisted:false});a.equal(x.grade.correct,correct,id);commit([x.outcome],at);}
function practice(id,at){const q=k.exam.item(id);a.ok(q);a.ok(!Object.hasOwn(P.question(id),'answers'));answer(id,q.answers[0],at);prepCount++;}
const other=P.review(ledger,{now:start,routes:['examples-tari']}).rows[0];practice(other.prerequisites.foundation,start-32*D);practice(other.prerequisites.context,start-31*D);
a.equal(P.review(ledger,{now:start,minimumHorizon:30,routes:['examples-tari']}).rows[0].waitingMs,0);
let pending=journey(start);a.equal(pending.status,'record-exposure-first');a.equal(pending.plan,null);commit([pending.exposure],start);
a.equal(P.review(ledger,{now:start,minimumHorizon:30,routes:['examples-tari']}).rows[0].waitingMs,30*D);a.ok(review(start).rows.every(r=>!r.prerequisites.prepared));
a.equal(journey(start).exposure,null);a.equal(S.reconcileOutcomeBatch(ledger,[pending.exposure],{now:start}).duplicates,1);
a.throws(()=>journey(start,{...hand,focusConceptIds:hand.focusConceptIds.slice(1)}),/Conflicting/);
const initial=journey(start).plan.selected;a.equal(initial.length,12,JSON.stringify(initial));for(const [i,p] of initial.entries())practice(p.id,start+i+1);
const key={
 'question-construction':['いしゃですか','にほんじんですか','これはなんですか','あのひとはだれですか'],
 'possession-expression':['わたしのほん','たなかさんのとけい','ははのくるま','せんせいのかばん'],
 'intention-tsumori':['りょこうするつもりです','かえるつもりです','かわないつもりです','はたらかないつもりです'],
 'desire-tai':['のみたいです','ききたいです','おきたくないです','いきたかったです'],
 'experience-koto':['りょこうしたことがあります','およいだことがあります','うたったことがありません','りょうりしたことがありません'],
 'explanation-n':['さむいんです','べんきょうするんです','しずかなんです','にちようびなんです']
};
const byId=new Map(review(start+12).rows.flatMap(r=>r.probes.map((p,i)=>[p.id,key[r.routeId][i]])));
function perform(day){const at=start+day*D+12,plan=journey(at).plan.selected;a.equal(plan.length,6,JSON.stringify(plan));a.ok(plan.every(p=>p.purpose==='holdout'));for(const [i,p] of plan.entries()){answer(p.id,byId.get(p.id),at+i);probes++;}}
a.equal(journey(start+30*D).plan.selected.length,0); // strict earliest boundary
perform(30);
const h2=kb.learningHandoff(source,{...confirmation,requestId:uuid(++n),createdAt:start+35*D});pending=journey(start+35*D,h2);commit([pending.exposure],start+35*D);a.equal(journey(start+65*D-1).plan.selected.length,0);
perform(65);a.ok(audit(start+65*D+18).rows.every(r=>r.status==='spaced-clean-evidence'));
perform(96);const r=review(start+96*D+18).rows.find(q=>q.routeId==='desire-tai');answer(r.probes[0].id,'のみたくないです',start+97*D,false);a.equal(audit(start+97*D).rows.find(q=>q.routeId===r.routeId).status,'later-difficulty');a.equal(review(start+97*D).rows.find(q=>q.routeId===r.routeId).passed,3);
practice(r.prerequisites.foundation,start+98*D);practice(r.prerequisites.context,start+98*D+1);
const at=start+128*D+1,rec=review(at).rows.find(q=>q.routeId===r.routeId);a.equal(rec.waitingMs,0);a.equal(audit(at).rows.find(q=>q.routeId===r.routeId).status,'later-difficulty');
const next=rec.probes.find(p=>p.observations===0);answer(next.id,byId.get(next.id),at);probes++;
const final=audit(at);a.equal(final.rows.find(q=>q.routeId===r.routeId).status,'spaced-clean-evidence');a.ok(final.rows.filter(q=>q.routeId!==r.routeId).every(q=>q.status==='stale-evidence'));
console.log(JSON.stringify({bridge:kb.VERSION,kanaforge:k.version,turns:8,focusedConcepts:6,possibleExposedConcepts:hand.exposedConceptIds.length,simulatedDays:128,actualGradedPrerequisites:prepCount,actualDistinctHoldouts:probes,laterWrongRepeat:1,explicitBundleReceipts:2,replaySafe:true,unselectedQuietReset:true,independentRecovery:true,otherFiveStale:true}));
