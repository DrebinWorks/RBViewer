// Hält den Programmcode offline verfügbar. Online wird immer die neueste Fassung geladen.
importScripts('js/version.js');

const CACHE = `rbviewer-${self.APP_VERSION}`;
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/version.js', 'js/app.js', 'js/i18n.js', 'js/store.js', 'js/pdf.js', 'js/viewer.js', 'js/export.js', 'js/search.js', 'js/theme.js', 'js/ui.js', 'js/lists.js', 'js/listviews.js', 'js/notes.js', 'js/collection.js', 'js/backup.js', 'js/awake.js',
  'vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs', 'vendor/pdf-lib.min.js',
  'icons/icon-180.png', 'icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

// Räumt Zwischenspeicher früherer Versionen weg (nur eigene, die Adresse kann geteilt sein).
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key !== CACHE && (key === 'realbooks-shell' || key.startsWith('rbviewer-'))) await caches.delete(key);
  }
  await self.clients.claim();
})()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request, { cache: 'no-cache', signal: AbortSignal.timeout(4000) });
      if (response.ok) cache.put(request, response.clone());
      return response;
    } catch (error) {
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      throw error;
    }
  })());
});
