import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

function renderQuestion(overrides){
  const prepared=[];
  const root={innerHTML:'',addEventListener(){}};
  const hub={prepend(){}};
  const document={
    addEventListener(){},
    createElement:()=>root,
    querySelector:s=>s==='.el9-hub'?hub:s==='#ea12Center'&&root.innerHTML?root:null,
    querySelectorAll:()=>[]
  };
  let mount;
  const context=vm.createContext({
    document,
    window:{addEventListener(){},SERAG_NATURAL_AUDIO:{prepare:text=>prepared.push(text)}},
    setInterval(fn){mount=fn;return 0},
    localStorage:{getItem:key=>key==='seragAcademySessionV1:guest'?JSON.stringify(session):null}
  });
  function load(file){vm.runInContext(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'),context)}
  load('english-grammar-v10.js');
  load('english-b2-c1-practice-v1.js');
  const list=context.window.SERAG_B2_C1_PRACTICE.filter(q=>q.topic==='third-conditional').slice(0,3);
  list[1]={...list[1],...overrides};
  const session={kind:'topic',list,index:1,answered:false};
  load('english-academy-v12.js');
  mount();
  return {html:root.innerHTML,prepared};
}

test('the Third conditional 2/3 card speaks the prompt with blank and leaves choices unvoiced',()=>{
  const {html,prepared}=renderQuestion();
  const speech='The plants died because nobody watered them. If someone blank them, they would have survived.';
  assert.match(html,/Third conditional · 2\/3/);
  assert.match(html,/<div class="ea12-question-row"><h3 class="ea12-en">[^<]*___[^<]*<\/h3><button class="ea12-btn ea12-speak" type="button"/);
  assert.deepEqual([...html.matchAll(/data-speak-text="([^"]*)"/g)].map(match=>match[1]),[speech]);
  assert.deepEqual(prepared,[speech]);
  assert.equal((html.match(/<button data-ea-answer=/g)||[]).length,3);
  assert.doesNotMatch(html,/<button data-ea-answer=[^>]*data-speak-text/);
});

test('speaker text is trimmed and escaped while the prepared audio receives plain text',()=>{
  const {html,prepared}=renderQuestion({prompt:'  If "A & B" ____ then __.  '});
  assert.match(html,/data-speak-text="If &quot;A &amp; B&quot; blank then blank\."/);
  assert.deepEqual(prepared,['If "A & B" blank then blank.']);
});

test('Arabic, mixed Arabic-English and non-English prompts have no speaker button',()=>{
  for(const prompt of ['اختر الإجابة الصحيحة.','اختر Third conditional.','123?']){
    const {html}=renderQuestion({prompt});
    assert.doesNotMatch(html,/data-speak-text=|ea12-speak/,prompt);
  }
});
