import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=name=>readFileSync(new URL('./'+name,import.meta.url),'utf8');
const academy=source('english-academy-v12.js'),engoplay=source('engoplay-v19.js');
const css=source('english-pathways-v1.css');
const overviewCode=academy.slice(academy.indexOf('function studyRoutesHTML()'),academy.indexOf('function pathHTML('));
const startDailyCode=engoplay.slice(engoplay.indexOf('function startDaily()'),engoplay.indexOf('function startPractice(',engoplay.indexOf('function startDaily()')));

function renderHome(level){
  return new Function('state','session','pathways','due','window',overviewCode+';return overviewHTML()')({level},null,[],()=>[],{});
}
function startFor(level,pilot,available,building=[]){
  let received;
  const win={SERAG_ADVANCED_BATCH01_V1:pilot,SERAG_ENGOPLAY_QUESTS_V1:{getDailyPracticeQuestions:()=>building}};
  new Function('window','a','level','startPractice',startDailyCode+';return startDaily')(
    win,()=>({questions:()=>available}),()=>level,(ids,title,sentences,daily)=>{received={ids,title,sentences,daily}}
  )();
  return received;
}

test('English overview prominently offers B1 B2 C1 C2 with one active selection',()=>{
  for(const level of ['B1','B2','C1','C2']){
    const html=renderHome(level);
    for(const option of ['B1','B2','C1','C2']){
      assert.ok(html.includes('data-ea-level-pick="'+option+'"'),option+' should be visible');
    }
    assert.ok(html.includes('data-ea-level-pick="'+level+'" aria-pressed="true"'));
    assert.equal((html.match(/aria-pressed="true"/g)||[]).length,1);
    assert.ok(html.indexOf('epath-level-switch')<html.indexOf('class="epath-hero"'));
  }
});

test('daily questions and word-order tasks follow the selected practice level',()=>{
  const pilot={status:'ready',questions:[{id:'p1',level:'B1'},{id:'p2',level:'B2'}],
    sentenceBuild:[{id:'s1',level:'B1'},{id:'s2',level:'B2'}]};
  const existing=['B1','B2','C1','C2','A1'].map(level=>({id:'legacy-'+level,level}));
  const prior=['C1','C2'].map(level=>({id:'sentence-'+level,level}));
  const expected={B1:['p1','s1'],B2:['p2','s2'],C1:['legacy-C1','sentence-C1'],C2:['legacy-C2','sentence-C2']};
  for(const level of ['B1','B2','C1','C2']){
    const outcome=startFor(level,pilot,existing,prior);
    assert.deepEqual(outcome.ids,level==='B1'||level==='B2'?['legacy-'+level,expected[level][0]]:[expected[level][0]]);
    assert.deepEqual(outcome.sentences.map(x=>x.id),[expected[level][1]]);
    assert.equal(outcome.title,'Today’s practice');
    assert.equal(outcome.daily,true);
  }
});

test('old banks stay available when advanced pilot is missing',()=>{
  const old=[{id:'C1-legacy',level:'C1'},{id:'A1-legacy',level:'A1'}];
  const outcome=startFor('C1',{status:'unavailable'},old,[]);
  assert.deepEqual(outcome.ids,['C1-legacy']);
});

test('level persists through the existing profile preference flow',()=>{
  assert.match(academy,/window\.ENGOPLAY\?\.setPracticeLevel\?\.\(state\.level\)/);
  assert.match(engoplay,/setPracticeLevel\(value\)/);
  assert.match(engoplay,/preference\('english_level',value\)/);
  assert.ok(academy.includes("querySelectorAll?.('[data-ea-level-pick]')"));
  assert.match(css,/\.epath-level-options button\[aria-pressed="true"\]/);
  assert.match(css,/@media\(max-width:600px\)\{\.epath \.epath-level-switch/);
});

test('fresh English assets use consistent version',()=>{
 const version=source('app-bootstrap.js').match(/const V='(\d+)'/)[1];
 assert.ok(source('index.html').includes('app-bootstrap.js?v='+version));
 assert.ok(source('sw.js').includes('serag-os-static-v'+version));
 assert.ok(source('workspace-preview.html').includes('workspace-preview-v18.js?v='+version));
});

test('questions with no level of their own stay in daily practice at every level',()=>{
  const existing=[{id:'free-1'},{id:'free-2'},{id:'B1-only',level:'B1'},{id:'C1-only',level:'C1'}];
  for(const level of ['B1','B2','C1','C2']){
    const outcome=startFor(level,{status:'unavailable'},existing,[]);
    assert.ok(outcome.ids.includes('free-1'),'a level-free question should reach '+level+' practice');
    assert.ok(outcome.ids.includes('free-2'),'every level-free question should reach '+level+' practice');
    if(level!=='B1')assert.ok(!outcome.ids.includes('B1-only'));
    if(level!=='C1')assert.ok(!outcome.ids.includes('C1-only'));
  }
});

test('the home question and the level mode accept level-free questions',()=>{
  const home=academy.slice(academy.indexOf('function homeQuestion()'),academy.indexOf('function setLevel('));
  assert.match(home,/atLevel\(q,state\.level\)/);
  assert.match(academy,/if\(kind==='level'\)list=list\.filter\(q=>atLevel\(q,state\.level\)\)/);
  assert.match(academy,/const atLevel=\(q,level\)=>\{/);
  assert.match(academy,/return !value\|\|value===level\}/);
});
