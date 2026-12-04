/* =====================================================
   SERVICE WORKER — Generación de Honra (PWA)
   Generado automáticamente por vite.config.js.
   No editar a mano: editar sw.template.js.
   ===================================================== */

var CACHE = 'generacion-honra-df2c6ea';
var V = 'df2c6ea';

var PRECACHE = [
  './?v=df2c6ea',
  'index.html?v=df2c6ea',
  'manifest.webmanifest?v=df2c6ea',
  'assets/adora1.DmcsXqYx.jpg?v=df2c6ea',
  'assets/adora2.CzbhY5jc.jpg?v=df2c6ea',
  'assets/adora3.BUxuH62w.jpg?v=df2c6ea',
  'assets/adora4.DQN3gyRg.jpg?v=df2c6ea',
  'assets/adora5.L1fo13nq.jpg?v=df2c6ea',
  'assets/app._gW1ubDC.js?v=df2c6ea',
  'assets/apple-touch-icon.C-zw0gNx.png?v=df2c6ea',
  'assets/icon-192.CFD10wMr.png?v=df2c6ea',
  'assets/index.C5Cf5M_N.css?v=df2c6ea',
  'assets/logo-gh.BNWhHDyp.jpg?v=df2c6ea',
  'assets/social-facebook.D4y0sl4x.svg?v=df2c6ea',
  'assets/social-instagram.ANtfqGVm.svg?v=df2c6ea',
  'assets/social-tiktok.AtJoptYS.svg?v=df2c6ea',
  'assets/social-youtube.B1GOhosq.svg?v=df2c6ea',
  'data/trivia.json',
  'data/site.json?v=df2c6ea',
  'data/audio.json?v=df2c6ea',
  'data/audiolibros.json?v=df2c6ea',
  'data/biblia-rv1960.json?v=df2c6ea',
  'img/ED1.jpg?v=df2c6ea',
  'img/GH1.jpg?v=df2c6ea',
  'img/JOS1.jpg?v=df2c6ea',
  'img/PAND1.jpg?v=df2c6ea',
  'img/PASTOR1.jpg?v=df2c6ea',
  'img/adora1.jpg?v=df2c6ea',
  'img/adora2.jpg?v=df2c6ea',
  'img/adora3.jpg?v=df2c6ea',
  'img/adora4.jpg?v=df2c6ea',
  'img/adora5.jpg?v=df2c6ea',
  'img/apple-touch-icon.png?v=df2c6ea',
  'img/icon-192.png?v=df2c6ea',
  'img/icon-512.png?v=df2c6ea',
  'img/icon-maskable-512.png?v=df2c6ea',
  'img/logo-gh.jpg?v=df2c6ea',
  'img/social-facebook.svg?v=df2c6ea',
  'img/social-instagram.svg?v=df2c6ea',
  'img/social-tiktok.svg?v=df2c6ea',
  'img/social-youtube.svg?v=df2c6ea'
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
