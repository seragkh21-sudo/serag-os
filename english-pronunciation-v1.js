/* Browser speech feedback for Listen & Speak. Checks what the browser heard; it is not a pronunciation score. */
(()=>{
 'use strict';
 const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ').trim();
 function distance(a,b){
  if(a===b)return 0;
  const m=a.length,n=b.length;
  if(!m)return n;if(!n)return m;
  let prev=Array.from({length:n+1},(_,i)=>i),cur=new Array(n+1);
  for(let i=1;i<=m;i++){
   cur[0]=i;
   for(let j=1;j<=n;j++){
    const cost=a[i-1]===b[j-1]?0:1;
    cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+cost);
   }
   [prev,cur]=[cur,prev];
  }
  return prev[n];
 }
 function closeEnough(said,word){
  if(said===word)return true;
  if(word.length>=8&&distance(said,word)<=2)return true;
  if(word.length>=5&&distance(said,word)<=1)return true;
  return false;
 }
 function compare(target,alternatives){
  const words=norm(target).split(' ').filter(Boolean);
  if(!words.length)return {heard:'',score:0,percent:0,missing:[],extra:[],message:'There is nothing to check here yet.'};
  const list=(alternatives||[]).map(norm).filter(Boolean);
  let best={score:-1,heard:'',missing:[],extra:[]};
  for(const alt of (list.length?list:[''])){
   const said=alt.split(' ').filter(Boolean),used=new Set(),missing=[];
   for(const word of words){
    let hit=-1;
    for(let i=0;i<said.length;i++){
     if(used.has(i))continue;
     if(closeEnough(said[i],word)){hit=i;break}
    }
    if(hit>=0)used.add(hit);else missing.push(word);
   }
   const extra=said.filter((_,i)=>!used.has(i));
   const score=(words.length-missing.length)/words.length;
   if(score>best.score)best={score,heard:alt,missing,extra};
  }
  const percent=Math.round(best.score*100);
  let message;
  if(best.score>=1)message='Clear - every word was heard.';
  else if(!best.heard)message='I did not catch that. Try again, a little louder.';
  else if(best.score>=.6)message='Close. The browser heard "'+best.heard+'". Check: '+best.missing.join(', ')+'.';
  else message='Try again a little slower. The browser heard "'+best.heard+'".';
  return {heard:best.heard,score:best.score,percent,missing:best.missing,extra:best.extra,message};
 }
 const ctor=()=>window.SpeechRecognition||window.webkitSpeechRecognition||null;
 const supported=()=>!!ctor();
 let active=null;
 function stop(){if(active){try{active.abort()}catch{}active=null}}
 function listen(text,onDone){
  const C=ctor();
  if(!C||!String(text||'').trim())return false;
  stop();
  const rec=new C();
  rec.lang='en-US';rec.interimResults=false;rec.continuous=false;rec.maxAlternatives=3;
  active=rec;
  rec.onresult=event=>{
   const row=event.results?.[0];
   const alts=row?[...row].map(r=>r.transcript):[];
   onDone(compare(text,alts));
  };
  rec.onerror=event=>{
   const code=event?.error||'';
   const message=code==='not-allowed'||code==='service-not-allowed'?'The microphone is blocked for this site. Allow it in the browser, then try again.'
    :code==='no-speech'?'I did not hear anything. Try again.'
    :code==='audio-capture'?'No microphone was found on this device.'
    :'Could not listen just now. Try again.';
   onDone({heard:'',score:0,percent:0,missing:[],extra:[],message,error:code});
  };
  rec.onend=()=>{if(active===rec)active=null};
  try{rec.start()}catch{active=null;return false}
  return true;
 }
 function statusNode(){return document.querySelector('[data-wp-speak-status]')}
 function write(message,state){
  const node=statusNode();
  if(!node)return;
  node.textContent=message;
  node.dataset.state=state||'';
 }
 document.addEventListener('click',event=>{
  const button=event.target.closest?.('[data-wp-speak]');
  if(!button||button.disabled)return;
  event.preventDefault();
  event.stopPropagation();
  const text=button.getAttribute('data-wp-speak')||'';
  button.classList.add('is-listening');
  write('Listening... say it now.','listening');
  const started=listen(text,result=>{
   button.classList.remove('is-listening');
   write(result.message,result.error?'error':result.score>=1?'clear':result.score>=.6?'close':'retry');
  });
  if(!started){
   button.classList.remove('is-listening');
   write('This browser cannot listen. Chrome or Edge on desktop or Android works best.','unsupported');
  }
 },true);
 window.SERAG_PRONUNCIATION={supported,compare,listen,stop};
})();
