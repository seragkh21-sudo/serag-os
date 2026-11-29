import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {validateContextPack} from './validate-context-pack.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=name=>JSON.parse(readFileSync(resolve(root,'data/'+name),'utf8'));
const entries=read('creative-terms-v1.json');
const questions=read('creative-terms-questions-v1.json');
const phrases=read('creative-terms-phrases-v1.json');
const rules=new Set([...readFileSync(resolve(root,'english-grammar-v10.js'),'utf8').matchAll(/\bid:'([^']+)'/g)].map(match=>match[1]));
const norm=value=>String(value).normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
const fail=message=>{throw Error('Creative terms: '+message)};
validateContextPack(entries,{name:'Creative terms',expectedCount:62,rules});
if(!Array.isArray(questions)||questions.length!==62||!Array.isArray(phrases)||phrases.length!==62)fail('expected 62 questions and 62 phrase rows');
const slug=value=>norm(value).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const byTerm=new Map(entries.map(row=>[norm(row.word),row]));
const bySlug=new Map(entries.map(row=>[slug(row.word),row]));
const seenQuestions=new Set(),seenPhrases=new Set();
for(const row of entries){
 if(row.source_type!=='article'||row.speaker!=='Original example (not quoted from a source)')fail('original article example metadata: '+row.word);
 if(!['https://zipcodecreative.com/creative-agency-graphic-designer-and-copywriter-jargon-glossary/','https://www.usatoday.com/story/tech/2023/07/22/op-slang-term-meaning-definition-uses/70358863007/'].includes(row.source_url))fail('unexpected source URL: '+row.word);
}
for(const [index,row] of phrases.entries()){
 const entry=byTerm.get(norm(row.phrase));
 if(!entry||entry!==entries[index]||row.id!=='creative:'+slug(row.phrase)||row.meaning!==entry.arabic_meaning||row.example!==entry.quote||row.note!==entry.meaning_en||seenPhrases.has(row.id))fail('phrase mapping: '+row?.id);
 seenPhrases.add(row.id);
}
for(const [index,row] of questions.entries()){
 const term=row.id?.replace(/^creative:meaning:/,''),entry=bySlug.get(term);
 if(!entry||entry!==entries[index]||seenQuestions.has(row.id)||row.source!=='creative-terms'||row.answer!==entry.arabic_meaning||row.level!==entry.cefr_level_estimate||!Array.isArray(row.options)||row.options.length!==4||new Set(row.options).size!==4||!row.options.includes(row.answer)||!row.prompt?.includes(entry.word))fail('question mapping/options: '+row?.id);
 seenQuestions.add(row.id);
}
const output=resolve(root,'creative-terms-v1-data.js');
const generated='/* Generated from data/creative-terms-*.json. Edit the JSON and rebuild. */\nwindow.SERAG_CREATIVE_TERMS_DATA_V1='+JSON.stringify({entries,questions,phrases}).replace(/</g,'\\u003c')+';\n';
if(process.argv.includes('--check')){
 if(readFileSync(output,'utf8')!==generated)fail('browser asset is stale; run node scripts/build-creative-terms.mjs');
}else writeFileSync(output,generated);
console.log(`Creative terms: ${entries.length} entries, ${questions.length} questions, ${phrases.length} phrases validated${process.argv.includes('--check')?' (asset matches)':''}.`);
