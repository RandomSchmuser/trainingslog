/* Trainingslog: Offline-Cache. Bei einer neuen Version die Nummer in C erhöhen. */
const C = 'trainingslog-1';
const FILES = ['./index.html', './manifest.webmanifest', './roboto.woff', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.origin !== location.origin) return;
  const key = r.mode === 'navigate' || url.pathname.endsWith('/') ? './index.html' : r;
  const net = fetch(r).then(async res => {
    if (res && res.ok && res.type === 'basic') { const c = await caches.open(C); await c.put(key, res.clone()); }
    return res;
  }).catch(() => null);
  e.waitUntil(net.then(() => {}));
  e.respondWith(caches.match(key, { ignoreSearch: true, cacheName: C }).then(hit => hit || net.then(res => res || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }))));
});
