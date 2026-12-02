/* =====================================================
   SERVICE WORKER — Generación de Honra (PWA)
   Generado automáticamente por vite.config.js.
   No editar a mano: editar sw.template.js.
   ===================================================== */

var CACHE = 'generacion-honra-f3535cb';
var V = 'f3535cb';

var PRECACHE = [
  './?v=f3535cb',
  'index.html?v=f3535cb',
  'manifest.webmanifest?v=f3535cb',
  'assets/adora1.DmcsXqYx.jpg?v=f3535cb',
  'assets/adora2.CzbhY5jc.jpg?v=f3535cb',
  'assets/adora3.BUxuH62w.jpg?v=f3535cb',
  'assets/adora4.DQN3gyRg.jpg?v=f3535cb',
  'assets/adora5.L1fo13nq.jpg?v=f3535cb',
  'assets/app.D20Wugbk.js?v=f3535cb',
  'assets/apple-touch-icon.C-zw0gNx.png?v=f3535cb',
  'assets/icon-192.CFD10wMr.png?v=f3535cb',
  'assets/index.BH8Hbhmc.css?v=f3535cb',
  'assets/logo-gh.BNWhHDyp.jpg?v=f3535cb',
  'assets/manifest.8Jpgdbjn.webmanifest?v=f3535cb',
  'assets/social-facebook.D4y0sl4x.svg?v=f3535cb',
  'assets/social-instagram.ANtfqGVm.svg?v=f3535cb',
  'assets/social-tiktok.AtJoptYS.svg?v=f3535cb',
  'assets/social-youtube.B1GOhosq.svg?v=f3535cb',
  'data/trivia.json',
  'data/site.json?v=f3535cb',
  'data/audio.json?v=f3535cb',
  'data/audiolibros.json?v=f3535cb',
  'data/biblia-rv1960.json?v=f3535cb',
  'img/ED1.jpg?v=f3535cb',
  'img/GH1.jpg?v=f3535cb',
  'img/JOS1.jpg?v=f3535cb',
  'img/PAND1.jpg?v=f3535cb',
  'img/PASTOR1.jpg?v=f3535cb',
  'img/adora1.jpg?v=f3535cb',
  'img/adora2.jpg?v=f3535cb',
  'img/adora3.jpg?v=f3535cb',
  'img/adora4.jpg?v=f3535cb',
  'img/adora5.jpg?v=f3535cb',
  'img/apple-touch-icon.png?v=f3535cb',
  'img/icon-192.png?v=f3535cb',
  'img/icon-512.png?v=f3535cb',
  'img/icon-maskable-512.png?v=f3535cb',
  'img/logo-gh.jpg?v=f3535cb',
  'img/social-facebook.svg?v=f3535cb',
  'img/social-instagram.svg?v=f3535cb',
  'img/social-tiktok.svg?v=f3535cb',
  'img/social-youtube.svg?v=f3535cb'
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
