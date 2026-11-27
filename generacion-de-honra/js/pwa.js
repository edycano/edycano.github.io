/* =====================================================
   PWA — Generación de Honra
   Registra el service worker y muestra el botón de instalación
   cuando el navegador ofrece el evento beforeinstallprompt.
   ===================================================== */
(function () {
  'use strict';

  var boton = document.getElementById('pwa-instalar');
  var prompt = null;

  function yaInstalada() {
    return window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
  }

  function mostrarAyuda() {
    var vieja = document.querySelector('.pwa-toast');
    if (vieja) vieja.remove();
    var aviso = document.createElement('div');
    aviso.className = 'pwa-toast';
    aviso.setAttribute('role', 'status');
    aviso.textContent = 'En iPhone o iPad: pulsa Compartir y elige «Agregar a pantalla de inicio».';
    document.body.appendChild(aviso);
    setTimeout(function () { aviso.remove(); }, 6500);
  }

  /* --- service worker --- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js?v=36', { updateViaCache: 'none' })
        .then(function () { /* listo: la app queda disponible sin conexión */ })
        .catch(function (err) {
          if (window.console) console.warn('Service worker no registrado:', err);
        });
    });
  }

  /* --- instalación --- */
  if (!boton || yaInstalada()) return;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    prompt = e;
    boton.hidden = false;
  });

  boton.addEventListener('click', function () {
    if (prompt) {
      prompt.prompt();
      prompt.userChoice.then(function (resultado) {
        if (resultado.outcome === 'accepted' && window.console) {
          console.info('Generación de Honra instalada en el dispositivo');
        }
        prompt = null;
        boton.hidden = true;
      });
      return;
    }
    mostrarAyuda();
  });

  window.addEventListener('appinstalled', function () {
    boton.hidden = true;
  });

  // En Safari/iOS no existe beforeinstallprompt: mostramos la ayuda igualmente.
  var esiOS = /iP(hone|ad|od)/.test(navigator.platform) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (esiOS) boton.hidden = false;
})();
