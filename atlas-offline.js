'use strict';

const cacheName = 'atlas-infinity-shell-v22';
const scope = new URL(self.registration.scope);
const shell = [
  './', 'app.js?v=13.0', 'tools.json', 'assets/previews/manifest.json?v=visual-11',
  'atlas-intelligence.js?v=12.3', 'atlas-discovery.js?v=7', 'atlas-covers.js?v=visual-1',
  'atlas-v6.js?v=11.8', 'atlas-motion.js?v=12.4', 'atlas-motion.css?v=6',
  'atlas-experience.js?v=11.6', 'workflow-builder.js?v=12.0', 'atlas-workspace-store.js?v=1',
  'premium.css?v=13.0', 'catalog-facts.js?v=4', 'atlas-lab.js?v=11.4',
  'atlas-filters.js?v=11.8', 'semantic-language.js?v=4.2', 'smart-search.js?v=12.6',
  'atlas-models.js?v=11.8', 'search-worker.js?v=11.8', 'atlas-learning-content.js?v=11.4', 'assets/atlas-hero.webp', 'assets/atlas-hero-mobile.webp', 'manifest.webmanifest'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([...shell, 'atlas-workflow-library.js?v=1'])));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key =>
    key.startsWith('atlas-infinity-shell-') && key !== cacheName).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const relative = url.pathname.slice(scope.pathname.length);
  const navigation = request.mode === 'navigate';
  const publicAsset = /^(?:[\w-]+\.(?:css|js|webmanifest)|tools\.json|assets\/[\w./-]+\.(?:webp|png|jpg|json|svg))$/.test(relative) &&
    !['config.js','atlas-offline.js'].includes(relative);
  const home = relative === '' || relative === 'index.html';
  const directoryPage = /^(?:ar|en)\/(?:tools|categories|guides)\/[a-z0-9]+(?:-[a-z0-9]+)*\/(?:index\.html)?$/.test(relative);
  if (navigation ? !(home || (directoryPage && !url.search)) : !publicAsset) return;
  if (!navigation && url.search && !/^\?v=[a-z0-9.-]+$/i.test(url.search)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    // Account and shared-link parameters are never used as cache keys.
    const key = navigation ? (home ? scope.href : url.href.replace(/index\.html$/, '')) : url.href;
    try {
      const response = await fetch(request);
      if (relative.startsWith('assets/previews/') || relative.startsWith('assets/logos/')) {
        const manifest = relative === 'assets/previews/manifest.json';
        const mime = response.headers.get('content-type') || '';
        const usable = response.ok && !response.redirected &&
          (manifest ? mime.includes('application/json') : mime.startsWith('image/'));
        if (!usable) return (await cache.match(key)) || response;
        if (manifest) {
          const data = await response.clone().json().catch(() => null);
          if (data?.version !== 3 || !Array.isArray(data.tools) || !data.credits) {
            return (await cache.match(key)) || Response.error();
          }
        }
      }
      if (directoryPage && [404, 410].includes(response.status)) await cache.delete(key).catch(() => {});
      if (response.ok && !response.redirected && response.type === 'basic' && (!navigation || !url.search)) await cache.put(key, response.clone()).catch(() => {});
      return response;
    } catch (error) {
      const cached = await cache.match(key);
      if (cached) return cached;
      throw error;
    }
  })());
});
