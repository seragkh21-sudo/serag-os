(()=>{
  'use strict';
  const legacy=window.seragMicrosoftTTS;
  let worker,sequence=0,job=0,currentAudio,objectUrl,finishPlayback,pendingText='',pendingOptions={},mode='',accent='us';
  const jobs=new Map(),inflight=new Map(),audioCache=new Map();let cacheBytes=0;
  const cacheKey=text=>accent+'|'+String(text).replace(/\s+/g,' ').trim();
  function cacheAudio(key,blob){if(!blob||blob.size>2*1024*1024)return;const old=audioCache.get(key);if(old)cacheBytes-=old.size||0;audioCache.delete(key);audioCache.set(key,blob);cacheBytes+=blob.size||0;while(audioCache.size>32||cacheBytes>12*1024*1024){const first=audioCache.keys().next().value;cacheBytes-=audioCache.get(first).size||0;audioCache.delete(first)}}
  try{mode=localStorage.getItem('seragVoiceMode')||'';accent=localStorage.getItem('seragVoiceAccent')||'us'}catch{}
  function status(message){const el=document.getElementById('enaStatus');if(el)el.textContent=message}
  function stop(){sequence++;worker?.postMessage({cancel:job+1});for(const [id,p] of jobs){if(p.background)continue;clearTimeout(p.timer);inflight.delete(p.key);p.reject(new Error('Stopped.'));jobs.delete(id)}legacy?.stop();currentAudio?.pause();currentAudio=null;if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null;finishPlayback?.();finishPlayback=null;status('Stopped.');}
  // The first piece stays short so the first sound arrives sooner; later pieces keep full length.
  function chunks(text){const words=String(text).replace(/\s+/g,' ').trim().split(' '),out=[];let part='';for(const word of words){const limit=out.length?220:110;if(part.length+word.length>limit&&part){out.push(part);part=''}part+=(part?' ':'')+word;if(/[.!?]$/.test(word)&&part.length>(out.length?70:25)){out.push(part);part=''}}if(part)out.push(part);return out}
  function ensureWorker(){
    if(worker)return worker;
    worker=new Worker('/assets/natural-voice/worker.js?v=85',{type:'module'});
    worker.onmessage=({data})=>{const p=jobs.get(data.id);if(data.type==='ready'){if(pendingText)status('Natural voice ready.');return}if(!p)return;if(data.type==='progress'){if(p.token===sequence)status(data.status==='progress'?`Downloading voice: ${Math.round(data.progress||0)}%`:'Preparing natural voice…');return}clearTimeout(p.timer);jobs.delete(data.id);data.type==='audio'?p.resolve(data.blob):p.reject(new Error(data.message));};
    worker.onerror=()=>{for(const p of jobs.values()){clearTimeout(p.timer);p.reject(new Error('Natural voice could not start.'))}jobs.clear();worker?.terminate();worker=null;};return worker;
  }
  function generate(text,token,background=false){
    const key=cacheKey(text),cached=audioCache.get(key);
    if(cached){audioCache.delete(key);audioCache.set(key,cached);return Promise.resolve(cached)}
    if(inflight.has(key))return inflight.get(key);
    let task;
    task=new Promise((resolve,reject)=>{
      const id=++job,w=ensureWorker();
      const timer=setTimeout(()=>{jobs.delete(id);reject(new Error('Voice preparation took too long. Try again or use device voice.'));w.terminate();worker=null;for(const p of jobs.values()){clearTimeout(p.timer);p.reject(new Error('Voice preparation stopped.'))}jobs.clear()},180000);
      jobs.set(id,{key,background,resolve(blob){cacheAudio(key,blob);resolve(blob)},reject,timer,token});
      w.postMessage({id,text,voice:accent,background});
    }).finally(()=>{if(inflight.get(key)===task)inflight.delete(key)});
    inflight.set(key,task);return task;
  }
  function prepare(text){if(mode!=='natural')return;const part=chunks(text)[0];if(!part||jobs.size>4)return;void generate(part,sequence,true).catch(()=>{})}
  // Prepare the audio for whatever is on screen, so the tap plays instead of waiting for the voice.
  const prepared=new Set();
  function textOf(button){
    if(!button)return '';
    if(button.hasAttribute('data-speak-text'))return button.getAttribute('data-speak-text')||'';
    if(button.hasAttribute('data-word-sound'))return button.closest('.english-word-card')?.querySelector('.english-word-name')?.textContent||button.closest('#englishReviewBox')?.querySelector('.english-review-word')?.textContent||'';
    if(button.id==='articleReadBtn')return document.getElementById('articleViewPane')?.innerText||'';
    return '';
  }
  function prepareVisible(){
    if(mode!=='natural')return;
    let buttons=[];try{buttons=[...document.querySelectorAll('[data-speak-text],[data-word-sound],#articleReadBtn')]}catch{return}
    for(const button of buttons){
      if(prepared.size>=3)break;
      let visible=true;try{visible=!!button.getClientRects?.().length}catch{}
      if(!visible)continue;
      const value=String(textOf(button)||'').trim();if(!value)continue;
      const key=cacheKey(value);if(prepared.has(key))continue;
      prepared.add(key);prepare(value);
    }
  }
  function warm(){if(mode!=='natural')return;try{const w=ensureWorker();w.postMessage({id:++job,warm:true})}catch{}}
  async function play(blob,token){if(token!==sequence)return;objectUrl=URL.createObjectURL(blob);currentAudio=new Audio(objectUrl);const audio=currentAudio;await new Promise((resolve,reject)=>{finishPlayback=resolve;audio.onended=resolve;audio.onerror=()=>reject(new Error('Audio playback failed.'));audio.play().catch(()=>reject(new Error('Tap Listen again to allow audio playback.')))});if(currentAudio===audio){currentAudio=null;if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null;finishPlayback=null}}
  async function speak(text,options={}){
    if(window.SERAG_FREE_ENGLISH_AUDIO&&!options.internal)return window.SERAG_FREE_ENGLISH_AUDIO.speak(text,options);
    const value=String(text||'').trim();if(!value)return false;
    ensureUI();stop();const token=sequence;pendingText=value;pendingOptions=options;
    // Device voice can start immediately; natural voice remains an explicit choice.
    if(!mode)mode='device';
    document.getElementById('enaBar').hidden=false;
    if(mode==='device'){status('Playing device voice.');window.SERAG_NATURAL_AUDIO.deviceOnly=true;try{return await legacy?.speak(value,options)||false}finally{window.SERAG_NATURAL_AUDIO.deviceOnly=false}}
    if(value.length>20000){status('Select a shorter passage (up to 20,000 characters).');return false}
    status('Preparing natural voice…');document.getElementById('enaBar').hidden=false;
    try{const parts=chunks(value);for(let i=0;i<parts.length;i++){if(token!==sequence)return false;const blob=await generate(parts[i],token);if(token!==sequence)return false;status(`Natural voice · ${i+1}/${parts.length}`);await play(blob,token)}if(token===sequence)status('Finished.');return true}catch(e){if(token===sequence)status(e.message+' Choose Voice settings for the device fallback.');return false}
  }
  function ensureUI(){if(document.getElementById('enaDialog'))return;const host=document.createElement('div');host.id='enaRoot';host.innerHTML=`<dialog id="enaDialog" aria-labelledby="enaTitle"><h2 id="enaTitle">Your English voice</h2><p>Natural voice uses Kokoro on this device. The first use downloads a voice model (around 90 MB, plus runtime files). Preparation can take a few minutes. Wi-Fi is recommended.</p><p>Your text stays on this device in natural mode. Model files download from Hugging Face and can be cached by your browser. No paid API is used.</p><label>Accent <select id="enaAccent"><option value="us">American English · Heart</option><option value="uk">British English · Emma</option></select></label><div class="ena-actions"><button id="enaNatural">Use natural voice</button><button id="enaDevice">Use device voice</button><button id="enaClose">Close</button></div></dialog><aside id="enaBar" hidden aria-label="English audio"><span id="enaStatus" role="status" aria-live="polite"></span><button id="enaStop" aria-label="Stop English audio">Stop</button><button id="enaFast">Use fast device voice</button><button id="enaSettings">Voice settings</button><button id="enaHide" aria-label="Hide audio controls">×</button></aside>`;document.body.append(host);const dialog=document.getElementById('enaDialog');document.getElementById('enaAccent').value=accent;const select=value=>{window.SERAG_FREE_ENGLISH_AUDIO?.setPreference(value);mode=value;accent=document.getElementById('enaAccent').value;try{localStorage.setItem('seragVoiceMode',mode);localStorage.setItem('seragVoiceAccent',accent)}catch{}dialog.close();if(pendingText)void speak(pendingText,pendingOptions)};document.getElementById('enaNatural').onclick=()=>select('natural');document.getElementById('enaDevice').onclick=()=>select('device');document.getElementById('enaFast').onclick=()=>select('device');document.getElementById('enaClose').onclick=()=>dialog.close();document.getElementById('enaStop').onclick=stop;document.getElementById('enaSettings').onclick=()=>{pendingText='';dialog.showModal()};document.getElementById('enaHide').onclick=()=>{stop();document.getElementById('enaBar').hidden=true};}
  function settings(){if(window.SERAG_FREE_ENGLISH_AUDIO)return window.SERAG_FREE_ENGLISH_AUDIO.settings();ensureUI();pendingText='';stop();document.getElementById('enaDialog').showModal()}
  // Capture the shared pronunciation controls before older handlers run.
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-speak-text],[data-word-sound],#articleReadBtn,[data-ena-settings]');if(!b)return;if(b.hasAttribute('data-ena-settings')){settings();return}const text=textOf(b);if(!text)return;e.preventDefault();e.stopImmediatePropagation();void speak(text,{word:!text.trim().includes(' ')});},true);
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-page],[data-v5-page],[data-so-page],[data-ea-tab],[data-ea-end],#enaStop'))stop()},true);
  function bindAuth(){if(typeof sb!=='undefined'&&sb.auth?.onAuthStateChange)sb.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'||event==='SIGNED_IN'){stop();for(const p of jobs.values()){clearTimeout(p.timer);p.reject(new Error('Account changed.'))}jobs.clear();inflight.clear();worker?.terminate();worker=null;audioCache.clear();cacheBytes=0;pendingText='';pendingOptions={};document.getElementById('enaDialog')?.close()}})}
  // Screens change often; prepare again shortly after each change instead of waiting for the tap.
  let prepareTimer=null;
  function schedulePrepare(delay=400){try{clearTimeout(prepareTimer);prepareTimer=setTimeout(()=>{prepareTimer=null;prepareVisible()},delay)}catch{}}
  function watchScreen(){if(typeof MutationObserver!=='function'||!document.body)return;try{new MutationObserver(()=>schedulePrepare()).observe(document.body,{childList:true,subtree:true})}catch{}}
  document.addEventListener('pointerdown',()=>schedulePrepare(0),{capture:true,passive:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{bindAuth();if(mode==='natural')warm();schedulePrepare(600);watchScreen()},{once:true});else{bindAuth();if(mode==='natural'){const start=()=>warm();if('requestIdleCallback'in window)requestIdleCallback(start,{timeout:2500});else setTimeout(start,1200)}schedulePrepare(600);watchScreen()}
  window.addEventListener('pagehide',()=>{stop();worker?.terminate()});
  window.SERAG_NATURAL_AUDIO={speak,stop,settings,chunks,prepare,prepareVisible,setMode(value){if(['natural','device'].includes(value)){mode=value;try{localStorage.setItem('seragVoiceMode',value)}catch{}}}};
  window.seragMicrosoftTTS={...legacy,speak,stop};
})();
