'use strict';
const $=id=>document.getElementById(id);
let sample=[], docs=[], index=buildIndex([]);
function render(){
 const results=search(index,$('q').value,{mode:$('mode').value});
 $('stats').textContent=index.docs.size+' documents · '+index.postings.size+' terms · '+results.length+' displayed results';
 $('results').replaceChildren();
 for(const item of results){
  const card=document.createElement('article');
  for(const [tag,text] of [['h2',item.title],['p',item.text],['small','Score: '+item.score.toFixed(4)+' · '+item.terms.map(t=>t.term+': '+t.score.toFixed(3)).join(' · ')]]){const el=document.createElement(tag);el.textContent=text;card.append(el)}
  $('results').append(card);
 }
}
function rebuild(){index=buildIndex(docs);render()}
$('q').oninput=$('mode').onchange=render;
$('add').onsubmit=e=>{e.preventDefault();const title=$('title').value.trim(),text=$('text').value.trim();if(!title||!text){$('add-status').textContent='Enter a nonblank title and document text.';return}docs.push({id:crypto.randomUUID(),title,text});e.target.reset();$('add-status').textContent='Document indexed for this session.';rebuild()};
$('reset').onclick=()=>{if(docs.some(d=>!sample.some(s=>s.id===d.id))&&!confirm('Discard your added documents and restore the sample collection?'))return;docs=[...sample];$('add-status').textContent='Sample collection restored.';rebuild()};
for(const control of $('add').elements)control.disabled=true;
fetch('sample.json').then(r=>{if(!r.ok)throw Error('Dataset unavailable');return r.json()}).then(v=>{sample=v;docs=[...v];rebuild()}).catch(()=>{$('stats').textContent='Sample unavailable. Add your own document.'}).finally(()=>{for(const control of $('add').elements)control.disabled=false;$('reset').disabled=!sample.length});