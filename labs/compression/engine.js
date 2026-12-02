'use strict';
const bytes = input => input instanceof Uint8Array ? input : Uint8Array.from(input);
function rleEncode(input) {
  const a=bytes(input), out=[];
  for(let i=0;i<a.length;) {
    let n=1; while(n<255&&i+n<a.length&&a[i+n]===a[i])n++;
    out.push(n,a[i]); i+=n;
  } return Uint8Array.from(out);
}
function rleDecode(input, maxOutput=1000000) {
  const a=bytes(input),out=[];
  if(a.length%2)throw Error('Invalid RLE stream');
  for(let i=0;i<a.length;i+=2){if(!a[i]||out.length+a[i]>maxOutput)throw Error('Invalid or oversized RLE output');for(let j=0;j<a[i];j++)out.push(a[i+1]);}
  return Uint8Array.from(out);
}
function tree(freq) {
  const queue=[];
  for(let symbol=0;symbol<256;symbol++)if(freq[symbol])queue.push({weight:freq[symbol],min:symbol,symbol});
  while(queue.length>1){queue.sort((a,b)=>a.weight-b.weight||a.min-b.min);const left=queue.shift(),right=queue.shift();queue.push({weight:left.weight+right.weight,min:Math.min(left.min,right.min),left,right});}
  return queue[0];
}
function huffmanEncode(input) {
  const a=bytes(input),freq=new Uint32Array(256),codes=new Map(),rootLength=a.length;
  for(const b of a)freq[b]++;
  const root=tree(freq);
  function walk(node,code){if(!node)return;if(node.symbol!==undefined)codes.set(node.symbol,code||'0');else{walk(node.left,code+'0');walk(node.right,code+'1');}}
  walk(root,'');
  let bitLength=0;for(const b of a)bitLength+=codes.get(b).length;
  const payload=new Uint8Array(Math.ceil(bitLength/8));let pos=0;
  for(const b of a)for(const bit of codes.get(b)){if(bit==='1')payload[pos>>3]|=1<<(7-(pos&7));pos++;}
  // Format: original length (4), bit length (4), symbol count (2),
  // sorted symbol/frequency records (5 each), then packed bits; all integers big-endian.
  const result=new Uint8Array(10+5*codes.size+payload.length),dv=new DataView(result.buffer);
  dv.setUint32(0,rootLength);dv.setUint32(4,bitLength);dv.setUint16(8,codes.size);
  let offset=10;for(let i=0;i<256;i++)if(freq[i]){result[offset]=i;dv.setUint32(offset+1,freq[i]);offset+=5;}
  result.set(payload,offset);
  return {data:result,codes,bitLength};
}
function huffmanDecode(input,maxOutput=1000000) {
  const a=bytes(input);if(a.length<10)throw Error('Truncated header');
  const dv=new DataView(a.buffer,a.byteOffset,a.byteLength),length=dv.getUint32(0),bits=dv.getUint32(4),count=dv.getUint16(8),offset=10+5*count;
  if(length>maxOutput||count>256||a.length!==offset+Math.ceil(bits/8)||bits>length*255)throw Error('Invalid or oversized Huffman stream');
  if(!length){if(count||bits)throw Error('Invalid empty stream');return new Uint8Array();}
  if(!count)throw Error('Missing symbols');
  const freq=new Uint32Array(256);let sum=0;
  for(let i=10;i<offset;i+=5){const symbol=a[i],f=dv.getUint32(i+1);if(freq[symbol]||!f)throw Error('Invalid frequency record');freq[symbol]=f;sum+=f;}
  if(sum!==length)throw Error('Invalid frequency total');
  const root=tree(freq),out=new Uint8Array(length);let node=root,p=0;
  if(root.symbol!==undefined){if(bits!==length)throw Error('Invalid single-symbol length');for(let i=0;i<bits;i++)if(a[offset+(i>>3)]&(1<<(7-(i&7))))throw Error('Invalid single-symbol code');out.fill(root.symbol);return out;}
  for(let i=0;i<bits;i++){node=(a[offset+(i>>3)]&(1<<(7-(i&7))))?node.right:node.left;if(!node)throw Error('Invalid code');if(node.symbol!==undefined){if(p===length)throw Error('Excess output');out[p++]=node.symbol;node=root;}}
  if(p!==length||node!==root)throw Error('Incomplete stream');
  const observed=new Uint32Array(256);for(const b of out)observed[b]++;
  if(observed.some((v,i)=>v!==freq[i]))throw Error('Frequency mismatch');
  return out;
}
if(typeof module!=='undefined')module.exports={rleEncode,rleDecode,huffmanEncode,huffmanDecode};
