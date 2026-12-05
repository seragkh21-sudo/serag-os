import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
function app(withSpeech=true){
 const listeners={};
 const c={Intl,Date,Math,console,document:{addEventListener:(type,fn)=>{(listeners[type]=listeners[type]||[]).push(fn)},querySelector:()=>null},localStorage:{getItem:()=>null,setItem(){}}};
 c.window=c;
 if(withSpeech)c.SpeechRecognition=function(){return {start(){},abort(){}}};
 vm.createContext(c);
 vm.runInContext(fs.readFileSync('english-pronunciation-v1.js','utf8'),c,{filename:'english-pronunciation-v1.js'});
 return {c,api:c.SERAG_PRONUNCIATION,listeners};
}
test('a clean repeat is reported as clear',()=>{
 const {api}=app();
 const r=api.compare('carry out the plan',['carry out the plan']);
 assert.equal(r.score,1);assert.equal(r.percent,100);assert.equal(r.missing.length,0);assert.match(r.message,/Clear/);
});
test('case, punctuation and extra words do not fail an otherwise correct repeat',()=>{
 const {api}=app();
 assert.equal(api.compare('Feedback round.',['feedback round']).score,1);
 const r=api.compare('carry out the plan',['so carry out a plan']);
 assert.equal(r.percent,75);assert.equal(r.missing.join(','),'the');assert.match(r.message,/Close/);
});
test('long words tolerate one or two heard-letter slips, short words do not',()=>{
 const {api}=app();
 assert.equal(api.compare('presentation',['presentations']).score,1);
 assert.equal(api.compare('agree to disagree',['agreed to disagree']).score,1);
 assert.equal(api.compare('go',['so']).score,0);
});
test('silence asks for another try instead of scoring',()=>{
 const {api}=app();
 const r=api.compare('carry out',[]);
 assert.equal(r.score,0);assert.equal(r.heard,'');assert.match(r.message,/did not catch/);
});
test('browsers without speech recognition are detected instead of failing silently',()=>{
 assert.equal(app(true).api.supported(),true);
 assert.equal(app(false).api.supported(),false);
});
test('listening is refused when the browser cannot listen or there is no text',()=>{
 const quiet=app(false).api;
 assert.equal(quiet.listen('carry out',()=>{}),false);
 assert.equal(app(true).api.listen('   ',()=>{}),false);
});
