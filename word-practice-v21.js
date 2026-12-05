/* One vocabulary deck and sentence engine for Words and Engoplay. No paid generation. */
(()=>{
 'use strict';
 const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const uid=()=>typeof user!=='undefined'?user?.id:null;
 const norm=s=>String(s).normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[.,!?;:]/g,'').replace(/\s+/g,' ').trim();
 const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 let custom=[],owner=null,session=null,round=0,deckCache=null,deckInputs=[];
 function items(){
  const inputs=[window.SERAG_ENGLISH_V9?.vocabulary,window.SERAG_ENGLISH_V9?.vocabulary?.length,window.SERAG_PHRASES_V16?.items,window.SERAG_PHRASES_V16?.items?.length,window.SERAG_ARCANE_V1?.items,window.SERAG_ARCANE_V1?.items?.length,window.SERAG_GENZ_V1?.items,window.SERAG_GENZ_V1?.items?.length,window.SERAG_CREATIVE_TERMS_V1?.items,window.SERAG_CREATIVE_TERMS_V1?.items?.length,custom];
  if(deckCache&&inputs.every((x,i)=>x===deckInputs[i]))return deckCache;
  deckInputs=inputs;
  const rows=(window.SERAG_ENGLISH_V9?.vocabulary||[]).map(([phrase,meaning,group,example])=>({phrase,meaning,group,example}));
  rows.push(...(window.SERAG_PHRASES_V16?.items||[]),...custom.map(w=>({phrase:w.word,meaning:w.meaning,example:w.example,group:'My Words'})),...(window.SERAG_ARCANE_V1?.items||[]),...(window.SERAG_GENZ_V1?.items||[]),...(window.SERAG_CREATIVE_TERMS_V1?.items||[]));
  const map=new Map();
  for(const row of rows){const key=norm(row.phrase);if(!key)continue;const old=map.get(key);if(old){if(row.creativeContexts){old.creativeContexts=[...(old.creativeContexts||[]),...row.creativeContexts];continue}if(row.genzContexts){old.genzContexts=[...(old.genzContexts||[]),...row.genzContexts];old.topicIds=[...new Set([...(old.topicIds||[]),...(row.topicIds||[])])];continue}if(row.id&&!row.sourceContexts)old.id=row.id;if(row.note)old.note=row.note;old.examples=[...new Set([...(row.sourceContexts?[row.example]:[]),...old.examples,...(row.sourceContexts?[]:[row.example])].filter(Boolean))];if(row.sourceContexts){old.sourceContexts=[...(old.sourceContexts||[]),...row.sourceContexts];old.levelEstimate=row.levelEstimate;old.arcane=true}continue}map.set(key,{...row,id:row.id||'vocab:'+key,arcane:!!row.sourceContexts,examples:[row.example].filter(Boolean)})}
  return deckCache=[...map.values()];
 }
 function question(item,variant=0){
  const bookSurface=window.SERAG_ENGLISH_VOCAB_V25?.surfaceForms?.[item.phrase];
  if(bookSurface){const example=item.example||item.examples?.[0]||'',at=example.toLowerCase().indexOf(bookSurface.toLowerCase());if(at>=0)return {item,sentence:example,answer:example.slice(at,at+bookSurface.length),before:example.slice(0,at),after:example.slice(at+bookSurface.length),fallback:false,manualCloze:'book-pilot-surface-form'}}
  const genz=(item.genzOnly||item.genzContextSelected)?item.genzContexts?.[0]:null;
  const creative=(item.creativeOnly||item.creativeContextSelected)?item.creativeContexts?.[0]:null;
  const manualCreative={'deliverable':'deliverables','revision':'revisions','conversion':'conversions','OP (original poster)':'OP','OP (overpowered)':'OP'};
  if(creative&&manualCreative[item.phrase]){const answer=manualCreative[item.phrase],at=creative.example.indexOf(answer);if(at>=0)return {item,sentence:creative.example,answer,before:creative.example.slice(0,at),after:creative.example.slice(at+answer.length),fallback:false,manualCloze:'creative-surface-form',creativeContext:creative}}
  if(genz&&norm(item.phrase)==='pop off'&&genz.example==='You popped off in that interview!')return {item,sentence:genz.example,answer:'popped off',before:'You ',after:' in that interview!',fallback:false,manualCloze:'genz-inflection'};
  if(genz&&norm(item.phrase)==='thumbnail sketch'&&genz.example==='I drew five thumbnail sketches before choosing a layout.')return {item,sentence:genz.example,answer:'thumbnail sketches',before:'I drew five ',after:' before choosing a layout.',fallback:false,manualCloze:'genz-inflection'};
  const arcaneSource=item.sourceContexts?.find(row=>item.arcaneOnly||item.levelEstimate===practiceLevel());
  if(arcaneSource&&norm(item.phrase)==='figure out'&&arcaneSource.quote==="I'll figure it out.")return {item,sentence:arcaneSource.quote,answer:'figure',before:"I'll ",after:' it out.',fallback:false,manualCloze:'split-phrasal',sourceContext:arcaneSource};
  if(arcaneSource&&norm(item.phrase)==='diverge'&&arcaneSource.quote==='Our paths diverged long ago.')return {item,sentence:arcaneSource.quote,answer:'diverged',before:'Our paths ',after:' long ago.',fallback:false,manualCloze:'past-form',sourceContext:arcaneSource};
  const forms=[item.phrase];
  // Existing examples sometimes conjugate the first verb. Keep that natural surface answer.
  const irregular={run:['running','ran'],go:['went','going'],make:['made','making'],have:['had','having'],get:['got','getting'],take:['took','taking'],give:['gave','giving'],come:['came','coming'],keep:['kept','keeping'],put:['putting'],break:['broke','breaking'],bring:['brought','bringing'],feel:['felt','feeling'],set:['setting'],hold:['held','holding'],catch:['caught','catching'],think:['thought','thinking']};
  const [first,...rest]=item.phrase.split(' ');
  const verbs=irregular[first]||[first+'s',first+'ed',first.endsWith('e')?first.slice(0,-1)+'ing':first+'ing'];
  for(const v of verbs)forms.push([v,...rest].join(' '));
  const candidates=[];
  for(const example of item.examples||[item.example]){if(!example)continue;if(!item.arcaneOnly&&item.sourceContexts?.some(source=>source.quote===example)&&item.levelEstimate!==practiceLevel())continue;for(const form of forms){const re=new RegExp('(?<![A-Za-z])'+escape(form).replace(/ /g,'\\s+')+'(?![A-Za-z])','i'),match=example.match(re);if(match){candidates.push({sentence:example,answer:match[0],before:example.slice(0,match.index),after:example.slice(match.index+match[0].length),fallback:false,sourceContext:item.sourceContexts?.find(source=>source.quote===example),creativeContext:creative?.example===example?creative:null});break}}}
  if(!candidates.length){
   const fallback={'raise a point':'May I raise a point before we make the final decision?','hang out':'We usually hang out at the park after work.','you nailed it':'That presentation was excellent; you nailed it!','carry out':'We need to carry out a final check before publishing.','fall behind':'I might fall behind if I miss another lesson.','feedback round':'We agreed on one feedback round before final delivery.','agree to disagree':'We have different opinions, so let’s agree to disagree.','meet halfway':'We can meet halfway and choose a simpler design.','be hard on me':'Please do not be hard on me while I learn this skill.','stand my ground':'I will stand my ground when a decision affects safety.','persuade':'Can you persuade the team to test the new idea?','convince':'The evidence should convince them to reconsider.'}[norm(item.phrase)];
   if(fallback){const match=fallback.match(new RegExp(escape(item.phrase),'i'));return {item,sentence:fallback,answer:match[0],before:fallback.slice(0,match.index),after:fallback.slice(match.index+match[0].length),fallback:false}}
   const sentence=`In my vocabulary notebook, I wrote “${item.phrase}” and added an example.`;return {item,sentence,answer:item.phrase,before:'In my vocabulary notebook, I wrote “',after:'” and added an example.',fallback:true}
  }
  return {...candidates[variant%candidates.length],item};
 }
 function isWorkItem(item){const group=String(item?.group||'');const prompts=window.SERAG_ENGLISH_V9?.workPractice?.wordPrompts||{};return /work|creative|design|client|marketing|job|interview|professional|office|project|motion/i.test(group)||Object.prototype.hasOwnProperty.call(prompts,norm(item?.phrase))}
 function applicationQuestion(item,assisted=false){const plan=window.SERAG_ENGLISH_V9?.workPractice,custom=plan?.wordPrompts?.[norm(item.phrase)],work=isWorkItem(item),length=assisted?'one clear sentence':'2–3 sentences';let situation;if(custom?.prompt)situation=custom.prompt;else if(work&&/creative|design|motion/i.test(String(item.group||'')))situation='You are reviewing a design or video with your manager. Explain the situation clearly.';else if(work)situation='Think of a work or project situation where you need to give a concise, professional update about a work task.';else if(item.arcane||item.genzContexts)situation='Think of an everyday situation where this expression fits.';let prompt=situation+' Use “'+item.phrase+'” naturally in '+length+'.';if(custom?.starter)prompt+=' You can start with: '+custom.starter;const sentence=custom?.example||(item.examples||[item.example]).find(Boolean)||'';return {kind:'application',item,answer:item.phrase,prompt,assisted,sentence,sourceContext:item.sourceContexts?.find(source=>source.quote===sentence),workRelated:work,skill:custom?.skill||(work?'work-communication':'personal-application')}}
 function hint(answer,count){let letters=0;return [...answer].map(c=>/[\p{L}\p{N}]/u.test(c)?(++letters<=count?c:'_'):c).join('')}
 function check(q,value){if(q.kind==='grammar')return String(value)===String(q.answer);if(q.kind==='build'&&Array.isArray(q.acceptedAnswers)&&q.acceptedAnswers.length)return q.acceptedAnswers.some(answer=>norm(answer)===norm(value));const answer=norm(q.answer),given=norm(value);return q.kind==='application'?!!answer&&given.includes(answer):given===answer}
 function shuffle(rows){const list=[...rows];for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
 function buildRound(words,grammar=[],size=4,sentenceBuild=[],dailyMode=false){
  const selected=words.slice(0,dailyMode?4:Math.max(4,Math.min(6,size))),all=items().filter(item=>!item.genzOnly&&(!item.arcaneOnly||item.levelEstimate===practiceLevel()));
  const choices=selected.map(w=>{const q=question(w,round++),eligible=all.filter(x=>norm(x.phrase)!==norm(w.phrase)),related=shuffle(eligible.filter(x=>norm(x.group||'')===norm(w.group||''))).slice(0,3),needed=3-related.length;if(needed>0)related.push(...shuffle(eligible.filter(x=>norm(x.group||'')!==norm(w.group||'')&&!related.some(y=>norm(y.phrase)===norm(x.phrase)))).slice(0,needed));const others=related.map(x=>x.phrase);return {...q,kind:'recognition',options:shuffle([q.answer,...others])}});
  const activity=window.ENGOPLAY?.stats?.()||{},now=Date.now();
  const answeredToday=activity.answeredToday instanceof Set?activity.answeredToday:new Set(activity.answeredToday||[]);
  const lastAt=activity.lastAnsweredAt instanceof Map?activity.lastAnsweredAt:new Map(Object.entries(activity.lastAnsweredAt||{}).map(([k,v])=>[k,Number(v)||0]));
  const questionStats=activity.questionStats instanceof Map?activity.questionStats:new Map(Object.entries(activity.questionStats||{}));
  const freshGrammar=grammar.filter(q=>{
    if(answeredToday.has(q.id))return false;
    const last=Number(lastAt.get(q.id))||0,stats=questionStats.get(q.id);
    return !(last&&now-last<86400000&&Number(stats?.correct)>0);
  });
  const grammarLimit=dailyMode?2:3;
  const grammarPool=window.SERAG_ACADEMY_V12?.selectQuestions?window.SERAG_ACADEMY_V12.selectQuestions(freshGrammar,'daily',grammarLimit):freshGrammar.slice(0,grammarLimit);
  const fillers=grammarPool.map(q=>({kind:q.sourceQuestionType==='error_correction'?'correction':'grammar',grammar:q,incorrectSentence:q.incorrectSentence||null,answer:q.answer,options:q.options}));
  const correction=window.SERAG_ENGOPLAY_INTERACTIONS_V1?.correction?.(grammarPool[0]);
  if(correction)fillers.splice(0,1,correction);
  const shared=window.SERAG_PRACTICE_STATE;
  const buildPool=shared?shared.pool(sentenceBuild,{
   lastAt:q=>Math.max(Number(lastAt.get(q.id))||0,shared.last(q)),
   wasSeen:q=>activity.answeredKeys?.has?.(q.id)||answeredToday.has(q.id),
   available:q=>{const last=Number(lastAt.get(q.id))||0;return !last||now-last>=(Number(questionStats.get(q.id)?.correct)>0?3:1)*86400000}
  },now):sentenceBuild.filter(q=>!answeredToday.has(q.id)&&(!lastAt.get(q.id)||now-lastAt.get(q.id)>=(Number(questionStats.get(q.id)?.correct)>0?3:1)*86400000)).sort((a,b)=>(lastAt.get(a.id)||0)-(lastAt.get(b.id)||0));
  const builds=buildPool.slice(0,dailyMode?2:3).map(q=>({...q,kind:'build',words:shuffle([...q.tokens])}));
  const matching=window.SERAG_ENGOPLAY_INTERACTIONS_V1?.matching?.(selected);
  // Today's Practice is one short mixed session: one exposure per vocabulary item,
  // grammar in context, and sentence-building tasks from the existing grammar examples.
  if(dailyMode){
   const extras=shuffle([...fillers,...builds,...(matching?[matching]:[])]),mixed=[];
   for(let i=0;i<choices.length;i++){mixed.push(choices[i]);if(extras.length)mixed.push(extras.shift())}
   return mixed.concat(extras);
  }
  // Preserve the unseen-first order of vocabulary; place grammar/building between exposure and recall.
  const firstExposure=[...choices,...shuffle([...fillers,...builds,...(matching?[matching]:[])])];
  return [...firstExposure,...shuffle(choices.map(q=>({...q,kind:'recall',options:undefined,...(['split-phrasal','genz-inflection','creative-surface-form','book-pilot-surface-form'].includes(q.manualCloze)?{answer:q.item.phrase,recallWholeExpression:true}:{})})))];
 }
 function state(){try{return JSON.parse(localStorage.getItem('seragSentenceV21:'+uid())||'{}')}catch{return {}}}
 function saveAttempt(q,correct,assisted){const id=uid();if(!id)return;const s=state(),key=norm(q.item.phrase),old=s[key]||{attempts:0,independent:0};s[key]={attempts:old.attempts+1,independent:old.independent+(correct&&!assisted&&q.kind==='recall'?1:0),last_correct:correct,last_assisted:assisted,last_stage:q.kind,at:new Date().toISOString(),workRelated:isWorkItem(q.item),group:q.item.group||'My Words'};if(q.kind==='application'){s[key].application_attempts=(old.application_attempts||0)+1;s[key].application_correct=(old.application_correct||0)+(correct?1:0);s[key].last_application_correct=correct}try{localStorage.setItem('seragSentenceV21:'+id,JSON.stringify(s))}catch{}
  // Both entry points use Engoplay's existing owner-scoped, server-synced answer queue.
  if(q.kind==='recall'&&(!old.last_recall_day||old.last_recall_day!==new Date().toDateString())){s[key].last_recall_day=new Date().toDateString();try{localStorage.setItem('seragSentenceV21:'+id,JSON.stringify(s))}catch{}window.ENGOPLAY?.scheduleWord?.(q.item.id,correct&&!assisted)}
  const prefix=q.kind==='recognition'?'recognition:':q.kind==='match'?'match:':q.kind==='application'?'application:':'sentence:';if(!assisted)window.ENGOPLAY?.track({id:prefix+key,topic:q.kind==='recognition'?'vocabulary-recognition':q.kind==='match'?'vocabulary-matching':q.kind==='application'?(isWorkItem(q.item)?'work-application':'vocabulary-application'):'vocabulary-sentence',correct,answer:correct?(q.kind==='application'?(session?.input||''):q.answer):(session?.input||''),at:Date.now()});
 }
 function saveBuildAttempt(q,correct,assisted){if(assisted)return;if(q?.sourceBatch==='advanced01'||q?.sourceBatch==='advanced02'){window.ENGOPLAY?.track?.({id:q.id,topic:q.topic,correct,answer:session?.input||'',at:Date.now()});return}window.SERAG_ENGOPLAY_QUESTS_V1?.recordPracticeAttempt?.(q,session?.input||'',correct,session?.index||0);}
 // Normal practice exhausts unseen vocabulary before due reviews, then rotates oldest first.
 function orderPool(list,status=()=>null,seen={},now=Date.now(),allowRepeat=true){
  const shared=window.SERAG_PRACTICE_STATE,meta=new Map();
  for(const w of list){
   const prior=seen[norm(w.phrase)],r=status(w.id),due=Date.parse(r?.due_at||'');
   const at=Math.max(shared?.wordLast(w)||0,Date.parse(prior?.at||'')||0,Date.parse(prior?.last_presented_at||'')||0,Date.parse(r?.last_presented_at||r?.shown_at||'')||0,Date.parse(r?.updated_at||'')||0);
   meta.set(w,{at,seen:!!prior||Number.isFinite(due),available:!Number.isFinite(due)||due<=now});
  }
  const rows=shuffle(list);
  if(shared)return shared.pool(rows,{identify:w=>norm(w.phrase),lastAt:w=>meta.get(w).at,wasSeen:w=>meta.get(w).seen,available:w=>meta.get(w).available,allowRepeat},now);
  const fresh=rows.filter(w=>!meta.get(w).at&&!meta.get(w).seen);
  return fresh.length?fresh:!allowRepeat?[]:rows.filter(w=>(!meta.get(w).at||now-meta.get(w).at>=86400000)&&meta.get(w).available).sort((a,b)=>meta.get(a).at-meta.get(b).at);
 }
 function markPresented(list){const id=uid();if(!id)return;const s=state(),at=new Date().toISOString(),presented=[];for(const q of list||[]){if(q.kind==='grammar'||q.kind==='correction'){window.SERAG_PRACTICE_STATE?.remember(q.grammar);continue}if(q.kind==='build'){window.SERAG_PRACTICE_STATE?.remember(q);continue}if(q.kind!=='recognition'||!q.item?.phrase)continue;const key=norm(q.item.phrase);s[key]={...(s[key]||{}),last_presented_at:at};window.SERAG_PRACTICE_STATE?.rememberWord(q.item);if(q.item.id)presented.push(q.item.id)}try{localStorage.setItem('seragSentenceV21:'+id,JSON.stringify(s))}catch{}window.ENGOPLAY?.recordPresented?.(presented,at)}
 function start(word=null,grammarIds=null,title='My learning path',sentenceBuild=[],dailyMode=false,pack=''){
  if(window.SERAG_CONTENT_IMPORTER?.isReady===false){const id=uid();return window.SERAG_CONTENT_IMPORTER.ensureReady().then(ok=>{if(ok&&uid()===id)start(word,grammarIds,title,sentenceBuild,dailyMode,pack)})}
  if(window.ENGOPLAY?.isReady===false){const id=uid();return window.ENGOPLAY.ensureReady().then(()=>{if(uid()===id&&window.ENGOPLAY.isReady)start(word,grammarIds,title,sentenceBuild,dailyMode,pack)})}
  const list=items();if(list.length<4)return;
  const status=id=>{const review=window.ENGOPLAY?.reviewStatus?.(id),exposure=window.ENGOPLAY?.exposureStatus?.(id);return review||exposure?{...(review||{}),last_presented_at:exposure?.shown_at||exposure?.last_presented_at}:null};
  const prior=state(),eligible=list.filter(item=>!item.genzOnly&&(!item.arcaneOnly||item.levelEstimate===practiceLevel()));let pool=orderPool(eligible,status,prior);
  if(word){const target=list.find(w=>norm(w.phrase)===norm(word));if(target){const at=pool.indexOf(target);if(at>=0)pool.splice(at,1);const genz=pack==='genz'?target.genzContexts?.[0]:null,creative=pack==='creative'?target.creativeContexts?.[0]:null;pool.unshift(creative?{...target,examples:[creative.example],creativeContextSelected:true}:genz?{...target,examples:[genz.example],genzContextSelected:true}:target)}}
  let grammar=grammarIds?[...(window.SERAG_ACADEMY_V12?.questions()||[]),...(window.SERAG_ENGOPLAY_MEDIA_BANK_V1?.questions||[])].filter(q=>grammarIds.includes(q.id)) : [];
  let builders=sentenceBuild;
  const shared=window.SERAG_PRACTICE_STATE;
  if(!word&&shared){
   const activity=window.ENGOPLAY?.stats?.()||{},lastAt=activity.lastAnsweredAt;
   const unseenWords=orderPool(eligible,status,prior,Date.now(),false);
   const unseenGrammar=window.SERAG_ACADEMY_V12?.selectQuestions?.(grammar,'daily',grammar.length,false)||[];
   const unseenBuild=shared.pool(sentenceBuild,{allowRepeat:false,wasSeen:q=>activity.answeredKeys?.has?.(q.id),lastAt:q=>Math.max(shared.last(q),Number(lastAt?.get?.(q.id)??lastAt?.[q.id])||0)});
   // A small exercise family must not start repeating while another part of this
   // mixed session still has unused material. Shorter sessions are intentional.
   if(unseenWords.length||unseenGrammar.length||unseenBuild.length){pool=unseenWords;grammar=unseenGrammar;builders=unseenBuild}
   else{
    // After exhaustion compare ages across families too, so a tiny builder bank
    // cannot cycle repeatedly ahead of older words or grammar.
    const answered=q=>Number(lastAt?.get?.(q.id)??lastAt?.[q.id])||0;
    const localAttempts=new Map((window.SERAG_ACADEMY_V12?.homeState?.().attempts||[]).map(q=>[q.id,Number(q.at)||0]));
    const at=q=>Math.max(shared.last(q),answered(q),localAttempts.get(q.id)||0);
    grammar=window.SERAG_ACADEMY_V12?.selectQuestions?.(grammar,'daily',grammar.length)||[];
    builders=shared.pool(sentenceBuild,{lastAt:at,wasSeen:q=>activity.answeredKeys?.has?.(q.id),available:q=>!answered(q)||Date.now()-answered(q)>=(Number(activity.questionStats?.get?.(q.id)?.correct)>0?3:1)*86400000});
    const ranked=[...pool.map(q=>({kind:'word',q,at:Math.max(shared.wordLast(q),Date.parse(status(q.id)?.updated_at||'')||0)})),...grammar.map(q=>({kind:'grammar',q,at:at(q)})),...builders.map(q=>({kind:'build',q,at:at(q)}))].sort((a,b)=>a.at-b.at).slice(0,dailyMode?8:10);
    const allowed=kind=>new Set(ranked.filter(row=>row.kind===kind).map(row=>row.q));
    const words=allowed('word'),questions=allowed('grammar'),sentences=allowed('build');
    pool=pool.filter(q=>words.has(q));grammar=grammar.filter(q=>questions.has(q));builders=builders.filter(q=>sentences.has(q));
   }
  }
  session={owner:uid(),day:dayKey(),level:practiceLevel(),title,grammarIds,sentenceBuild,dailyMode,list:buildRound(pool,grammar,4,builders,dailyMode),index:0,hints:0,revealed:false,done:false,wrong:false,lastWrong:'',input:'',buildSelected:[],matchSelectedWord:-1,matchedPairs:[],matchWrong:false,matchMisses:0,matchError:null,correct:0,applicationAdded:[],results:[]};markPresented(session.list);paint()
 }
 function recordSkill(q,correct,assisted){
  const skill={recognition:'recognition',match:'recognition',recall:'recall',grammar:'grammar',correction:'grammar',build:'building',application:'expression'}[q?.kind];
  if(!skill)return;const grammar=q.grammar;window.SERAG_SKILL_EVIDENCE?.record({skill,key:grammar?grammar.prompt+'|'+grammar.answer:q.item?.phrase||q.answer,topic:grammar?.topic||'',correct,assisted});
 }
 function recordMatch(){const q=session?.list?.[session.index];if(!q||q.kind!=='match')return;for(const pair of q.pairs){recordSkill({kind:'match',item:pair.item},true,session.matchWrong);saveAttempt({kind:'match',item:pair.item,answer:pair.meaning},true,session.matchWrong)}}
 function chooseMatchWord(index){const q=session?.list?.[session.index];if(!q||q.kind!=='match'||session.done||!Number.isInteger(index)||!q.pairs[index]||session.matchedPairs.includes(index))return false;session.matchSelectedWord=index;paint();return true}
 function chooseMatchMeaning(index){
  const q=session?.list?.[session.index];
  const meaningOrder=q?.meaningOrder||q?.pairs?.map((_,i)=>i)||[];
  if(!q||q.kind!=='match'||session.done||!Number.isInteger(index)||index<0||index>=meaningOrder.length||session.matchSelectedWord<0)return false;
  const selected=session.matchSelectedWord,actualPair=meaningOrder[index];
  session.matchSelectedWord=-1;
  session.matchError=null;
  if(selected===actualPair){
   session.matchedPairs.push(actualPair);
   if(session.matchedPairs.length===q.pairs.length){
    session.done=true;
    if(!session.matchWrong)session.correct++;
    recordMatch();
   }
  }else{
   session.matchWrong=true;
   session.matchMisses=(session.matchMisses||0)+1;
   session.matchError=index;
  }
  paint();
  return selected===actualPair;
 }
 function respond(value){if(!session||session.done||session.owner!==uid()||!String(value).trim())return;session.input=value;const q=session.list[session.index],ok=check(q,value),assisted=!!(session.hints||session.wrong||q.assisted);recordSkill(q,ok,assisted);if(ok){session.done=true;if(!assisted)session.correct++;if(q.kind==='grammar'||q.kind==='correction'){window.SERAG_ACADEMY_V12?.homeAnswer(q.grammar.id,value,{skipSkill:true})}else if(q.kind==='build'){saveBuildAttempt(q,true,assisted)}else saveAttempt(q,true,assisted);if(q.kind==='recall'){const key=norm(q.item.phrase);if(!session.applicationAdded.includes(key)){session.applicationAdded.push(key);const followup=applicationQuestion(q.item,assisted),insertAt=Math.min(session.index+3,session.list.length);session.list.splice(insertAt,0,followup)}}}else{if(!session.wrong){if(q.kind==='grammar'||q.kind==='correction')window.SERAG_ACADEMY_V12?.homeAnswer(q.grammar.id,value,{skipSkill:true});else if(q.kind==='build')saveBuildAttempt(q,false,!!session.hints);else saveAttempt(q,false,!!session.hints)}session.wrong=true;session.lastWrong=value}paint();document.getElementById('wpAnswer')?.focus()}
 function showHint(){if(!session||session.done||session.owner!==uid())return false;const q=session.list[session.index];if(q.kind==='match')return false;session.hints=Math.min(session.hints+1,[...q.answer].filter(c=>/[\p{L}\p{N}]/u.test(c)).length);paint();document.getElementById('wpAnswer')?.focus();return true}
 function reveal(){if(!session||session.done||session.owner!==uid())return false;const q=session.list[session.index];if(q.kind==='match')return false;recordSkill(q,false,true);session.done=true;session.revealed=true;if(q.kind==='build')saveBuildAttempt(q,false,true);else if(q.kind!=='grammar'&&q.kind!=='correction')saveAttempt(q,false,true);paint();return true}
 function dayKey(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
 function practiceLevel(){return window.SERAG_ACADEMY_V12?.homeState?.().level||'B1'}
 function resultModel(s=session){
  if(!s||s.owner!==uid())return null;
  const results=s.results||[],review=results.filter(row=>row.status!=='independent');
  return {completed:results.length,total:s.list.length,independent:results.length-review.length,review,
   expressionChecks:results.filter(row=>row.kind==='application').length};
 }
 function recordResult(q){
  if(!q||!session?.done)return;
  const grammar=q.kind==='grammar'||q.kind==='correction';
  const topic=grammar?window.SERAG_ACADEMY_V12?.lessons?.().find(row=>row.id===q.grammar?.topic)?.title:null;
  const label=grammar?'Grammar · '+(topic||q.grammar?.prompt||'Question'):q.kind==='build'?'Sentence building · '+(q.prompt||q.answer):q.kind==='match'?'Meaning match · '+q.pairs.map(pair=>pair.phrase).join(', '):(q.kind==='recognition'?'Meaning · ':q.kind==='recall'?'Written recall · ':'Expression use · ')+(q.item?.phrase||'English expression');
  const reason=session.revealed?'Model viewed':session.matchWrong?'Matched after a retry':session.wrong?'Correct after a retry':session.hints?'Correct with a hint':q.assisted?'Supported response':'';
  session.results.push({kind:q.kind,label,reason,status:reason?'review':'independent'});
 }
 function resultHTML(){
  const report=resultModel(),hasQuestions=report.total>0,hasReview=report.review.length>0;
  return `<section class="wp-card wp-result-card" aria-labelledby="wpResultTitle"><small class="wp-result-eyebrow">PRACTICE SUMMARY</small><h3 id="wpResultTitle">${hasQuestions?'Session complete':'You’re up to date'}</h3>
   <p class="wp-result-lead">${hasQuestions?'Here is what you checked and what to revisit next.':'No new questions are available in this selection right now. Try another level or return when reviews are due.'}</p>
   ${hasQuestions?`<div class="wp-result-stats" role="list"><div role="listitem"><strong>${report.completed}<span> / ${report.total}</span></strong><span>Exercises completed</span></div><div role="listitem"><strong>${report.independent}</strong><span>Independent first tries</span></div><div role="listitem"><strong>${report.review.length}</strong><span>Items to revisit</span></div></div>
   <section class="wp-result-review" aria-labelledby="wpReviewTitle"><h4 id="wpReviewTitle">What needs review</h4>${hasReview?`<ul>${report.review.map(row=>`<li><b>${h(row.label)}</b><span>${h(row.reason)}</span></li>`).join('')}</ul>`:'<p>No items were flagged for correction in this session. Try recalling a word without choices next.</p>'}</section>
   <p class="wp-result-note">First-try checks describe this session, not mastery or a CEFR level.${report.expressionChecks?' Expression-use checks confirm the target phrase appears; they do not grade your writing.':''} Recognising a word does not prove you can recall it.</p>`:''}
   <div class="wp-result-actions">${hasReview?'<button type="button" class="wp-primary" data-ep-review>Review mistakes and due items</button>':'<button type="button" class="wp-primary" data-ese-recall>Try written recall</button>'}<button type="button" data-ea-tab="progress">View my skills</button><button type="button" data-wp-exit>${session.dailyMode?'Back to daily plan':'Back to learning path'}</button></div>
   <button type="button" class="wp-result-new" data-wp-start>New session</button></section>`;
 }
 function dailyStatus(){if(!uid()||!session?.dailyMode||session.owner!==uid()||session.day!==dayKey()||session.level!==practiceLevel())return null;return {completed:Math.min(session.index,session.list.length),total:session.list.length,independent:session.correct,complete:session.list.length>0&&session.index>=session.list.length,empty:!session.list.length}}
 function resumeDaily(){const status=dailyStatus();if(!status||window.ENGOPLAY?.isReady===false)return false;session.paused=false;if(typeof showPage==='function')showPage('engoplay');window.SERAG_ACADEMY_V12?.open('mixed');paint();return true}
 function pauseDaily(){if(!dailyStatus())return false;session.paused=true;window.SERAG_ACADEMY_V12?.open('overview');return true}
 function dailyGuide(q){if(!session?.dailyMode)return '';const text={recognition:['Understand the meaning','Choose the meaning, then read the full example.'],match:['Connect meaning and context','Match the expressions before recalling them later.'],grammar:['Use the grammar','Choose the form that fits this sentence.'],correction:['Notice the difference','Find and correct the grammar error.'],build:['Build a clear sentence','Put the words in order, then check your sentence.'],recall:['Recall without the answer','Retrieve the expression after other exercises.'],application:['Use it yourself','Write a sentence using the target expression.']}[q.kind]||['Practise in context','Read the prompt and try an answer.'];return `<div class="edp-session-guide"><b>${h(text[0])}</b><span>${h(text[1])}</span></div>`}
 function next(){if(!session||!session.done||session.owner!==uid())return false;recordResult(session.list[session.index]);session.index++;Object.assign(session,{hints:0,revealed:false,done:false,wrong:false,lastWrong:'',input:'',buildSelected:[],matchSelectedWord:-1,matchedPairs:[],matchWrong:false,matchMisses:0,matchError:null});paint();document.getElementById('wpAnswer')?.focus();return true}
 function sourceHTML(source){if(!source)return '';const url=String(source.url||'');if(!/^https:\/\//.test(url))return '';return `<div class="wp-arcane-source"><span>Arcane · ${h(source.speaker)} · ${h(source.episode)}</span>${source.attributionNote?`<small>${h(source.attributionNote)}</small>`:''}<a href="${h(url)}" target="_blank" rel="noopener noreferrer">Source · ${h(source.type)}${source.reviewStatus?' · '+h(source.reviewStatus):''}</a>${source.grammarRuleId?`<button type="button" data-ea-lesson="${h(source.grammarRuleId)}">Related grammar lesson</button>`:''}</div>`}
 function genzReferenceHTML(item){const row=item?.genzContexts?.[0];if(!row||item.creativeContextSelected||(!item.genzOnly&&!item.genzContextSelected))return '';return `<div class="wp-genz-reference"><span>Original example · level not set</span><span>Meaning references:</span>${row.sourceUrls.map((url,index)=>`<a href="${h(url)}" target="_blank" rel="noopener noreferrer">Reference ${index+1}</a>`).join('')}${row.reviewStatus?`<span>${h(row.reviewStatus)}</span>`:''}</div>`}
 function creativeReferenceHTML(item){const row=item?.creativeContexts?.[0];if(!row||(!item.creativeOnly&&!item.creativeContextSelected))return '';return `<div class="wp-creative-reference"><strong>Original example · estimated ${h(row.levelEstimate)}</strong><span> · ${item.creativeOnly?'Arabic meaning is an estimate.':'Supplied Arabic gloss is estimated; existing deck meaning is preserved.'}</span><p>${h(row.meaningEn)}</p><small>${h(row.meaningSourceNote)}</small><a href="${h(row.sourceUrl)}" target="_blank" rel="noopener noreferrer">Meaning source · article</a>${row.reviewStatus?`<small>${h(row.reviewStatus)}</small>`:''}</div>`}
 function html(){const list=items(),s=state(),count=Object.values(s).filter(x=>x.independent>0).length;
  if(!session||session.owner!==uid())return `<section class="wp-card wp-intro" aria-labelledby="wpIntroTitle"><small>VOCABULARY PRACTICE</small><h3 id="wpIntroTitle">Make words stick.</h3><p class="wp-intro-description">Choose the meaning. Understand it in context. Recall it later.</p><p class="wp-intro-count">${list.length} words and phrases available.</p><button type="button" class="wp-primary" data-wp-start>Start practice <span aria-hidden="true">→</span></button><div class="wp-word-picker"><label for="wpChoose">Or focus on a specific word</label><div class="wp-picker-controls"><input id="wpChoose" list="wpVocabulary" placeholder="Search for a word or phrase"><button type="button" data-wp-selected>Start with this word</button></div><datalist id="wpVocabulary">${list.map(w=>`<option value="${h(w.phrase)}"></option>`).join('')}</datalist></div></section>`;
  const q=session.list[session.index];if(!q)return resultHTML();
  const grammar=q.kind==='grammar'||q.kind==='correction',correction=q.kind==='correction',application=q.kind==='application',build=q.kind==='build',match=q.kind==='match',choice=q.kind==='recognition'||grammar,cue=correction?'One part of this sentence is wrong. Choose the correction.':grammar?'Choose the correct grammar option.':application?'Write in English about a real situation and use the target expression.':build?q.prompt:match?(q.matchMode==='context'?'Match each expression to the sentence where it fits.':'Match each expression to its best meaning.'):q.item.meaning||`The expression shown in this session: ${q.item.group}`,speechText=correction?q.incorrectSentence:grammar?q.grammar.prompt:application?q.prompt:build?q.answer:match?'Match the English words to their meanings.':q.kind==='recognition'||q.kind==='recall'?q.sentence:'',showSound=grammar||application||build||q.kind==='recognition'||session.done;
  const soundButton=`<button type="button" class="wp-sound-button${showSound?'':' is-placeholder'}" data-speak-text="${h(speechText)}" title="Listen to pronunciation" aria-label="Listen to English pronunciation" ${showSound?'':'disabled aria-hidden="true" tabindex="-1"'}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M11 5 6 9H3v6h3l5 4V5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>`;
  const micButton=(()=>{const ok=showSound&&!!window.SERAG_PRONUNCIATION?.supported?.();return `<button type="button" class="wp-sound-button wp-mic-button${ok?'':' is-placeholder'}" data-wp-speak="${h(speechText)}" title="Practise saying it out loud" aria-label="Practise saying this out loud" ${ok?'':'disabled aria-hidden="true" tabindex="-1"'}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3Z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>`})();
  const matchHTML=match?(()=>{
   const wordOrder=q.wordOrder||q.pairs.map((_,index)=>index);
   const meaningOrder=q.meaningOrder||q.pairs.map((_,index)=>index);
   const wordTile=pairIndex=>{
    const pair=q.pairs[pairIndex],matched=session.matchedPairs.includes(pairIndex);
    if(matched)return "<div class='wp-match-tile is-matched' lang='en' aria-label='"+h(pair.phrase)+" matched'>"+h(pair.phrase)+" <span aria-hidden='true'>✓</span></div>";
    return "<button type='button' lang='en' class='wp-match-tile"+(session.matchSelectedWord===pairIndex?" is-selected":"")+"' data-wp-match-word='"+pairIndex+"' aria-pressed='"+(session.matchSelectedWord===pairIndex?"true":"false")+"'>"+h(pair.phrase)+"</button>";
   };
   const meaningTile=(pairIndex,displayIndex)=>{
    const pair=q.pairs[pairIndex],matched=session.matchedPairs.includes(pairIndex);
    const clue=h(pair.clue||pair.meaning),lang=pair.clueLanguage||'ar';
    if(matched)return "<div class='wp-match-tile is-matched' lang='"+lang+"' dir='"+(lang==='ar'?'rtl':'ltr')+"' aria-label='Meaning matched'>"+clue+" <span aria-hidden='true'>✓</span></div>";
    return "<button type='button' lang='"+lang+"' dir='"+(lang==='ar'?'rtl':'ltr')+"' class='wp-match-tile"+(session.matchError===displayIndex?" is-wrong":"")+"' data-wp-match-meaning='"+displayIndex+"' "+(session.matchSelectedWord<0?"disabled":"")+">"+clue+"</button>";
   };
   return "<div class='wp-match-grid' role='group' aria-label='Matching exercise'><div class='wp-match-column' aria-label='English expressions'><span class='wp-match-heading'>Expressions</span>"+wordOrder.map(wordTile).join('')+"</div><div class='wp-match-column' aria-label='Meanings or usage contexts'><span class='wp-match-heading'>"+(q.matchMode==='context'?'Usage in context':'Meanings')+"</span>"+meaningOrder.map(meaningTile).join('')+"</div></div>";
  })():'';
  const sentenceHTML=match?matchHTML:build?`<div class="wp-sentence-row">${soundButton}${micButton}<div class="wp-build-panel" lang="en" dir="ltr"><div class="wp-build-answer" aria-label="Your sentence">${(session.buildSelected||[]).map((tileIndex,position)=>`<button type="button" class="wp-build-tile is-selected" data-wp-build-remove="${position}" ${session.done?'disabled':''}>${h(q.words[tileIndex])}</button>`).join('')||'<span class="wp-build-placeholder">Tap the words below to build your sentence</span>'}</div><div class="wp-build-words" aria-label="Available words">${q.words.map((word,index)=>(session.buildSelected||[]).includes(index)?'':`<button type="button" class="wp-build-tile" data-wp-build-word="${index}" ${session.done?'disabled':''}>${h(word)}</button>`).join('')}</div><div class="wp-build-controls">${!session.done?`<button type="button" data-wp-build-clear>Clear</button><button type="button" class="wp-primary" data-wp-build-check ${(session.buildSelected||[]).length!==q.words.length?'disabled':''}>Check</button>`:''}</div></div></div>`:grammar||application?`<div class="wp-sentence-row">${soundButton}${micButton}${grammar&&q.grammar.source?'<small class="wp-source-chip">Inspired by '+h(q.grammar.source.title||q.grammar.source.name||'media')+'</small>':''}<p class="wp-sentence" lang="en" dir="ltr">${h(correction?q.incorrectSentence:grammar?q.grammar.prompt:q.prompt)}</p></div>`:`<div class="wp-sentence-row">${soundButton}${micButton}${grammar&&q.grammar.source?'<small class="wp-source-chip">Inspired by '+h(q.grammar.source.title||q.grammar.source.name||'media')+'</small>':''}<p class="wp-sentence" lang="en" dir="ltr">${q.recallWholeExpression?(session.done?h(q.sentence):'Type the complete expression from memory.'):`${h(q.before)}<mark>${session.done?h(q.answer):'________'}</mark>${h(q.after)}`}</p></div>`;
  return `<section class="wp-card" aria-label="${h(session.title)}">${dailyGuide(q)}<header><small>${h(session.title)} · ${session.index+1}/${session.list.length}</small><button type="button" data-wp-exit >Exit</button></header><progress max="${session.list.length}" value="${session.index}" aria-label="Session progress"></progress><h3>${match?'Match the pairs':correction?'Fix the grammar mistake':grammar?'Grammar question':application?'Use the expression in context':build?'Build the sentence':choice?'Choose the word by meaning':'Recall the expression you just learned'}</h3><p class="wp-cue">${h(cue)}</p>${sentenceHTML}${!application&&!grammar&&!build&&!match?sourceHTML(q.sourceContext)+((!q.recallWholeExpression||session.done)?genzReferenceHTML(q.item)+creativeReferenceHTML(q.item):''):''}${choice?`<div class="wp-options" role="group" aria-label="Answer options">${q.options.map((value,i)=>`<button type="button" class="wp-option${session.lastWrong&&norm(value)===norm(session.lastWrong)?' is-wrong':''}${(session.wrong||session.done)&&!session.revealed&&norm(value)===norm(q.answer)?' is-correct':''}${session.input&&norm(value)===norm(session.input)?' is-selected':''}" data-wp-option="${h(value)}" aria-pressed="${session.input&&norm(value)===norm(session.input)?'true':'false'}" ${session.done?'disabled':''}><small>${i+1}</small> <span lang="en" dir="ltr">${h(value)}</span></button>`).join('')}</div>`:build||match?'':`<form data-wp-form><label for="wpAnswer">${application?'Write 2–3 sentences in English':'Word or expression matching the meaning above'}</label><input id="wpAnswer" name="answer" lang="en" dir="ltr" autocomplete="off" spellcheck="false" value="${h(session.input)}" ${session.done?'disabled':''}><div class="wp-actions"><button class="wp-primary" ${session.done?'disabled':''}>Check ↵</button><button type="button" data-wp-hint ${session.done||session.hints>=[...q.answer].filter(c=>/[\p{L}\p{N}]/u.test(c)).length?'disabled':''}>Hint · reveal a letter</button></div></form>`}${match?'':`<button type="button" data-wp-reveal ${session.done?'disabled':''}>Reveal answer</button>`}
<div class="wp-response-area">
  <p class="wp-speak-status" data-wp-speak-status role="status" aria-live="polite"></p>
  <p class="wp-hint" lang="en" dir="ltr">${session.hints?hint(q.answer,session.hints):''}</p>
  <p class="wp-feedback-status" role="status" aria-live="polite">${session.done?match?session.matchWrong?'All '+q.pairs.length+' pairs matched after '+session.matchMisses+' '+(session.matchMisses===1?'retry':'retries')+'. Review the meanings below.':q.pairs.length+'/'+q.pairs.length+' pairs matched on the first try ✓':session.revealed?'Review the expression and example. Revealing the answer does not count as an independent attempt.':application?(session.wrong||session.hints||q.assisted?'You used the expression after an attempt or hint.':'Good. You used the target expression in context.'):session.wrong||session.hints?'Correct after a hint or retry.':'Correct ✓':session.wrong?correction?'Not quite — choose the form that fixes the sentence.':grammar?'Not quite — the correct option is highlighted. Try again.':build?'The word order is not correct yet. Check the subject, verb and time expression.':application?'The target expression is missing from your answer. Try using it in a natural sentence.':'Not quite — the correct option is highlighted. Try again. Other expressions may also be valid in different contexts.':match?session.matchError!=null?'Not quite — that clue belongs to a different expression. Try again.':session.matchSelectedWord<0?'Choose an English expression first, then its meaning or context.':'Choose the matching clue.':''}</p>
  <div class="wp-result-slot">${session.done ? `<div class="wp-exposure"><b lang="en" dir="ltr">${h(match?'Pairs complete':q.answer)}</b>${match?'<div class="wp-match-review" role="list">'+q.pairs.map(pair=>'<div role="listitem"><b lang="en">'+h(pair.phrase)+'</b><span lang="ar" dir="rtl">'+h(pair.meaning)+'</span></div>').join('')+'</div>':'<p>'+h(grammar?q.grammar.explanation:build?q.explanation:q.item?.meaning||'')+'</p>'}${grammar?'':match?'':`<p lang="en" dir="ltr">${h(build?q.answer:q.sentence||'')}</p>${application?sourceHTML(q.sourceContext)+genzReferenceHTML(q.item)+creativeReferenceHTML(q.item):''}` }<p>${q.kind==='recognition'?(session.dailyMode?'Review the example. Use Vocabulary practice for delayed written recall.':'Review the sentence. You will recall the expression in writing after other questions.'):application?'This check confirms that you used the target expression. Review the other grammar points yourself.':''}</p></div>` : `<div class="wp-exposure wp-exposure-placeholder" aria-hidden="true"><p>The answer and meaning will appear here after you respond.</p></div>`}</div>
  <div class="wp-next-row">${session.done ? `<button type="button" data-wp-next aria-label="Continue to the next question"><span class="wp-next-label">Continue</span><span class="wp-next-arrow" aria-hidden="true">→</span></button>` : `<button type="button" class="wp-next-placeholder" disabled aria-hidden="true" tabindex="-1" >Continue →</button>`}</div>
</div></section>`;
 }
 function patchPracticeNode(current,next){
  if(!current||!next||current.nodeType!==next.nodeType||
     (current.nodeType===1&&current.tagName!==next.tagName)){
    return next.cloneNode(true);
  }
  if(current.nodeType===3||current.nodeType===8){
    if(current.nodeValue!==next.nodeValue)current.nodeValue=next.nodeValue;
    return current;
  }
  if(current.nodeType!==1)return current;
  const attrs=Array.from(next.attributes||[]);
  for(const attr of Array.from(current.attributes||[])){
    if(!next.hasAttribute(attr.name))current.removeAttribute(attr.name);
  }
  for(const attr of attrs){
    if(current.getAttribute(attr.name)!==attr.value)current.setAttribute(attr.name,attr.value);
  }
  const freshChildren=Array.from(next.childNodes||[]);
  for(let i=0;i<freshChildren.length;i++){
    const oldChild=current.childNodes[i],freshChild=freshChildren[i];
    if(!oldChild){current.appendChild(freshChild.cloneNode(true));continue}
    const patched=patchPracticeNode(oldChild,freshChild);
    if(patched!==oldChild)current.replaceChild(patched,oldChild);
  }
  while(current.childNodes.length>freshChildren.length)current.removeChild(current.lastChild);
  if(current.tagName==='INPUT'&&current.value!==next.value)current.value=next.value;
  if(current.tagName==='TEXTAREA'&&current.value!==next.value)current.value=next.value;
  if(current.tagName==='SELECT'&&current.value!==next.value)current.value=next.value;
  return current;
 }
 function patchPracticeDOM(host,markup){
  const template=document.createElement('template');
  template.innerHTML=markup;
  const fresh=template.content&&template.content.firstElementChild;
  const current=host.firstElementChild;
  if(!fresh){host.innerHTML=markup;return}
  if(!current){host.appendChild(fresh);return}
  const patched=patchPracticeNode(current,fresh);
  if(patched!==current)host.replaceChild(patched,current);
 }
 function paint(){
  const q=session?.list?.[session.index];if(q&&!session.done&&q.kind!=='recall')window.SERAG_NATURAL_AUDIO?.prepare?.(q.kind==='grammar'?q.grammar.prompt:q.kind==='correction'?q.incorrectSentence:q.sentence||q.answer||'');
  mount();
  document.querySelectorAll('[data-word-practice]').forEach(host=>patchPracticeDOM(host,html()));
 }
 function mount(){const center=document.getElementById('ea12Center');if(!center)return;const existing=center.querySelector('[data-word-practice]');if(existing&&!existing.firstElementChild)patchPracticeDOM(existing,html());const words=!!center.querySelector('[data-ea-tab="words"][aria-pressed="true"]'),path=center.querySelector('.ep-path');if(!words&&!path)return;center.classList.toggle('wp-journey-active',!!(path&&session&&session.owner===uid()&&!session.paused));if(session?.paused&&path)return;if(existing)return;const node=document.createElement('div');node.dataset.wordPractice='';(center.querySelector('#ea14Content')||path||center).prepend(node);node.innerHTML=html()}
 document.addEventListener('input',e=>{if(e.target.id==='wpAnswer'&&session)session.input=e.target.value});
 document.addEventListener('submit',e=>{if(!e.target.matches('[data-wp-form]'))return;e.preventDefault();respond(session?.input||'')});
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-wp-start'))start(null,session?.grammarIds||null,session?.title||'My learning path',session?.sentenceBuild||[],session?.dailyMode||false);if(b.dataset.wpOption)respond(b.dataset.wpOption);if(b.hasAttribute('data-wp-selected')){const word=document.getElementById('wpChoose')?.value;if(items().some(w=>norm(w.phrase)===norm(word)))start(word)}if(b.dataset.wpWord)start(b.dataset.wpWord);if(b.dataset.wpGenzWord)start(b.dataset.wpGenzWord,null,'Gen Z & creative vocabulary',[],false,'genz');if(b.dataset.wpCreativeWord)start(b.dataset.wpCreativeWord,null,'Creative-industry terms',[],false,'creative');if(!session||session.owner!==uid())return;const q=session.list[session.index];if(q?.kind==='match'&&!session.done&&b.hasAttribute('data-wp-match-word')){chooseMatchWord(Number(b.dataset.wpMatchWord));return}else if(q?.kind==='match'&&!session.done&&b.hasAttribute('data-wp-match-meaning')){chooseMatchMeaning(Number(b.dataset.wpMatchMeaning));return}else if(q?.kind==='build'&&!session.done&&b.hasAttribute('data-wp-build-word')){const index=Number(b.dataset.wpBuildWord);if(Number.isInteger(index)&&index>=0&&index<q.words.length&&!(session.buildSelected||[]).includes(index)){session.buildSelected.push(index);session.input=session.buildSelected.map(i=>q.words[i]).join(' ');paint()}return}else if(q?.kind==='build'&&!session.done&&b.hasAttribute('data-wp-build-remove')){const position=Number(b.dataset.wpBuildRemove);if(Number.isInteger(position)){session.buildSelected.splice(position,1);session.input=session.buildSelected.map(i=>q.words[i]).join(' ');paint()}return}else if(q?.kind==='build'&&!session.done&&b.hasAttribute('data-wp-build-clear')){session.buildSelected=[];session.input='';paint();return}else if(q?.kind==='build'&&!session.done&&b.hasAttribute('data-wp-build-check')){if(session.buildSelected.length===q.words.length)respond(session.buildSelected.map(i=>q.words[i]).join(' '));return}else if(b.hasAttribute('data-wp-exit')){if(!pauseDaily()){session=null;paint()}}else if(b.hasAttribute('data-wp-hint')&&!session.done){showHint()}else if(b.hasAttribute('data-wp-reveal')&&!session.done){reveal()}else if(b.hasAttribute('data-wp-next')&&session.done){next()}});
 async function load(force=false){const id=uid();if(owner===id&&!force)return;const changed=owner!==id;owner=id;if(changed){custom=[];session=null;paint();}if(!id||typeof sb==='undefined')return;try{let rows=[],offset=0;for(;;){const r=await sb.from('english_words').select('word,meaning,example').eq('user_id',id).range(offset,offset+499);if(owner!==id)return;if(r.error)break;rows.push(...r.data);if(r.data.length<500)break;offset+=500}if(owner===id){custom=rows;paint()}}catch{}}
 document.addEventListener('submit',e=>{if(e.target.id==='wordForm')setTimeout(()=>void load(true),1200)});
 document.addEventListener('keydown',e=>{if(!session||session.owner!==uid()||/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName))return;const host=document.querySelector('[data-word-practice]');if(!host||!host.getClientRects().length||e.target.closest?.('dialog'))return;const q=session.list[session.index];if(!q)return;if(!session.done&&q.kind!=='recall'&&/^[1-4]$/.test(e.key)&&q.options?.[Number(e.key)-1]){e.preventDefault();respond(q.options?.[Number(e.key)-1])}else if(session.done&&e.key==='Enter'){const next=document.querySelector('[data-wp-next]');if(next){e.preventDefault();next.click()}}});
 window.SERAG_WORD_PRACTICE={startCreative:word=>start(word,null,'Creative-industry terms',[],false,'creative'),startGenz:word=>start(word,null,'Gen Z & creative vocabulary',[],false,'genz'),dailyStatus,resumeDaily,pauseDaily,refresh:()=>load(true),items,question,applicationQuestion,isWorkItem,hint,check,norm,html,start,respond,chooseMatchWord,chooseMatchMeaning,showHint,reveal,next,resultModel,currentQuestion(){return session?.list?.[session.index]||null},orderPool,selectGrammarQuestions(grammar,size=3){return window.SERAG_ACADEMY_V12?.selectQuestions?window.SERAG_ACADEMY_V12.selectQuestions(grammar,'daily',size):grammar.slice(0,size)},buildRound,startJourney(ids,title,sentenceBuild=[],dailyMode=false){start(null,ids,title,sentenceBuild,dailyMode)},progress:state};
 const timer=setInterval(()=>{void load();mount()},500);window.addEventListener('pagehide',()=>clearInterval(timer));
})();
