/* =====================================================
   VERSÍCULO DEL DÍA — Generación de Honra
   Toma un versículo al azar de la Biblia RVR1960 incluida
   en el proyecto. La semilla es la fecha (año-mes-día),
   así que el versículo es el mismo todo el día y cambia
   automáticamente cada amanecer.
   ===================================================== */

(function () {
  'use strict';

  var BIBLIA_URL = 'data/biblia-rv1960.json';
  var RESPALDO = {
    texto: '«A los que me honran, yo los honraré»',
    referencia: '— 1 Samuel 2:30'
  };

  var bloque = document.getElementById('versiculo-semanal');
  var referencia = document.getElementById('versiculo-referencia');

  if (!bloque || !referencia) return;

  /* Fecha local: el versículo cambia a medianoche del día en curso. */
  function claveDelDia(fecha) {
    var anio = fecha.getFullYear();
    var mes = ('0' + (fecha.getMonth() + 1)).slice(-2);
    var dia = ('0' + fecha.getDate()).slice(-2);
    return anio + '-' + mes + '-' + dia;
  }

  /* Generador determinista: la misma semilla da siempre el mismo número. */
  function semilla(texto) {
    var h = 1779033703 ^ texto.length;
    for (var i = 0; i < texto.length; i++) {
      h = Math.imul(h ^ texto.charCodeAt(i), 3432918353);
      h = h << 13 | h >>> 19;
    }
    return function () {
      h = Math.imul(h ^ h >>> 16, 2246822507);
      h = Math.imul(h ^ h >>> 13, 3266489909);
      h = (h ^= h >>> 16) >>> 0;
      return h / 4294967296;
    };
  }

  /* Lista plana de versículos con su referencia. Se descartan los
     extremadamente cortos o largos para que se lean bien en la sección. */
  function reunirVersiculos(datos) {
    var lista = [];
    (datos.libros || []).forEach(function (libro) {
      (libro.capitulos || []).forEach(function (capitulo) {
        (capitulo.versiculos || []).forEach(function (v) {
          var texto = String(v.texto || '').trim();
          if (texto.length < 25 || texto.length > 420) return;
          lista.push({
            texto: texto,
            referencia: '— ' + libro.nombre + ' ' + capitulo.capitulo + ':' + v.versiculo
          });
        });
      });
    });
    return lista;
  }

  function pintar(verso) {
    bloque.textContent = verso.texto;
    referencia.textContent = verso.referencia;
  }

  function elegir() {
    var hoy = claveDelDia(new Date());
    var clave = 'gh-versiculo-' + hoy;
    var cache = null;
    try { cache = JSON.parse(localStorage.getItem(clave) || 'null'); } catch (e) {}

    if (cache && cache.texto && cache.referencia) {
      pintar(cache);
      return;
    }

    fetch(BIBLIA_URL)
      .then(function (r) {
        if (!r.ok) throw new Error('Biblia no disponible');
        return r.json();
      })
      .then(function (datos) {
        var versos = reunirVersiculos(datos);
        if (!versos.length) throw new Error('Sin versículos');
        var aleatorio = semilla(hoy)();
        var elegido = versos[Math.floor(aleatorio * versos.length)];
        pintar(elegido);
        try { localStorage.setItem(clave, JSON.stringify(elegido)); } catch (e) {}
      })
      .catch(function () { pintar(RESPALDO); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', elegir);
  } else {
    elegir();
  }
})();
