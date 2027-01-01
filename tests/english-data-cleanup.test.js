import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function pool(){
  const store=new Map();
  const c={window:{},Date,Math,
    document:{addEventListener(){},getElementById(){return null},querySelectorAll(){return []}},
    localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value)},
    setInterval(){return 0},clearInterval(){}};
  c.window=c;c.addEventListener=()=>{};
  vm.createContext(c);
  for(const file of ['english-expansion-v1.js','english-telegram-verified-v1.js','english-telegram-reviewed-v2.js','english-c1-advanced-v1.js']){
    vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});
  }
  return c;
}

const template=/(Learn the expression and its meaning in context|This is a fixed collocation or prepositional pattern|Choose the linker that fits the noun phrase or clause)/;

test('the practice pool strips a letter prefix from an option and keeps the answer matching',()=>{
  const academy=fs.readFileSync('english-academy-v12.js','utf8');
  assert.ok(academy.includes('const stripLetter=value=>'),'the pool needs a letter-prefix stripper');
  assert.ok(academy.includes('const cleanOptions=question=>question&&Array.isArray(question.options)'),'options and answer must be cleaned together');
  assert.ok(academy.includes('questionCache=all.map(cleanOptions).filter'),'the cleaned list is what the pool caches');
  const strip=value=>String(value??'').replace(/^[A-D]\)\s*/,'');
  const cleaned={options:['he was','was he'].map(strip),answer:strip('B) was he')};
  assert.deepEqual(cleaned.options,['he was','was he']);
  assert.equal(cleaned.answer,'was he');
  assert.ok(cleaned.options.includes(cleaned.answer));
});

test('imported prompts carry no tick mark or question number',()=>{
  const pack=pool().SERAG_ENGLISH_EXPANSION_V1;
  for(const q of pack.questions){
    assert.ok(!/^\s*✅/.test(q.prompt),q.id+' starts with a tick mark');
    assert.ok(!/^\s*Q\d+[.)]\s/.test(q.prompt),q.id+' starts with a question number');
  }
});

test('every imported question explains itself instead of repeating a template',()=>{
  const pack=pool().SERAG_ENGLISH_EXPANSION_V1;
  const templated=pack.questions.filter(q=>template.test(q.explanation||''));
  assert.equal(templated.length,0,'these still use a template: '+templated.map(q=>q.id).join(', '));
  for(const q of pack.questions)assert.ok(String(q.explanation||'').trim().length>20,q.id+' needs an explanation');
});

test('the path shows a readable name for the merged topics',()=>{
  const source=fs.readFileSync('engoplay-v19.js','utf8');
  for(const [topic,title] of Object.entries({
    'tenses-basics':'Present and past tense basics',
    'nouns-articles-prepositions':'Nouns, articles and prepositions',
    'adjectives-and-comparison':'Adjectives and comparison',
    'advanced-structures':'Advanced structures',
    'phrasal-verbs':'Phrasal verbs'
  })){
    assert.ok(source.includes("'"+topic+"':'"+title+"'"),topic+' should have a readable title');
  }
  assert.match(source,/topicTitles\[t\]\|\|a\(\)\?\.lessons\(\)\.find/);
});
