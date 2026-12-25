// Keeps a copy of the shop on the visitor's device, so it opens at once and without internet.
// Every visit is served from that copy. After the page has opened, it asks for a restock,
// and anything that changed online is there the next time.

const SHELF = 'kohra';
const FILES = ['./', 'style.css', 'hours.js', 'days.js', 'latte.js', 'shop.js',
  'fonts/modak.woff2', 'fonts/anek-latin.woff2', 'manifest.webmanifest', 'icon-192.png'];

self.addEventListener('install', e => {
  // Newer browsers can take files straight off the shelf without waking this script at all.
  try { e.waitUntil(e.addRoutes({ condition: { urlPattern: new URLPattern({ pathname: `${new URL('./', location).pathname}*` }) }, source: { cacheName: SHELF } })); } catch { /* the fetch part below does it */ }
  e.waitUntil(caches.open(SHELF).then(shelf => shelf.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const name = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(SHELF).then(shelf => shelf.match(name)).then(kept => kept || fetch(e.request)));
});

// All or nothing, so the page never ends up with half of an old version and half of a new one.
self.addEventListener('message', e => {
  if (e.data !== 'restock') return;
  e.waitUntil((async () => {
    const fresh = await Promise.all(FILES.map(file => fetch(file, { cache: 'no-cache' })));
    if (!fresh.every(answer => answer.ok)) return;
    const shelf = await caches.open(SHELF);
    await Promise.all(FILES.map((file, i) => shelf.put(file, fresh[i])));
  })().catch(() => { /* no internet: keep what we have */ }));
});
