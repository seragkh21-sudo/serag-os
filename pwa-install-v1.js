/* Install Serag OS to the home screen. Uses the browser's own install prompt; no library, no tracking. */
(()=>{
 'use strict';
 let promptEvent=null,button=null,note=null,timer=null;
 const standalone=()=>!!(window.matchMedia?.('(display-mode: standalone)')?.matches||window.navigator?.standalone===true);
 const isIos=()=>/iPad|iPhone|iPod/.test(window.navigator?.userAgent||'')||(window.navigator?.platform==='MacIntel'&&(window.navigator?.maxTouchPoints||0)>1);
 const available=()=>!!promptEvent||isIos();
 function host(){return document.querySelector('.so-head-actions')||document.querySelector('header')}
 function show(){
  if(standalone()||button||!available())return;
  const parent=host();
  if(!parent)return;
  button=document.createElement('button');
  button.type='button';
  button.className='so-icon so-install';
  button.setAttribute('data-pwa-install','');
  button.setAttribute('aria-label','ثبّت Serag OS على جهازك');
  button.title='ثبّت Serag OS على جهازك';
  button.textContent='⤓';
  parent.appendChild(button);
 }
 function hide(){button?.remove();button=null;note?.remove();note=null}
 function say(message){
  if(!button)return;
  note?.remove();
  note=document.createElement('p');
  note.className='so-install-note';
  note.setAttribute('role','status');
  note.textContent=message;
  button.insertAdjacentElement('afterend',note);
  window.setTimeout(()=>{note?.remove();note=null},9000);
 }
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  promptEvent=event;
  show();
 });
 window.addEventListener('appinstalled',()=>{promptEvent=null;hide()});
 document.addEventListener('click',event=>{
  const target=event.target.closest?.('[data-pwa-install]');
  if(!target)return;
  event.preventDefault();
  if(promptEvent){
   const pending=promptEvent;
   promptEvent=null;
   try{pending.prompt?.()}catch{}
   Promise.resolve(pending.userChoice).then(()=>hide()).catch(()=>{});
   return;
  }
  say(isIos()?'على iPhone: زر المشاركة ⤴ ثم «إضافة إلى الشاشة الرئيسية».':'من قائمة المتصفح اختار «تثبيت التطبيق».');
 },true);
 function start(){show();timer=window.setInterval(show,3000)}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
 window.addEventListener('pagehide',()=>{if(timer)window.clearInterval(timer)});
 window.SERAG_PWA={available,standalone,show,hide};
})();
