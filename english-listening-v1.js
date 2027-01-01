/* Listening practice built from the example sentences already in the deck.
   Audio uses the app's existing speaker path (SERAG_NATURAL_AUDIO), never a new one. */
(()=>{
 'use strict';
 if(window.SERAG_LISTENING_V1)return;
 const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const norm=v=>String(v??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
 const uid=()=>{try{return typeof user!=='undefined'&&user?.id?user.id:'guest'}catch{return 'guest'}};
 const storageKey=()=>'seragListeningV1:'+uid();
 const ROUND=8;

 function deck(){
  const rows=window.SERAG_ENGLISH_V9?.vocabulary||[];
  const items=[];
  for(const row of rows){
   if(!Array.isArray(row)||row.length<4)continue;
   const phrase=String(row[0]||'').trim(),meaning=String(row[1]||'').trim(),group=String(row[2]||'').trim(),example=String(row[3]||'').trim();
   if(!phrase||!example)continue;
   const at=example.toLowerCase().indexOf(phrase.toLowerCase());
   if(at<0)continue;
   items.push({key:norm(phrase),phrase,meaning,group,sentence:example,target:example.slice(at,at+phrase.length)});
  }
  return items;
 }

 function state(){try{return JSON.parse(localStorage.getItem(storageKey())||'{}')}catch{return {}}}
 function save(next){try{localStorage.setItem(storageKey(),JSON.stringify(next))}catch{}}

 function distractors(item,pool){
  const same=pool.filter(x=>x.key!==item.key&&norm(x.group)===norm(item.group));
  const others=pool.filter(x=>x.key!==item.key&&norm(x.group)!==norm(item.group));
  const pick=[...shuffle(same),...shuffle(others)].slice(0,3).map(x=>x.target);
  return [...new Set(pick)].filter(x=>norm(x)!==norm(item.target)).slice(0,3);
 }
 function shuffle(list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

 let session=null,panel=null;

 function start(){
  const pool=deck();
  if(pool.length<8){toast('Not enough example sentences to start listening practice.');return}
  const seen=state().seen||[];
  const fresh=pool.filter(x=>!seen.includes(x.key));
  const chosen=shuffle(fresh.length>=ROUND?fresh:pool).slice(0,ROUND);
  session={index:0,list:chosen.map(item=>({item,options:shuffle([item.target,...distractors(item,pool)])})),correct:0,answered:false};
  open();
 }

 function open(){
  if(!panel){
   panel=document.createElement('section');
   panel.id='slvPanel';
   panel.setAttribute('role','dialog');
   panel.setAttribute('aria-label','Listening practice');
   panel.setAttribute('dir','ltr');
   panel.style.cssText='position:fixed;inset:0;z-index:9999;background:#0d1117;color:#e8edf3;display:flex;flex-direction:column;padding:18px;gap:14px;overflow:auto;text-align:left;font:15px/1.5 system-ui,sans-serif';
   document.body.appendChild(panel);
   panel.addEventListener('click',onClick);
  }
  panel.hidden=false;
  paint();
 }

 function close(){if(panel)panel.hidden=true;window.SERAG_NATURAL_AUDIO?.stop?.()}

 function current(){return session?.list[session.index]||null}

 function speakCurrent(){
  const q=current();
  if(!q)return;
  const audio=window.SERAG_NATURAL_AUDIO;
  if(audio?.speak){audio.speak(q.item.sentence,{word:false});return}
  try{const u=new SpeechSynthesisUtterance(q.item.sentence);u.lang='en-US';speechSynthesis.cancel();speechSynthesis.speak(u)}catch{}
 }

 function paint(){
  const q=current();
  if(!q){panel.innerHTML='';return}
  const done=session.index>=session.list.length;
  if(done){
   const score=Math.round(100*session.correct/session.list.length);
   panel.innerHTML='<div style="margin:auto;text-align:center;max-width:420px"><h2 style="margin:0 0 8px">Listening round finished</h2><p style="opacity:.8">'+session.correct+' of '+session.list.length+' correct · '+score+'%</p><div style="display:flex;gap:10px;justify-content:center;margin-top:16px"><button data-slv="again" style="padding:10px 16px;border-radius:10px;border:1px solid #2b3a4a;background:#16202b;color:#e8edf3">Another round</button><button data-slv="close" style="padding:10px 16px;border-radius:10px;border:1px solid #2b3a4a;background:#0d1117;color:#e8edf3">Close</button></div></div>';
   return;
  }
  const answered=session.answered;
  const options=q.options.map(option=>{
   let border='#2b3a4a',background='#16202b';
   if(answered&&norm(option)===norm(q.item.target)){border='#2e9e5b';background='#12301f'}
   else if(answered){border='#3a2b2b';background='#1b1414';}
   return '<button data-slv-option="'+h(option)+'" '+(answered?'disabled':'')+' style="text-align:left;padding:14px;border-radius:12px;border:1px solid '+border+';background:'+background+';color:#e8edf3;font-size:16px">'+h(option)+'</button>';
  }).join('');
  panel.innerHTML='<header style="display:flex;justify-content:space-between;align-items:center;gap:12px"><div><small style="opacity:.7;letter-spacing:.08em">LISTENING · '+(session.index+1)+' / '+session.list.length+'</small><h2 style="margin:4px 0 0;font-size:20px">Which word did you hear?</h2></div><button data-slv="close" aria-label="Close" style="border:1px solid #2b3a4a;background:#16202b;color:#e8edf3;border-radius:10px;padding:8px 12px">Close</button></header>'+
   '<p style="opacity:.75;margin:0">Tap play, listen to the whole sentence, then pick the word you heard. You can play it as many times as you need.</p>'+
   '<button data-slv="play" style="align-self:flex-start;display:flex;align-items:center;gap:10px;padding:14px 20px;border-radius:14px;border:1px solid #2b3a4a;background:#16202b;color:#e8edf3;font-size:17px">🔊 Play the sentence</button>'+
   '<div style="display:grid;gap:10px;max-width:520px">'+options+'</div>'+
   (answered?'<div style="max-width:520px;border:1px solid #2b3a4a;border-radius:12px;padding:14px;background:#101822"><p style="margin:0 0 6px"><b>'+h(q.item.sentence)+'</b></p><p style="margin:0;opacity:.85">'+h(q.item.phrase)+' — '+h(q.item.meaning)+'</p></div><button data-slv="next" style="align-self:flex-start;padding:12px 18px;border-radius:12px;border:1px solid #2b3a4a;background:#1d4ed8;color:#fff;font-size:16px">Next</button>':'');
 }

 function onClick(event){
  const button=event.target.closest('button');
  if(!button)return;
  const action=button.dataset.slv;
  if(action==='close'){close();return}
  if(action==='play'){speakCurrent();return}
  if(action==='again'){start();return}
  if(action==='next'){session.index++;session.answered=false;paint();return}
  if(button.dataset.slvOption!==undefined&&!session.answered)answer(button.dataset.slvOption);
 }

 function answer(choice){
  const q=current();
  if(!q||session.answered)return;
  const correct=norm(choice)===norm(q.item.target);
  session.answered=true;
  if(correct)session.correct++;
  const next=state();
  next.seen=[...new Set([...(next.seen||[]),q.item.key])].slice(-400);
  next.correct=(next.correct||0)+(correct?1:0);
  next.total=(next.total||0)+1;
  next.lastAt=Date.now();
  save(next);
  try{window.SERAG_SKILL_EVIDENCE?.record?.({skill:'listening',key:'listen:'+q.item.key,topic:'listening',correct})}catch{}
  try{window.ENGOPLAY?.track?.({id:'listen:'+q.item.key,topic:'listening',correct,answer:choice,at:Date.now()})}catch{}
  paint();
 }

 function toast(message){
  const note=document.createElement('div');
  note.textContent=message;
  note.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#16202b;color:#e8edf3;padding:10px 14px;border-radius:10px;border:1px solid #2b3a4a;z-index:10000;font:14px system-ui';
  document.body.appendChild(note);
  setTimeout(()=>note.remove(),2600);
 }

 function mountEntry(){
  const toolbox=document.querySelector('.ep-toolbox');
  if(!toolbox||toolbox.querySelector('[data-slv-entry]'))return;
  const trigger=document.createElement('button');
  trigger.type='button';
  trigger.setAttribute('data-slv-entry','1');
  trigger.textContent='Listen and choose · new';
  trigger.addEventListener('click',start);
  toolbox.appendChild(trigger);
 }

 function stats(){const s=state();return {total:s.total||0,correct:s.correct||0,seen:(s.seen||[]).length,words:deck().length}}

 window.SERAG_LISTENING_V1={start,stats,deck:()=>deck().length,mountEntry};
 const boot=()=>{mountEntry();try{new MutationObserver(mountEntry).observe(document.body,{childList:true,subtree:true})}catch{}};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
