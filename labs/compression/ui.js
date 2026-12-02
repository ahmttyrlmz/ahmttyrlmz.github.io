'use strict';
const $=id=>document.getElementById(id);
let encoded={};
function equal(a,b){return a.length===b.length&&a.every((v,i)=>v===b[i]);}
function compare(){
 const raw=new TextEncoder().encode($('input').value),rle=rleEncode(raw),h=huffmanEncode(raw);
 encoded={rle,huffman:h.data};
 $('results').replaceChildren();
 for(const [label,data,decoded] of [['RLE',rle,rleDecode(rle)],['Huffman',h.data,huffmanDecode(h.data)]]){
  const row=document.createElement('tr');
  for(const v of [label,String(data.length),raw.length?((data.length/raw.length-1)*100).toFixed(1)+'%':'N/A',equal(raw,decoded)?'Verified':'Failed']){const td=document.createElement('td');td.textContent=v;row.append(td);}
  $('results').append(row);
 }
 $('status').textContent=raw.length+' input bytes · '+h.bitLength+' Huffman payload bits';
 $('codes').textContent=[...h.codes].sort((a,b)=>a[0]-b[0]).map(([b,c])=>'0x'+b.toString(16).padStart(2,'0')+' : '+c).join('\n')||'Empty input';
 $('rle').disabled=$('huffman').disabled=false;
}
function download(key){const url=URL.createObjectURL(new Blob([encoded[key]],{type:'application/octet-stream'})),a=document.createElement('a');a.href=url;a.download='encoded.'+key;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('run').onclick=compare;$('rle').onclick=()=>download('rle');$('huffman').onclick=()=>download('huffman');compare();