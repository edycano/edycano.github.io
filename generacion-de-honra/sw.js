/* =====================================================
   SERVICE WORKER — Generación de Honra (PWA)
   Generado automáticamente por vite.config.js.
   No editar a mano: editar sw.template.js.
   ===================================================== */

var CACHE = 'generacion-honra-a5da172';
var V = 'a5da172';

var PRECACHE = [
  './?v=a5da172',
  'index.html?v=a5da172',
  'manifest.webmanifest?v=a5da172',
  'assets/adora1.DmcsXqYx.jpg?v=a5da172',
  'assets/adora2.CzbhY5jc.jpg?v=a5da172',
  'assets/adora3.BUxuH62w.jpg?v=a5da172',
  'assets/adora4.DQN3gyRg.jpg?v=a5da172',
  'assets/adora5.L1fo13nq.jpg?v=a5da172',
  'assets/app.BwfiTULb.js?v=a5da172',
  'assets/apple-touch-icon.C-zw0gNx.png?v=a5da172',
  'assets/icon-192.CFD10wMr.png?v=a5da172',
  'assets/index.C5Cf5M_N.css?v=a5da172',
  'assets/logo-gh.BNWhHDyp.jpg?v=a5da172',
  'assets/manifest.8Jpgdbjn.webmanifest?v=a5da172',
  'assets/social-facebook.D4y0sl4x.svg?v=a5da172',
  'assets/social-instagram.ANtfqGVm.svg?v=a5da172',
  'assets/social-tiktok.AtJoptYS.svg?v=a5da172',
  'assets/social-youtube.B1GOhosq.svg?v=a5da172',
  'data/trivia.json',
  'data/site.json?v=a5da172',
  'data/audio.json?v=a5da172',
  'data/audiolibros.json?v=a5da172',
  'data/biblia-rv1960.json?v=a5da172',
  'img/ED1.jpg?v=a5da172',
  'img/GH1.jpg?v=a5da172',
  'img/JOS1.jpg?v=a5da172',
  'img/PAND1.jpg?v=a5da172',
  'img/PASTOR1.jpg?v=a5da172',
  'img/adora1.jpg?v=a5da172',
  'img/adora2.jpg?v=a5da172',
  'img/adora3.jpg?v=a5da172',
  'img/adora4.jpg?v=a5da172',
  'img/adora5.jpg?v=a5da172',
  'img/apple-touch-icon.png?v=a5da172',
  'img/icon-192.png?v=a5da172',
  'img/icon-512.png?v=a5da172',
  'img/icon-maskable-512.png?v=a5da172',
  'img/logo-gh.jpg?v=a5da172',
  'img/social-facebook.svg?v=a5da172',
  'img/social-instagram.svg?v=a5da172',
  'img/social-tiktok.svg?v=a5da172',
  'img/social-youtube.svg?v=a5da172'
];

function claveCache(url) {
  var u = new URL(url, self.location.href);
  var v = u.searchParams.get('v');
  u.search = '';
  if (v) u.searchParams.set('v', v);
  return u.href;
}

var SITE_KEY = new URL('data/site.json', self.location.href).href;
var TRIVIA_KEY = new URL('data/trivia.json', self.location.href).href;

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) {
        return cache.addAll(PRECACHE.map(function (u) {
          return new Request(u, { cache: 'reload' });
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (nombres) {
        return Promise.all(nombres.filter(function (n) { return n !== CACHE; })
          .map(function (n) { return caches.delete(n); }));
      })
      .then(function () { return caches.open(CACHE); })
      .then(function (cache) {
        return Promise.all(PRECACHE.map(function (u) {
          return fetch(u, { cache: 'reload' }).then(function (res) {
            if (res && res.ok) return cache.put(claveCache(u), res.clone());
          }).catch(function () {});
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\/admin\.html$/.test(url.pathname)) return;
  if (url.pathname.indexOf('/api/') === 0) return;
  if (url.pathname.indexOf('/audio/') === 0) return;

  if (/\/data\/trivia\.json$/.test(url.pathname)) {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copia = res.clone();
          caches.open(CACHE).then(function (c) { c.put(TRIVIA_KEY, copia); });
        }
        return res;
      }).catch(function () {
        return caches.match(TRIVIA_KEY);
      })
    );
    return;
  }

  if (/\/data\/site\.json$/.test(url.pathname)) {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copia = res.clone();
          caches.open(CACHE).then(function (c) { c.put(SITE_KEY, copia); });
        }
        return res;
      }).catch(function () {
        return caches.match(SITE_KEY);
      })
    );
    return;
  }

  var clave = claveCache(req.url);

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(function (res) {
          if (res && res.ok) {
            var copia = res.clone();
            caches.open(CACHE).then(function (c) { c.put(clave, copia); });
            return res;
          }
          return caches.match(clave).then(function (r) {
            return r || caches.match(claveCache('index.html')) || res;
          });
        })
        .catch(function () {
          return caches.match(clave).then(function (r) {
            return r || caches.match(claveCache('index.html'));
          });
        })
    );
    return;
  }

  event.respondWith(
    caches.match(clave).then(function (guardado) {
      if (guardado) return guardado;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copia = res.clone();
          caches.open(CACHE).then(function (c) { c.put(clave, copia); });
        }
        return res;
      });
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data === 'saltar') self.skipWaiting();
});
