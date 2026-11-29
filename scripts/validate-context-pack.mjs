export function validateContextPack(entries,{name,expectedCount,rules}){
 const required=['word','part_of_speech','arabic_meaning','quote','speaker','episode','source_url','cefr_level_estimate','cefr_note','source_type'];
 const normalize=value=>value.normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
 if(!Array.isArray(entries)||entries.length!==expectedCount)throw Error(`${name} pack must have ${expectedCount} entries.`);
 const seen=new Set();
 for(const entry of entries){
  if(!entry||required.some(key=>typeof entry[key]!=='string'||!entry[key].trim()))throw Error(`${name} entry is missing a required field.`);
  const key=normalize(entry.word);
  if(seen.has(key))throw Error(`Duplicate ${name} word: `+entry.word);
  seen.add(key);
  if(!['B1','B2','C1','C2'].includes(entry.cefr_level_estimate)||entry.cefr_note!=='estimate')throw Error('Invalid estimated level: '+entry.word);
  if(!/^https:\/\//.test(entry.source_url)||!['wikiquote','transcript','article'].includes(entry.source_type))throw Error(`Invalid ${name} source: `+entry.word);
  if(entry.source_type==='transcript'&&entry.source_review_status!=='unverified in review')throw Error('Transcript status must be explicit: '+entry.word);
  if(entry.source_type==='article'&&(entry.example_is_original!==true||entry.arabic_meaning_is_estimate!==true||!entry.meaning_en||!entry.meaning_source_note))throw Error('Article example and meaning metadata must be explicit: '+entry.word);
  if(entry.grammar_rule_id&&!rules.has(entry.grammar_rule_id))throw Error('Unknown grammar rule: '+entry.grammar_rule_id);
 }
 return entries;
}
