import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';

const source=JSON.parse(fs.readFileSync('data/book-pilot-v1.json','utf8'));
const norm=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[’‘`]/g,"'").replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ').replace(/^(?:(?:a|an|the|to)\s+)+/,'');
const files=['english-content-v9.js','english-vocab-v24.js','english-expansion-v1.js','english-phrases-v16.js','arcane-vocabulary-v1-data.js','arcane-vocabulary-v1.js','genz-creative-v1-data.js','genz-creative-v1.js','creative-terms-v1-data.js','creative-terms-v1.js'];
function fixture(withPilot=false){
 const c={window:{},user:{id:'book-pilot-fixture'},Date,Math,URL,
  document:{addEventListener(){},getElementById(){return null},querySelectorAll(){return []}},
  localStorage:{getItem(){return null},setItem(){}},setInterval(){return 0},clearInterval(){},addEventListener(){}};
 c.window=c;vm.createContext(c);
 for(const f of files.slice(0,2))vm.runInContext(fs.readFileSync(f,'utf8'),c,{filename:f});
 if(withPilot)for(const f of ['book-pilot-v1-data.js','english-vocab-v25.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c,{filename:f});
 for(const f of files.slice(2))vm.runInContext(fs.readFileSync(f,'utf8'),c,{filename:f});
 vm.runInContext(fs.readFileSync('word-practice-v21.js','utf8'),c,{filename:'word-practice-v21.js'});
 return c;
}
function termPool(c){
 const d=JSON.parse(fs.readFileSync('data/english-dictionary-v1.json','utf8'));
 return [...c.SERAG_ENGLISH_V9.vocabulary.map(row=>row[0]),...c.SERAG_PHRASES_V16.items.map(row=>row.phrase),...c.SERAG_ARCANE_V1.items.map(row=>row.phrase),...c.SERAG_GENZ_V1.items.map(row=>row.phrase),...c.SERAG_CREATIVE_TERMS_V1.items.map(row=>row.phrase),...Object.keys(d.entries)];
}
test('source metadata and generated site rows are complete and in sync',()=>{
 assert.match(execFileSync('node',['scripts/build-book-pilot.mjs','--check'],{encoding:'utf8'}),/200 entries, 82 practice forms/);
 assert.equal(source.entries.length,200);assert.equal(source.meta.authored,200);
 const ids=new Set(),terms=new Set();
 for(const e of source.entries){
  for(const field of ['id','term','type','part_of_speech','cefr','category','meaning_en','meaning_ar','example_en','register'])assert.ok(typeof e[field]==='string'&&e[field].trim(),`${e.id}: ${field}`);
  assert.ok(['word','idiom','phrasal_verb'].includes(e.type));assert.ok(['B1','B2','C1','C2'].includes(e.cefr));
  assert.equal(e.duplicate_of_site,false);assert.ok(e.source.book&&e.source.file&&e.source.locator);
  assert.deepEqual(e.site_row,[e.term,e.meaning_ar,e.category,e.example_en,e.register]);
  assert.ok(!ids.has(e.id));ids.add(e.id);assert.ok(!terms.has(norm(e.term)));terms.add(norm(e.term));
  const surface=e.practice_form||e.term;
  assert.match(e.example_en,new RegExp('(?<![A-Za-z])'+surface.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![A-Za-z])','i'),e.term);
 }
 assert.equal(terms.size,200);
});
test('200 rows increase vocabulary and shared deck without colliding with site packs or dictionary',()=>{
 const before=fixture(),after=fixture(true),old=new Set(termPool(before).map(norm)),newTerms=new Set(termPool(after).map(norm));
 assert.equal(before.SERAG_WORD_PRACTICE.items().length,560);
 assert.equal(after.SERAG_WORD_PRACTICE.items().length,760);
 assert.equal(old.size,560);assert.equal(newTerms.size,760);
 assert.equal(after.SERAG_ENGLISH_VOCAB_V25.additions.length,200);
 assert.equal(after.SERAG_ENGLISH_VOCAB_V25.skipped,0);
 for(const e of source.entries){assert.ok(!old.has(norm(e.term)),e.term);assert.ok(newTerms.has(norm(e.term)),e.term)}
 assert.equal(newTerms.size-old.size,200);
 // v23 is not on the production boot path, but its terms are checked too.
 const v23={window:{}};v23.window=v23;vm.createContext(v23);
 for(const f of ['english-content-v9.js','english-vocab-v23.js'])vm.runInContext(fs.readFileSync(f,'utf8'),v23,{filename:f});
 const oldV23=new Set(v23.SERAG_ENGLISH_V9.vocabulary.map(row=>norm(row[0])));
 assert.ok(source.entries.every(row=>!oldV23.has(norm(row.term))));
});
test('every authored example reaches the shared recognition and recall journey',()=>{
 const c=fixture(true),api=c.SERAG_WORD_PRACTICE,deck=api.items();
 for(const e of source.entries){
  const item=deck.find(row=>norm(row.phrase)===norm(e.term));assert.ok(item,e.term);
  const q=api.question(item);
  assert.equal(q.sentence,e.example_en,e.term);
  assert.equal(q.before+q.answer+q.after,e.example_en,e.term);
  assert.equal(q.fallback,false,e.term);
 }
 for(const term of ['concede',"set in one's ways",'head up the team']){
  const item=deck.find(row=>row.phrase===term);
  const recall=api.buildRound([item,...deck.slice(0,3)],[],4).find(row=>row.kind==='recall'&&row.item.phrase===term);
  assert.equal(recall.answer,term);assert.equal(recall.recallWholeExpression,true);
 }
});
test('batch is idempotent and safely skips absent inputs and normalized duplicates',()=>{
 const script=fs.readFileSync('english-vocab-v25.js','utf8'),data=fs.readFileSync('book-pilot-v1-data.js','utf8'),base=fs.readFileSync('english-content-v9.js','utf8');
 const c={window:{}};c.window=c;vm.createContext(c);
 vm.runInContext(script,c);assert.equal(c.SERAG_ENGLISH_VOCAB_V25.applied,false);
 vm.runInContext(data,c);vm.runInContext(script,c);assert.equal(c.SERAG_ENGLISH_VOCAB_V25.applied,false);
 vm.runInContext(base,c);const count=c.SERAG_ENGLISH_V9.vocabulary.length;
 vm.runInContext(script,c);assert.equal(c.SERAG_ENGLISH_V9.vocabulary.length,count+200);
 vm.runInContext(script,c);assert.equal(c.SERAG_ENGLISH_VOCAB_V25.skipped,200);
 assert.equal(c.SERAG_ENGLISH_V9.vocabulary.length,count+200);
 const d={window:{}};d.window=d;vm.createContext(d);vm.runInContext(data,d);vm.runInContext(base,d);
 d.SERAG_ENGLISH_V9.vocabulary.push(['An Abundant','test','Test','A test sentence.','neutral'],['TO ACCELERATE','test','Test','A test sentence.','neutral']);
 vm.runInNewContext(script,d);assert.equal(d.SERAG_ENGLISH_VOCAB_V25.additions.length,198);
});
test('production boot and fixture preview load generated rows before v25 and preserve CSP sources',()=>{
 const boot=fs.readFileSync('app-bootstrap.js','utf8'),preview=fs.readFileSync('workspace-preview-content.html','utf8');
 assert.match(boot,/book-pilot-v1-data\.js\?v=\$\{V\}[^]*english-vocab-v25\.js\?v=\$\{V\}/);
 assert.match(preview,/book-pilot-v1-data\.js\?v=118[^]*english-vocab-v25\.js\?v=118/);
 const headers=JSON.parse(fs.readFileSync('vercel.json','utf8')).headers.flatMap(group=>group.headers);
 const csp=headers.find(row=>row.key==='Content-Security-Policy').value;
 assert.match(csp,/script-src 'self'/);assert.match(csp,/https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js/);
});
