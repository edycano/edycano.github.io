/* =====================================================
   TRIVIA BÍBLICA — preguntados por niveles
   Preguntas locales en data/trivia.json, sin servicios externos.
   ===================================================== */

(function () {
  'use strict';

  var BOTON = document.getElementById('trivia-abrir');
  var PANEL = document.getElementById('trivia-panel');
  var CONTENIDO = document.getElementById('trivia-contenido');
  var CERRAR = document.getElementById('trivia-cerrar');
  var MEDALLA_FAB = document.getElementById('trivia-medalla');
  var CLAVE = 'gh-trivia';

  if (!BOTON || !PANEL || !CONTENIDO || !CERRAR) return;

  var datos = null;
  var estado = {
    nivel: null,
    preguntas: [],
    indice: 0,
    aciertos: 0,
    respondido: false,
    restante: 0,
    temporizador: null,
    dia: ''
  };

  var MEDALLAS = {
    oro: { emoji: '🥇', orden: 3, nombre: 'oro' },
    plata: { emoji: '🥈', orden: 2, nombre: 'plata' },
    bronce: { emoji: '🥉', orden: 1, nombre: 'bronce' }
  };

  function escapar(texto) {
    return String(texto == null ? '' : texto).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function leerProgreso() {
    var guardado = { medallas: {}, mejores: {} };
    try {
      var raw = JSON.parse(localStorage.getItem(CLAVE) || '{}');
      if (raw && typeof raw === 'object') {
        guardado.medallas = raw.medallas && typeof raw.medallas === 'object' ? raw.medallas : {};
        guardado.mejores = raw.mejores && typeof raw.mejores === 'object' ? raw.mejores : {};
      }
    } catch (e) { /* Sin guardado: se empieza de cero. */ }
    return guardado;
  }

  function guardarProgreso(progreso) {
    try { localStorage.setItem(CLAVE, JSON.stringify(progreso)); } catch (e) { /* Almacenamiento bloqueado. */ }
  }

  function ordenMedalla(medalla) {
    return MEDALLAS[medalla] ? MEDALLAS[medalla].orden : 0;
  }

  function emojiMedalla(medalla) {
    return MEDALLAS[medalla] ? MEDALLAS[medalla].emoji : '○';
  }

  function medallaPor(aciertos, total) {
    if (!total) return null;
    var umbrales = (datos && datos.medallas) || {};
    var oro = typeof umbrales.oro === 'number' ? umbrales.oro : 1;
    var plata = typeof umbrales.plata === 'number' ? umbrales.plata : 0.85;
    var bronce = typeof umbrales.bronce === 'number' ? umbrales.bronce : 0.7;
    var proporcion = aciertos / total;
    if (proporcion >= oro) return 'oro';
    if (proporcion >= plata) return 'plata';
    if (proporcion >= bronce) return 'bronce';
    return null;
  }

  function mejorMedalla(progreso) {
    var mejor = null;
    Object.keys(progreso.medallas).forEach(function (id) {
      if (ordenMedalla(progreso.medallas[id]) > ordenMedalla(mejor)) mejor = progreso.medallas[id];
    });
    return mejor;
  }

  function actualizarMedallaFab() {
    if (!MEDALLA_FAB) return;
    var mejor = mejorMedalla(leerProgreso());
    MEDALLA_FAB.textContent = mejor ? MEDALLAS[mejor].emoji : '';
    MEDALLA_FAB.hidden = !mejor;
    BOTON.setAttribute('aria-label', mejor
      ? 'Abrir trivia bíblica. Tu mejor medalla es de ' + MEDALLAS[mejor].nombre
      : 'Abrir trivia bíblica');
  }

  function diaActual() {
    var ahora = new Date();
    var anio = ahora.getFullYear();
    var mes = ahora.getMonth() + 1;
    var dia = ahora.getDate();
    return {
      clave: anio + '-' + (mes < 10 ? '0' : '') + mes + '-' + (dia < 10 ? '0' : '') + dia,
      numero: Math.floor(Date.UTC(anio, mes - 1, dia) / 86400000)
    };
  }

  function hashTexto(texto) {
    var h = 2166136261;
    for (var i = 0; i < texto.length; i++) {
      h ^= texto.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function azarSemilla(semilla) {
    var a = semilla >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function ordenSemilla(lista, semilla) {
    var copia = lista.slice();
    var azar = azarSemilla(semilla);
    for (var i = copia.length - 1; i > 0; i--) {
      var j = Math.floor(azar() * (i + 1));
      var temporal = copia[i];
      copia[i] = copia[j];
      copia[j] = temporal;
    }
    return copia;
  }

  function mcd(a, b) {
    while (b) {
      var temporal = a % b;
      a = b;
      b = temporal;
    }
    return a;
  }

  function pasoRotacion(total) {
    var paso = (datos && datos.preguntasPorRonda) || 7;
    for (var p = Math.max(1, paso); p < total; p++) {
      if (mcd(p, total) === 1) return p;
    }
    return 1;
  }

  /* Banco fijo de 20 preguntas por nivel. Cada día avanzamos 7 posiciones en
     un orden estable: al ser 7 y 20 coprimos, dos días consecutivos nunca
     comparten pregunta y la misma combinación vuelve 20 días después. El orden
     de las 7 elegidas también se baraja con semilla de fecha, sin Math.random. */
  function preguntasDelDia(nivel) {
    var lista = nivel.preguntas || [];
    var cantidad = (datos && datos.preguntasPorRonda) || 7;
    if (lista.length <= cantidad) return lista.slice();
    var dia = diaActual();
    var posiciones = ordenSemilla(
      lista.map(function (_, i) { return i; }),
      hashTexto('banco-' + nivel.id + '-' + lista.length)
    );
    var paso = pasoRotacion(posiciones.length);
    var inicio = (hashTexto('inicio-' + nivel.id) + dia.numero * paso) % posiciones.length;
    var elegidas = [];
    for (var i = 0; i < cantidad; i++) {
      elegidas.push(lista[posiciones[(inicio + i) % posiciones.length]]);
    }
    return ordenSemilla(elegidas, hashTexto(nivel.id + '-' + dia.clave));
  }

  function detenerTemporizador() {
    if (estado.temporizador !== null) {
      clearInterval(estado.temporizador);
      estado.temporizador = null;
    }
  }

  function abrir() {
    PANEL.hidden = false;
    BOTON.setAttribute('aria-expanded', 'true');
    if (datos) renderInicio(); else cargar();
    CERRAR.focus();
  }

  function cerrar() {
    detenerTemporizador();
    PANEL.hidden = true;
    BOTON.setAttribute('aria-expanded', 'false');
    BOTON.focus();
  }

  function cargar() {
    CONTENIDO.innerHTML = '<p class="trivia__estado">Cargando preguntas…</p>';
    fetch('data/trivia.json', { cache: 'no-store' })
      .then(function (respuesta) {
        if (!respuesta.ok) throw new Error('HTTP ' + respuesta.status);
        return respuesta.json();
      })
      .then(function (json) {
        if (!json || !json.niveles || !json.niveles.length) throw new Error('Sin niveles');
        datos = json;
        renderInicio();
      })
      .catch(function () {
        CONTENIDO.innerHTML = '<p class="trivia__estado trivia__estado--error">No se pudieron cargar las preguntas.</p>' +
          '<div class="trivia__accion"><button class="trivia__btn" type="button" id="trivia-reintentar">Reintentar</button></div>';
        var reintentar = document.getElementById('trivia-reintentar');
        if (reintentar) reintentar.addEventListener('click', cargar);
      });
  }

  function renderInicio() {
    detenerTemporizador();
    estado.nivel = null;
    var progreso = leerProgreso();
    var porRonda = datos.preguntasPorRonda || 7;
    var dia = diaActual();
    var segundos = datos.segundosPorPregunta || 10;
    var niveles = datos.niveles || [];
    var tiempos = niveles.map(function (nivel) { return nivel.segundos || segundos; });
    var minSeg = tiempos.length ? Math.min.apply(null, tiempos) : segundos;
    var maxSeg = tiempos.length ? Math.max.apply(null, tiempos) : segundos;
    var rango = minSeg === maxSeg ? String(minSeg) : minSeg + '–' + maxSeg;

    var chips = niveles.map(function (nivel) {
      var medalla = progreso.medallas[nivel.id];
      return '<span class="trivia__medallaChip' + (medalla ? '' : ' trivia__medallaChip--vacia') + '">' +
        emojiMedalla(medalla) + ' ' + escapar(nivel.nombre) +
        (progreso.mejores[nivel.id] ? ' · ' + escapar(progreso.mejores[nivel.id]) + '/' + porRonda : '') +
        '</span>';
    }).join('');

    var botones = niveles.map(function (nivel) {
      var medalla = progreso.medallas[nivel.id];
      var detalle = nivel.descripcion || '';
      if (nivel.segundos && nivel.segundos !== segundos) {
        detalle += (detalle ? ' · ' : '') + nivel.segundos + ' s por pregunta';
      }
      var clase = 'trivia__nivel' + (nivel.id === 'experto' ? ' trivia__nivel--experto' : '');
      return '<button class="' + clase + '" type="button" data-nivel="' + escapar(nivel.id) + '">' +
        '<span class="trivia__nivelIcono">' + emojiMedalla(medalla) + '</span>' +
        '<span class="trivia__nivelTxt"><strong>' + escapar(nivel.nombre) + '</strong>' +
        '<small>' + escapar(detalle) + '</small></span>' +
        '<span class="trivia__flecha" aria-hidden="true">›</span>' +
        '</button>';
    }).join('');

    CONTENIDO.innerHTML =
      '<p class="trivia__intro">Responde ' + porRonda + ' preguntas, sube de nivel y gana una medalla. Cada ronda exige más precisión.</p>' +
      '<div class="trivia__medallas" aria-label="Tus medallas">' + chips + '</div>' +
      '<p class="trivia__label">Elige un nivel</p>' +
      '<div class="trivia__niveles">' + botones + '</div>' +
      '<p class="trivia__pie">Cada nivel tiene 20 preguntas: hoy (' + escapar(dia.clave) + ') te tocan ' + porRonda +
      ' distintas y mañana habrá otras. Tienes ' + rango + ' segundos por pregunta según el nivel. Tu progreso se guarda en este dispositivo.</p>';

    Array.prototype.forEach.call(CONTENIDO.querySelectorAll('[data-nivel]'), function (boton) {
      boton.addEventListener('click', function () { empezar(boton.getAttribute('data-nivel')); });
    });
  }

  function buscarNivel(id) {
    for (var i = 0; i < datos.niveles.length; i++) {
      if (datos.niveles[i].id === id) return datos.niveles[i];
    }
    return null;
  }

  function empezar(id) {
    var nivel = buscarNivel(id);
    if (!nivel || !nivel.preguntas || !nivel.preguntas.length) return;
    estado.nivel = nivel;
    estado.preguntas = preguntasDelDia(nivel);
    estado.dia = diaActual().clave;
    estado.indice = 0;
    estado.aciertos = 0;
    renderPregunta();
  }

  function renderPregunta() {
    detenerTemporizador();
    estado.respondido = false;
    var pregunta = estado.preguntas[estado.indice];
    var segundos = estado.nivel.segundos || datos.segundosPorPregunta || 10;
    estado.restante = segundos;

    var opciones = pregunta.opciones.map(function (opcion, indice) {
      return '<button class="trivia__opcion" type="button" data-opcion="' + indice + '">' +
        escapar(opcion) + '</button>';
    }).join('');

    CONTENIDO.innerHTML =
      '<div class="trivia__ronda">' +
      '<div class="trivia__rondaTop"><span>' + escapar(estado.nivel.nombre) + '</span>' +
      '<span>Pregunta ' + (estado.indice + 1) + ' de ' + estado.preguntas.length + '</span></div>' +
      '<div class="trivia__barra"><span id="trivia-tiempo-barra"></span></div>' +
      '<p class="trivia__tiempo" id="trivia-tiempo">' + segundos + ' s</p>' +
      '<h3 class="trivia__pregunta">' + escapar(pregunta.pregunta) + '</h3>' +
      '<div class="trivia__opciones">' + opciones + '</div>' +
      '<p class="trivia__feedback" id="trivia-feedback" aria-live="polite"></p>' +
      '<div class="trivia__accion" id="trivia-accion"></div>' +
      '</div>';

    Array.prototype.forEach.call(CONTENIDO.querySelectorAll('[data-opcion]'), function (boton) {
      boton.addEventListener('click', function () {
        responder(parseInt(boton.getAttribute('data-opcion'), 10));
      });
    });

    estado.temporizador = setInterval(function () {
      estado.restante -= 1;
      var barra = document.getElementById('trivia-tiempo-barra');
      var texto = document.getElementById('trivia-tiempo');
      if (barra) barra.style.width = Math.max(0, estado.restante / segundos * 100) + '%';
      if (texto) texto.textContent = Math.max(0, estado.restante) + ' s';
      if (estado.restante <= 0) responder(-1);
    }, 1000);
  }

  function responder(indice) {
    if (estado.respondido) return;
    estado.respondido = true;
    detenerTemporizador();

    var pregunta = estado.preguntas[estado.indice];
    var correcto = indice === pregunta.respuesta;
    if (correcto) estado.aciertos += 1;

    Array.prototype.forEach.call(CONTENIDO.querySelectorAll('[data-opcion]'), function (boton, i) {
      boton.disabled = true;
      if (i === pregunta.respuesta) boton.classList.add('trivia__opcion--correcta');
      else if (i === indice) boton.classList.add('trivia__opcion--incorrecta');
    });

    var feedback = document.getElementById('trivia-feedback');
    if (feedback) {
      var aviso = correcto ? '¡Correcto!' : (indice < 0 ? 'Se acabó el tiempo.' : 'Respuesta incorrecta.');
      var referencia = pregunta.referencia ? ' <span>(' + escapar(pregunta.referencia) + ')</span>' : '';
      feedback.innerHTML = aviso + ' Respuesta: <strong>' + escapar(pregunta.opciones[pregunta.respuesta]) + '</strong>' + referencia;
    }

    var accion = document.getElementById('trivia-accion');
    var ultima = estado.indice + 1 >= estado.preguntas.length;
    if (accion) {
      accion.innerHTML = '<button class="trivia__btn" type="button" id="trivia-siguiente">' +
        (ultima ? 'Ver resultado' : 'Siguiente pregunta') + '</button>';
      document.getElementById('trivia-siguiente').addEventListener('click', function () {
        if (ultima) terminar();
        else { estado.indice += 1; renderPregunta(); }
      });
    }
  }

  function terminar() {
    detenerTemporizador();
    var total = estado.preguntas.length;
    var medalla = medallaPor(estado.aciertos, total);
    var id = estado.nivel.id;
    var progreso = leerProgreso();

    if (medalla && ordenMedalla(medalla) > ordenMedalla(progreso.medallas[id])) {
      progreso.medallas[id] = medalla;
    }
    if (!progreso.mejores[id] || estado.aciertos > progreso.mejores[id]) {
      progreso.mejores[id] = estado.aciertos;
    }
    guardarProgreso(progreso);
    actualizarMedallaFab();

    var titulo = medalla ? '¡Medalla de ' + MEDALLAS[medalla].nombre + '!' : 'Ronda terminada';
    var icono = medalla ? MEDALLAS[medalla].emoji : '📖';
    var umbral = datos.medallas && typeof datos.medallas.bronce === 'number'
      ? datos.medallas.bronce : 0.7;
    var minimoBronce = Math.ceil(umbral * total);
    var mensaje = medalla
      ? 'Tu constancia está dando fruto. ¡Vuelve a intentarlo para mejorar tu medalla!'
      : 'Sigue practicando: con ' + minimoBronce + ' aciertos ya ganas medalla de bronce.';

    CONTENIDO.innerHTML =
      '<div class="trivia__resultado">' +
      '<div class="trivia__resultadoMedalla" aria-hidden="true">' + icono + '</div>' +
      '<h3 class="trivia__resultadoTitulo">' + titulo + '</h3>' +
      '<p class="trivia__resultadoPuntaje">' + estado.aciertos + ' de ' + total + ' respuestas correctas</p>' +
      '<p class="trivia__pie">Ronda del ' + escapar(estado.dia) + '. Vuelve mañana para ' + total + ' preguntas nuevas.</p>' +
      '<p class="trivia__intro">' + mensaje + '</p>' +
      '<div class="trivia__botones">' +
      '<button class="trivia__btn" type="button" id="trivia-repetir">Jugar de nuevo</button>' +
      '<button class="trivia__btn trivia__btn--ghost" type="button" id="trivia-niveles">Otros niveles</button>' +
      '</div></div>';

    document.getElementById('trivia-repetir').addEventListener('click', function () { empezar(id); });
    document.getElementById('trivia-niveles').addEventListener('click', renderInicio);
  }

  BOTON.addEventListener('click', function () {
    if (PANEL.hidden) abrir(); else cerrar();
  });
  CERRAR.addEventListener('click', cerrar);
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && !PANEL.hidden) cerrar();
  });

  actualizarMedallaFab();
})();
