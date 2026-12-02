'use strict';
// Unicode-aware tokenization; folding Turkish letters also supports ASCII queries.
function tokenize(text) {
  return String(text).normalize('NFC').toLocaleLowerCase('tr').replaceAll('ı','i')
    .normalize('NFD').replace(/\p{M}/gu,'').match(/[\p{L}\p{N}]+/gu) || [];
}
function buildIndex(documents) {
  const docs = new Map(), postings = new Map();
  let lengthSum = 0;
  for (const doc of documents) {
    if (docs.has(doc.id)) throw new Error('Duplicate document id: '+doc.id);
    const tokens = tokenize(doc.title+' '+doc.text);
    docs.set(doc.id,{...doc,length:tokens.length}); lengthSum += tokens.length;
    const counts = new Map();
    for (const term of tokens) counts.set(term,(counts.get(term)||0)+1);
    for (const [term,count] of counts) {
      if (!postings.has(term)) postings.set(term,new Map());
      postings.get(term).set(doc.id,count);
    }
  }
  return {docs,postings,averageLength:lengthSum/(docs.size||1)};
}
function search(index, query, {mode='bm25',limit=20}={}) {
  if (!['bm25','tfidf'].includes(mode)) throw new Error('Unknown ranking mode');
  if (!Number.isInteger(limit)||limit<0) throw new RangeError('Invalid limit');
  const scores=new Map(), N=index.docs.size, terms=new Set(tokenize(query));
  for (const term of terms) {
    const posting=index.postings.get(term); if (!posting) continue;
    const df=posting.size;
    for (const [id,tf] of posting) {
      const doc=index.docs.get(id), prior=scores.get(id)||{score:0,terms:[]};
      const idf=Math.log(1+(N-df+0.5)/(df+0.5));
      const k=1.2,b=0.75;
      const score=mode==='bm25'?idf*tf*(k+1)/(tf+k*(1-b+b*doc.length/(index.averageLength||1))):
        (1+Math.log(tf))*(1+Math.log((N+1)/(df+1)));
      prior.score+=score;prior.terms.push({term,score});scores.set(id,prior);
    }
  }
  return [...scores].map(([id,v])=>({...index.docs.get(id),...v}))
    .sort((a,b)=>b.score-a.score||String(a.id).localeCompare(String(b.id))).slice(0,limit);
}
if(typeof module!=='undefined')module.exports={tokenize,buildIndex,search};
