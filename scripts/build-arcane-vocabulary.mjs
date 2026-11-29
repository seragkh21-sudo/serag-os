import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const source=resolve(root,'data/arcane-vocabulary-v1.json');
const output=resolve(root,'arcane-vocabulary-v1-data.js');
const entries=JSON.parse(readFileSync(source,'utf8'));
const required=['word','part_of_speech','arabic_meaning','quote','speaker','episode','source_url','cefr_level_estimate','cefr_note','source_type'];
const normalize=value=>value.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
const rules=new Set([...readFileSync(resolve(root,'english-grammar-v10.js'),'utf8').matchAll(/\bid:'([^']+)'/g)].map(match=>match[1]));
if(!Array.isArray(entries)||entries.length!==51)throw Error('Arcane pack must have 51 entries.');
const seen=new Set();
for(const entry of entries){
 if(!entry||required.some(key=>typeof entry[key]!=='string'||!entry[key].trim()))throw Error('Arcane entry is missing a required field.');
 const key=normalize(entry.word);
 if(seen.has(key))throw Error('Duplicate Arcane word: '+entry.word);
 seen.add(key);
 if(!['B1','B2','C1','C2'].includes(entry.cefr_level_estimate)||entry.cefr_note!=='estimate')throw Error('Invalid estimated level: '+entry.word);
 if(!/^https:\/\//.test(entry.source_url)||!['wikiquote','transcript'].includes(entry.source_type))throw Error('Invalid Arcane source: '+entry.word);
 if(entry.source_type==='transcript'&&entry.source_review_status!=='unverified in review')throw Error('Transcript status must be explicit: '+entry.word);
 if(entry.grammar_rule_id&&!rules.has(entry.grammar_rule_id))throw Error('Unknown grammar rule: '+entry.grammar_rule_id);
}
const banish=entries.find(entry=>entry.word==='banish');
if(banish?.speaker!=='Ambessa / Mel'||!banish.attribution_note?.includes('Two-speaker exchange'))throw Error('The banish exchange requires both speakers.');
const generated='/* Generated from data/arcane-vocabulary-v1.json. Edit the JSON, then run the build script. */\nwindow.SERAG_ARCANE_DATA_V1='+JSON.stringify(entries).replace(/</g,'\\u003c')+';\n';
if(process.argv.includes('--check')){
 if(readFileSync(output,'utf8')!==generated)throw Error('Arcane browser data is out of date. Run node scripts/build-arcane-vocabulary.mjs.');
}else writeFileSync(output,generated);
console.log(`Arcane vocabulary: ${entries.length} validated source entries${process.argv.includes('--check')?' (generated asset matches)':''}.`);
