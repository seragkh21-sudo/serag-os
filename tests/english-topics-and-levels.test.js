import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function expansionPack(){
  const store=new Map();
  const c={window:{},Date,Math,
    document:{addEventListener(){},getElementById(){return null},querySelectorAll(){return []}},
    localStorage:{getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,value)},
    setInterval(){return 0},clearInterval(){}};
  c.window=c;c.addEventListener=()=>{};
  vm.createContext(c);
  for(const file of ['english-expansion-v1.js','english-telegram-verified-v1.js','english-telegram-reviewed-v2.js']){
    vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});
  }
  return c.SERAG_ENGLISH_EXPANSION_V1;
}

const retired=['present-simple','present-continuous','past-simple','past-continuous','articles','countable',
  'time-prepositions','place-prepositions','adjective-adverb','ed-ing-adjectives','comparatives',
  'present-perfect-continuous','past-perfect-continuous','reported-speech','mixed-conditionals',
  'participle-clauses','formal-subjunctive','ellipsis-substitution','counterfactual-register',
  'concessive-inversion','negative-inversion'];

function topicCounts(questions){
  const counts=new Map();
  for(const q of questions)counts.set(q.topic,(counts.get(q.topic)||0)+1);
  return counts;
}

test('no question keeps a topic that was merged into a parent topic',()=>{
  const pack=expansionPack();
  const leftovers=pack.questions.filter(q=>retired.includes(q.topic));
  assert.equal(leftovers.length,0,'merged topic names must not survive in the data: '+leftovers.map(q=>q.id).join(', '));
});

test('every topic in the expansion family has enough items to fill a practice session',()=>{
  const pack=expansionPack(),counts=topicCounts(pack.questions);
  const thin=[...counts.entries()].filter(([,n])=>n<4);
  assert.equal(thin.length,0,'a topic needs at least four questions before it can run a session: '+JSON.stringify(thin));
  for(const topic of ['tenses-basics','nouns-articles-prepositions','adjectives-and-comparison','advanced-structures','phrasal-verbs']){
    assert.ok(counts.get(topic)>=4,topic+' should exist with at least four items');
  }
});

test('verb and particle patterns no longer sit under the adjective and preposition topic',()=>{
  const pack=expansionPack();
  const phrasal=pack.questions.filter(q=>q.topic==='phrasal-verbs').map(q=>q.answer.toLowerCase());
  for(const answer of ['take off','come','keep','up','get on','out','hand in','catch up on']){
    assert.ok(phrasal.includes(answer),answer+' should be filed as a phrasal verb');
  }
  const adjective=pack.questions.filter(q=>q.topic==='adjective-prepositions');
  assert.ok(adjective.length>=4);
  for(const q of adjective)assert.ok(!/^take off$/i.test(q.answer),'take off is not an adjective + preposition item');
});

test('topic counts stay stable across the base pack and both Telegram imports',()=>{
  const pack=expansionPack();
  assert.equal(pack.questions.length,381,'the imported bank size must not change');
  assert.equal(new Set(pack.questions.map(q=>q.id)).size,pack.questions.length,'question ids must stay unique');
});

test('path stages only use topics that can fill a session and include level-free questions at every level',()=>{
  const source=fs.readFileSync('engoplay-v19.js','utf8');
  const code=source.slice(source.indexOf('function pathUnits'),source.indexOf('\nfunction progressUnit'));
  assert.ok(code.length>200,'pathUnits should be extractable');
  const questions=[
    {id:'free-1',topic:'genz:gen_z_slang'},
    {id:'free-2',topic:'genz:gen_z_slang'},
    {id:'free-3',topic:'genz:gen_z_slang'},
    {id:'free-4',topic:'genz:gen_z_slang'},
    {id:'thin-1',topic:'creative-terms:Imagery'},
    {id:'b1-1',level:'B1',topic:'present-perfect'},
    {id:'b1-2',level:'B1',topic:'present-perfect'},
    {id:'b1-3',level:'B1',topic:'present-perfect'},
    {id:'b1-4',level:'B1',topic:'present-perfect'},
    {id:'c1-1',level:'C1',topic:'passive'},{id:'c1-2',level:'C1',topic:'passive'},
    {id:'c1-3',level:'C1',topic:'passive'},{id:'c1-4',level:'C1',topic:'passive'}
  ];
  const build=level=>new Function('a','level',code+';return pathUnits')(()=>({questions:()=>questions,lessons:()=>[]}),()=>level)(level);
  for(const level of ['B1','B2','C1','C2']){
    const units=build(level),topics=units.flatMap(unit=>unit.topics);
    assert.ok(topics.includes('genz:gen_z_slang'),'level-free topics should appear at '+level);
    assert.ok(!topics.includes('creative-terms:Imagery'),'a topic with fewer than four questions should not become a stage');
    if(level==='B1')assert.ok(topics.includes('present-perfect'));
    if(level==='C1')assert.ok(topics.includes('passive'));
    if(level==='B2')assert.ok(!topics.includes('present-perfect')&&!topics.includes('passive'));
  }
});
