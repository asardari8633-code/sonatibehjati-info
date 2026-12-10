const VERSION = 'behjati-accounts-v9';
const CORE = ['./', 'index.html', 'app.js?v=9', 'admin-config.js?v=9', 'cards.json', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/logo.png'];
const scope = new URL(self.registration.scope);
const staticPaths = new Set(CORE.map(path => new URL(path, scope).pathname));
const index = new URL('index.html', scope).href;
const cards = new URL('cards.json', scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('behjati-accounts-') && key !== VERSION).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== scope.origin || !staticPaths.has(url.pathname)) return;
  const key = request.mode === 'navigate' ? index : url.href;
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(key, response.clone()).catch(() => {});
      return response;
    } catch {
      const saved = await cache.match(key);
      if (!saved) return Response.error();
      if (key !== cards) return saved;
      const headers = new Headers(saved.headers);
      headers.set('X-Behjati-Offline', '1');
      return new Response(saved.body, {headers});
    }
  })());
});
