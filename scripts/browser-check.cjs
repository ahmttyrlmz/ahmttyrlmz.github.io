const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { mkdir } = require('node:fs/promises');

const origin='http://127.0.0.1:8765';
const server=spawn('python',['-m','http.server','8765','--bind','127.0.0.1'],{stdio:'ignore'});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function main(){
  await mkdir('screenshots',{recursive:true});
  for(let i=0;i<50;i++){
    try{if((await fetch(origin)).ok)break;}catch{}
    if(i===49)throw Error('Local server unavailable');
    await sleep(200);
  }
  const browser=await chromium.launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1365,height:900}});
    page.setDefaultTimeout(15000);
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    const open=async path=>{const response=await page.goto(origin+path);assert.ok(response?.ok(),path);};
    const shot=name=>page.screenshot({path:'screenshots/'+name+'.png',fullPage:true,animations:'disabled'});
    const contains=async(selector,text)=>{await page.waitForFunction(({selector,text})=>document.querySelector(selector)?.textContent.includes(text),{selector,text});};
    await open('/');await shot('home');
    await page.getByRole('link',{name:'Explore my projects'}).click();
    await contains('#project-count','9 of 9');
    await page.locator('#project-search').fill('huffman');
    await contains('#project-count','1 of 9');
    await page.locator('#filter').selectOption('Networking');
    await contains('#project-count','0 of 9');
    await page.locator('#clear-filter').click();await contains('#project-count','9 of 9');
    await shot('projects');
    await open('/labs/applications/');
    await page.locator('#university').fill('Example University');
    await page.locator('#program').fill('Computer Science');
    await page.locator('#country').fill('Hungary');
    await page.locator('#deadline').fill('2027-09-01');
    await page.getByRole('button',{name:'Add application'}).click();
    await contains('#list','Example University');await page.reload();await contains('#list','Example University');await shot('applications');
    await open('/labs/algorithms/');
    await page.locator('#run').click();
    await contains('#result','Path length:');await shot('algorithms');
    await open('/labs/search/');
    await page.locator('#q').fill('huffman');
    await contains('#results','Lossless compression');await shot('search');
    await open('/labs/compression/');
    await contains('#results','Verified');await shot('compression');
    await open('/labs/proverbs/');
    await page.locator('#q').fill('sukut');
    await contains('#results','Sükût');await shot('proverbs');
    await open('/labs/proverbs/api.html');
    await page.locator('#send').click();
    await contains('#status','Simulated HTTP 200');await shot('api');
    await open('/labs/network/');
    await page.locator('#probe').click();await contains('#probe-result','HTTP 200');
    await page.locator('#scenario').selectOption('tls');await contains('#report','false');await shot('network');
    await open('/labs/morphology/');
    await page.locator('#run').waitFor({state:'visible'});
    await page.waitForFunction(()=>!document.getElementById('run').disabled,undefined,{timeout:90000});
    await page.locator('#run').click();await contains('#result','kitaplarda');await shot('morphology');
    await page.setViewportSize({width:390,height:844});
    await open('/');await shot('mobile-home');
    await open('/projects.html');await shot('mobile-projects');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mobile catalog overflow');
    assert.deepEqual(errors,[],'Unexpected browser errors');
    console.log('All browser smoke checks passed.');
  }finally{await browser.close();}
}
main().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>server.kill());
