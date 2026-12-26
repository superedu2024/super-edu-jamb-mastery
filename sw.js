/* =============================================================================
   sw.js — offline support.

   Strategy, chosen deliberately:
     * The application shell (HTML, CSS, JS) uses network-first. A student who
       is online always gets the newest version, so a fix reaches them on the
       next visit rather than being trapped behind a stale cache. If the network
       fails, the cached copy is served.
     * The question bank also uses network-first, for the same reason: updating
       data/biology.json must actually update what students see.
     * Images use cache-first, since they rarely change and are the heaviest
       part of the download.

   Bumping CACHE_VERSION publishes a new cache and clears the old one.
   ============================================================================= */

const CACHE_VERSION = 'super-edu-v1';
const SHELL = [
  './', './index.html', './css/styles.css',
  './js/storage.js', './js/ui.js', './js/questions.js', './js/practice.js',
  './js/exam.js', './js/results.js', './js/dashboard.js', './js/app.js',
  './data/syllabus.json', './data/biology.json', './data/chemistry.json',
  './data/notes-biology.json', './data/notes-chemistry.json',
  './assets/logo.png', './assets/icons/icon-192.png', './manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then(cache => cache.addAll(SHELL).catch(err => {
        // One missing file must not abort the whole installation.
        console.warn('Some files could not be pre-cached.', err);
      }))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;     // never touch third-party requests

  const isImage = /\.(png|jpe?g|svg|webp|ico)$/i.test(url.pathname);

  if (isImage) {
    event.respondWith(
      caches.match(request).then(hit => hit || fetch(request).then(response => {
        const copy = response.clone();
        caches.open(CACHE_VERSION).then(c => c.put(request, copy));
        return response;
      }))
    );
    return;
  }

  // Network first for everything else, falling back to the cache when offline.
  event.respondWith(
    fetch(request)
      .then(response => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then(c => c.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request).then(hit => hit || caches.match('./index.html')))
  );
});
