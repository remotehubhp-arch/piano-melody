/* Piano Melody Service Worker — app shell offline, cache-first cho asset */
const CACHE = 'piano-melody-v22';
const PRECACHE = [
  './', './index.html', './manifest.webmanifest',
  './css/fonts.css', './css/styles.css',
  './assets/logo.svg', './assets/favicon.svg',
  './assets/copyright/macxa-mark.svg', './assets/copyright/macxa-logo.svg',
  './assets/icons/icon-180.png', './assets/icons/icon-192.png', './assets/icons/icon-512.png', './assets/icons/icon-maskable-512.png',
  './assets/fonts/be-vietnam-pro-400-vi.woff2', './assets/fonts/be-vietnam-pro-400-latin.woff2',
  './assets/fonts/be-vietnam-pro-500-vi.woff2', './assets/fonts/be-vietnam-pro-500-latin.woff2',
  './assets/fonts/be-vietnam-pro-600-vi.woff2', './assets/fonts/be-vietnam-pro-600-latin.woff2',
  './assets/fonts/be-vietnam-pro-700-vi.woff2', './assets/fonts/be-vietnam-pro-700-latin.woff2',
  './assets/vendor/qrcode.min.js', './assets/vendor/html2canvas.min.js', './assets/vendor/jspdf.umd.min.js',
  './js/config.js', './js/icons.js', './js/bg.js', './js/utils.js', './js/data.js', './js/i18n.js', './js/charts.js', './js/parent.js', './js/reminders.js', './js/modals.js', './js/app.js',
  './js/pages/dashboard.js', './js/pages/students.js', './js/pages/fees.js', './js/pages/results.js',
  './js/pages/schedule.js', './js/pages/salary.js', './js/pages/users.js', './js/pages/settings.js', './js/pages/guide.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Điều hướng: ưu tiên mạng, dự phòng app shell khi offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put('./index.html', copy));
      return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }

  // Asset: cache-first, cập nhật nền.
  e.respondWith(caches.match(req).then(cached => {
    const network = fetch(req).then(res => {
      if (res.ok) caches.open(CACHE).then(c => c.put(req, res.clone()));
      return res;
    }).catch(() => cached);
    return cached || network;
  }));
});
