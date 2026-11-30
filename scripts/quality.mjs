// Isolated GitHub Pages fixture for repeatable responsive, offline and Lighthouse checks.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';

const require = createRequire(import.meta.url);
const puppeteer = await import(pathToFileURL(require.resolve('puppeteer-core')).href);
const output = resolve(process.argv[2] || '_site');
const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.xml':'application/xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname;
    if(!path.startsWith('/ai-atlas/'))throw Error();
    let file=resolve(output,'.'+decodeURIComponent(path.slice('/ai-atlas'.length)));
    if(file!==output&&!file.startsWith(output+sep))throw Error();
    if((await stat(file)).isDirectory())file=resolve(file,'index.html');
    res.setHeader('Content-Type',(mime[extname(file)]||'application/octet-stream')+'; charset=utf-8');
    res.end(await readFile(file));
  }catch{res.writeHead(404);res.end();}
});
await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok));
const root='http://127.0.0.1:'+server.address().port+'/ai-atlas/';
const checks=[];
const ids=JSON.parse(await readFile(resolve(output,'tools.json')));
let browser;
try {
  browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  // Keep functional tests reproducible when external sites or account services are unavailable.
  await page.setRequestInterception(true);
  page.on('request',req=>{
    if(req.url().startsWith(root)||req.url().startsWith('data:')||req.url().startsWith('blob:'))req.continue().catch(()=>{});
    else req.abort().catch(()=>{});
  });
  for(const width of [360,390,768,1280]) {
    await page.setViewport({width,height:850,isMobile:width<768,hasTouch:width<768});
    await page.goto(root,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(n=>document.querySelector('#count').textContent.includes(String(n)),{},ids.length);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'horizontal overflow '+width);
    checks.push('layout '+width);
  }
  await page.type('#search','chatgtp');await page.waitForFunction(()=>document.querySelector('#grid h3')?.textContent==='ChatGPT');
  await page.click('#grid .tool-open');await page.waitForSelector('#modal[open]');assert((await page.$eval('#content',n=>n.textContent)).includes('Plus'));await page.click('#close');
  await page.click('#clear-filters');await page.click('#grid [aria-label*="ChatGPT"][aria-label^="المفضلة"]');await page.click('#fav');
  assert.equal(await page.$$eval('#grid article',a=>a.length),1);await page.click('#fav');
  await page.click('#grid [aria-label="المقارنة · ChatGPT"]');await page.click('#grid [aria-label="المقارنة · Claude"]');await page.click('#compare');
  assert((await page.$eval('#content table',x=>x.textContent)).includes('Claude'));await page.click('#close');
  checks.push('typo search','verified plan','favorites','comparison');
  await page.click('#lang');await page.waitForFunction(()=>document.documentElement.lang==='en'&&document.documentElement.dir==='ltr');await page.click('#theme');
  for(const name of ['academy','arena','lab','audiences','workflows','alerts','suggest','collections','dashboard','help']){
    await page.click('#site-menu summary');await page.click('#atlas-'+name);await page.waitForSelector('#modal[open] h2');await page.click('#close');
  }
  await page.click('#account');await page.waitForSelector('input[type=email]');await page.click('.auth-forgot');assert((await page.$eval('#content',n=>n.textContent)).includes('reset'));await page.click('#close');
  await page.goto(root+'?auth=recover',{waitUntil:'domcontentloaded'});await page.waitForSelector('#modal[open] form');assert(await page.$('#content input[autocomplete=one-time-code]'));
  checks.push('language/theme','10 navigation views','sign in and recovery-code form');
  await page.goto(root,{waitUntil:'domcontentloaded'});await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.setOfflineMode(true);await page.reload({waitUntil:'domcontentloaded'});await page.waitForSelector('#grid article');await page.type('#search','chatgtp');
  assert.equal(await page.$eval('#grid h3',n=>n.textContent),'ChatGPT');
  const urls=await page.evaluate(async()=>{const cache=await caches.open((await caches.keys()).find(x=>x.startsWith('atlas-public-')));return (await cache.keys()).map(x=>x.url);});
  assert(urls.every(u=>new URL(u).origin===new URL(root).origin&&!new URL(u).search));assert(!urls.some(u=>u.includes('/auth/v1/')));
  checks.push('offline reload and search','public-only service worker cache');assert.deepEqual(errors,[]);
  await browser.close();browser=null;
  const lhCli=require.resolve('lighthouse/cli/index.js');
  const auditFile=resolve(tmpdir(),'atlas-lighthouse-'+process.pid+'.json');
  await promisify(execFile)(process.execPath,[lhCli,root,'--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage --disable-gpu','--only-categories=performance,accessibility,best-practices,seo','--output=json','--output-path='+auditFile,'--quiet'],{timeout:150000,maxBuffer:3e6});
  const audit=JSON.parse(await readFile(auditFile));if(audit.runtimeError)throw Error(audit.runtimeError.message);
  const data={date:audit.fetchTime,method:'Lighthouse mobile simulation on the built release',version:audit.lighthouseVersion,tools:ids.length,checks,scores:Object.fromEntries(Object.entries(audit.categories).map(([k,v])=>[k,Math.round(v.score*100)])),vitals:{}};
  for(const k of ['first-contentful-paint','largest-contentful-paint','total-blocking-time','cumulative-layout-shift'])data.vitals[k]=audit.audits[k].numericValue;
  await writeFile(resolve(output,'quality.json'),JSON.stringify(data,null,2)+'\n');
  console.log(JSON.stringify(data));
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
