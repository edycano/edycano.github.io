/* =====================================================
   CONTENIDO EDITABLE — pinta data/site.json sobre la página
   Si el JSON no existe o falla, la página conserva su
   contenido por defecto y nunca se rompe.
   ===================================================== */

(() => {
  'use strict';

  const $$ = (sel) => Array.from(document.querySelectorAll(sel));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const youtubeId = (url) => {
    const m = String(url || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  };

  /* ---------- Plantillas de tarjeta de video ---------- */

  function tarjetaVideo(v) {
    if (v.tipo === 'youtube') {
      const id = youtubeId(v.url);
      if (!id) return '';
      return `<article class="video">
        <div class="video__frame">
          <iframe src="https://www.youtube-nocookie.com/embed/${id}?enablejsapi=1" title="${esc(v.titulo)}" loading="lazy" allow="encrypted-media; picture-in-picture; autoplay" allowfullscreen></iframe>
        </div>
        <h4 class="video__title">${esc(v.titulo)}</h4>
        <p class="video__meta">${esc(v.meta)}</p>
      </article>`;
    }

    if (v.tipo === 'facebook') {
      const href = encodeURIComponent(v.url);
      return `<article class="video video--reel">
        <div class="video__frame video__frame--fbvideo">
          <iframe src="https://www.facebook.com/plugins/video.php?href=${href}&show_text=false&width=560&autoplay=false" style="border:0;overflow:hidden" scrolling="no" loading="lazy" title="${esc(v.titulo)}" allowfullscreen="true" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share; fullscreen"></iframe>
        </div>
        <h4 class="video__title">${esc(v.titulo)}</h4>
        <p class="video__meta">${esc(v.meta)}${v.url ? ' · <a href="' + esc(v.url) + '" target="_blank" rel="noopener">Ver en Facebook</a>' : ''}</p>
      </article>`;
    }

    /* tipo "enlace": tarjeta con botón de play que lleva a la URL */
    const esFb = v.icono === 'facebook';
    return `<a class="video ${esFb ? 'video--fb' : 'video--more'}" href="${esc(v.url)}" target="_blank" rel="noopener" aria-label="${esc(v.titulo)}">
      <div class="video__frame ${esFb ? 'video__frame--fb' : 'video__frame--more'}">
        <span class="video__play" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>
        </span>
        ${esFb ? '<span class="video__fbbrand" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.2c-1.2 0-1.6.8-1.6 1.6V12h2.7l-.4 2.9h-2.3v7A10 10 0 0 0 22 12Z"/></svg></span>' : ''}
      </div>
      <h4 class="video__title">${esc(v.titulo)}</h4>
      <p class="video__meta">${esc(v.meta)}</p>
    </a>`;
  }

  /* ---------- Aplicar el contenido ---------- */

  function aplicar(c) {
    const g = c.general || {};
    const p = c.portada || {};

    /* Contacto */
    if (g.whatsapp) {
      const num = String(g.whatsapp).replace(/[^0-9]/g, '');
      const msg = encodeURIComponent(g.whatsappMensaje || 'Hola, quiero conocer más de Generación de Honra');
      $$('a[href*="wa.me"]').forEach((a) => { a.href = `https://wa.me/${num}?text=${msg}`; });
    }
    if (g.email) $$('a[href^="mailto:"]').forEach((a) => { a.href = 'mailto:' + g.email; });

    /* Redes */
    if (g.facebook) $$('.js-fb-pagina').forEach((a) => { a.href = g.facebook; });
    if (g.youtube) $$('.js-youtube').forEach((a) => { a.href = g.youtube; });
    if (g.instagram) $$('.js-instagram').forEach((a) => { a.href = g.instagram; });
    if (g.tiktok) $$('.js-tiktok').forEach((a) => { a.href = g.tiktok; });

    /* En vivo (simulcast YouTube + Facebook) */
    if (c.enVivo) {
      const v = c.enVivo;
      const youtube = v.youtube || g.youtube || '';
      const facebook = v.facebook || g.facebook || '';
      const id = youtubeId(youtube);
      const activo = !!v.activo && !!id;
      const estado = document.getElementById('enVivo-estado');
      const fuera = document.getElementById('enVivo-fuera');
      const reproductor = document.getElementById('enVivo-player');
      const iframe = document.getElementById('enVivo-iframe');
      const mensaje = document.getElementById('enVivo-mensaje');

      if (estado) {
        estado.textContent = activo ? 'En vivo ahora' : 'Fuera del aire';
        estado.classList.toggle('vivo__estado--live', activo);
      }
      if (mensaje) mensaje.textContent = v.mensaje || 'Próxima transmisión: consulta nuestros horarios.';
      if (fuera) fuera.hidden = activo;
      if (reproductor) reproductor.hidden = !activo;
      if (iframe) {
        if (activo) iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=0';
        else iframe.removeAttribute('src');
      }
      if (youtube) $$('.js-vivo-youtube').forEach((a) => { a.href = youtube; });
      if (facebook) $$('.js-vivo-facebook').forEach((a) => { a.href = facebook; });
    }

    /* Portada */
    if (p.kicker) {
      const el = document.querySelector('.hero__kicker');
      if (el) el.textContent = p.kicker;
    }
    const lineas = $$('.hero__title .hero__line');
    if (lineas[0] && p.linea1) lineas[0].textContent = p.linea1;
    if (lineas[1] && p.linea2) lineas[1].textContent = p.linea2;
    const verso = document.querySelector('.hero__verse');
    if (verso && p.versiculo && verso.firstChild) verso.firstChild.nodeValue = p.versiculo + ' ';
    if (p.referencia) {
      const el = document.querySelector('.hero__ref');
      if (el) el.textContent = p.referencia;
    }

    /* Imágenes de fondo del hero */
    if (Array.isArray(p.imagenes) && p.imagenes.length) {
      const slider = document.querySelector('.hero__slider');
      if (slider) {
        slider.innerHTML = p.imagenes
          .map((u) => `<div class="hero__slide" style="background-image:url('${esc(u)}')"></div>`)
          .join('');
      }
    }

    /* Horarios */
    if (Array.isArray(c.horarios)) {
      const ul = document.querySelector('.vivo__horario');
      if (ul) {
        ul.innerHTML = c.horarios
          .filter((h) => h.dia || h.hora)
          .map((h) => `
          <li>
            <span class="vivo__dia">${esc(h.dia)}</span>
            <span class="vivo__detalle">${esc(h.detalle)} <strong>${esc(h.hora)}</strong></span>
          </li>`).join('');
      }
    }

    /* Footer */
    if (g.direccion) {
      const el = document.querySelector('.footer__dir');
      if (el) el.textContent = `${g.direccion}${g.horarioPie ? ' · ' + g.horarioPie : ''}`;
    }

    /* Cinta de videos */
    if (Array.isArray(c.videos)) {
      const rb = document.getElementById('videoRibbon');
      if (rb) rb.innerHTML = c.videos.map(tarjetaVideo).join('');
    }
  }

  fetch('data/site.json?_=' + Date.now())
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('sin JSON'))))
    .then((c) => { try { aplicar(c); } catch (e) { console.warn('contenido editable:', e); } })
    .catch(() => { /* sin panel: la página usa su contenido por defecto */ });
})();
