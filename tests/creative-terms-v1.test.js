import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import {validateContextPack} from '../scripts/validate-context-pack.mjs';

const entries=JSON.parse(fs.readFileSync('data/creative-terms-v1.json','utf8'));
const suppliedQuestions=JSON.parse(fs.readFileSync('data/creative-terms-questions-v1.json','utf8'));
function fixture(includeCreative=true){
 const store=new Map(),skills=[];
 const c={user:{id:'creative-local-fixture'},window:{},URL,Date,Math,
  document:{addEventListener(){},getElementById(){return null},querySelectorAll(){return []}},
  localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value)},
  setInterval(){return 0},clearInterval(){},addEventListener(){}};
 c.window=c;c.SERAG_SKILL_EVIDENCE={record:row=>skills.push(row)};
 vm.createContext(c);
 const files=['english-content-v9.js','english-vocab-v24.js','english-expansion-v1.js','english-phrases-v16.js',
  'arcane-vocabulary-v1-data.js','arcane-vocabulary-v1.js','genz-creative-v1-data.js','genz-creative-v1.js'];
 if(includeCreative)files.push('creative-terms-v1-data.js','creative-terms-v1.js');
 files.push('english-grammar-v10.js','english-c1-advanced-v1.js','english-supplement-v13.js','english-writing-v13.js','english-levels-v14.js','english-context-v15.js','english-review-v10-data.js','word-practice-v21.js','english-academy-v12.js');
 for(const file of files)vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});
 return {c,store,skills};
}
test('per-pack validator accepts 51 Arcane and 62 original article entries, rejects wrong counts and metadata',()=>{
 const arcane=JSON.parse(fs.readFileSync('data/arcane-vocabulary-v1.json','utf8'));
 assert.equal(validateContextPack(arcane,{name:'Arcane',expectedCount:51,rules:new Set(arcane.map(row=>row.grammar_rule_id).filter(Boolean))}).length,51);
 assert.equal(validateContextPack(entries,{name:'Creative terms',expectedCount:62,rules:new Set()}).length,62);
 assert.throws(()=>validateContextPack(entries,{name:'Creative terms',expectedCount:51,rules:new Set()}),/must have 51 entries/);
 assert.throws(()=>validateContextPack([{...entries[0],example_is_original:false},...entries.slice(1)],{name:'Creative terms',expectedCount:62,rules:new Set()}),/metadata/);
 assert.match(execFileSync('node',['scripts/build-arcane-vocabulary.mjs','--check'],{encoding:'utf8'}),/51 validated/);
 assert.match(execFileSync('node',['scripts/build-creative-terms.mjs','--check'],{encoding:'utf8'}),/62 entries, 62 questions/);
});
test('40 new terms join the deck; 22 duplicates keep their IDs, meanings and examples',()=>{
 const before=fixture(false).c.SERAG_WORD_PRACTICE.items();
 const {c}=fixture(),api=c.SERAG_WORD_PRACTICE,after=api.items();
 assert.equal(before.length,520);assert.equal(after.length,560);
 const prior=new Map(before.map(row=>[api.norm(row.phrase),row]));
 assert.equal(entries.filter(row=>prior.has(api.norm(row.word))).length,22);
 for(const entry of entries){
  const item=after.find(row=>api.norm(row.phrase)===api.norm(entry.word));assert.ok(item,entry.word);
  assert.equal(item.creativeContexts[0].example,entry.quote);
  assert.equal(item.creativeContexts[0].sourceUrl,entry.source_url);
  assert.equal(item.creativeContexts[0].meaningEn,entry.meaning_en);
  if(prior.has(api.norm(entry.word))){const old=prior.get(api.norm(entry.word));assert.equal(item.id,old.id);assert.equal(item.meaning,old.meaning);assert.deepEqual(Array.from(item.examples),Array.from(old.examples))}
  else assert.equal(item.id,'creative:'+api.norm(entry.word).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));
 }
 assert.equal(new Set(after.map(row=>api.norm(row.phrase))).size,560);
 assert.strictEqual(api.items(),after);
});
test('all supplied original examples yield real blanks, including five manual surface forms',()=>{
 const {c}=fixture(),api=c.SERAG_WORD_PRACTICE;
 for(const entry of entries){
  const item=api.items().find(row=>api.norm(row.phrase)===api.norm(entry.word));
  const context=item.creativeOnly?item:{...item,examples:[entry.quote],creativeContextSelected:true};
  const q=api.question(context);
  assert.equal(q.sentence,entry.quote,entry.word);
  assert.equal(q.before+q.answer+q.after,entry.quote,entry.word);
  assert.equal(q.fallback,false,entry.word);
 }
 for(const word of ['deliverable','revision','conversion','OP (original poster)','OP (overpowered)']){
  const item=api.items().find(row=>row.phrase===word);
  const q=api.question(item.creativeOnly?item:{...item,examples:[item.creativeContexts[0].example],creativeContextSelected:true});
  assert.equal(q.manualCloze,'creative-surface-form');
 }
});
test('62 Academy questions have stable unique IDs, valid options and source links',()=>{
 const {c,skills}=fixture(),pack=c.SERAG_CREATIVE_TERMS_V1,academy=c.SERAG_ACADEMY_V12;
 assert.equal(pack.questions.length,62);assert.equal(suppliedQuestions.length,62);
 assert.equal(entries.filter(row=>row.source_url.includes('zipcodecreative.com')).length,60);
 assert.equal(entries.filter(row=>row.source_url.includes('usatoday.com')).length,2);
 const bank=academy.questions();assert.equal(bank.filter(row=>row.source==='creative-terms').length,62);
 assert.equal(new Set(bank.map(row=>row.id)).size,bank.length);
 for(const q of pack.questions){
  assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.ok(q.options.includes(q.answer));
  assert.ok(q.id.startsWith('creativepack:creative:meaning:'));
  assert.ok(pack.items.some(item=>item.id===q.wordId&&item.phrase===q.word));
  assert.ok(q.reference.startsWith('https://'));assert.equal(q.levelEstimated,true);
  if(q.reference.includes('usatoday.com'))assert.equal(q.sourceReviewStatus,'Source page unavailable in this review');
 }
 const q=pack.questions[0];assert.equal(academy.homeAnswer(q.id,q.answer).correct,true);
 assert.equal(skills.at(-1).skill,'recognition');
 const html=pack.html();assert.match(html,/Original example/);assert.match(html,/estimated B2/);
 assert.match(html,/المعنى العربي التقريبي/);assert.match(html,/zipcodecreative\.com/);
 assert.match(html,/usatoday\.com/);assert.match(html,/English meaning is a paraphrase/);
 assert.doesNotMatch(html,/<blockquote|Arcane ·/);
});
