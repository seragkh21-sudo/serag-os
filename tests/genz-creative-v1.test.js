import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';

const data=JSON.parse(fs.readFileSync('data/genz-creative-v1.json','utf8'));
function fixture(withAcademy=false){
 const store=new Map(),skills=[];
 const c={user:{id:'genz-local-fixture'},window:{},URL,Date,Math,
  document:{addEventListener(){},getElementById(){return null},querySelectorAll(){return []}},
  localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value)},
  setInterval(){return 0},clearInterval(){}};
 c.window=c;c.addEventListener=()=>{};c.SERAG_SKILL_EVIDENCE={record:row=>skills.push(row)};
 vm.createContext(c);
 const files=['english-content-v9.js','english-vocab-v24.js','english-expansion-v1.js','english-phrases-v16.js',
  'arcane-vocabulary-v1-data.js','arcane-vocabulary-v1.js','genz-creative-v1-data.js','genz-creative-v1.js'];
 if(withAcademy)files.push('english-grammar-v10.js','english-c1-advanced-v1.js','english-supplement-v13.js','english-writing-v13.js','english-levels-v14.js','english-context-v15.js','english-review-v10-data.js');
 files.push('word-practice-v21.js');
 if(withAcademy)files.push('english-academy-v12.js');
 for(const file of files)vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});
 return {c,store,skills};
}
test('source pack and generated asset validate all references and quiz choices',()=>{
 assert.match(execFileSync('node',['scripts/build-genz-creative.mjs','--check'],{encoding:'utf8'}),/108 words, 214 questions/);
 assert.equal(data.words.length,108);assert.equal(data.quiz_questions.length,214);
 assert.equal(data.grammar_examples.length,12);assert.equal(data.topics.length,8);
 assert.equal(data.words.filter(row=>row.category==='gen_z_slang').length,64);
 assert.equal(data.words.filter(row=>row.category==='creative_industry').length,44);
 assert.equal(data.words.filter(row=>row.source_review_status==='unverified in this review').length,20);
 for(const row of data.words)if(row.sources.some(url=>url.includes('figma.com/dictionary')))assert.equal(row.source_review_status,'unverified in this review',row.id);
 const art=data.words.find(row=>row.id==='gz-001');
 assert.ok(art.sources.includes('https://en.wiktionary.org/wiki/creative_block'));
 assert.ok(art.sources.includes('https://www.goodtherapy.org/learn-about-therapy/issues/creative-blocks'));
 assert.equal(art.source_review_status,'unverified in this review');
});
test('eight existing words keep their IDs, Arabic meanings, and default examples',()=>{
 const {c}=fixture(),api=c.SERAG_WORD_PRACTICE,deck=api.items();
 assert.equal(deck.length,520);assert.equal(deck.filter(row=>row.genzContexts).length,108);
 assert.equal(deck.filter(row=>row.genzOnly).length,100);
 assert.equal(new Set(deck.map(row=>api.norm(row.phrase))).size,520);
 for(const term of ['mood board','hierarchy','contrast','alignment','aspect ratio','keyframe','storyboard','render']){
  const item=deck.find(row=>row.phrase===term),source=data.words.find(row=>row.term===term);
  assert.equal(item.id,'vocab:'+term);assert.notEqual(item.meaning,source.meaning_ar);
  assert.equal(item.genzContexts[0].example,source.example_en);
  assert.ok(!item.examples.includes(source.example_en),'new context must not enter ordinary practice: '+term);
 }
 assert.strictEqual(api.items(),deck);
});
test('all original examples form a contextual blank; two inflections are hand written',()=>{
 const {c}=fixture(),api=c.SERAG_WORD_PRACTICE;
 for(const word of data.words){
  const item=api.items().find(row=>api.norm(row.phrase)===api.norm(word.term));
  const context=item.genzOnly?item:{...item,examples:[word.example_en],genzContextSelected:true};
  const question=api.question(context);
  assert.equal(question.sentence,word.example_en,word.term);
  assert.equal(question.before+question.answer+question.after,word.example_en,word.term);
  assert.equal(question.fallback,false,word.term);
 }
 for(const [term,answer] of [['pop off','popped off'],['thumbnail sketch','thumbnail sketches']]){
  const item=api.items().find(row=>row.phrase===term),q=api.question(item);
  assert.equal(q.answer,answer);assert.equal(q.manualCloze,'genz-inflection');
  const recall=api.buildRound([item,...api.items().slice(0,3)],[],4).find(row=>row.kind==='recall'&&row.item.phrase===term);
  assert.equal(recall.answer,term);assert.equal(recall.recallWholeExpression,true);
 }
});
test('questions retain stable links to words and topics without assigned CEFR levels',()=>{
 const {c}=fixture(true),pack=c.SERAG_GENZ_V1,all=c.SERAG_ACADEMY_V12.questions();
 assert.equal(pack.questions.length,214);
 assert.equal(all.filter(row=>row.source==='genz-pack').length,214);
 assert.equal(new Set(all.map(row=>row.id)).size,all.length);
 for(const q of pack.questions){
  assert.ok(q.id.startsWith('genz:'));
  assert.ok(q.options.includes(q.answer));
  assert.equal(q.options.length,4);
  assert.ok(pack.items.some(row=>row.id===q.wordId&&row.phrase===q.word));
  assert.equal(q.level,undefined);assert.equal(q.levelNotSet,true);
  assert.ok(q.topic.startsWith('genz:'));
 }
 const covered=new Set(data.topics.flatMap(topic=>topic.words.map(term=>pack.norm(term))));
 assert.equal(covered.size,56);assert.equal(data.words.length-covered.size,52);
 const html=pack.html();assert.match(html,/level not set/);assert.match(html,/Original example/);
 assert.match(html,/unverified in this review/);assert.doesNotMatch(html,/verified_against_sources/);
 assert.match(html,/goodtherapy\.org\/learn-about-therapy\/issues\/creative-blocks/);
});
test('new meaning questions record recognition evidence, while grammar remains grammar',()=>{
 const {c,skills}=fixture(true),academy=c.SERAG_ACADEMY_V12;
 const genz=academy.questions().find(q=>q.source==='genz-pack');
 assert.equal(academy.homeAnswer(genz.id,genz.answer).correct,true);
 assert.equal(skills.at(-1).skill,'recognition');
 const grammar=academy.questions().find(q=>q.id.startsWith('lesson:'));
 assert.equal(academy.homeAnswer(grammar.id,grammar.answer).correct,true);
 assert.equal(skills.at(-1).skill,'grammar');
 assert.ok(academy.homeQuestion()?.source!=='genz-pack');
});
test('only clear grammar matches open existing lessons; no new rule is registered',()=>{
 const {c}=fixture(true),links=c.SERAG_GENZ_V1.grammarLinks;
 assert.equal(Object.keys(links).length,8);
 const existing=new Set(c.SERAG_ACADEMY_V12.lessons().map(row=>row.id));
 assert.ok(Object.values(links).every(id=>existing.has(id)));
 assert.equal(data.grammar_examples.length,12);
});
