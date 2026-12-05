import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';

const source=JSON.parse(fs.readFileSync('data/book-batches-v1.json','utf8'));
const norm=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[’‘`]/g,"'").replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ').replace(/^(?:(?:a|an|the|to)\s+)+/,'');
const core=['english-content-v9.js','english-vocab-v24.js'];
const tail=['english-expansion-v1.js','english-phrases-v16.js','arcane-vocabulary-v1-data.js','arcane-vocabulary-v1.js','genz-creative-v1-data.js','genz-creative-v1.js','creative-terms-v1-data.js','creative-terms-v1.js'];
/* mode: 'core' = base pool only, 'pilot' = + pilot 200, 'batches' = + the 1,100 */
function fixture(mode='batches'){
 const c={window:{},user:{id:'book-batches-fixture'},Date,Math,URL,
  document:{addEventListener(){},getElementById(){return null},querySelectorAll(){return []}},
  localStorage:{getItem(){return null},setItem(){}},setInterval(){return 0},clearInterval(){},addEventListener(){}};
 c.window=c;vm.createContext(c);
 for(const f of core)vm.runInContext(fs.readFileSync(f,'utf8'),c,{filename:f});
 if(mode!=='core')for(const f of ['book-pilot-v1-data.js','english-vocab-v25.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c,{filename:f});
 if(mode==='batches')for(const f of ['book-batches-v1-data.js','english-vocab-v26.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c,{filename:f});
 for(const f of tail)vm.runInContext(fs.readFileSync(f,'utf8'),c,{filename:f});
 vm.runInContext(fs.readFileSync('word-practice-v21.js','utf8'),c,{filename:'word-practice-v21.js'});
 return c;
}
test('merged source is complete and the generated asset matches',()=>{
 assert.match(execFileSync('node',['scripts/build-book-batches.mjs','--check'],{encoding:'utf8'}),/1100 entries, 536 practice forms/);
 assert.equal(source.entries.length,1100);assert.equal(source.meta.authored,1100);
 assert.equal(source.meta.batches.length,11);
 const ids=new Set(),terms=new Set();
 for(const e of source.entries){
  for(const field of ['id','term','type','part_of_speech','cefr','category','meaning_en','meaning_ar','example_en','register'])assert.ok(typeof e[field]==='string'&&e[field].trim(),`${e.id}: ${field}`);
  assert.ok(['word','idiom','phrasal_verb'].includes(e.type),e.id);
  assert.ok(['B1','B2','C1'].includes(e.cefr),e.id);
  assert.equal(e.duplicate_of_site,false);
  assert.ok(e.source.book&&e.source.file&&e.source.locator,e.id);
  assert.deepEqual(e.site_row,[e.term,e.meaning_ar,e.category,e.example_en,e.register],e.id);
  assert.ok(!ids.has(e.id),e.id);ids.add(e.id);
  assert.ok(!terms.has(norm(e.term)),e.term);terms.add(norm(e.term));
  const surface=e.practice_form||e.term;
  assert.match(e.example_en,new RegExp('(?<![A-Za-z])'+surface.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![A-Za-z])','i'),e.term);
 }
 assert.equal(terms.size,1100);
});
test('all 1,100 land in the pool and the shared deck, six known base collisions skipped',()=>{
 const before=fixture('pilot'),after=fixture('batches');
 assert.equal(before.SERAG_ENGLISH_VOCAB_V25.additions.length,200);
 assert.equal(after.SERAG_ENGLISH_VOCAB_V26.applied,true);
 assert.equal(after.SERAG_ENGLISH_VOCAB_V26.skipped,6);
 assert.equal(after.SERAG_ENGLISH_VOCAB_V26.additions.length+after.SERAG_ENGLISH_VOCAB_V26.skipped,1100);
 const oldPool=new Set(before.SERAG_ENGLISH_V9.vocabulary.map(row=>norm(row[0])));
 const newPool=new Set(after.SERAG_ENGLISH_V9.vocabulary.map(row=>norm(row[0])));
 assert.equal(newPool.size-oldPool.size,1094);
 for(const e of source.entries)assert.ok(newPool.has(norm(e.term)),e.term);
 assert.equal(after.SERAG_WORD_PRACTICE.items().length,before.SERAG_WORD_PRACTICE.items().length+1094);
});
test('every added example reaches the shared recognition and recall journey',()=>{
 const c=fixture('batches'),api=c.SERAG_WORD_PRACTICE,deck=api.items();
 for(const row of c.SERAG_ENGLISH_VOCAB_V26.additions){
  const item=deck.find(entry=>norm(entry.phrase)===norm(row[0])&&(entry.example||entry.examples?.[0])===row[3]);
  assert.ok(item,row[0]);
  const q=api.question(item);
  assert.equal(q.sentence,row[3],row[0]);
  assert.equal(q.before+q.answer+q.after,row[3],row[0]);
  assert.equal(q.fallback,false,row[0]);
 }
});
test('loader is idempotent and skips absent inputs and normalized duplicates',()=>{
 const script=fs.readFileSync('english-vocab-v26.js','utf8'),data=fs.readFileSync('book-batches-v1-data.js','utf8'),base=fs.readFileSync('english-content-v9.js','utf8');
 const c={window:{}};c.window=c;vm.createContext(c);
 vm.runInContext(script,c);assert.equal(c.SERAG_ENGLISH_VOCAB_V26.applied,false);
 vm.runInContext(data,c);vm.runInContext(script,c);assert.equal(c.SERAG_ENGLISH_VOCAB_V26.applied,false);
 vm.runInContext(base,c);const count=c.SERAG_ENGLISH_V9.vocabulary.length;
 vm.runInContext(script,c);const added=c.SERAG_ENGLISH_VOCAB_V26.additions.length;
 assert.equal(c.SERAG_ENGLISH_V9.vocabulary.length,count+added);
 assert.equal(added+c.SERAG_ENGLISH_VOCAB_V26.skipped,1100);
 vm.runInContext(script,c);assert.equal(c.SERAG_ENGLISH_VOCAB_V26.skipped,1100);
 assert.equal(c.SERAG_ENGLISH_V9.vocabulary.length,count+added);
 const d={window:{}};d.window=d;vm.createContext(d);vm.runInContext(data,d);vm.runInContext(base,d);
 const baseTerms=new Set(d.SERAG_ENGLISH_V9.vocabulary.map(row=>norm(row[0])));
 const expectedSkip=d.SERAG_BOOK_BATCHES_V1.rows.filter(row=>baseTerms.has(norm(row[0]))).length;
 const first=d.SERAG_BOOK_BATCHES_V1.rows[0][0],second=d.SERAG_BOOK_BATCHES_V1.rows[1][0];
 d.SERAG_ENGLISH_V9.vocabulary.push(['An '+first.toUpperCase(),'test','Test','A test sentence.','neutral'],['TO '+second.toUpperCase(),'test','Test','A test sentence.','neutral']);
 vm.runInNewContext(script,d);
 assert.equal(d.SERAG_ENGLISH_VOCAB_V26.skipped,expectedSkip+2);
 assert.equal(d.SERAG_ENGLISH_VOCAB_V26.additions.length,1100-expectedSkip-2);
});
test('production boot and fixture preview load the pack before v26 and keep the CSP intact',()=>{
 const boot=fs.readFileSync('app-bootstrap.js','utf8'),preview=fs.readFileSync('workspace-preview-content.html','utf8');
 assert.match(boot,/english-vocab-v25\.js\?v=\$\{V\}[^]*book-batches-v1-data\.js\?v=\$\{V\}[^]*english-vocab-v26\.js\?v=\$\{V\}/);
 assert.match(boot,/const V='121'/);
 assert.match(preview,/english-vocab-v25\.js\?v=121[^]*book-batches-v1-data\.js\?v=121[^]*english-vocab-v26\.js\?v=121/);
 const headers=JSON.parse(fs.readFileSync('vercel.json','utf8')).headers.flatMap(group=>group.headers);
 const csp=headers.find(row=>row.key==='Content-Security-Policy').value;
 assert.match(csp,/script-src 'self'/);assert.match(csp,/https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js/);
});
