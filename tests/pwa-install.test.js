import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const manifest=()=>JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
test('the app page links the manifest and an install icon',()=>{
 const html=fs.readFileSync('index.html','utf8');
 assert.match(html,/rel="manifest" href="\/manifest\.webmanifest"/);
 assert.match(html,/apple-touch-icon/);
 assert.match(html,/name="theme-color"/);
});
test('the manifest is installable: name, scope, standalone display and an icon',()=>{
 const m=manifest();
 assert.equal(m.display,'standalone');
 assert.equal(m.scope,'/');
 assert.ok(m.name&&m.short_name);
 assert.ok(m.icons.some(icon=>/\.(svg|png)$/.test(icon.src)&&(icon.sizes==='any'||parseInt(icon.sizes,10)>=192)));
});
test('the install button only appears when the browser offers an install, and not inside the installed app',()=>{
 const listeners={},appended=[];
 const parent={appendChild:node=>{appended.push(node)},insertAdjacentElement(){}};
 const c={console,Promise,setInterval:()=>1,clearInterval(){},setTimeout:()=>1,
  navigator:{userAgent:'Mozilla/5.0 (X11; Linux x86_64) Chrome/120',platform:'Linux x86_64',maxTouchPoints:0},
  document:{readyState:'complete',querySelector:()=>parent,addEventListener:(t,f)=>{(listeners[t]=listeners[t]||[]).push(f)},createElement:()=>({attrs:{},setAttribute(k,v){this.attrs[k]=v},remove(){},insertAdjacentElement(){}})},
  addEventListener:(t,f)=>{(listeners[t]=listeners[t]||[]).push(f)}};
 c.window=c;c.window.matchMedia=()=>({matches:false});
 vm.createContext(c);
 vm.runInContext(fs.readFileSync('pwa-install-v1.js','utf8'),c,{filename:'pwa-install-v1.js'});
 const api=c.window.SERAG_PWA;
 assert.equal(api.available(),false);
 assert.equal(api.standalone(),false);
 for(const fire of listeners.beforeinstallprompt||[])fire({preventDefault(){}});
 assert.equal(api.available(),true);
 assert.equal(appended.length,1);
 assert.equal(appended[0].attrs['data-pwa-install'],'');
});
test('an installed app never shows the install button',()=>{
 const c={console,Promise,setInterval:()=>1,clearInterval(){},setTimeout:()=>1,navigator:{userAgent:'Chrome',platform:'Linux',maxTouchPoints:0},
  document:{readyState:'complete',querySelector:()=>null,addEventListener(){},createElement:()=>({setAttribute(){},remove(){}})},
  addEventListener(){}};
 c.window=c;c.window.matchMedia=()=>({matches:true});
 vm.createContext(c);
 vm.runInContext(fs.readFileSync('pwa-install-v1.js','utf8'),c);
 assert.equal(c.window.SERAG_PWA.standalone(),true);
 c.window.SERAG_PWA.show();
 assert.equal(c.window.SERAG_PWA.available(),false);
});
