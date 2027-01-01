// Network-first offline shell for the personal Issue One.
const CACHE = 'issue-one-personal-v36';
const SHELL = [
  './', './index.html', './stitch-v36.css?v=36', './design-tokens.css?v=36', './styles.css?v=36',
  './manifest.webmanifest?v=36',
  './assets/bg-archival-halftone-dark.svg?v=36', './assets/banner-archival-panels.svg?v=36',
  './assets/tab-bar-5-icons-ivory.svg', './assets/icon-bell-vermilion-dot.svg?v=36',
  './js/assets-data.js?v=36', './js/cover-catalog.js?v=36', './js/title-match.js?v=36',
  './js/app.js?v=36',  './js/icons.js?v=36',
  './js/scanner.js?v=36', './js/decode.js?v=36', './js/receipt.js?v=36', './js/lookup.js?v=36', './js/store.js?v=36', './js/templates.js?v=36',
  './js/cover-search.js?v=36', './js/home.js?v=36', './js/panel-art.js?v=36', './js/panel-art-1.js?v=36', './js/panel-art-2.js?v=36', './js/panel-art-3.js?v=36', './js/panel-art-4.js?v=36', './js/hero-art.js?v=36', './js/cover-art.js?v=36', './js/reader.js?v=36', './js/panels.js?v=36', './js/backup.js?v=36', './js/data.js?v=36', './js/vision.js?v=36', './js/muse-seed.js?v=36', './js/muse-data.js?v=36', './js/theme.js?v=36', './js/voice.js?v=36', './js/auto-import.js?v=36'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => Promise.all(SHELL.map(url => cache.add(url).catch(() => undefined)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('issue-one-personal-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (new URL(req.url).pathname.endsWith('/seed.json')) { event.respondWith(fetch(req, {cache:'no-store'})); return; }
  event.respondWith(fetch(req, {cache:'no-cache'}).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(cache => cache.put(req, copy)).catch(() => undefined); }
    return res;
  }).catch(() => caches.match(req, {ignoreSearch:true}).then(cached =>
    cached || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())
  )));
});
