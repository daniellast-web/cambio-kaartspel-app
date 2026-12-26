// Bewaart de app op de telefoon. Je ziet meteen de bewaarde versie; een nieuwe wordt op de achtergrond opgehaald
// en de app meldt dan dat je kunt vernieuwen.
const CACHE = 'cambio-app-v2';
const FILES = ['./', 'manifest.webmanifest', 'fonts/alegreya.woff2', 'fonts/figtree.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('cambio-app-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// De app vraagt zelf om te controleren: bij het openen en als je er na een tijdje naar terugkeert
self.addEventListener('message', e => {
  if (e.data !== 'check') return;
  e.waitUntil((async () => {
    const key = self.registration.scope, res = await fetch(key, { cache: 'no-cache' });
    if (!res.ok) return;
    const cache = await caches.open(CACHE), old = await cache.match(key);
    if (old && await old.text() === await res.clone().text()) return;
    await cache.put(key, res);
    if (old) e.source?.postMessage('nieuw');
  })().catch(() => {}));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const page = e.request.mode === 'navigate', key = page ? self.registration.scope : url.origin + url.pathname;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), hit = await cache.match(key);
    if (hit) return hit;
    const res = await fetch(e.request);
    if (page && res.ok && !res.redirected) await cache.put(key, res.clone());
    return res;
  })());
});
