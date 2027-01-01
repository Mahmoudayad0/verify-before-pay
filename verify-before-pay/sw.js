/* Verify Before Pay service worker — offline checker.
   Core shell precached; language files cached at runtime when first used,
   so the 51 languages never bloat the initial download. */
var CACHE = 'vbp-v1';
var CORE = [
  './', './index.html', './styles.css', './app.js', './checker.js',
  './manifest.json', './favicon.svg',
  './icons/icon-192.png', './icons/icon-512.png',
  './langs/ar.json', './langs/en.json',
  './privacy.html', './terms.html', './report.html'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); })
    .then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request).then(function (cached) {
      var network = fetch(e.request).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return res;
      }).catch(function () { return cached; });
      // Language files & pages: cache-first (instant, offline). Others: stale-while-revalidate.
      return cached || network;
    })
  );
});
