import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function load(){
  const store=new Map();
  const body={appendChild(){},classList:{add(){},toggle(){}}};
  const c={window:{},Date,Math,setTimeout:()=>0,clearTimeout(){},
    document:{readyState:'complete',body,createElement:()=>({style:{},setAttribute(){},appendChild(){},addEventListener(){},remove(){}}),querySelector:()=>null,addEventListener(){}},
    localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},
    MutationObserver:class{observe(){}},
    SpeechSynthesisUtterance:class{}};
  c.window=c;
  vm.createContext(c);
  for(const file of ['english-content-v9.js','book-pilot-v1-data.js','english-vocab-v24.js','english-vocab-v25.js','book-batches-v1-data.js','english-vocab-v26.js','english-listening-v1.js'])vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});
  return c;
}

test('listening practice is built from the example sentences already in the deck',()=>{
  const c=load(),api=c.SERAG_LISTENING_V1;
  assert.ok(api,'the module should publish itself');
  assert.ok(api.deck()>1000,'every deck row with an example should be usable: '+api.deck());
});

test('it speaks through the app speaker instead of its own audio path',()=>{
  const source=fs.readFileSync('english-listening-v1.js','utf8');
  assert.match(source,/SERAG_NATURAL_AUDIO/);
  assert.match(source,/audio\.speak\(q\.item\.sentence/);
  assert.ok(!/new Audio\(|fetch\(|\/api\//.test(source),'no separate audio pipeline');
});

test('the entry point sits in the existing learning tools and records through the shared trackers',()=>{
  const source=fs.readFileSync('english-listening-v1.js','utf8');
  assert.match(source,/querySelector\('\.ep-toolbox'\)/);
  assert.match(source,/SERAG_SKILL_EVIDENCE\?\.record/);
  assert.match(source,/ENGOPLAY\?\.track/);
  const bootstrap=fs.readFileSync('app-bootstrap.js','utf8');
  assert.ok(bootstrap.includes('/english-listening-v1.js?v=${V}'),'the module must be loaded by the shell');
  assert.ok(bootstrap.includes('/^\\/english-listening-v1\\.js(?:\\?|$)/'),'and be optional so it cannot block the workspace');
});
