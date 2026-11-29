/* Supplied Gen Z and creative vocabulary, adapted to the shared learning engines. */
(()=>{
 'use strict';
 const data=window.SERAG_GENZ_DATA_V1||{words:[],quiz_questions:[],grammar_examples:[],topics:[]};
 const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const norm=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[.,!?;:]/g,'').replace(/\s+/g,' ').trim();
 const existing=new Map((window.SERAG_ENGLISH_V9?.vocabulary||[]).map(([term])=>[norm(term),'vocab:'+norm(term)]));
 for(const row of window.SERAG_PHRASES_V16?.items||[])if(!existing.has(norm(row.phrase)))existing.set(norm(row.phrase),row.id);
 for(const row of window.SERAG_ARCANE_V1?.items||[])if(!existing.has(norm(row.phrase)))existing.set(norm(row.phrase),row.id);
 const memberships=new Map();
 for(const topic of data.topics)for(const term of topic.words){const key=norm(term);memberships.set(key,[...(memberships.get(key)||[]),topic.id])}
 const byId=new Map(data.words.map(row=>[row.id,row]));
 const context=row=>({example:row.example_en,exampleIsOriginal:row.example_is_original,
  meaningEn:row.meaning_en,meaningAr:row.meaning_ar,typeLabel:row.type,
  sourceUrls:[...row.sources],reviewStatus:row.source_review_status||'',sourceId:row.id});
 const items=data.words.map(row=>({id:existing.get(norm(row.term))||'genz:'+row.id,
  phrase:row.term,meaning:row.meaning_ar,group:row.category==='gen_z_slang'?'Gen Z slang':'Creative industry',
  example:row.example_en,genzOnly:!existing.has(norm(row.term)),genzContexts:[context(row)],
  topicIds:memberships.get(norm(row.term))||[],levelNotSet:true}));
 const questions=data.quiz_questions.map(row=>{
  const word=byId.get(row.word_id),ids=memberships.get(norm(word.term))||[];
  return {id:'genz:'+row.id,sourceId:row.id,source:'genz-pack',sourceQuestionType:row.type,
   topic:'genz:'+(ids[0]||word.category),topicIds:ids,levelNotSet:true,
   wordId:existing.get(norm(word.term))||'genz:'+word.id,word:word.term,
   prompt:row.question,options:[...row.options],answer:row.answer,
   explanation:word.meaning_en,arabic_explanation:row.explanation_ar};
 });
 const grammarLinks={'g-01':'present-simple','g-02':'past-simple','g-03':'past-simple','g-04':'adjective-adverb','g-07':'present-continuous','g-09':'countable','g-10':'comparatives','g-11':'imperatives'};
 function wordHTML(row){
  const status=row.source_review_status?`<span class="genz-review-status">${esc(row.source_review_status)}</span>`:'';
  return `<article class="genz-card"><div class="genz-card-head"><h4 lang="en" dir="ltr">${esc(row.term)}</h4><small>${esc(row.type)} · level not set</small></div><p lang="ar" dir="rtl" class="genz-meaning">${esc(row.meaning_ar)}</p><p>${esc(row.meaning_en)}</p><p lang="en" dir="ltr" class="genz-example"><span>Original example</span><br>${esc(row.example_en)}</p><div class="genz-sources"><span>Meaning references</span>${row.sources.map((url,index)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Reference ${index+1}: ${esc(new URL(url).hostname)}</a>`).join('')}${status}</div><button type="button" class="ea12-btn" data-wp-genz-word="${esc(row.term)}">Practise this word</button></article>`;
 }
 function grammarHTML(){return `<details class="genz-grammar"><summary>Grammar in context · ${data.grammar_examples.length} original examples</summary><p>These supplied notes are examples, not new rules in the grammar curriculum.</p><div class="genz-grid">${data.grammar_examples.map(row=>`<article class="genz-card"><h4>${esc(row.topic)}</h4><p lang="en" dir="ltr" class="genz-example">${esc(row.example_en)}</p><p>${esc(row.rule_en)}</p><p lang="ar" dir="rtl">${esc(row.note_ar)}</p><small>Original example</small>${grammarLinks[row.id]?`<button type="button" class="ea12-btn" data-ea-lesson="${esc(grammarLinks[row.id])}">Related existing lesson</button>`:''}</article>`).join('')}</div></details>`}
 function html(){
  const assigned=new Set([...memberships.keys()]);
  const extra=data.words.filter(row=>!assigned.has(norm(row.term)));
  return `<details class="genz-bank"><summary>Gen Z & creative vocabulary · ${data.words.length} terms</summary><p>Level not set. Meanings and examples are supplied with the dataset; examples are original. Source links are references for meanings, not attribution for the examples.</p><button type="button" class="ea12-btn" data-ea-genz-topic="all">Practise this pack · ${questions.length} questions</button>${data.topics.map(topic=>`<details class="genz-topic"><summary>${esc(topic.title)} · ${topic.words.length} terms</summary><button type="button" class="ea12-btn" data-ea-genz-topic="${esc(topic.id)}">Practise this topic</button><div class="genz-grid">${topic.words.map(term=>wordHTML(data.words.find(row=>norm(row.term)===norm(term)))).join('')}</div></details>`).join('')}${['gen_z_slang','creative_industry'].map(category=>{const rows=extra.filter(row=>row.category===category);return `<details class="genz-topic"><summary>${category==='gen_z_slang'?'Other Gen Z slang':'Other creative-industry terms'} · ${rows.length} terms</summary><div class="genz-grid">${rows.map(wordHTML).join('')}</div></details>`}).join('')}${grammarHTML()}</details>`;
 }
 window.SERAG_GENZ_V1={data,items,questions,html,norm,grammarLinks};
})();
