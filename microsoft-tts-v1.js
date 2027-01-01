(()=>{
  const WORD_CACHE_LIMIT=80;
  const wordAudioCache=new Map();
  let azureAvailable=false;
  let currentAudio=null;
  let currentObjectUrl=null;
  let requestToken=0;

  function allVoices(){return window.speechSynthesis?.getVoices?.()||[]}
  function microsoftVoice(){
    const voices=allVoices().filter(v=>/^en(?:-|$)/i.test(v.lang||''));
    const score=v=>{
      const name=String(v.name||'').toLowerCase();
      if(/online.*natural|natural.*online|neural/.test(name))return 0;
      if(/google.*english|english.*google/.test(name))return 1;
      if(/aria|ava|jenny|emma|andrew/.test(name))return 2;
      if(/en-us|united states/.test(String(v.lang||'').toLowerCase()))return 3;
      if(/microsoft/.test(name))return 4;
      return 5;
    };
    return voices.sort((a,b)=>score(a)-score(b))[0]||null;
  }

  let chosenVoice=null,primed=false;
  function pickVoice(){if(chosenVoice&&allVoices().includes(chosenVoice))return chosenVoice;chosenVoice=microsoftVoice();return chosenVoice}
  // Keep the chosen voice ready and load the speech engine on the first touch, so the first tap is not the slow one.
  function warmVoices(){
    if(!('speechSynthesis' in window))return;
    pickVoice();
    try{window.speechSynthesis.addEventListener?.('voiceschanged',()=>{chosenVoice=null;pickVoice()})}catch{}
    const prime=()=>{if(primed)return;primed=true;try{const utter=new SpeechSynthesisUtterance(' ');utter.volume=0;utter.rate=1;window.speechSynthesis.speak(utter)}catch{}};
    document.addEventListener?.('pointerdown',prime,{once:true,capture:true});
  }

  function stopCurrent(){
    requestToken++;
    try{currentAudio?.pause()}catch{}
    if(currentAudio){try{currentAudio.currentTime=0}catch{}}
    currentAudio=null;
    if(currentObjectUrl){URL.revokeObjectURL(currentObjectUrl);currentObjectUrl=null}
    try{window.speechSynthesis?.cancel?.()}catch{}
  }

  function speakLocalMicrosoft(text,{word=false}={}){
    const value=String(text||'').trim();
    const voice=pickVoice()||allVoices().find(v=>/^en/i.test(v.lang||''))||null;
    if(!value||!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined')return false;
    stopCurrent();
    const utter=new SpeechSynthesisUtterance(value);
    utter.lang=voice?.lang||'en-US';
    if(voice)utter.voice=voice;
    utter.rate=word?.94:.98;
    utter.pitch=1.02;
    window.speechSynthesis.speak(utter);
    return true;
  }

  async function authHeaders(extra={}){
    try{
      if(typeof sb==='undefined')return extra;
      const {data}=await sb.auth.getSession();
      const token=data?.session?.access_token;
      return token?{...extra,Authorization:`Bearer ${token}`}:{...extra};
    }catch{return {...extra}}
  }

  async function detectAzure(){
    if(window.SERAG_ENGLISH_FREE_ONLY){azureAvailable=false;return false}
    try{
      const r=await fetch('/api/tts?mode=status',{cache:'no-store'});
      if(!r.ok)return false;
      const data=await r.json();
      azureAvailable=Boolean(data?.configured);
      return azureAvailable;
    }catch{return false}
  }

  async function fetchAzureAudio(text,{word=false}={}){
    if(window.SERAG_ENGLISH_FREE_ONLY)throw new Error('Paid English speech is disabled');
    const value=String(text||'').replace(/\s+/g,' ').trim();
    if(!value)throw new Error('Empty text');
    if(word){
      const key=value.toLowerCase();
      const cached=wordAudioCache.get(key);
      if(cached)return {url:cached,cached:true};
      const headers=await authHeaders({accept:'audio/mpeg'});
      const res=await fetch(`/api/tts?mode=word&text=${encodeURIComponent(value)}`,{headers});
      if(!res.ok)throw new Error(`TTS ${res.status}`);
      const blob=await res.blob();
      const url=URL.createObjectURL(blob);
      wordAudioCache.set(key,url);
      if(wordAudioCache.size>WORD_CACHE_LIMIT){
        const oldest=wordAudioCache.keys().next().value;
        const oldUrl=wordAudioCache.get(oldest);
        wordAudioCache.delete(oldest);
        if(oldUrl)URL.revokeObjectURL(oldUrl);
      }
      return {url,cached:true};
    }
    const headers=await authHeaders({'content-type':'application/json',accept:'audio/mpeg'});
    const res=await fetch('/api/tts',{
      method:'POST',
      headers,
      body:JSON.stringify({mode:'article',text:value})
    });
    if(!res.ok)throw new Error(`TTS ${res.status}`);
    const blob=await res.blob();
    return {url:URL.createObjectURL(blob),cached:false};
  }

  async function speakMicrosoft(text,{word=false,button=null}={}){
    if(window.SERAG_NATURAL_AUDIO&&!window.SERAG_NATURAL_AUDIO.deviceOnly)return window.SERAG_NATURAL_AUDIO.speak(text,{word,button});
    const value=String(text||'').trim();
    if(!value)return false;

    if(azureAvailable){
      stopCurrent();
      const token=requestToken;
      const oldText=button?.textContent;
      if(button){button.disabled=true;button.textContent='…'}
      try{
        const result=await fetchAzureAudio(value,{word});
        if(token!==requestToken){if(!result.cached)URL.revokeObjectURL(result.url);return true}
        const audio=new Audio(result.url);
        currentAudio=audio;
        if(!result.cached)currentObjectUrl=result.url;
        audio.addEventListener('ended',()=>{
          if(currentAudio===audio)currentAudio=null;
          if(!result.cached&&currentObjectUrl===result.url){URL.revokeObjectURL(result.url);currentObjectUrl=null}
        },{once:true});
        await audio.play();
        return true;
      }catch(error){
        console.warn('Azure TTS fallback',error);
        azureAvailable=false;
      }finally{
        if(button){button.disabled=false;button.textContent=oldText||'🔊'}
      }
    }

    return speakLocalMicrosoft(value,{word});
  }

  function wordFromButton(button){
    const card=button.closest('.english-word-card');
    const cardWord=card?.querySelector('.english-word-name')?.textContent?.trim();
    if(cardWord)return cardWord;
    const review=button.closest('#englishReviewBox');
    return review?.querySelector('.english-review-word')?.textContent?.trim()||'';
  }

  function providerReady(){return azureAvailable||('speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined')}

  function bindArticleButton(){
    const btn=document.getElementById('articleReadBtn');
    if(!btn||btn.dataset.microsoftTtsBound||!providerReady())return;
    btn.dataset.microsoftTtsBound='1';
    btn.textContent='🔊 Read aloud';
    btn.title=azureAvailable?'English neural voice':'English pronunciation';
    btn.onclick=()=>{
      const text=document.getElementById('articleViewPane')?.innerText?.trim();
      if(text)speakMicrosoft(text,{word:false,button:btn});
    };
  }

  document.addEventListener('click',e=>{
    const sentenceButton=e.target.closest?.('[data-speak-text]');
    if(sentenceButton){
      const page=document.getElementById('page-english');
      if(!page?.contains(sentenceButton))return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const text=sentenceButton.getAttribute('data-speak-text')||'';
      if(!text)return;
      if(!providerReady()){sentenceButton.title='ميزة الصوت غير مدعومة في هذا المتصفح';return}
      speakMicrosoft(text,{word:false,button:sentenceButton});
      return;
    }
    const button=e.target.closest?.('[data-word-sound]');
    if(!button)return;
    const page=document.getElementById('page-english');
    if(!page?.contains(button)||!providerReady())return;
    const word=wordFromButton(button);
    if(!word)return;
    e.preventDefault();
    e.stopImmediatePropagation();
    button.title=azureAvailable?'Microsoft Azure pronunciation':'Microsoft English pronunciation';
    button.setAttribute('aria-label','Microsoft English pronunciation');
    speakMicrosoft(word,{word:true,button});
  },true);

  async function refreshProviders(){
    await detectAzure();
    bindArticleButton();
  }

  const ready=()=>{
    try{window.speechSynthesis?.getVoices?.()}catch{}
    warmVoices();
    bindArticleButton();
    refreshProviders();
    window.speechSynthesis?.addEventListener?.('voiceschanged',bindArticleButton);
    const observer=new MutationObserver(bindArticleButton);
    observer.observe(document.body,{childList:true,subtree:true});
  };

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
  window.seragMicrosoftTTS={speak:speakMicrosoft,stop:stopCurrent,voice:microsoftVoice};
})();
