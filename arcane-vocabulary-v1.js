/* Public Arcane context for the existing English and EngoPlay learning engines. */
(()=>{
 'use strict';
 const entries=window.SERAG_ARCANE_DATA_V1||[];
 const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const norm=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[.,!?;:]/g,'').replace(/\s+/g,' ').trim();
 const key=value=>norm(value).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const known=new Set((window.SERAG_ENGLISH_V9?.vocabulary||[]).map(row=>norm(row[0])));
 const items=entries.map(entry=>({
  id:'arcane:'+key(entry.word),phrase:entry.word,meaning:entry.arabic_meaning,
  group:'Arcane',example:entry.quote,arcaneOnly:!known.has(norm(entry.word)),
  levelEstimate:entry.cefr_level_estimate,meaningEstimated:true,
  partOfSpeech:entry.part_of_speech,
  sourceContexts:[{quote:entry.quote,speaker:entry.speaker,episode:entry.episode,
   url:entry.source_url,type:entry.source_type,reviewStatus:entry.source_review_status||'',
   attributionNote:entry.attribution_note||'',grammarRuleId:entry.grammar_rule_id||''}]
 }));
 const questions=entries.map((entry,index)=>{
  const alternatives=entries.filter(row=>row.cefr_level_estimate===entry.cefr_level_estimate&&norm(row.word)!==norm(entry.word));
  const options=[entry.arabic_meaning];
  for(let offset=1;options.length<4&&offset<=alternatives.length;offset++){
   const meaning=alternatives[(index+offset-1)%alternatives.length].arabic_meaning;
   if(!options.some(option=>norm(option)===norm(meaning)))options.push(meaning);
  }
  return {id:'arcane:meaning:'+key(entry.word),topic:'natural-expressions',level:entry.cefr_level_estimate,
   prompt:`What is the estimated Arabic meaning of “${entry.word}”?`,options,
   answer:entry.arabic_meaning,explanation:'This Arabic meaning and practice level are estimates for the supplied Arcane context.',
   source:'arcane-vocabulary'};
 });
 function sourceHTML(entry){
  const note=entry.source_review_status?` · ${esc(entry.source_review_status)}`:'';
  return `<span class="arcane-attribution">Arcane · ${esc(entry.speaker)} · ${esc(entry.episode)}</span>${entry.attribution_note?`<small>${esc(entry.attribution_note)}</small>`:''}<a href="${esc(entry.source_url)}" target="_blank" rel="noopener noreferrer">Source · ${esc(entry.source_type)}${note}</a>${entry.grammar_rule_id?`<button type="button" class="arcane-rule" data-ea-lesson="${esc(entry.grammar_rule_id)}">Related grammar lesson</button>`:''}`;
 }
 function html(){return `<details class="arcane-bank"><summary>Arcane vocabulary · ${entries.length} expressions in context</summary><p>Arabic meanings and CEFR practice levels are estimates. Quotes are reproduced as supplied; linked sources are shown with each quote.</p>${['B1','B2','C1','C2'].map(level=>{
  const group=entries.filter(entry=>entry.cefr_level_estimate===level);
  return `<details class="arcane-level" ${level==='B1'?'open':''}><summary>Estimated ${level} · ${group.length} expressions</summary><div class="arcane-grid">${group.map(entry=>`<article class="arcane-card"><div class="arcane-card-head"><h4 lang="en" dir="ltr">${esc(entry.word)}</h4><small>${esc(entry.part_of_speech)} · estimated ${esc(level)}</small></div><p class="arcane-meaning" lang="ar" dir="rtl"><span>المعنى التقريبي: </span>${esc(entry.arabic_meaning)}</p><blockquote lang="en" dir="ltr">${esc(entry.quote)}</blockquote><div class="arcane-source">${sourceHTML(entry)}</div><button type="button" class="ea12-btn" data-wp-word="${esc(entry.word)}">Practise this word</button></article>`).join('')}</div></details>`;
 }).join('')}</details>`}
 window.SERAG_ARCANE_V1={entries,items,questions,html,norm};
})();
