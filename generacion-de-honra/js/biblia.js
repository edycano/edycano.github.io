/* =====================================================
   BIBLIA DENTRO DE LA APP — Generación de Honra
   - Texto: Reina Valera 1960 (data/biblia-rv1960.json)
   - Índice interactivo, búsqueda, plan de 365 días
   - Audio: audiolibros NTV (locales o desde GitHub Releases)
   ===================================================== */
(function () {
  'use strict';

  var DATOS_URL = 'data/biblia-rv1960.json';
  var AUDIO_URL = 'data/audio.json';
  var AUDIOLIBROS_URL = 'data/audiolibros.json';
  var AUDIO_BASE = 'audio/rv1960/'; // carpeta de los MP3, si se usa audio profesional
  var CLAVE_PLAN = 'gh-biblia-plan';
  var CLAVE_PERFIL = 'gh-biblia-perfil';

  var $ = function (id) { return document.getElementById(id); };
  var VISTAS = ['indice', 'libro', 'capitulo', 'versiculo'];

  var estado = {
    datos: null,
    plano: [],
    libro: 0,
    capitulo: 0,
    libroAbierto: 0,
    testamento: 'Antiguo Testamento',
    busqueda: '',
    cargado: false,
    abierta: false,
    vista: 'indice',
    versiculo: 0,
    seleccionInicial: false,
    audiolibros: [],
    indiceAudio: -1,
    indiceTemporizador: null,
    perfil: null,
    diaPlan: 1,

    audio: {
      modo: 'voz',          // 'archivo' | 'voz'
      estado: 'detenido',   // 'detenido' | 'sonando' | 'pausado'
      elementos: [],
      bases: [],
      total: 0,
      leidos: 0,
      temporizador: null,
      archivo: null,
      duracion: 0,
      cancelando: false,
      manifiesto: {},
      voz: null,
      voces: []
    }
  };

  /* ---------- utilidades ---------- */

  function quitarAcentos(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function slug(s) {
    return quitarAcentos(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  function diaDelAnio() {
    var hoy = new Date();
    var inicio = new Date(hoy.getFullYear(), 0, 0);
    return Math.floor((hoy - inicio) / 86400000);
  }

  function formatoTiempo(seg) {
    if (!isFinite(seg) || seg < 0) seg = 0;
    var m = Math.floor(seg / 60);
    var s = Math.floor(seg % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function duracionTexto(seg) {
    seg = Math.max(0, Math.round(seg || 0));
    var h = Math.floor(seg / 3600);
    var m = Math.round((seg % 3600) / 60);
    return h ? h + ' h ' + m + ' min' : m + ' min';
  }

  function esLocal() {
    var h = window.location.hostname.toLowerCase();
    return h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]' ||
      /^192\.168\./.test(h) || /^10\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h);
  }

  /* En local se usan los archivos descargados; en la web, los assets de GitHub Releases. */
  function fuenteAudio(lib) {
    if (esLocal() && lib.archivo) return lib.archivo;
    return lib.url || lib.archivo;
  }

  function libroActual() { return estado.datos.libros[estado.libro]; }
  function capActual() { return libroActual().capitulos[estado.capitulo]; }

  function setTestamento(nombre) {
    estado.testamento = nombre;
    Array.prototype.forEach.call(document.querySelectorAll('.biblia__tabs button'), function (b) {
      var activo = b.getAttribute('data-testamento') === nombre;
      b.classList.toggle('is-active', activo);
      b.setAttribute('aria-selected', activo ? 'true' : 'false');
    });
  }

  function diasLeidos() {
    try { return JSON.parse(localStorage.getItem(CLAVE_PLAN) || '[]'); }
    catch (e) { return []; }
  }

  function guardarDias(dias) {
    try { localStorage.setItem(CLAVE_PLAN, JSON.stringify(dias)); } catch (e) {}
  }

  function leerPerfil() {
    try {
      var p = JSON.parse(localStorage.getItem(CLAVE_PERFIL) || 'null');
      if (p && typeof p.nombre === 'string' && p.nombre.trim() &&
          typeof p.compromiso === 'string' && p.compromiso.trim()) return p;
    } catch (e) {}
    return null;
  }

  function guardarPerfil(perfil) {
    try { localStorage.setItem(CLAVE_PERFIL, JSON.stringify(perfil)); } catch (e) {}
  }

  /* ---------- carga y apertura/cierre ---------- */

  function etiquetaBoton(abierta) {
    $('biblia-abrir-txt').textContent = abierta ? 'Cerrar la Biblia' : 'Abrir la Biblia';
    $('biblia-abrir').setAttribute('aria-expanded', String(abierta));
  }

  /* Una sola vista visible: índice → libro → capítulo → versículo */
  function mostrarVista(nombre) {
    if (VISTAS.indexOf(nombre) === -1) nombre = 'indice';
    estado.vista = nombre;
    VISTAS.forEach(function (v) {
      var el = $('vista-' + v);
      if (el) el.hidden = v !== nombre;
    });
    var vista = $('vista-' + nombre);
    if (vista) vista.scrollTop = 0;
  }

  function actualizarFoldAudio() {
    var fold = $('biblia-audio-fold');
    if (!fold) return;
    var abierto = !$('biblia-audio').hidden;
    fold.textContent = abierto ? '▴' : '▾';
    fold.setAttribute('aria-label', abierto ? 'Plegar la sección de audio' : 'Desplegar la sección de audio');
  }

  function actualizarFoldPlan() {
    var fold = $('biblia-plan-fold');
    if (!fold) return;
    var abierto = !$('biblia-plan').hidden;
    fold.textContent = abierto ? '▴' : '▾';
    fold.setAttribute('aria-label', abierto ? 'Plegar el plan' : 'Desplegar el plan');
  }

  /* La flecha vive dentro del botón: no debe disparar la acción principal */
  function conectarFold(id, accion) {
    var el = $(id);
    if (!el) return;
    function activar(e) {
      e.preventDefault();
      e.stopPropagation();
      accion();
    }
    el.addEventListener('click', activar);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') activar(e);
    });
  }

  /* La flecha del botón de audio pliega o despliega sin tocar play/pausa */
  function alternarAudioPanel() {
    var panel = $('biblia-audio');
    if (!panel.hidden) {
      detenerAudio();
      panel.hidden = true;
      $('audiolibros').hidden = true;
      actualizarFoldAudio();
      actualizarBotonAudio();
      return;
    }
    cargar(function () {
      ocultarVistaBiblia();
      panel.hidden = false;
      $('biblia-estado').hidden = true;
      actualizarFoldAudio();
      $('biblia-audio-seccion').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* La flecha del botón de 365 hace lo mismo que el texto del botón */
  function alternarPlan() {
    var panel = $('biblia-plan');
    var boton = $('biblia-plan-btn');
    if (!panel.hidden) {
      panel.hidden = true;
      boton.setAttribute('aria-expanded', 'false');
      $('biblia-plan-txt').textContent = 'Plan en 1 año';
      actualizarFoldPlan();
      return;
    }
    cargar(function () {
      ocultarVistaBiblia();
      detenerAudio();
      $('biblia-audio').hidden = true;
      $('audiolibros').hidden = true;
      actualizarFoldAudio();
      panel.hidden = false;
      boton.setAttribute('aria-expanded', 'true');
      $('biblia-plan-txt').textContent = 'Cerrar el plan';
      actualizarFoldPlan();
      renderPlan();
      $('biblia-plan-seccion').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function cargar(despues) {
    if (estado.cargado) {
      if (despues) despues();
      return;
    }
    $('biblia-estado').textContent = 'Cargando la Biblia Reina Valera 1960…';
    $('biblia-estado').hidden = false;
    $('biblia-abrir').disabled = true;
    $('biblia-audio-btn').disabled = true;

    Promise.all([
      fetch(DATOS_URL).then(function (r) {
        if (!r.ok) throw new Error('No se pudo cargar ' + DATOS_URL);
        return r.json();
      }),
      fetch(AUDIO_URL).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
      fetch(AUDIOLIBROS_URL).then(function (r) { return r.ok ? r.json() : { libros: [] }; }).catch(function () { return { libros: [] }; })
    ])
      .then(function (respuestas) {
        estado.datos = respuestas[0];
        estado.audio.manifiesto = respuestas[1] || {};
        estado.audiolibros = (respuestas[2] && respuestas[2].libros) || [];
        estado.cargado = true;
        construirPlan();
        cargarVoces();
        renderAudiolibros();
        renderCapitulos();
        actualizarFoldAudio();
        actualizarFoldPlan();

        $('biblia-estado').hidden = true;
        $('biblia-abrir').disabled = false;
        $('biblia-audio-btn').disabled = false;
        if (despues) despues();
      })
      .catch(function (err) {
        $('biblia-estado').textContent = 'Error: ' + err.message;
        $('biblia-estado').hidden = false;
        $('biblia-abrir').disabled = false;
        $('biblia-audio-btn').disabled = false;
      });
  }

  function abrirBiblia() {
    if (estado.abierta) return;
    detenerAudio(); // cada sección se abre sola, sin audio de la otra
    estado.abierta = true;
    $('biblia-app').hidden = false;
    $('biblia-audio').hidden = true;
    $('audiolibros').hidden = true;
    $('biblia-plan').hidden = true;
    $('biblia-plan-btn').setAttribute('aria-expanded', 'false');
    $('biblia-plan-txt').textContent = 'Plan en 1 año';
    actualizarFoldPlan();
    actualizarFoldAudio();
    $('biblia-abrir').setAttribute('aria-expanded', 'true');
    $('biblia-estado').hidden = true;
    etiquetaBoton(true);

    if (!estado.seleccionInicial) {
      estado.seleccionInicial = true;
      var hoy = planoHoy();
      if (hoy.length) seleccionar(hoy[0].libro, hoy[0].capitulo, true, 'indice');
      else seleccionar(0, 0, true, 'indice');
      renderPlan();
    }
    mostrarVista('indice'); // siempre empieza por el índice
  }

  function cerrarBiblia() {
    estado.abierta = false;
    detenerAudio();
    $('biblia-app').hidden = true;
    $('biblia-audio').hidden = true;
    $('audiolibros').hidden = true;
    $('biblia-plan').hidden = true;
    $('biblia-plan-btn').setAttribute('aria-expanded', 'false');
    $('biblia-plan-txt').textContent = 'Plan en 1 año';
    actualizarFoldPlan();
    actualizarFoldAudio();
    $('biblia-abrir').setAttribute('aria-expanded', 'false');
    $('biblia-estado').textContent = 'Biblia cerrada. Pulsa «Abrir la Biblia» para volver a verla.';
    $('biblia-estado').hidden = false;
    etiquetaBoton(false);
  }

  function alternarBiblia() {
    if (estado.abierta) cerrarBiblia();
    else cargar(abrirBiblia);
  }

  /* El botón de audio muestra solo el reproductor, sin abrir el índice de la Biblia */
  function ocultarVistaBiblia() {
    estado.abierta = false;
    $('biblia-app').hidden = true;
    $('biblia-plan').hidden = true;
    $('biblia-plan-btn').setAttribute('aria-expanded', 'false');
    $('biblia-plan-txt').textContent = 'Plan en 1 año';
    actualizarFoldPlan();
    etiquetaBoton(false);
  }

  function audiolibroDelLibro(li) {
    for (var i = 0; i < estado.audiolibros.length; i++) {
      if (estado.audiolibros[i].indice === li) return estado.audiolibros[i];
    }
    return null;
  }

  /* El botón principal reproduce los archivos de audio (NTV), no la voz del navegador */
  function abrirEnAudio() {
    cargar(function () {
      ocultarVistaBiblia();
      $('biblia-audio').hidden = false;
      $('biblia-estado').hidden = true;
      actualizarFoldAudio();
      // Scroll a la tarjeta de audio (su botón queda visible, sin tapar la barra fija)
      $('biblia-audio-seccion').scrollIntoView({ behavior: 'smooth', block: 'start' });

      var r = $('audiolibro-reproductor');
      if (!estado.audiolibros.length || !r) {
        detenerAudio();
        $('audio-status').textContent =
          'No hay audiolibros disponibles en este momento.';
        actualizarBotonAudio();
        return;
      }

      // Prioriza el audiolibro del libro seleccionado; si no hay, el primero.
      var lib = audiolibroDelLibro(estado.libro) || estado.audiolibros[0];

      if (estado.indiceAudio === lib.indice) {
        if (r.paused) {
          var p = r.play();
          if (p && p.catch) p.catch(function (err) { falloPlay(err, lib); });
          $('audio-status').textContent = 'Reproduciendo audiolibro · ' + lib.nombre;
        } else {
          r.pause();
          $('audio-status').textContent = 'Audiolibro en pausa · ' + lib.nombre;
        }
      } else {
        limpiarAudio(); // corta la dramatización con voz si estuviera activa
        r.src = fuenteAudio(lib);
        r.playbackRate = parseFloat($('audio-velocidad').value || '1');
        estado.indiceAudio = lib.indice;
        var q = r.play();
        if (q && q.catch) q.catch(function (err) { falloPlay(err, lib); });
        $('audio-title').textContent = 'Audiolibro NTV · ' + lib.nombre;
        $('audio-status').textContent = 'Reproduciendo audiolibro · ' + lib.nombre;
        actualizarBarra(r.currentTime, r.duration || lib.segundos || 1, r.currentTime);
      }
      marcarAudiolibro();
      actualizarBotonAudio();
    });
  }

  function construirPlan() {
    var plano = [];
    estado.datos.libros.forEach(function (libro, li) {
      libro.capitulos.forEach(function (cap, ci) {
        plano.push({ libro: li, capitulo: ci, nombre: libro.nombre, num: cap.capitulo });
      });
    });
    var total = plano.length;
    var resultado = [];
    for (var dia = 0; dia < 365; dia++) {
      var ini = Math.floor(dia * total / 365);
      var fin = Math.floor((dia + 1) * total / 365);
      if (fin <= ini) fin = Math.min(ini + 1, total);
      resultado.push(plano.slice(ini, fin));
    }
    estado.plano = resultado;
  }

  function planoHoy() { return estado.plano[diaDelAnio() - 1] || []; }

  /* ---------- índice ---------- */

  function renderIndice() {
    var cont = $('biblia-index');
    cont.textContent = '';
    if (!estado.datos) return;

    var frag = document.createDocumentFragment();
    var ultimoGrupo = null;
    var q = quitarAcentos(estado.busqueda);

    estado.datos.libros.forEach(function (libro, li) {
      if (libro.testamento !== estado.testamento) return;
      if (q && quitarAcentos(libro.nombre).indexOf(q) === -1 && quitarAcentos(libro.clave).indexOf(q) === -1) return;

      if (libro.grupo !== ultimoGrupo) {
        var grupo = document.createElement('p');
        grupo.className = 'biblia__group';
        grupo.textContent = libro.grupo;
        frag.appendChild(grupo);
        ultimoGrupo = libro.grupo;
      }

      var boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'biblia__book' + (li === estado.libro ? ' is-active' : '');
      var nombre = document.createElement('span');
      nombre.textContent = libro.nombre;
      var cuenta = document.createElement('small');
      cuenta.textContent = libro.capitulos.length + ' cap.';
      boton.appendChild(nombre);
      boton.appendChild(cuenta);
      boton.addEventListener('click', function () { elegirLibro(li); });
      frag.appendChild(boton);
    });

    if (!frag.childNodes.length) {
      var vacio = document.createElement('p');
      vacio.className = 'biblia__estado';
      vacio.textContent = 'No se encontró ese libro.';
      frag.appendChild(vacio);
    }
    cont.appendChild(frag);
  }

  /* Paso 2: el libro elegido muestra solo sus capítulos */
  function elegirLibro(li) {
    if (!estado.datos) return;
    estado.libro = li;
    estado.libroAbierto = li;
    setTestamento(estado.datos.libros[li].testamento);
    renderIndice();
    renderCapitulos();
    mostrarVista('libro');
  }

  function renderCapitulos() {
    var cont = $('biblia-capitulos');
    if (!cont || !estado.datos) return;
    var libro = libroActual();
    $('libro-titulo').textContent = libro.nombre;
    cont.textContent = '';
    libro.capitulos.forEach(function (cap, ci) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = cap.capitulo;
      if (ci === estado.capitulo) b.className = 'is-active';
      b.setAttribute('aria-label', libro.nombre + ' ' + cap.capitulo);
      b.addEventListener('click', function () { seleccionar(estado.libro, ci); });
      cont.appendChild(b);
    });
  }

  /* ---------- lectura ---------- */

  function seleccionar(li, ci, sinScroll, vista) {
    if (!estado.datos) return;
    estado.libro = li;
    estado.capitulo = ci;
    estado.libroAbierto = li;
    estado.versiculo = 0;
    setTestamento(estado.datos.libros[li].testamento);
    detenerAudio();
    renderCapitulo();
    renderCapitulos();
    renderIndice();
    mostrarVista(vista || 'capitulo');
    if (!sinScroll) {
      var vistaEl = $('vista-' + estado.vista);
      if (vistaEl) vistaEl.scrollTop = 0;
    }
  }

  function renderCapitulo() {
    var libro = libroActual();
    var cap = capActual();
    $('biblia-testamento').textContent = libro.testamento + ' · ' + libro.grupo;
    $('biblia-titulo').textContent = libro.nombre + ' ' + cap.capitulo;
    $('biblia-anterior').disabled = estado.libro === 0 && estado.capitulo === 0;
    $('biblia-siguiente').disabled =
      estado.libro === estado.datos.libros.length - 1 &&
      estado.capitulo === libro.capitulos.length - 1;
    $('audio-title').textContent = 'Audio dramatizado · ' + libro.nombre + ' ' + cap.capitulo;

    var cont = $('biblia-versos');
    cont.textContent = '';
    var frag = document.createDocumentFragment();

    cap.versiculos.forEach(function (v, vi) {
      (v.titulos || []).forEach(function (t) {
        var h = document.createElement('p');
        h.className = 'biblia__subtitulo';
        h.textContent = t.texto;
        frag.appendChild(h);
      });
      var p = document.createElement('p');
      p.className = 'biblia__verso';
      p.setAttribute('data-verso', String(vi));
      p.setAttribute('role', 'button');
      p.setAttribute('tabindex', '0');
      p.setAttribute('aria-label', 'Ver versículo ' + v.versiculo);
      var sup = document.createElement('sup');
      sup.textContent = v.versiculo;
      var txt = document.createElement('span');
      txt.textContent = v.texto;
      p.appendChild(sup);
      p.appendChild(txt);
      frag.appendChild(p);
    });

    cont.appendChild(frag);
  }

  /* Paso 4: un solo versículo, sin el resto de la lista */
  function verVersiculo(vi) {
    var cap = capActual();
    var v = cap.versiculos[vi];
    if (!v) return;
    var libro = libroActual();
    estado.versiculo = vi;
    $('versiculo-titulo').textContent = libro.nombre + ' ' + cap.capitulo + ':' + v.versiculo;
    var cont = $('biblia-versiculo');
    cont.textContent = '';
    var sup = document.createElement('sup');
    sup.textContent = v.versiculo;
    var txt = document.createElement('span');
    txt.textContent = v.texto;
    cont.appendChild(sup);
    cont.appendChild(txt);
    mostrarVista('versiculo');
  }

  function mover(delta) {
    var li = estado.libro;
    var ci = estado.capitulo + delta;
    var libro = estado.datos.libros[li];
    if (ci < 0) {
      if (li === 0) return;
      li--;
      ci = estado.datos.libros[li].capitulos.length - 1;
    } else if (ci >= libro.capitulos.length) {
      if (li === estado.datos.libros.length - 1) return;
      li++;
      ci = 0;
    }
    seleccionar(li, ci);
  }

  /* ---------- plan de 365 días ---------- */

  /* Abre la sección de texto con la lectura elegida desde el plan */
  function irALectura(li, ci) {
    cargar(function () {
      abrirBiblia();
      seleccionar(li, ci);
      $('biblia').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function renderPlan() {
    if (!estado.cargado) return;
    var hoy = diaDelAnio();
    var dia = estado.diaPlan;
    var hechos = diasLeidos();

    // Progreso (visible siempre)
    var pct = hechos.length / 365 * 100;
    $('plan-progress').style.width = pct.toFixed(1) + '%';
    $('plan-progress').parentElement.setAttribute('aria-valuenow', Math.round(pct));
    $('plan-count').textContent = hechos.length + ' de 365 días';

    // Sin registro, las lecturas permanecen ocultas
    var registrado = !!estado.perfil;
    $('plan-registro').hidden = registrado;
    $('plan-perfil').hidden = !registrado;
    $('plan-contenido').hidden = !registrado;
    $('plan-hoy').hidden = !registrado;
    if (!registrado) return;

    $('plan-perfil-nombre').textContent = estado.perfil.nombre;
    $('plan-perfil-compromiso').textContent = '“' + estado.perfil.compromiso + '”';

    $('plan-dia').textContent = 'Día ' + dia + ' de 365' + (dia === hoy ? ' · Hoy' : '');
    $('plan-anterior').disabled = dia <= 1;
    $('plan-siguiente').disabled = dia >= 365;

    var lecturas = estado.plano[dia - 1] || [];
    var cont = $('plan-lecturas');
    cont.textContent = '';
    lecturas.forEach(function (ref) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = ref.nombre + ' ' + ref.num;
      b.addEventListener('click', function () { irALectura(ref.libro, ref.capitulo); });
      cont.appendChild(b);
    });

    var marcado = hechos.indexOf(dia) !== -1;
    $('plan-marcar').textContent = marcado ? '✓ Día ' + dia + ' leído (desmarcar)' : 'Marcar día ' + dia + ' como leído';
    $('plan-marcar').classList.toggle('biblia__btn--gold', marcado);
  }

  /* ---------- audio ---------- */

  function cargarVoces() {
    if (!('speechSynthesis' in window)) return;
    var todas = window.speechSynthesis.getVoices() || [];
    estado.audio.voces = todas.filter(function (v) { return /^es/i.test(v.lang); });
  }

  function textoCapitulo() {
    var libro = libroActual();
    var cap = capActual();
    var partes = [libro.nombre + ', capítulo ' + cap.capitulo + '.'];
    cap.versiculos.forEach(function (v) { partes.push(v.texto); });
    return partes.join(' ');
  }

  function dramatizar(texto) {
    var frases = texto.match(/[^.!?]+[.!?]+["»”]?|[^.!?]+$/g) || [texto];
    var salida = [];
    frases.forEach(function (frase) {
      var re = /("[^"]+"|«[^»]+»|“[^”]+”)/g;
      var ultimo = 0;
      var m;
      while ((m = re.exec(frase)) !== null) {
        if (m.index > ultimo) salida.push({ texto: frase.slice(ultimo, m.index), tipo: 'narracion' });
        salida.push({ texto: m[0], tipo: 'dialogo' });
        ultimo = m.index + m[0].length;
      }
      if (ultimo < frase.length) salida.push({ texto: frase.slice(ultimo), tipo: 'narracion' });
    });
    return salida.filter(function (x) { return x.texto.trim().length; });
  }

  function iconoPlay(sonando) {
    var activo = typeof sonando === 'boolean' ? sonando : audioSonando();
    $('audio-play').innerHTML = activo
      ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg>'
      : '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
    $('audio-play').setAttribute('aria-label', activo ? 'Pausar audio' : 'Reproducir audio');
    actualizarBotonAudio();
  }

  function audioSonando() {
    var r = $('audiolibro-reproductor');
    if (estado.indiceAudio >= 0 && r && !r.paused) return true;
    return estado.audio.estado === 'sonando';
  }

  /* Un clic rápido en pausa aborta play(): no debe mostrarse como error. */
  function falloPlay(err, lib) {
    if (err && err.name === 'AbortError') return;
    var r = $('audiolibro-reproductor');
    if (!r || r.paused) return;
    if (lib && estado.indiceAudio !== lib.indice) return;
    $('audio-status').textContent = 'No se pudo reproducir el audiolibro';
    iconoPlay();
  }

  function actualizarBotonAudio() {
    var boton = $('biblia-audio-btn');
    if (!boton) return;
    var sonando = audioSonando();
    var icono = $('biblia-audio-icono');
    var texto = $('biblia-audio-txt');
    if (icono) icono.textContent = sonando ? '❚❚' : '▶';
    if (texto) texto.textContent = sonando ? 'Pausar audio' : 'Biblia en audio';
    boton.classList.toggle('is-sonando', sonando);
    boton.setAttribute('aria-pressed', String(sonando));
    boton.setAttribute('aria-label', sonando ? 'Pausar audio' : 'Reproducir la Biblia en audio');
  }

  function actualizarBarra(leidos, total, segundos) {
    var pct = total ? Math.min(100, leidos / total * 100) : 0;
    $('audio-progress').style.width = pct.toFixed(1) + '%';
    $('audio-progress').parentElement.setAttribute('aria-valuenow', Math.round(pct));
    $('audio-time').textContent = formatoTiempo(segundos || 0);
  }

  function finAudio() {
    limpiarAudio();
    actualizarBarra(0, estado.audio.total || 1, 0);
    $('audio-status').textContent = 'Lectura terminada';
  }

  function limpiarAudio() {
    var a = estado.audio;
    if (a.temporizador) { clearInterval(a.temporizador); a.temporizador = null; }
    a.cancelando = true;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (a.archivo) {
      a.archivo.pause();
      try { a.archivo.currentTime = 0; } catch (e) {}
      a.archivo = null;
    }
    a.elementos = [];
    a.bases = [];
    a.leidos = 0;
    a.estado = 'detenido';
    iconoPlay(false);
    setTimeout(function () { a.cancelando = false; }, 0);
  }

  function detenerAudio() {
    detenerAudiolibro();
    limpiarAudio();
    actualizarBarra(0, 1, 0);
    $('audio-status').textContent = 'Listo para escuchar';
  }

  function pausarAudio() {
    var a = estado.audio;
    if (a.modo === 'archivo' && a.archivo) a.archivo.pause();
    else if ('speechSynthesis' in window) window.speechSynthesis.pause();
    if (a.temporizador) clearInterval(a.temporizador);
    a.temporizador = null;
    a.estado = 'pausado';
    iconoPlay(false);
    $('audio-status').textContent = 'En pausa';
  }

  function reanudarAudio() {
    var a = estado.audio;
    if (a.modo === 'archivo' && a.archivo) a.archivo.play();
    else if ('speechSynthesis' in window) window.speechSynthesis.resume();
    if (a.modo === 'voz') iniciarTemporizadorVoz();
    a.estado = 'sonando';
    iconoPlay(true);
    $('audio-status').textContent = a.modo === 'archivo' ? 'Reproduciendo audio dramatizado' : 'Dramatización con voz del navegador';
  }

  function iniciarTemporizadorVoz() {
    var a = estado.audio;
    if (a.temporizador) clearInterval(a.temporizador);
    var cps = 14 * parseFloat($('audio-velocidad').value || '1');
    var inicio = performance.now() - (a.leidos / cps) * 1000;
    a.temporizador = setInterval(function () {
      if (a.estado !== 'sonando') return;
      var estimado = Math.min(a.total, (performance.now() - inicio) / 1000 * cps);
      if (estimado > a.leidos) a.leidos = estimado;
      actualizarBarra(a.leidos, a.total, a.leidos / cps);
    }, 250);
  }

  function iniciarVoz() {
    var a = estado.audio;
    if (!('speechSynthesis' in window)) {
      $('audio-status').textContent = 'Tu navegador no admite lectura por voz';
      return;
    }
    var synth = window.speechSynthesis;
    synth.cancel();
    var velocidad = parseFloat($('audio-velocidad').value || '1');
    var texto = textoCapitulo();
    var fragmentos = dramatizar(texto); // siempre dramatizado
    var voz = a.voces[0] || null;
    var vozDialogo = a.voces.length > 1 ? a.voces[1] : voz;

    a.bases = [];
    var acumulado = 0;
    a.elementos = fragmentos.map(function (f, i) {
      a.bases.push(acumulado);
      acumulado += f.texto.length;
      var u = new SpeechSynthesisUtterance(f.texto);
      u.lang = 'es-ES';
      u.voice = f.tipo === 'dialogo' ? vozDialogo : voz;
      u.rate = velocidad * (f.tipo === 'dialogo' ? 1.08 : 1);
      u.pitch = f.tipo === 'dialogo' ? 1.28 : 1;
      u.onboundary = function (e) {
        a.leidos = a.bases[i] + (e.charIndex || 0);
        actualizarBarra(a.leidos, a.total, a.leidos / (14 * velocidad));
      };
      u.onend = function () {
        if (a.cancelando) return;
        if (i === fragmentos.length - 1) finAudio();
      };
      return u;
    });
    a.total = Math.max(1, acumulado);
    a.leidos = 0;
    a.modo = 'voz';
    a.estado = 'sonando';
    iconoPlay(true);
    $('audio-status').textContent = 'Dramatización (voces del navegador) · ' + fragmentos.length + ' fragmentos';
    actualizarBarra(0, a.total, 0);
    a.elementos.forEach(function (u) { synth.speak(u); });
    iniciarTemporizadorVoz();
  }

  function iniciarArchivo(url) {
    var a = estado.audio;
    var audio = new Audio(url);
    a.archivo = audio;
    a.modo = 'archivo';
    audio.preload = 'metadata';
    audio.addEventListener('loadedmetadata', function () { a.duracion = audio.duration || 0; });
    audio.addEventListener('timeupdate', function () {
      actualizarBarra(audio.currentTime, a.duracion || 1, audio.currentTime);
      a.leidos = audio.currentTime;
    });
    audio.addEventListener('ended', finAudio);
    audio.play().then(function () {
      a.estado = 'sonando';
      iconoPlay(true);
      $('audio-status').textContent = 'Reproduciendo audio dramatizado (archivo local)';
    }).catch(function () {
      $('audio-status').textContent = 'No se pudo reproducir el archivo de audio';
    });
  }

  function hablar() {
    var a = estado.audio;
    detenerAudiolibro();
    if (a.estado === 'sonando') { pausarAudio(); return; }
    if (a.estado === 'pausado' && (a.elementos.length || a.archivo)) { reanudarAudio(); return; }

    limpiarAudio();
    var libro = libroActual();
    var clave = slug(libro.clave) + '/' + capActual().capitulo;
    var entrada = estado.audio.manifiesto[clave];

    if (entrada) {
      var ruta = typeof entrada === 'string' ? entrada : AUDIO_BASE + clave + '.mp3';
      iniciarArchivo(ruta);
    } else {
      iniciarVoz();
    }
  }

  /* ---------- índice de audiolibros (NTV, solo en local) ---------- */

  /* El índice se abre al empezar el audio y se pliega solo unos segundos después */
  function setIndicePlegado(plegado) {
    var seccion = $('audiolibros');
    var lista = $('audiolibros-lista');
    var nota = $('audiolibros-nota');
    var toggle = $('audiolibros-toggle');
    if (!seccion || !lista) return;
    lista.hidden = plegado;
    if (nota) nota.hidden = plegado;
    if (toggle) {
      toggle.textContent = plegado ? 'Ver índice' : 'Ocultar índice';
      toggle.setAttribute('aria-expanded', String(!plegado));
      toggle.hidden = false;
    }
    seccion.classList.toggle('is-plegado', plegado);
  }

  function cancelarPliegueIndice() {
    if (estado.indiceTemporizador) {
      clearTimeout(estado.indiceTemporizador);
      estado.indiceTemporizador = null;
    }
  }

  function plegarIndice() {
    cancelarPliegueIndice();
    setIndicePlegado(true);
  }

  function mostrarIndiceTemporalmente() {
    if (!estado.audiolibros.length) return;
    var seccion = $('audiolibros');
    if (!seccion) return;
    cancelarPliegueIndice();
    renderAudiolibros();
    if (seccion.hidden) return;
    setIndicePlegado(false);
    estado.indiceTemporizador = setTimeout(plegarIndice, 6000);
  }

  function marcarAudiolibro() {
    var reproductor = $('audiolibro-reproductor');
    var sonando = reproductor && !reproductor.paused && estado.indiceAudio >= 0;
    Array.prototype.forEach.call(document.querySelectorAll('.audiolibros__item'), function (b) {
      var activo = parseInt(b.getAttribute('data-indice'), 10) === estado.indiceAudio;
      b.classList.toggle('is-activo', activo);
      var icono = b.querySelector('.audiolibros__icono');
      if (icono) icono.textContent = activo && sonando ? '❚❚' : '▶';
    });
    iconoPlay(); // el botón circular también muestra ❚❚ mientras suena el audiolibro
  }

  function detenerAudiolibro() {
    plegarIndice(); // al detener, el índice no debe quedar tapando el reproductor
    var r = $('audiolibro-reproductor');
    if (!r) return;
    r.pause();
    try { r.currentTime = 0; } catch (e) {}
    estado.indiceAudio = -1;
    marcarAudiolibro();
  }

  function reproducirAudiolibro(lib) {
    var r = $('audiolibro-reproductor');
    if (!r || !lib) return;

    // Segundo clic en el libro activo: pausa / reanuda.
    if (estado.indiceAudio === lib.indice && !r.paused) {
      r.pause();
      marcarAudiolibro();
      $('audio-status').textContent = 'Audiolibro en pausa · ' + lib.nombre;
      return;
    }

    var eraMismo = estado.indiceAudio === lib.indice;
    seleccionar(lib.indice, 0); // abre el mismo libro en el índice de la Biblia local
    if (!eraMismo) r.src = fuenteAudio(lib);
    r.playbackRate = parseFloat($('audio-velocidad').value || '1');
    estado.indiceAudio = lib.indice;

    var prom = r.play();
    if (prom && prom.catch) prom.catch(function (err) { falloPlay(err, lib); });
    $('audio-title').textContent = 'Audiolibro NTV · ' + lib.nombre;
    $('audio-status').textContent = 'Reproduciendo audiolibro · ' + lib.nombre;
    actualizarBarra(r.currentTime, r.duration || lib.segundos || 1, r.currentTime);
    marcarAudiolibro();
  }

  function renderAudiolibros() {
    var seccion = $('audiolibros');
    if (!seccion) return;
    // El índice solo se muestra dentro del panel de audio abierto
    seccion.hidden = $('biblia-audio').hidden;
    $('audiolibros-lista').hidden = false;
    $('audiolibros-toggle').hidden = false;

    if (!estado.audiolibros.length) {
      $('audiolibros-nota').textContent = 'No hay audiolibros registrados en data/audiolibros.json.';
      return;
    }

    $('audiolibros-nota').textContent = estado.audiolibros.length +
      ' libros con audio · Nueva Traducción Viviente dramatizada · El texto en pantalla es Reina Valera 1960.';
    var cont = $('audiolibros-lista');
    cont.textContent = '';
    estado.audiolibros.forEach(function (lib) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'audiolibros__item';
      b.setAttribute('data-indice', lib.indice);
      b.title = 'Abrir ' + lib.nombre + ' y escuchar el audiolibro';

      var icono = document.createElement('span');
      icono.className = 'audiolibros__icono';
      icono.textContent = '▶';
      var nombre = document.createElement('span');
      nombre.className = 'audiolibros__nombre';
      nombre.textContent = lib.nombre;
      var dur = document.createElement('span');
      dur.className = 'audiolibros__dur';
      dur.textContent = duracionTexto(lib.segundos);

      b.appendChild(icono);
      b.appendChild(nombre);
      b.appendChild(dur);
      b.addEventListener('click', function () { reproducirAudiolibro(lib); });
      cont.appendChild(b);
    });
    marcarAudiolibro();
  }

  function conectarReproductorLibro() {
    var r = $('audiolibro-reproductor');
    if (!r) return;
    r.addEventListener('timeupdate', function () {
      if (estado.indiceAudio < 0) return;
      var lib = null;
      estado.audiolibros.forEach(function (x) { if (x.indice === estado.indiceAudio) lib = x; });
      actualizarBarra(r.currentTime, r.duration || (lib && lib.segundos) || 1, r.currentTime);
    });
    r.addEventListener('pause', function () { marcarAudiolibro(); });
    r.addEventListener('play', function () { marcarAudiolibro(); });
    r.addEventListener('playing', function () { mostrarIndiceTemporalmente(); });
    r.addEventListener('ended', function () {
      estado.indiceAudio = -1;
      marcarAudiolibro();
      $('audio-status').textContent = 'Audiolibro terminado';
      actualizarBarra(0, 1, 0);
    });
  }

  /* ---------- eventos ---------- */

  function init() {
    if (!$('biblia')) return;

    $('biblia-abrir').addEventListener('click', alternarBiblia);
    $('biblia-audio-btn').addEventListener('click', abrirEnAudio);
    conectarFold('biblia-audio-fold', alternarAudioPanel);
    conectarFold('biblia-plan-fold', alternarPlan);

    $('libro-atras').addEventListener('click', function () {
      renderIndice();
      mostrarVista('indice');
    });
    $('capitulo-atras').addEventListener('click', function () {
      renderCapitulos();
      mostrarVista('libro');
    });
    $('versiculo-atras').addEventListener('click', function () { mostrarVista('capitulo'); });

    function abrirVersoDesde(e) {
      var p = e.target.closest ? e.target.closest('.biblia__verso') : null;
      if (!p) return null;
      if (e.type === 'keydown') {
        if (e.key !== 'Enter' && e.key !== ' ') return null;
        e.preventDefault();
      }
      return parseInt(p.getAttribute('data-verso'), 10);
    }
    $('biblia-versos').addEventListener('click', function (e) {
      var vi = abrirVersoDesde(e);
      if (vi !== null && !isNaN(vi)) verVersiculo(vi);
    });
    $('biblia-versos').addEventListener('keydown', function (e) {
      var vi = abrirVersoDesde(e);
      if (vi !== null && !isNaN(vi)) verVersiculo(vi);
    });

    $('biblia-buscar').addEventListener('input', function (e) {
      estado.busqueda = e.target.value;
      renderIndice();
    });

    Array.prototype.forEach.call(document.querySelectorAll('.biblia__tabs button'), function (btn) {
      btn.addEventListener('click', function () {
        setTestamento(btn.getAttribute('data-testamento'));
        renderIndice();
      });
    });

    $('biblia-anterior').addEventListener('click', function () { mover(-1); });
    $('biblia-siguiente').addEventListener('click', function () { mover(1); });

    $('audio-play').addEventListener('click', function () {
      var r = $('audiolibro-reproductor');
      if (estado.indiceAudio >= 0 && r) {
        if (r.paused) {
          var prom = r.play();
          if (prom && prom.catch) prom.catch(function () {});
          $('audio-status').textContent = 'Reproduciendo audiolibro';
        } else {
          r.pause();
          $('audio-status').textContent = 'Audiolibro en pausa';
        }
        marcarAudiolibro();
        actualizarBotonAudio();
        return;
      }
      hablar(); // solo cuando no hay audiolibro activo
      actualizarBotonAudio();
    });
    $('audio-stop').addEventListener('click', detenerAudio);
    $('audio-velocidad').addEventListener('change', function () {
      var valor = parseFloat(this.value || '1');
      var r = $('audiolibro-reproductor');
      if (estado.indiceAudio >= 0 && r) { r.playbackRate = valor; return; }
      if (estado.audio.estado !== 'detenido') { detenerAudio(); hablar(); }
      actualizarBotonAudio();
    });

    if ('speechSynthesis' in window) window.speechSynthesis.addEventListener('voiceschanged', cargarVoces);

    conectarReproductorLibro();
    $('audiolibros-toggle').addEventListener('click', function () {
      var lista = $('audiolibros-lista');
      var abrir = lista.hidden;
      cancelarPliegueIndice(); // si el usuario lo abre a mano, no se pliega solo
      setIndicePlegado(!abrir);
    });

    estado.perfil = leerPerfil();
    estado.diaPlan = diaDelAnio();

    $('biblia-plan-btn').addEventListener('click', alternarPlan);

    $('plan-registro').addEventListener('submit', function (e) {
      e.preventDefault();
      var nombre = $('plan-nombre').value.trim();
      var compromiso = $('plan-compromiso').value.trim();
      if (!nombre || !compromiso) return;
      estado.perfil = { nombre: nombre, compromiso: compromiso };
      guardarPerfil(estado.perfil);
      renderPlan();
    });

    $('plan-editar').addEventListener('click', function () {
      $('plan-nombre').value = estado.perfil ? estado.perfil.nombre : '';
      $('plan-compromiso').value = estado.perfil ? estado.perfil.compromiso : '';
      $('plan-registro').hidden = false;
      $('plan-perfil').hidden = true;
      $('plan-nombre').focus();
    });

    $('plan-anterior').addEventListener('click', function () {
      if (estado.diaPlan > 1) { estado.diaPlan--; renderPlan(); }
    });
    $('plan-siguiente').addEventListener('click', function () {
      if (estado.diaPlan < 365) { estado.diaPlan++; renderPlan(); }
    });

    $('plan-hoy').addEventListener('click', function () {
      estado.diaPlan = diaDelAnio();
      renderPlan();
      var lecturas = estado.plano[estado.diaPlan - 1] || [];
      if (lecturas.length) irALectura(lecturas[0].libro, lecturas[0].capitulo);
    });

    $('plan-marcar').addEventListener('click', function () {
      var dias = diasLeidos();
      var i = dias.indexOf(estado.diaPlan);
      if (i === -1) dias.push(estado.diaPlan);
      else dias.splice(i, 1);
      guardarDias(dias);
      renderPlan();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
