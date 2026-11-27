/* Generación de Honra — interacciones mínimas (sin dependencias) */

(() => {
  'use strict';

  /* ---------- Nav: fondo sólido al hacer scroll ---------- */
  const nav = document.getElementById('nav');
  const onScroll = () => {
    nav.classList.toggle('nav--solid', window.scrollY > 40);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Menú móvil ---------- */
  const burger = document.getElementById('navBurger');
  const links = document.getElementById('navLinks');

  const closeMenu = () => {
    links.classList.remove('nav__links--open');
    burger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };

  burger.addEventListener('click', () => {
    const open = links.classList.toggle('nav__links--open');
    burger.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  });

  links.querySelectorAll('a').forEach((a) =>
    a.addEventListener('click', closeMenu)
  );

  /* ---------- Accesos directos a la Biblia (texto y audio) ---------- */
  // Los botones de biblia.js quedan deshabilitados mientras carga el JSON;
  // esperamos como máximo 6 s para no perder el clic del usuario.
  const pulsarCuandoListo = (id, accion) => {
    const boton = document.getElementById(id);
    if (!boton) return;
    let intentos = 0;
    const intentar = () => {
      if (!boton.disabled) { accion(boton); return; }
      if (intentos++ < 60) setTimeout(intentar, 100);
    };
    intentar();
  };

  const accesoTexto = document.querySelector('[data-biblia="texto"]');
  if (accesoTexto) {
    accesoTexto.addEventListener('click', () => {
      // Si ya está abierta, solo desplazarnos; no la cerramos.
      pulsarCuandoListo('biblia-abrir', (b) => {
        if (b.getAttribute('aria-expanded') !== 'true') b.click();
      });
    });
  }

  const accesoAudio = document.querySelector('[data-biblia="audio"]');
  if (accesoAudio) {
    accesoAudio.addEventListener('click', () => {
      pulsarCuandoListo('biblia-audio-btn', (b) => b.click());
    });
  }

  /* ---------- Cinta de videos: giro continuo hacia la izquierda + flechas ---------- */
  const ribbon = document.getElementById('videoRibbon');
  const prevBtn = document.getElementById('vidPrev');
  const nextBtn = document.getElementById('vidNext');

  if (ribbon && prevBtn && nextBtn) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const VELOCIDAD = 26;       // px por segundo, movimiento constante
    const PAUSA_USUARIO = 4000; // ms de pausa tras interactuar

    const step = () => {
      const card = ribbon.querySelector('.video');
      return card ? card.getBoundingClientRect().width + 18 : 320;
    };

    let puntoRetorno = 0;
    let hoverPaused = false;
    let focusPaused = false;
    let reanudarA = 0;
    let autoTimer = null;
    let lastTime = 0;
    let preparando = false;
    let reproduciendo = false;

    /* Duplica la cinta una sola vez: al llegar al final se retrocede
       exactamente un bloque y el giro no da un salto visible. */
    function prepararCinta() {
      if (preparando || ribbon.querySelector('.video--clone')) return;
      const originales = Array.prototype.slice.call(ribbon.children)
        .filter((el) => !el.classList.contains('video--clone'));
      if (!originales.length) return;

      preparando = true;
      originales.forEach((original) => {
        const clon = original.cloneNode(true);
        clon.classList.add('video--clone');
        clon.setAttribute('aria-hidden', 'true');
        clon.setAttribute('inert', '');
        ribbon.appendChild(clon);
      });
      medirRetorno();
      preparando = false;
    }

    function medirRetorno() {
      const primera = ribbon.querySelector('.video:not(.video--clone)');
      const clon = ribbon.querySelector('.video--clone');
      puntoRetorno = primera && clon ? clon.offsetLeft - primera.offsetLeft : 0;
    }

    const pausado = () =>
      reproduciendo || hoverPaused || focusPaused || document.hidden || Date.now() < reanudarA;

    function tick() {
      const t = performance.now();
      if (!lastTime) lastTime = t;
      const dt = Math.min((t - lastTime) / 1000, 0.05);
      lastTime = t;

      if (pausado()) return;
      const rect = ribbon.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;
      ribbon.scrollLeft += VELOCIDAD * dt;
      if (puntoRetorno > 0) {
        if (ribbon.scrollLeft >= puntoRetorno) ribbon.scrollLeft -= puntoRetorno;
      } else {
        const max = ribbon.scrollWidth - ribbon.clientWidth;
        if (max > 0 && ribbon.scrollLeft >= max) ribbon.scrollLeft = 0;
      }
    }

    function startAuto() {
      if (reducedMotion || autoTimer !== null) return;
      lastTime = 0;
      autoTimer = setInterval(tick, 32);
    }

    function stopAuto() {
      if (autoTimer !== null) clearInterval(autoTimer);
      autoTimer = null;
      lastTime = 0;
    }

    function pausarTemporal() { reanudarA = Date.now() + PAUSA_USUARIO; }

    function mover(delta) {
      pausarTemporal();
      ribbon.scrollBy({ left: delta * step(), behavior: 'auto' });
    }

    /* Al reproducir: se congela el giro y el video activo queda centrado. */
    function centrarVideo(card) {
      if (!card) return;
      const actual =
        card.getBoundingClientRect().left - ribbon.getBoundingClientRect().left + ribbon.scrollLeft;
      const destino = Math.max(0, Math.min(
        actual + card.offsetWidth / 2 - ribbon.clientWidth / 2,
        ribbon.scrollWidth - ribbon.clientWidth
      ));
      ribbon.scrollTo({ left: destino, behavior: 'smooth' });
    }

    /* YouTube avisa por postMessage cuando el reproductor cambia de estado. */
    function alMensajeVideo(e) {
      const origen = e.origin || '';
      if (origen.indexOf('youtube') === -1) return;
      let datos;
      try { datos = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; }
      catch (err) { return; }
      if (!datos || datos.event !== 'onStateChange' || !e.source) return;

      const frame = Array.prototype.slice.call(ribbon.querySelectorAll('iframe'))
        .find((f) => f.contentWindow === e.source);
      if (!frame) return;
      const card = frame.closest('.video');
      if (!card) return;

      if (datos.info === 1) {                 // empezó a reproducirse
        reproduciendo = true;
        centrarVideo(card);
      } else if (datos.info === 0 || datos.info === 2) { // terminó o se pausó
        reproduciendo = false;
        reanudarA = Date.now() + (datos.info === 0 ? 1200 : PAUSA_USUARIO);
        if (puntoRetorno > 0 && ribbon.scrollLeft >= puntoRetorno) {
          ribbon.scrollLeft -= puntoRetorno;
        }
      }
    }
    window.addEventListener('message', alMensajeVideo);

    /* Facebook no envía ese aviso: al tocar su recuadro hacemos lo mismo. */
    ribbon.addEventListener('pointerdown', (e) => {
      const frame = e.target.closest && e.target.closest('.video__frame--fbvideo');
      if (!frame) return;
      reproduciendo = true;
      centrarVideo(frame.closest('.video'));
    });

    document.addEventListener('pointerdown', (e) => {
      if (reproduciendo && !ribbon.contains(e.target)) {
        reproduciendo = false;
        reanudarA = Date.now() + PAUSA_USUARIO;
      }
    });

    prepararCinta();

    prevBtn.addEventListener('click', () => mover(-1));
    nextBtn.addEventListener('click', () => mover(1));

    ribbon.addEventListener('mouseenter', () => { hoverPaused = true; });
    ribbon.addEventListener('mouseleave', () => { hoverPaused = false; });
    ribbon.addEventListener('focusin', () => { focusPaused = true; });
    ribbon.addEventListener('focusout', () => { focusPaused = false; });

    // Cualquier gesto del usuario detiene el giro unos segundos.
    ['touchstart', 'wheel', 'pointerdown', 'keydown'].forEach((ev) =>
      ribbon.addEventListener(ev, pausarTemporal, { passive: true })
    );

    window.addEventListener('resize', medirRetorno, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopAuto();
      else startAuto();
    });

    // contenido.js puede repintar la cinta desde site.json: vuelve a prepararla.
    if ('MutationObserver' in window) {
      new MutationObserver(() => { prepararCinta(); medirRetorno(); })
        .observe(ribbon, { childList: true });
    }

    // El tick comprueba por sí mismo si la cinta está a la vista.
    startAuto();
  }

  /* ---------- Hero: todos los textos se difuminan para lucir las fotos ---------- */
  const hero = document.querySelector('.hero');

  if (hero && document.querySelectorAll('.hero__slide').length) {
    let visible = true;
    // Los textos se ven al entrar; después se difuminan solos.
    let visibleHasta = Date.now() + 5000;

    // Solo cambia la clase cuando el estado cambia de verdad (evita parpadeos)
    const ponerVisible = (s) => {
      if (s === visible) return;
      visible = s;
      hero.classList.toggle('hero--dim', !s);
    };

    const actualizar = () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        ponerVisible(true);
        return;
      }
      ponerVisible(Date.now() < visibleHasta);
    };

    const activar = (ms) => {
      visibleHasta = Date.now() + ms;
      actualizar();
    };

    // En el celular no hay mousemove: cualquier toque devuelve los textos
    window.addEventListener('mousemove', () => activar(1500));
    window.addEventListener('wheel', () => activar(2500), { passive: true });
    window.addEventListener('touchstart', () => activar(3000), { passive: true });
    window.addEventListener('touchmove', () => activar(2500), { passive: true });

    setInterval(actualizar, 200);
    actualizar();
  }

  /* ---------- Aparición de secciones (IntersectionObserver) ---------- */
  const reveals = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal--visible');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.15 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('reveal--visible'));
  }

  /* ---------- Enlaces al panel de administración (solo PC / red local) ---------- */
  const adminEnlaces = ['enlace-admin', 'admin-flotante']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if (adminEnlaces.length) {
    const host = window.location.hostname.toLowerCase();
    const esGithubPages = host.endsWith('.github.io');
    const esLocal =
      window.location.protocol === 'file:' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '[::1]' ||
      /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
      /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host);

    const mostrar = () => { adminEnlaces.forEach((el) => { el.hidden = false; }); };

    if (esLocal) {
      mostrar();
    } else if (!esGithubPages && window.fetch) {
      // El panel solo responde en local; desde internet la petición falla o da 404.
      fetch('admin.html', { method: 'HEAD', credentials: 'same-origin' })
        .then((res) => { if (res.ok) mostrar(); })
        .catch(() => {});
    }
  }
})();
