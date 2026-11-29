import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';

const source=JSON.parse(fs.readFileSync('data/arcane-vocabulary-v1.json','utf8'));
function fixture(){
 const store=new Map();
 const context={user:{id:'arcane-local-fixture'},document:{addEventListener(){},getElementById(){return null},querySelectorAll(){return []}},
  localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value)},
  setInterval(){return 0},clearInterval(){},Date,Math};
 context.window=context;context.addEventListener=()=>{};
 vm.createContext(context);
 for(const file of ['english-content-v9.js','english-vocab-v24.js','english-expansion-v1.js',
  'english-phrases-v16.js','arcane-vocabulary-v1-data.js','arcane-vocabulary-v1.js','word-practice-v21.js'])
  vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
 return context;
}
test('source pack validates and generated browser data stays in sync',()=>{
 assert.match(execFileSync('node',['scripts/build-arcane-vocabulary.mjs','--check'],{encoding:'utf8'}),/51 validated/);
 assert.equal(source.length,51);
 assert.equal(new Set(source.map(row=>row.word.toLowerCase())).size,51);
 assert.deepEqual(source.reduce((levels,row)=>(levels[row.cefr_level_estimate]=(levels[row.cefr_level_estimate]||0)+1,levels),{}),{B1:9,B2:17,C1:21,C2:4});
});
test('Arcane items merge idempotently into the existing word deck and preserve quotes',()=>{
 const c=fixture(),api=c.SERAG_WORD_PRACTICE,deck=api.items();
 assert.equal(deck.length,420);
 assert.equal(deck.filter(row=>row.arcane).length,51);
 assert.equal(deck.filter(row=>row.arcaneOnly).length,49);
 assert.equal(new Set(deck.map(row=>api.norm(row.phrase))).size,deck.length);
 for(const entry of source){
  const item=deck.find(row=>api.norm(row.phrase)===api.norm(entry.word));
  assert.ok(item,entry.word);
  assert.equal(item.sourceContexts[0].quote,entry.quote);
  assert.equal(item.sourceContexts[0].url,entry.source_url);
  assert.equal(item.levelEstimate,entry.cefr_level_estimate);
  const q=api.question(item);
  assert.equal(q.before+q.answer+q.after,q.sentence,entry.word);
  assert.equal(q.sentence,entry.quote,entry.word);
  assert.equal(q.sourceContext.quote,entry.quote);
  assert.equal(q.fallback,false,entry.word);
 }
 assert.equal(deck.find(row=>row.phrase==='figure out').id,'vocab:figure out');
 assert.equal(deck.find(row=>row.phrase==='permission').id,'vocab:permission');
 assert.strictEqual(api.items(),deck);
});
test('all 51 estimated meaning questions have distinct choices and stable source ids',()=>{
 const c=fixture(),qs=c.SERAG_ARCANE_V1.questions;
 assert.equal(qs.length,51);
 assert.equal(new Set(qs.map(q=>q.id)).size,51);
 for(const q of qs){assert.equal(q.options.length,4,q.id);assert.equal(new Set(q.options).size,4,q.id);assert.ok(q.options.includes(q.answer));assert.match(q.prompt,/estimated Arabic meaning/);}
});
test('manual split and past-form quote blanks keep original text and delayed recall asks for full expression',()=>{
 const c=fixture(),api=c.SERAG_WORD_PRACTICE;
 for(const [word,answer] of [['figure out','figure'],['diverge','diverged']]){
  const item=api.items().find(row=>row.phrase===word),q=api.question(item);
  assert.equal(q.answer,answer);
  assert.equal(q.before+q.answer+q.after,item.sourceContexts[0].quote);
  assert.equal(q.sourceContext.quote,q.sentence);
 }
 const figure=api.items().find(row=>row.phrase==='figure out');
 const recall=api.buildRound([figure,...api.items().slice(0,3)],[],4).find(q=>q.kind==='recall'&&q.item.phrase==='figure out');
 assert.equal(recall.answer,'figure out');
 assert.equal(recall.recallWholeExpression,true);
});
test('attribution and source uncertainty remain visible with only existing grammar links',()=>{
 const c=fixture(),html=c.SERAG_ARCANE_V1.html(),banish=source.find(row=>row.word==='banish');
 assert.equal(banish.speaker,'Ambessa / Mel');
 assert.match(html,/Ambessa \/ Mel/);
 assert.match(html,/Two-speaker exchange/);
 assert.equal(source.filter(row=>row.source_type==='transcript').length,4);
 for(const word of ['solitude','lucid','walk away','grateful']){
  const row=source.find(entry=>entry.word===word);
  assert.equal(row.source_review_status,'unverified in review');
  assert.ok(html.includes(row.source_url));
 }
 assert.match(html,/unverified in review/);
 const rules=new Set([...fs.readFileSync('english-grammar-v10.js','utf8').matchAll(/\bid:'([^']+)'/g)].map(match=>match[1]));
 assert.equal(source.filter(row=>row.grammar_rule_id).length,6);
 assert.ok(source.filter(row=>row.grammar_rule_id).every(row=>rules.has(row.grammar_rule_id)));
});
test('practice filters newly added Arcane words by selected level without changing explicit selection',()=>{
 const c=fixture(),api=c.SERAG_WORD_PRACTICE;
 c.SERAG_ACADEMY_V12={homeState:()=>({level:'B1'})};
 api.start();
 assert.ok(api.currentQuestion());
 const b2=c.SERAG_ARCANE_V1.items.find(row=>row.levelEstimate==='B2'&&row.arcaneOnly);
 api.start(b2.phrase);
 assert.equal(api.currentQuestion().item.phrase,b2.phrase);
});
