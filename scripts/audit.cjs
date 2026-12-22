'use strict';
// A deterministic, offline structural audit. This is not a native-speaker review.
const k=require('../index.cjs');
const key=s=>String(s).normalize('NFKC').toLowerCase().replace(/[\s\p{Punctuation}]/gu,'');
const advanced=s=>/[\p{Script=Han}\p{Script=Katakana}ー]/u.test(s);
function auditRows(rows,{retired=()=>false,engine=k}={}){
 const errors=[],sharedPrompts=[],ids=new Set(),prompts=new Map();let answerChecks=0,negativeChecks=0;
 const issue=(code,id,detail)=>errors.push({code,id,detail});
 for(const row of rows){
  const id=row?.id||'(missing)';if(ids.has(id))issue('duplicate-id',id,'Exercise ID is not unique.');ids.add(id);
  let e;try{e=engine.exercises.define(row)}catch(err){issue('invalid-spec',id,err.message);continue;}
  for(const a of e.answers){answerChecks++;const grade=engine.exercises.grade(e,a),assisted=engine.exercises.grade(e,a,{assisted:true});if(!grade.correct||!grade.unassisted||assisted.rate!=='hard'||assisted.unassisted)issue('answer-contract',id,'An explicit accepted answer or assistance contract failed.');}
  const alternatives=e.format==='choice'?e.options.map(o=>o.label):e.format==='text'?e.answers:[];
  if(new Set(alternatives.map(key)).size!==alternatives.length)issue('normalized-collision',id,'Choice labels or text answers collide after editorial normalization.');
  if(e.format==='choice')for(const o of e.options.filter(o=>!e.answers.includes(o.id))){negativeChecks++;if(engine.exercises.grade(e,o.id).correct)issue('distractor-accepted',id,'A distractor was accepted.');}
  const invalid=e.format==='order'?[]:'∅';negativeChecks++;if(engine.exercises.grade(e,invalid).correct)issue('invalid-accepted',id,'An invalid response was accepted.');
  if(retired(id))continue;
  if(e.stage==='beginner'&&advanced([e.prompt,e.hint,e.explanation,e.audioText||'',...e.answers.flat(),...(e.options||[]).map(o=>o.label),...(e.tokens||[]).map(o=>o.label)].join(' ')))issue('script-stage',id,'Advanced script in learner-facing beginner exercise fields.');
  const group=prompts.get(key(e.prompt))||[];group.push(e);prompts.set(key(e.prompt),group);
 }
 for(const group of prompts.values())if(group.length>1){
  const audio=group.every(e=>e.audioText)&&new Set(group.map(e=>e.audioText)).size===group.length;
  const complementary=new Set(group.map(e=>e.skill)).size===group.length&&new Set(group.map(e=>e.concept)).size===1;
  if(audio||complementary)sharedPrompts.push({ids:group.map(e=>e.id),reason:audio?'distinct-audio':'distinct-skill'});
  else issue('duplicate-prompt',group[0].id,group.map(e=>e.id).join(', '));
 }
 return {errors,sharedPrompts,answerChecks,negativeChecks};
}
function runAudit(engine=k){
 const full=stage=>[...engine.exercises.starter(stage),...engine.curriculum.catalogue({stage}),...engine.advanced.catalogue({stage})];
 const all=full('expanded'),active=all.filter(e=>!engine.content.isRetired(e.id)),byId=new Map(all.map(e=>[e.id,e])),retired=id=>engine.content.isRetired(id);
 const audit=auditRows(all,{retired,engine}),issue=(code,id,detail)=>audit.errors.push({code,id,detail});
 for(const e of engine.content.catalogue({stage:'expanded'}))if(!engine.content.record(engine.content.origin(e.id)))issue('missing-origin',e.id,'Content source is missing.');
 const exam=engine.exam.catalogue({stage:'expanded'}),examIds=new Set(exam.map(e=>e.id));
 if(examIds.size!==exam.length)issue('duplicate-exam-id','exam','Current exam contains duplicate IDs.');
 for(const e of exam)if(retired(e.id)||!byId.has(e.id))issue('exam-inactive',e.id,'Current exam contains retired or missing target.');
 for(const e of active)if(e.type==='listening'&&e.id.startsWith('@kf:cf.')&&examIds.has(e.id))issue('optional-audio-exam',e.id,'Optional host-dependent listening appears in cached-audio exam.');
 for(const r of engine.content.revisions())if(!byId.has(r.from)||!byId.has(r.to)||!retired(r.from)||engine.content.origin(r.from)!==engine.content.origin(r.to))issue('invalid-revision',r.from,'Revision linkage is incomplete.');
 for(const v of engine.content.variants({stage:'expanded'})){
  const a=byId.get(v.of),b=byId.get(v.id);if(!a||!b||retired(v.of)||retired(v.id)||a.concept!==b.concept||a.stage!==b.stage||a.lesson!==b.lesson||a.skill!==b.skill||a.format!==b.format)issue('invalid-variant',v.id,'Variant no longer matches its frozen source.');
 }
 const routes=engine.reinforcement.catalogue(),routeIds=new Set(),routeTargets=new Set();
 for(const r of routes){
  if(routeIds.has(r.id)||!r.foundations.length||!r.contexts.length)issue('invalid-reinforcement-route',r.id,'Duplicate or empty contextual association.');
  routeIds.add(r.id);
  for(const [kind,ids] of [['foundation',r.foundations],['context',r.contexts]])for(const id of ids){
   const e=byId.get(id);
   if(routeTargets.has(id)||!e||retired(id)||!examIds.has(id)||e.lesson!==r.lesson||e.stage!=='beginner'||(kind==='context')!==id.startsWith('@kf:cf.p270.'))issue('invalid-reinforcement-target',id,'Context route has duplicate, missing, retired, out-of-scope or misplaced target.');
   routeTargets.add(id);
  }
 }
 const contextual=engine.contextAssessment.profile([],{now:0});
 const contextIds=new Set(contextual.rows.map(r=>r.id));
 if(contextIds.size!==routeTargets.size||contextual.rows.length!==routeTargets.size||[...routeTargets].some(id=>!contextIds.has(id))||contextual.foundations.available+contextual.contexts.available!==routeTargets.size||contextual.pairedCleanRoutes!==0||contextual.rows.some(r=>r.state!=='unseen'||r.attempts||r.observations)||engine.contextAssessment.plan([],{now:0}).selected.length)issue('invalid-context-assessment','context-assessment','Empty assessment or denominator does not match explicit route targets.');
 const probes=engine.novelAssessment.catalogue(),probeRows=probes.map(p=>engine.novelAssessment.item(p.id)),probeAudit=auditRows(probeRows,{engine});
 const ordinaryPrompts=new Set(all.map(e=>key(e.prompt)));
 for(const p of probes){
  const route=routes.find(r=>r.id===p.routeId),e=engine.novelAssessment.item(p.id);
  if(!route||!route.foundations.includes(p.foundation)||!route.contexts.includes(p.context)||[p.foundation,p.context].some(id=>byId.get(id)?.skill!==p.skill)||
     byId.has(p.id)||examIds.has(p.id)||ordinaryPrompts.has(key(e.prompt))||e.skill!==p.skill||e.lesson!==p.lesson||
     e.format==='text'&&[p.foundation,p.context].some(id=>byId.get(id).answers.some(a=>e.answers.includes(a))))issue('invalid-novel-probe',p.id,'Held-out probe has invalid prerequisites, leakage or repeated production answer.');
 }
 for(const err of probeAudit.errors)issue(err.code,err.id,err.detail);
 const novel=engine.novelAssessment.profile([],{now:0});
 if(probes.length!==8||novel.totals.available!==probes.length||novel.totals.seen!==0||engine.novelAssessment.plan([],{now:0}).selected.length)issue('invalid-novel-denominator','novel','Held-out probe scope is invalid.');
 const scope=stage=>{const rows=full(stage),current=rows.filter(e=>!retired(e.id));return {active:current.length,historical:rows.length-current.length,exam:engine.exam.catalogue({stage}).length,recognition:current.filter(e=>e.skill==='recognition').length,production:current.filter(e=>e.skill==='production').length};};
 const lessons=Array.from({length:12},(_,i)=>{const lesson=i+1,rows=active.filter(e=>e.lesson===lesson);return {lesson,active:rows.length,recognition:rows.filter(e=>e.skill==='recognition').length,production:rows.filter(e=>e.skill==='production').length,domains:Object.fromEntries(engine.exam.domains().map(d=>[d,rows.filter(e=>e.domain===d).length]))};});
 return {version:engine.version,kind:'structural-not-linguistic-certification',reinforcementRoutes:routes.length,reinforcementTargets:routeTargets.size,contextAssessmentFoundations:contextual.foundations.available,contextAssessmentContexts:contextual.contexts.available,novelProbes:probes.length,novelProbeAnswerChecks:probeAudit.answerChecks,novelProbeNegativeChecks:probeAudit.negativeChecks,ok:audit.errors.length===0,scopes:{beginner:scope('beginner'),expanded:scope('expanded')},answerChecks:audit.answerChecks,negativeChecks:audit.negativeChecks,sharedPrompts:audit.sharedPrompts,lessons,errors:audit.errors};
}
module.exports={auditRows,runAudit};
if(require.main===module){const report=runAudit();console.log(JSON.stringify(report,null,2));if(!report.ok)process.exitCode=1;}
