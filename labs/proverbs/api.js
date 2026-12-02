'use strict';
const fold=s=>String(s??'').normalize('NFC').toLocaleLowerCase('tr').replaceAll('ı','i').normalize('NFD').replace(/\p{M}/gu,'');
function apiResponse(data, request, random=Math.random) {
 const url=new URL(request,'https://sandbox.invalid'), q=url.searchParams, path=url.pathname.replace(/\/$/,'');
 const error=(status,detail)=>({status,body:{detail}});
 if(path==='/health')return {status:200,body:{status:'ok'}};
 if(path==='/tags'){const counts=new Map();for(const p of data)for(const tag of p.tags)counts.set(tag,(counts.get(tag)||0)+1);return {status:200,body:[...counts].sort(([a],[b])=>a.localeCompare(b)).map(([tag,count])=>({tag,count}))};}
 if(path==='/proverbs/random'||path==='/proverbs'){
  let list=data.filter(p=>!q.get('tag')||p.tags.includes(q.get('tag').toLowerCase()));
  if(path==='/proverbs/random')return list.length?{status:200,body:list[Math.floor(random()*list.length)]}:error(404,'No proverbs found');
  const terms=fold(q.get('q')).trim().split(/\s+/).filter(Boolean);
  list=list.filter(p=>terms.every(t=>fold([p.turkish,p.literal,p.english_equivalent,p.meaning].join(' ')).includes(t)));
  const equivalent=q.get('has_equivalent');
  if(equivalent!==null){if(!['true','false'].includes(equivalent))return error(422,'has_equivalent must be true or false');list=list.filter(p=>(p.english_equivalent!==null)===(equivalent==='true'));}
  const limit=Number(q.get('limit')??20),offset=Number(q.get('offset')??0);
  if(!Number.isInteger(limit)||limit<1||limit>100||!Number.isInteger(offset)||offset<0)return error(422,'Invalid pagination');
  return {status:200,body:{total:list.length,limit,offset,items:list.slice(offset,offset+limit)}};
 }
 if(/^\/proverbs\/\d+$/.test(path)){const p=data.find(p=>p.id===Number(path.split('/').at(-1)));return p?{status:200,body:p}:error(404,'Proverb not found');}
 return error(404,'Unknown route');
}
if(typeof module!=='undefined')module.exports={apiResponse};
