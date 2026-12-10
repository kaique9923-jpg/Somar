// Service worker do Somar: guarda o app inteiro no cache para funcionar offline.
// Ao mudar qualquer arquivo do app, aumente VERSION para os aparelhos baixarem a nova versão.
const VERSION = 'somar-v2';
const ASSETS = [
  './',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon.svg',
  './assets/icons/maskable-512.png',
  './assets/icons/maskable.svg',
  './css/base.css',
  './css/components.css',
  './css/tokens.css',
  './js/app.js',
  './js/loader.js',
  './js/components/pickers.js',
  './js/components/sheet.js',
  './js/components/toast.js',
  './js/models/accounts.js',
  './js/models/categories.js',
  './js/models/profiles.js',
  './js/models/tags.js',
  './js/models/transactions.js',
  './js/router.js',
  './js/shell.js',
  './js/state.js',
  './js/store/db.js',
  './js/store/migrations.js',
  './js/store/seed.js',
  './js/utils/dates.js',
  './js/utils/dom.js',
  './js/utils/ids.js',
  './js/utils/money.js',
  './js/views/accounts.js',
  './js/views/categories.js',
  './js/views/dashboard.js',
  './js/views/profile.js',
  './js/views/settings.js',
  './js/views/transaction-form.js',
  './js/views/transactions.js',
  './manifest.webmanifest',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

// Cache primeiro; se não estiver no cache, busca na rede e guarda.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => (req.mode === 'navigate' ? caches.match('./') : Response.error()));
    }),
  );
});
