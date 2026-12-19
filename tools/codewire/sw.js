// CodeWire Education offline cache. Network-first; bump VERSION when the list of cached files changes.
const VERSION = 'codewire-edu-2026-12-11c';
const CORE = ['./', 'index.html', 'cw.css', 'motion.css', 'motion.js', 'fonts/Bricolage.woff2', 'art/cartridge.webp', 'education-data.js', 'cases.js',
  'learning-engine.js', 'cw.js', 'icon.svg', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/logo-mark.png', 'icons/logo-tile.png', 'icons/favicon-64.png'];
const LARGE = ['icd-data.js']; // 6.8 MB: cached in the background so the ICD-10 lookup works offline

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
    .then(() => caches.open(VERSION)).then(c => c.addAll(LARGE)).catch(() => {}));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Network first so updates show up right away; the cache is the offline fallback.
  // The 6.8 MB ICD file is served from cache when present, since it only changes with a new code release.
  const big = req.url.includes('icd-data.js');
  const fromNet = () => fetch(req).then(res => {
    if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  });
  const fromCache = () => caches.match(req, {ignoreSearch: true}).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()));
  e.respondWith(big ? caches.match(req).then(hit => hit || fromNet()) : fromNet().catch(fromCache));
});
