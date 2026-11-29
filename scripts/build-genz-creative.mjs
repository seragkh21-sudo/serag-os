import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const input=resolve(root,'data/genz-creative-v1.json');
const output=resolve(root,'genz-creative-v1-data.js');
const data=JSON.parse(readFileSync(input,'utf8'));
const fail=message=>{throw Error('Gen Z content: '+message)};
const norm=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[.,!?;:]/g,'').replace(/\s+/g,' ').trim();
const required=(row,keys,label)=>{for(const key of keys)if(typeof row?.[key]!=='string'||!row[key].trim())fail(label+' missing '+key)};
const unique=(rows,key,label)=>{const seen=new Set();for(const row of rows){const value=key(row);if(seen.has(value))fail('duplicate '+label+': '+value);seen.add(value)}};
if(data?.words?.length!==108||data?.quiz_questions?.length!==214||data?.grammar_examples?.length!==12||data?.topics?.length!==8)fail('unexpected section counts');
const {words,quiz_questions:questions,grammar_examples:grammar,topics}=data;
unique(words,row=>row.id,'word ID');unique(words,row=>norm(row.term),'word');
unique(questions,row=>row.id,'question ID');unique(grammar,row=>row.id,'grammar ID');unique(topics,row=>row.id,'topic ID');
const byId=new Map(words.map(row=>[row.id,row]));
const byTerm=new Map(words.map(row=>[norm(row.term),row]));
for(const row of words){
 required(row,['id','term','category','type','meaning_en','meaning_ar','example_en','confidence'],'word');
 if(!['gen_z_slang','creative_industry'].includes(row.category)||row.example_is_original!==true)fail('invalid word metadata: '+row.id);
 if(!Array.isArray(row.sources)||!row.sources.length||row.sources.some(url=>typeof url!=='string'||!/^https:\/\//.test(url)))fail('invalid source: '+row.id);
 if(row.sources.some(url=>url.includes('figma.com/dictionary'))&&row.source_review_status!=='unverified in this review')fail('Figma source must be flagged: '+row.id);
 if(row.source_review_status&&row.source_review_status!=='unverified in this review')fail('invalid review status: '+row.id);
}
const art=byId.get('gz-001');
if(!art?.sources.includes('https://en.wiktionary.org/wiki/creative_block')||!art.sources.includes('https://www.goodtherapy.org/learn-about-therapy/issues/creative-blocks')||art.source_review_status!=='unverified in this review')fail('art block references/status');
const wordQuiz=new Map();
for(const row of questions){
 required(row,['id','type','question','answer','word_id','explanation_ar'],'question');
 if(!byId.has(row.word_id)||!['multiple_choice_meaning','fill_blank'].includes(row.type))fail('unknown question relation/type: '+row.id);
 if(!Array.isArray(row.options)||row.options.length!==4||new Set(row.options).size!==4||!row.options.includes(row.answer))fail('invalid options: '+row.id);
 if(row.type==='fill_blank'&&(!row.question.includes('_____')||norm(row.answer)!==norm(byId.get(row.word_id).term)))fail('invalid blank: '+row.id);
 wordQuiz.set(row.word_id,(wordQuiz.get(row.word_id)||0)+1);
}
if(wordQuiz.size!==108)fail('a word has no question');
for(const row of grammar){required(row,['id','topic','example_en','rule_en','note_ar'],'grammar');if(row.example_is_original!==true)fail('grammar example not marked original: '+row.id)}
for(const row of topics){required(row,['id','title'],'topic');if(!Array.isArray(row.words)||row.words.some(term=>!byTerm.has(norm(term))))fail('topic references unknown word: '+row.id)}
const generated='/* Generated from data/genz-creative-v1.json. Edit the JSON and rebuild. */\nwindow.SERAG_GENZ_DATA_V1='+JSON.stringify(data).replace(/</g,'\\u003c')+';\n';
if(process.argv.includes('--check')){
 if(readFileSync(output,'utf8')!==generated)fail('browser asset is stale; run node scripts/build-genz-creative.mjs');
}else writeFileSync(output,generated);
console.log(`Gen Z content: ${words.length} words, ${questions.length} questions, ${grammar.length} grammar examples, ${topics.length} topics validated${process.argv.includes('--check')?' (asset matches)':''}.`);
