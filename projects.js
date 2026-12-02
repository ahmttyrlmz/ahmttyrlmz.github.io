'use strict';
const normalize = value => String(value).normalize('NFC').toLocaleLowerCase('tr').replaceAll('ı','i').normalize('NFD').replace(/\p{M}/gu,'');
function matchesProject(text, category, query, selectedCategory) {
 const terms=normalize(query).trim().split(/\s+/).filter(Boolean);
 return (!selectedCategory || category === selectedCategory) && terms.every(term=>normalize(text).includes(term));
}
if(typeof module!=='undefined')module.exports={matchesProject};
if(typeof document!=='undefined'){
 const search=document.getElementById('project-search'),filter=document.getElementById('filter'),cards=[...document.querySelectorAll('[data-field]')];
 function render(){let count=0;for(const card of cards){card.hidden=!matchesProject(card.textContent,card.dataset.field,search.value,filter.value);if(!card.hidden)count++;}document.getElementById('project-count').textContent=count+' of '+cards.length+' projects shown';document.getElementById('empty-results').hidden=count!==0;}
 search.addEventListener('input',render);filter.addEventListener('change',render);document.getElementById('clear-filter').addEventListener('click',()=>{search.value='';filter.value='';render();search.focus();});render();
}
