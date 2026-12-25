const CACHE = 'fridgey-v4-web1';
const SHELL = ['./', 'icons.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png'];
const CDN = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(async c => { await c.addAll(SHELL); self.skipWaiting(); })));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => /^(psygeio|fridgey)-/.test(k) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

const keep = async (req, res) => {
  if (res.ok || res.type === 'opaque') (await caches.open(CACHE)).put(req, res.clone());
  return res;
};

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.origin === location.origin && /\/icons?[-.\w]*\.(js|png|svg)$/.test(url.pathname)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => keep(e.request, r))));
  } else if (url.origin === location.origin) {
    e.respondWith(fetch(e.request).then(r => keep(e.request, r))
      .catch(async () => await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
  } else if (CDN.includes(url.hostname)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => keep(e.request, r))));
  }
});
