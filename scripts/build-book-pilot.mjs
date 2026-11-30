import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const source=resolve(root,'data/book-pilot-v1.json');
const output=resolve(root,'book-pilot-v1-data.js');
const data=JSON.parse(readFileSync(source,'utf8'));
const fail=message=>{throw Error('Book pilot: '+message)};
const norm=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[’‘`]/g,"'").replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ').replace(/^(?:(?:a|an|the|to)\s+)+/,'');
const entries=data?.entries;
if(!Array.isArray(entries)||entries.length!==200||data?.meta?.authored!==200)fail('expected 200 entries');
const ids=new Set(),terms=new Set(),forms={};
for(const entry of entries){
 const textFields=['id','term','type','part_of_speech','cefr','category','meaning_en','meaning_ar','example_en','register'];
 if(textFields.some(key=>typeof entry?.[key]!=='string'||!entry[key].trim()))fail('missing entry field: '+entry?.id);
 if(!/^book-pilot-\d{4}$/.test(entry.id)||ids.has(entry.id))fail('duplicate/invalid ID: '+entry.id);
 ids.add(entry.id);
 const key=norm(entry.term);
 if(!key||terms.has(key))fail('duplicate term: '+entry.term);
 terms.add(key);
 if(!['word','idiom','phrasal_verb'].includes(entry.type)||!['B1','B2','C1','C2'].includes(entry.cefr)||!['formal','neutral','natural','technical'].includes(entry.register)||entry.duplicate_of_site!==false)fail('invalid metadata: '+entry.id);
 if(!entry.source||['book','file','locator'].some(key=>typeof entry.source[key]!=='string'||!entry.source[key].trim()))fail('missing provenance: '+entry.id);
 if(!Array.isArray(entry.site_row)||entry.site_row.length!==5||entry.site_row.some(value=>typeof value!=='string'||!value.trim())||JSON.stringify(entry.site_row)!==JSON.stringify([entry.term,entry.meaning_ar,entry.category,entry.example_en,entry.register]))fail('site_row mismatch: '+entry.id);
 const surface=entry.practice_form||entry.term;
 const escaped=surface.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 if(!new RegExp('(?<![A-Za-z])'+escaped+'(?![A-Za-z])','i').test(entry.example_en))fail('example needs an attested practice form: '+entry.id);
 if(entry.practice_form)forms[entry.term]=entry.practice_form;
}
const generated='/* Generated from data/book-pilot-v1.json. Edit the JSON and rebuild. */\nwindow.SERAG_BOOK_PILOT_V1='+JSON.stringify({rows:entries.map(entry=>entry.site_row),forms}).replace(/</g,'\\u003c')+';\n';
if(process.argv.includes('--check')){
 if(readFileSync(output,'utf8')!==generated)fail('browser asset is stale; run node scripts/build-book-pilot.mjs');
}else writeFileSync(output,generated);
console.log(`Book pilot: ${entries.length} entries, ${Object.keys(forms).length} practice forms validated${process.argv.includes('--check')?' (asset matches)':''}.`);
