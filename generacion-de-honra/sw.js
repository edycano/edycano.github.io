/* =====================================================
   SERVICE WORKER — Generación de Honra (PWA)
   Generado automáticamente por vite.config.js.
   No editar a mano: editar sw.template.js.
   ===================================================== */

var CACHE = 'generacion-honra-5f33ed8';
var V = '5f33ed8';

var PRECACHE = [
  './?v=5f33ed8',
  'index.html?v=5f33ed8',
  'manifest.webmanifest?v=5f33ed8',
  'assets/adora1.DmcsXqYx.jpg?v=5f33ed8',
  'assets/adora2.CzbhY5jc.jpg?v=5f33ed8',
  'assets/adora3.BUxuH62w.jpg?v=5f33ed8',
  'assets/adora4.DQN3gyRg.jpg?v=5f33ed8',
  'assets/adora5.L1fo13nq.jpg?v=5f33ed8',
  'assets/app.4pfhgzQ0.js?v=5f33ed8',
  'assets/apple-touch-icon.C-zw0gNx.png?v=5f33ed8',
  'assets/icon-192.CFD10wMr.png?v=5f33ed8',
  'assets/index.C5Cf5M_N.css?v=5f33ed8',
  'assets/logo-gh.BNWhHDyp.jpg?v=5f33ed8',
  'assets/social-facebook.D4y0sl4x.svg?v=5f33ed8',
  'assets/social-instagram.ANtfqGVm.svg?v=5f33ed8',
  'assets/social-tiktok.AtJoptYS.svg?v=5f33ed8',
  'assets/social-youtube.B1GOhosq.svg?v=5f33ed8',
  'data/trivia.json',
  'data/site.json?v=5f33ed8',
  'data/audio.json?v=5f33ed8',
  'data/audiolibros.json?v=5f33ed8',
  'data/biblia-rv1960.json?v=5f33ed8',
  'img/ED1.jpg?v=5f33ed8',
  'img/GH1.jpg?v=5f33ed8',
  'img/JOS1.jpg?v=5f33ed8',
  'img/PAND1.jpg?v=5f33ed8',
  'img/PASTOR1.jpg?v=5f33ed8',
  'img/adora1.jpg?v=5f33ed8',
  'img/adora2.jpg?v=5f33ed8',
  'img/adora3.jpg?v=5f33ed8',
  'img/adora4.jpg?v=5f33ed8',
  'img/adora5.jpg?v=5f33ed8',
  'img/apple-touch-icon.png?v=5f33ed8',
  'img/icon-192.png?v=5f33ed8',
  'img/icon-512.png?v=5f33ed8',
  'img/icon-maskable-512.png?v=5f33ed8',
  'img/logo-gh.jpg?v=5f33ed8',
  'img/social-facebook.svg?v=5f33ed8',
  'img/social-instagram.svg?v=5f33ed8',
  'img/social-tiktok.svg?v=5f33ed8',
  'img/social-youtube.svg?v=5f33ed8'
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
