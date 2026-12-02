// Validate the merged Serag OS book pack (batches 01-11) and generate its browser data module.
// Usage: node scripts/build-book-batches.mjs [--check]
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const source=resolve(root,'data/book-batches-v1.json');
const output=resolve(root,'book-batches-v1-data.js');
const data=JSON.parse(readFileSync(source,'utf8'));
const fail=m=>{throw Error('Book batches: '+m)};
const norm=v=>String(v??'').normalize('NFKC').toLowerCase().replace(/[’‘`]/g,"'").replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ').replace(/^(?:(?:a|an|the|to)\s+)+/,'');

const expected=data?.meta?.authored;
const entries=data?.entries;
if(!Number.isInteger(expected)||expected<=0)fail('meta.authored must be a positive integer');
if(!Array.isArray(entries)||entries.length!==expected)fail(`expected ${expected} entries, got ${entries?.length}`);

const ids=new Set(),terms=new Set(),forms={};
for(const e of entries){
  const text=['id','term','type','part_of_speech','cefr','category','meaning_en','meaning_ar','example_en','register'];
  if(text.some(k=>typeof e?.[k]!=='string'||!e[k].trim()))fail('missing entry field: '+e?.id);
  if(!/^book-batch-\d{2}-\d{4}$/.test(e.id)||ids.has(e.id))fail('duplicate/invalid ID: '+e.id);
  ids.add(e.id);
  const key=norm(e.term);
  if(!key||terms.has(key))fail('duplicate term: '+e.term);
  terms.add(key);
  if(!['word','idiom','phrasal_verb','grammar_rule'].includes(e.type))fail('invalid type: '+e.id);
  if(!['B1','B2','C1'].includes(e.cefr))fail('invalid cefr (B1-C1 only): '+e.id);
  if(!['formal','neutral','natural','technical'].includes(e.register))fail('invalid register: '+e.id);
  if(e.duplicate_of_site!==false)fail('entry must be marked duplicate_of_site:false: '+e.id);
  if(!e.source||['book','file','locator'].some(k=>typeof e.source[k]!=='string'||!e.source[k].trim()))fail('missing provenance: '+e.id);
  if(!Array.isArray(e.site_row)||e.site_row.length!==5)fail('site_row must have 5 fields: '+e.id);
  if(JSON.stringify(e.site_row)!==JSON.stringify([e.term,e.meaning_ar,e.category,e.example_en,e.register]))fail('site_row mismatch: '+e.id);
  const surface=e.practice_form||e.term;
  const escaped=surface.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  if(!new RegExp('(?<![A-Za-z])'+escaped+'(?![A-Za-z])','i').test(e.example_en))fail('example needs an attested practice form: '+e.id);
  if(e.practice_form)forms[e.term]=e.practice_form;
}
const generated='/* Generated from data/book-batches-v1.json. Edit the JSON and rebuild. */\nwindow.SERAG_BOOK_BATCHES_V1='+JSON.stringify({rows:entries.map(e=>e.site_row),forms,meta:{authored:entries.length,batches:(data.meta.batches||[]).map(b=>b.batch)}}).replace(/</g,'\\u003c')+';\n';
if(process.argv.includes('--check')){
  if(readFileSync(output,'utf8')!==generated)fail('browser asset is stale; run node scripts/build-book-batches.mjs');
}else writeFileSync(output,generated);
console.log(`Book batches: ${entries.length} entries, ${Object.keys(forms).length} practice forms validated${process.argv.includes('--check')?' (asset matches)':''} -> book-batches-v1-data.js`);
