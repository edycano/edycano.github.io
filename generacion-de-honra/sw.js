/* =====================================================
   SERVICE WORKER — Generación de Honra (PWA)
   Cachea la landing, el texto de la Biblia y los iconos
   para que funcione instalada y sin conexión.
   ===================================================== */

var CACHE = 'generacion-honra-v48';
var V = '47';

/* Las versiones ?v= evitan que el caché HTTP sirva archivos viejos
   mientras se instala el service worker nuevo. claveCache() las quita
   después, así que todo se guarda con su URL limpia. */
var PRECACHE = [
  './?v=' + V,
  'index.html?v=' + V,
  'manifest.webmanifest?v=' + V,
  'css/styles.css?v=38',
  'js/contenido.js?v=7',
  'js/versiculo.js?v=2',
  'js/biblia.js?v=14',
  'js/main.js?v=17',
  'js/trivia.js?v=3',
  'data/trivia.json',
  'data/site.json?v=' + V,
  'data/audio.json?v=' + V,
  'data/audiolibros.json?v=' + V,
  'data/biblia-rv1960.json?v=' + V,
  'img/logo-gh.jpg',
  'img/adora1.jpg',
  'img/adora2.jpg',
  'img/adora3.jpg',
  'img/adora4.jpg',
  'img/adora5.jpg',
  'img/social-facebook.svg',
  'img/social-tiktok.svg',
  'img/social-youtube.svg',
  'img/social-instagram.svg',
  'img/icon-192.png',
  'img/icon-512.png',
  'img/icon-maskable-512.png',
  'img/apple-touch-icon.png'
];

// Conserva ?v= para que cada versión de un archivo tenga su propia entrada.
// Así un cambio de versión siempre descarga el archivo nuevo, aunque el service
// worker anterior siga controlando la página mientras se instala el nuevo.
function claveCache(url) {
  var u = new URL(url, self.location.href);
  var v = u.searchParams.get('v');
  u.search = '';
  if (v) u.searchParams.set('v', v);
  return u.href;
}

// Los JSON editables se leen siempre de la red: su clave no depende de la versión.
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
      // El service worker anterior pudo servir archivos viejos durante la
      // instalación. Aquí, ya sin él, se refrescan todos desde la red.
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
  // El panel de administración nunca se guarda en caché ni se sirve offline.
  // Así no puede filtrarse si antes se abrió desde la red local.
  if (/\/admin\.html$/.test(url.pathname)) return;
  if (url.pathname.indexOf('/api/') === 0) return;
  // Los audiolibros completos pesan varios GB: nunca se guardan en caché.
  if (url.pathname.indexOf('/audio/') === 0) return;

  // Las preguntas de la trivia también se refrescan solas; la copia en caché
  // solo sirve cuando no hay conexión.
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

  // data/site.json cambia desde el panel: siempre se lee de la red.
  // La copia en caché solo se usa si no hay conexión.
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
          // Respuestas de error (por ejemplo 502 sin servidor) también caen al caché.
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
