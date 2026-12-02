const INDEX = new URL('./index.html', self.registration.scope).href;
const PREFIX = 'meinfinanz-shell:' + self.registration.scope + ':';
const CACHE = PREFIX + '1.2';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    const response = await fetch(INDEX, {cache:'reload'});
    if (!response.ok) throw new Error('HTML nicht verfügbar');
    await c.put(INDEX, response);
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || e.request.mode !== 'navigate' || ![self.registration.scope, INDEX].includes(url.origin + url.pathname)) return;
  e.respondWith((async () => {
    try {
      const response = await fetch(e.request, {cache:'no-cache'});
      if (response.ok) {
        try { const c = await caches.open(CACHE); await c.put(INDEX, response.clone()); } catch (_) {}
        return response;
      }
      if (response.status < 500) return response;
      return (await caches.open(CACHE).then(c => c.match(INDEX))) || response;
    } catch (_) {
      return (await caches.open(CACHE).then(c => c.match(INDEX))) || new Response('MeinFinanz ist offline noch nicht verfügbar.', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
