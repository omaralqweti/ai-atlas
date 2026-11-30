'use strict';
const root = new URL('./',self.location.href);
const version = 'atlas-public-v20261129-1';
const names = ['index.html','app.js','portal.js','platform.css','tools.json','facts.json','radar.json',
  'config.js','account-settings.js','auth-bridge.js','state.js','discovery.js','guides.js','experiments.js','community.js',
  'supabase-2.119.2.js','manifest.webmanifest'];
const permitted = new Set(names.map(name=>new URL(name,root).href));
const shell = new URL('index.html',root).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll(names.map(name=>new Request(new URL(name,root),{cache:'reload',credentials:'omit'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('atlas-public-')&&key!==version)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==root.origin||!url.pathname.startsWith(root.pathname)||req.headers.has('Authorization'))return;
  if(req.mode==='navigate' && (url.pathname===root.pathname||url.href.split('?')[0]===shell)){
    // Cache only the separately fetched public HTML. Never cache an authentication callback.
    if([...url.searchParams.keys()].some(k=>!['tool','compare','v','lang','category'].includes(k)))return;
    event.respondWith(fetch(req).catch(()=>caches.open(version).then(cache=>cache.match(shell)))); return;
  }
  if(!permitted.has(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    if(url.pathname.endsWith('radar.json')||url.pathname.endsWith('facts.json')||url.pathname.endsWith('tools.json')){
      try{const res=await fetch(req,{credentials:'omit'});if(res.ok){await cache.put(url.href,res.clone());return res;}}catch{}
    }
    return await cache.match(url.href)||fetch(req);
  })());
});
