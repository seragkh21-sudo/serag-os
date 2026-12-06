import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
function module(){const c={window:{},document:{readyState:'loading',addEventListener(){},getElementById(){return null}},setTimeout(){},Intl,Date};vm.createContext(c);vm.runInContext(fs.readFileSync('home-studio-v18.js','utf8'),c);return c.window.SERAG_HOME_V18}
test('weekly activity compares distinct days and honors Cairo midnight',()=>{
 const m=module(),now=new Date('2026-10-11T22:30:00Z');assert.equal(m.dateKey(now),'2026-10-12');assert.equal(m.lastDays(now)[0],'2026-10-06');
 const d={tasks:[{category:'work',status:'done',updated_at:'2026-10-09T09:00:00Z'},{category:'creative',status:'done',updated_at:'2026-10-09T15:00:00Z'},{category:'general',status:'done',updated_at:'2026-10-10T09:00:00Z'}],work:[{id:'p',updated_at:'2026-10-08T12:00:00Z'}],creative:[],sessions:[{updated_at:'2026-10-08T14:00:00Z'}],workouts:[{workout_date:'2026-10-07'}],quiz:[{attempt_date:'2026-10-12',is_correct:true}]};
 const local={attempts:[{at:+new Date('2026-10-11T22:20:00Z'),correct:true},{date:'2026-10-12',correct:false},{date:'2026-09-01',correct:true}]};
 const x=m.model(d,local,now);assert.equal(x.sets.english.size,1);assert.equal(x.sets.studio.size,2);assert.equal(x.sets.fitness.size,1);assert.equal(x.active.size,4);assert.equal(x.finished,2);assert.equal(x.answers,3);assert.equal(x.accuracy,67);
});
test('both project sources share one list and studio tasks include both types',()=>{
 const m=module();const x=m.model({work:[{id:'client',status:'active'}],creative:[{id:'personal',status:'done'}],tasks:[{id:'creativeTask',category:'creative',priority:'high',status:'open'},{id:'workTask',category:'work',priority:'urgent',status:'open'},{id:'projectTask',category:'general',parent_type:'creative_project',status:'open'},{id:'unrelated',category:'fitness',status:'open'}]});
 assert.deepEqual(Array.from(x.projects,p=>p.kind),['work','creative']);assert.deepEqual(Array.from(x.important,t=>t.id),['workTask','creativeTask','projectTask']);assert.equal(m.model({}).accuracy,null);
});
test('new home answer updates the same academy history and rejects invalid options',()=>{
 const events={},store=new Map(),root={innerHTML:'',addEventListener(k,f){events[k]=f},querySelector(){return null},scrollIntoView(){}};
 let tick;const c={window:{addEventListener(){}},document:{addEventListener(){},createElement(){return root},querySelector(s){if(s==='.el9-hub')return {prepend(){}};if(s==='#ea12Center')return root.innerHTML?root:null;return null},querySelectorAll(){return []}},setInterval(f){tick=f},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)}};
 vm.createContext(c);for(const f of ['english-grammar-v10.js','english-supplement-v13.js','english-levels-v14.js','english-academy-v12.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);tick();
 const a=c.window.SERAG_ACADEMY_V12,q=a.homeQuestion();assert.ok(q);assert.equal(a.homeAnswer(q.id,'NOT AN OPTION'),null);assert.equal(a.homeState().attempts.length,0);const result=a.homeAnswer(q.id,q.answer);assert.equal(result.correct,true);assert.equal(a.homeState().attempts.length,1);assert.equal(JSON.parse(store.get('seragAcademyV12:guest')).attempts[0].id,q.id);assert.notEqual(a.homeQuestion().id,q.id);assert.equal(a.open('grammar'),true);
});
test('home answers come from the practice table the English page reads',()=>{
 const m=module(),now=new Date('2026-10-11T22:30:00Z');
 const d={quiz:[{attempt_date:'2026-10-12',is_correct:false}],practice:[{activity_date:'2026-10-12',correct:true},{activity_date:'2026-10-12',correct:true},{activity_date:'2026-10-12',correct:false},{activity_date:'2026-09-20',correct:true}]};
 const x=m.model(d,{attempts:[]},now);
 assert.equal(x.answers,3);assert.equal(x.accuracy,67);assert.equal(x.sets.english.size,1);
 const legacy=m.model({quiz:[{attempt_date:'2026-10-12',is_correct:true}]},{attempts:[{date:'2026-10-12',correct:false}]},now);
 assert.equal(legacy.answers,2);assert.equal(legacy.accuracy,50);
});
test('weekly report card shows the week, the skill that needs review, and one next step',()=>{
 const m=module(),x=m.model({practice:[{activity_date:'2026-10-12',correct:true},{activity_date:'2026-10-11',correct:false}]},{},new Date('2026-10-12T12:00:00Z'));
 const waiting=m.reportCard(x,false);
 assert.match(waiting,/بنجهز كارت الأسبوع/);
 const c={window:{},document:{readyState:'loading',addEventListener(){},getElementById(){return null}},setTimeout(){},Intl,Date};
 c.window=c;c.SERAG_SKILL_EVIDENCE={model:()=>({ready:true,skills:[{id:'recall',title:'Recall from memory',status:'Needs review',total:6,independent:4,accuracy:67},{id:'grammar',title:'Grammar',status:'Practising',total:3,independent:3,accuracy:100}]})};
 vm.createContext(c);vm.runInContext(fs.readFileSync('home-studio-v18.js','utf8'),c);
 const card=c.window.SERAG_HOME_V18.reportCard(x,true);
 assert.match(card,/2<\/strong>/);
 assert.match(card,/Recall from memory/);
 assert.match(card,/Needs review/);
 assert.match(card,/data-ep-review/);
 assert.doesNotMatch(card,/data-ese-recall/);
 c.SERAG_SKILL_EVIDENCE={model:()=>({ready:true,skills:[]})};
 const blank=c.window.SERAG_HOME_V18.reportCard(x,true);
 assert.match(blank,/لسه مفيش تدريب مسجل/);
 assert.match(blank,/data-so-page="english"/);
});

test('the loaded rows land on the names their queries were written for',()=>{
 const m=module();
 const ok=data=>({status:'fulfilled',value:{data,error:null}});
 const rows=[
  [{id:'task'}],[{id:'work'}],[{id:'creative'}],[{id:'session'}],[{id:'course'}],
  [{attempt_date:'2026-10-12',is_correct:true}],
  [{activity_date:'2026-10-12',correct:true}],
  [{id:'workout',title:'Push',workout_date:'2026-10-12'}],
  {display_name:'Serag'}
 ];
 const data=m.applyResults(rows.map(ok));
 assert.equal(data.tasks.length,1);
 assert.equal(data.tasks[0].id,'task');
 assert.equal(data.practice[0].activity_date,'2026-10-12','practice is the activity table, not the profile row');
 assert.equal(data.workouts[0].title,'Push');
 assert.equal(data.profile.display_name,'Serag');
 assert.ok(Array.isArray(data.practice),'the home model filters practice as a list');
 const card=m.reportCard(m.model(data,{},new Date('2026-10-12T12:00:00Z')),true);
 assert.doesNotThrow(()=>m.model(data,{},new Date('2026-10-12T12:00:00Z')));
 assert.match(card,/أيام نشطة من ٧/);
 assert.match(card,/إجابة إنجليزي/);
});
test('a failed query empties only its own name and keeps the profile an object',()=>{
 const m=module();
 const ok=data=>({status:'fulfilled',value:{data,error:null}});
 const rows=[ok([]),ok([]),ok([]),ok([]),ok([]),ok([]),{status:'rejected',reason:new Error('boom')},ok([]),ok({display_name:'Serag'})];
 const data=m.applyResults(rows);
 assert.equal(data.practice.length,0,'a failed query leaves an empty list');
 assert.equal(data.profile.display_name,'Serag');
});
