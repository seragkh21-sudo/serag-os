/* Book batches 01-11: 1,100 authored rows added on top of the pilot's 200. */
(()=>{
 'use strict';
 const pack=window.SERAG_BOOK_BATCHES_V1;
 const rows=Array.isArray(pack?.rows)?pack.rows:[];
 const forms=pack&&pack.forms&&typeof pack.forms==='object'?pack.forms:{};
 const data=window.SERAG_ENGLISH_V9;
 const norm=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[’‘`]/g,"'").replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ').replace(/^(?:(?:a|an|the|to)\s+)+/,'');
 if(!Array.isArray(pack?.rows)||!Array.isArray(data?.vocabulary)){
  window.SERAG_ENGLISH_VOCAB_V26={version:26,additions:[],skipped:0,applied:false,surfaceForms:forms};
  return;
 }
 const known=new Set(data.vocabulary.map(row=>norm(row?.[0])));
 const accepted=rows.filter(row=>{
  if(!Array.isArray(row)||row.length!==5||!row.every(value=>typeof value==='string'&&value.trim()))return false;
  const key=norm(row[0]);if(!key||known.has(key))return false;
  known.add(key);return true;
 });
 data.vocabulary.push(...accepted);
 /* word-practice-v21 reads surface forms from the v25 deck; merge ours into it so
    conjugated examples ("exemplifies") still produce a real cloze, not a fallback. */
 const shared=window.SERAG_ENGLISH_VOCAB_V25;
 if(shared&&shared.surfaceForms&&typeof shared.surfaceForms==='object'){
  for(const [term,surface] of Object.entries(forms))if(!(term in shared.surfaceForms))shared.surfaceForms[term]=surface;
 }
 window.SERAG_ENGLISH_VOCAB_V26={version:26,additions:accepted,skipped:rows.length-accepted.length,applied:true,surfaceForms:forms};
})();
