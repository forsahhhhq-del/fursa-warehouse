const CACHE_NAME = 'forsah-wms-v43';
const CORE_ASSETS = [
  './', './index.html', './style.css?v=43', './app.js?v=43', './manifest.json?v=43',
  './assets/logo.png', './assets/icon-192.png', './assets/icon-512.png', './assets/favicon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then((c) => c.addAll(CORE_ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;

  // Always bypass cache for version check and local LAN sync/API endpoints
  if (url.pathname.endsWith('/version.json') || url.pathname === '/sync' || url.pathname.startsWith('/api/')) {
    e.respondWith(fetch(e.request, { cache: 'no-store' }));
    return;
  }

  // Network-first for HTML/JS/CSS/JSON so phones never get stuck on old versions
  const isCodeOrNav = e.request.mode === 'navigate' || /\.(html|js|css|json)$/i.test(url.pathname) || url.pathname.endsWith('/');
  if (isCodeOrNav) {
    e.respondWith(
      fetch(e.request, { cache: 'no-store' })
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const cp = res.clone();
            caches.open(CACHE_NAME).then((ca) => ca.put(e.request, cp));
          }
          return res;
        })
        .catch(() => caches.match(e.request).then((c) => c || caches.match('./index.html')))
    );
    return;
  }

  // Cache-first for static logo/icons
  e.respondWith(
    caches.match(e.request).then((c) => c || fetch(e.request).then((r) => {
      if (r && r.status === 200 && r.type === 'basic') {
        const cp = r.clone();
        caches.open(CACHE_NAME).then((ca) => ca.put(e.request, cp));
      }
      return r;
    }).catch(() => caches.match('./index.html')))
  );
});
