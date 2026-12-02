/* Trainingslog: Offline-Cache. Bei einer neuen Version die Nummer in C erhöhen. */
const C = 'trainingslog-6';
const FILES = ['./index.html', './manifest.webmanifest', './roboto.woff', './icon-app-192.png', './icon-app-512.png'];
const PATHS = new Set(FILES.map(f => new URL(f, self.location).pathname));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const offline = () => new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
const tag = r => r && (r.headers.get('etag') || r.headers.get('last-modified'));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.origin !== location.origin) return;
  const page = r.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  if (page) {
    /* Seite: sofort aus dem Cache, im Hintergrund prüfen; nur bei geänderter Datei neu speichern */
    const key = './index.html';
    const net = fetch(r).then(async res => {
      if (res && res.ok && res.type === 'basic') {
        const c = await caches.open(C), old = await c.match(key);
        if (!old || !tag(res) || tag(res) !== tag(old)) await c.put(key, res.clone());
      }
      return res;
    }).catch(() => null);
    e.waitUntil(net.then(() => {}));
    e.respondWith(caches.match(key, { cacheName: C }).then(hit => hit || net.then(res => res || offline())));
    return;
  }
  /* Schrift, Icons, Manifest: nur aus dem Cache, ändern sich nur mit neuer Version */
  if (PATHS.has(url.pathname)) {
    e.respondWith(caches.match(r, { ignoreSearch: true, cacheName: C }).then(hit => hit || fetch(r).catch(offline)));
  }
  /* alles andere: normal laden, nichts zusätzlich speichern */
});
