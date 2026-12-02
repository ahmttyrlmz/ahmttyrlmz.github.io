const test=require('node:test'),assert=require('node:assert/strict');
const {rleEncode,rleDecode,huffmanEncode,huffmanDecode}=require('./engine');
const cases=[[],[1],[1,1,1],Array.from({length:600},()=>42),Array.from({length:256},(_,i)=>i),new TextEncoder().encode('Türkçe 🐈'),Array.from({length:2048},(_,i)=>(i*37)%256)];
for(const [i,value] of cases.entries()){test('round trip '+i,()=>{const a=Uint8Array.from(value);assert.deepEqual(rleDecode(rleEncode(a)),a);assert.deepEqual(huffmanDecode(huffmanEncode(a).data),a);});}
test('malformed RLE',()=>{assert.throws(()=>rleDecode([2]));assert.throws(()=>rleDecode([0,2]));assert.throws(()=>rleDecode([255,2],10));});
test('malformed Huffman',()=>{assert.throws(()=>huffmanDecode([0]));const a=huffmanEncode([1,2,3]).data;assert.throws(()=>huffmanDecode(a.slice(0,-1)));assert.throws(()=>huffmanDecode(a,2));});
test('deterministic Huffman',()=>assert.deepEqual(huffmanEncode([0,1,2,3]).data,huffmanEncode([0,1,2,3]).data));
test('RLE compresses long runs',()=>assert.ok(rleEncode(new Uint8Array(1000)).length<1000));
