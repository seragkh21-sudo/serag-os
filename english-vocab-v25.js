/* Additive book pilot vocabulary. Existing rows and learner progress remain intact. */
(()=>{
 'use strict';
 const pack=window.SERAG_BOOK_PILOT_V1;
 const additions=Array.isArray(pack?.rows)?pack.rows:[];
 const data=window.SERAG_ENGLISH_V9;
 const norm=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[’‘`]/g,"'").replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ').replace(/^(?:(?:a|an|the|to)\s+)+/,'');
 if(!Array.isArray(pack?.rows)||!Array.isArray(data?.vocabulary)){
  window.SERAG_ENGLISH_VOCAB_V25={version:25,additions,skipped:0,applied:false,surfaceForms:pack?.forms||{}};
  return;
 }
 const known=new Set(data.vocabulary.map(row=>norm(row?.[0])));
 const accepted=additions.filter(row=>{
  if(!Array.isArray(row)||row.length!==5||!row.every(value=>typeof value==='string'&&value.trim()))return false;
  const key=norm(row[0]);if(!key||known.has(key))return false;
  known.add(key);return true;
 });
 data.vocabulary.push(...accepted);
 window.SERAG_ENGLISH_VOCAB_V25={version:25,additions:accepted,skipped:additions.length-accepted.length,applied:true,surfaceForms:pack.forms};
})();
