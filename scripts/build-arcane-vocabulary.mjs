import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {validateContextPack} from './validate-context-pack.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const source=resolve(root,'data/arcane-vocabulary-v1.json');
const output=resolve(root,'arcane-vocabulary-v1-data.js');
const entries=JSON.parse(readFileSync(source,'utf8'));
const rules=new Set([...readFileSync(resolve(root,'english-grammar-v10.js'),'utf8').matchAll(/\bid:'([^']+)'/g)].map(match=>match[1]));
validateContextPack(entries,{name:'Arcane',expectedCount:51,rules});
const banish=entries.find(entry=>entry.word==='banish');
if(banish?.speaker!=='Ambessa / Mel'||!banish.attribution_note?.includes('Two-speaker exchange'))throw Error('The banish exchange requires both speakers.');
const generated='/* Generated from data/arcane-vocabulary-v1.json. Edit the JSON, then run the build script. */\nwindow.SERAG_ARCANE_DATA_V1='+JSON.stringify(entries).replace(/</g,'\\u003c')+';\n';
if(process.argv.includes('--check')){
 if(readFileSync(output,'utf8')!==generated)throw Error('Arcane browser data is out of date. Run node scripts/build-arcane-vocabulary.mjs.');
}else writeFileSync(output,generated);
console.log(`Arcane vocabulary: ${entries.length} validated source entries${process.argv.includes('--check')?' (generated asset matches)':''}.`);
