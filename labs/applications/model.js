'use strict';
const statuses=['Planning','Submitted','Accepted','Rejected'];
const documents=['Transcript','Language requirement','Motivation letter','Recommendation','Application form'];
function dateNumber(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('Invalid date');
 const ms=Date.parse(value+'T00:00:00Z');
 if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==value)throw Error('Invalid date');
 return ms;
}
function daysUntil(deadline,today){return (dateNumber(deadline)-dateNumber(today))/86400000;}
function validateRecords(value){
 if(!Array.isArray(value)||value.length>1000)throw Error('Expected at most 1000 applications');
 const ids=new Set();
 return value.map(r=>{
  if(!r||typeof r!=='object')throw Error('Invalid record');
  const clean=(key,max,required=true)=>{const s=r[key];if(typeof s!=='string'||s.length>max||(required&&!s.trim()))throw Error('Invalid '+key);return s.trim()};
  const id=clean('id',100);if(ids.has(id))throw Error('Duplicate record ID');ids.add(id);
  dateNumber(r.deadline);
  if(!statuses.includes(r.status)||!Array.isArray(r.docs)||r.docs.some(d=>!documents.includes(d)))throw Error('Invalid status or checklist');
  return {id,university:clean('university',100),program:clean('program',100),country:clean('country',80),deadline:r.deadline,status:r.status,docs:[...new Set(r.docs)],notes:clean('notes',1000,false)};
 });
}
if(typeof module!=='undefined')module.exports={statuses,documents,dateNumber,daysUntil,validateRecords};
