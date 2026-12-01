/* Les recettes de Patricia : fonctionnement hors ligne.
   La page et les recettes sont prises sur internet quand il y en a (pour avoir la dernière version),
   sinon dans la copie gardée sur le téléphone. Le reste (polices, icônes) vient directement de la copie. */
const VERSION = 'patricia-v1';
const CORE = [
  './', './index.html', './recettes.json', './manifest.webmanifest',
  './fonts/cormorant-sc-latin-600-normal.woff2',
  './fonts/source-serif-4-latin-400-normal.woff2',
  './fonts/source-serif-4-latin-600-normal.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function fresh(req, isPage) {
  const net = fetch(req.url, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  });
  const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('lent')), 4000));
  return Promise.race([net, timeout]).catch(async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (isPage) { const page = await caches.match('./index.html') || await caches.match('./'); if (page) return page; }
    return net;
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isPage = req.mode === 'navigate' || /\/(index\.html)?$/.test(new URL(req.url).pathname);
  if (isPage || req.url.includes('recettes.json')) { e.respondWith(fresh(req, isPage)); return; }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  })));
});
