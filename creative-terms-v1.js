/* Original creative-industry examples in the existing vocabulary and Academy engines. */
(()=>{
 'use strict';
 const data=window.SERAG_CREATIVE_TERMS_DATA_V1||{entries:[],questions:[],phrases:[]};
 const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const norm=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[.,!?;:]/g,'').replace(/\s+/g,' ').trim();
 const known=new Map((window.SERAG_ENGLISH_V9?.vocabulary||[]).map(([word])=>[norm(word),'vocab:'+norm(word)]));
 for(const row of window.SERAG_PHRASES_V16?.items||[])if(!known.has(norm(row.phrase)))known.set(norm(row.phrase),row.id);
 for(const row of window.SERAG_ARCANE_V1?.items||[])if(!known.has(norm(row.phrase)))known.set(norm(row.phrase),row.id);
 for(const row of window.SERAG_GENZ_V1?.items||[])if(!known.has(norm(row.phrase)))known.set(norm(row.phrase),row.id);
 const items=data.entries.map((entry,index)=>({
  ...data.phrases[index],id:known.get(norm(entry.word))||data.phrases[index].id,
  creativeOnly:!known.has(norm(entry.word)),levelEstimate:entry.cefr_level_estimate,
  creativeContexts:[{example:entry.quote,exampleIsOriginal:true,meaningEn:entry.meaning_en,
   meaningSourceNote:entry.meaning_source_note,meaningArEstimate:true,sourceUrl:entry.source_url,
   sourceType:entry.source_type,levelEstimate:entry.cefr_level_estimate,group:entry.episode,
   reviewStatus:entry.source_url.includes('usatoday.com')?'Source page unavailable in this review':''}]
 }));
 const questions=data.questions.map((row,index)=>({...row,id:'creativepack:'+row.id,
  source:'creative-terms',word:data.entries[index].word,wordId:items[index].id,
  topic:'creative-terms:'+data.entries[index].episode,levelEstimated:true,
  reference:data.entries[index].source_url,
  sourceReviewStatus:data.entries[index].source_url.includes('usatoday.com')?'Source page unavailable in this review':''}));
 const groups=[...new Set(data.entries.map(row=>row.episode))];
 function card(entry){return `<article class="creative-term-card"><div class="creative-term-head"><h4 lang="en" dir="ltr">${esc(entry.word)}</h4><small>${esc(entry.part_of_speech)} · estimated ${esc(entry.cefr_level_estimate)}</small></div><p class="creative-term-ar" lang="ar" dir="rtl">المعنى العربي التقريبي: ${esc(entry.arabic_meaning)}</p><p>${esc(entry.meaning_en)}</p><p class="creative-term-note">${esc(entry.meaning_source_note)}</p><p class="creative-term-example" lang="en" dir="ltr"><strong>Original example</strong><br>${esc(entry.quote)}</p><a href="${esc(entry.source_url)}" target="_blank" rel="noopener noreferrer">Meaning source · ${esc(new URL(entry.source_url).hostname)}</a>${entry.source_url.includes('usatoday.com')?'<small>Source page unavailable in this review</small>':''}<button type="button" class="ea12-btn" data-wp-creative-word="${esc(entry.word)}">Practise this term</button></article>`}
 function html(){return `<details class="creative-terms-bank"><summary>Creative-industry terms · ${data.entries.length} terms</summary><p>English definitions follow the supplied source paraphrases. Arabic meanings and CEFR levels are estimates. The sentences are original examples, not quotations from the linked articles.</p>${groups.map(group=>`<details class="creative-terms-group"><summary>${esc(group)} · ${data.entries.filter(row=>row.episode===group).length} terms</summary><button type="button" class="ea12-btn" data-ea-creative-group="${esc(group)}">Practise this group</button><div class="creative-terms-grid">${data.entries.filter(row=>row.episode===group).map(card).join('')}</div></details>`).join('')}</details>`}
 window.SERAG_CREATIVE_TERMS_V1={data,items,questions,html,norm};
})();
