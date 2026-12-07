/* SW temporal: limpia caché antigua y se desactiva. */
self.addEventListener('install', function (event) {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return caches.delete(k); }));
    }).then(function () {
      return self.registration.unregister();
    }).then(function () {
      return self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    }).then(function (clients) {
      clients.forEach(function (client) {
        try { client.navigate(client.url); } catch (e) {}
      });
    })
  );
});

self.addEventListener('fetch', function (event) {
  event.respondWith(fetch(event.request).catch(function () { return caches.match(event.request); }));
});
