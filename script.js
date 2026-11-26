document.documentElement.classList.add('js-ready');

/* =========================================================
   GRÚAS FÉNIX · script.js
   Vanilla JS + Lenis (opcional, vía CDN). Si algo falla, la
   página se ve completa y estática (todo lo oculto vive bajo
   html.js-ready y cada módulo está aislado con try/catch).
   ========================================================= */

// ► Número de WhatsApp (formato internacional sin «+»). Único lugar donde vive.
const WHATSAPP_NUMERO = "524779136831";
const waLink = (msg) => `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(msg)}`;

(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('[Fénix]', name, e); } };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduced) root.classList.add('reduced');

  // Respaldo duro: aunque algo falle, el hero y el botón flotante entran a los 2.3 s.
  setTimeout(() => root.classList.add('is-loaded'), 2300);

  let lenis = null;

  /* ---------------------------------------------------------
     WhatsApp: enlaces, ocultar si no hay número
     --------------------------------------------------------- */
  safe('whatsapp', () => {
    const items = $$('[data-wa]');
    if (!WHATSAPP_NUMERO) {
      items.forEach((el) => el.classList.add('is-hidden'));
      const btn = $('#formBtn'); if (btn) btn.classList.add('is-hidden');
      const note = $('#formNote');
      if (note) { note.textContent = 'Por ahora el envío por WhatsApp no está disponible. Vuelve pronto.'; note.classList.add('is-warn'); }
      return;
    }
    items.forEach((el) => {
      el.href = waLink(el.dataset.wa);
      el.target = '_blank';
      el.rel = 'noopener';
    });
  });

  /* ---------------------------------------------------------
     Cargador «Ignición»
     --------------------------------------------------------- */
  safe('loader', () => {
    const loader = $('#loader');
    if (!loader) { root.classList.add('is-loaded'); return; }
    const num = $('#loaderNum'), bar = $('#loaderBar');
    const dur = reduced ? 400 : 1300;
    const t0 = performance.now();
    const tick = (now) => {
      const p = clamp((now - t0) / dur);
      if (num) num.textContent = String(Math.round(p * 100)).padStart(3, '0');
      if (bar) bar.style.transform = `scaleX(${p})`;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(() => {
      loader.classList.add('is-done');
      root.classList.add('is-loaded');
      setTimeout(() => { loader.style.display = 'none'; }, 900);
      // Etiqueta del botón flotante (solo escritorio)
      const wa = $('#waFloat');
      if (wa && fine && innerWidth >= 900) {
        setTimeout(() => wa.classList.add('show-tip'), 1800);
        setTimeout(() => wa.classList.remove('show-tip'), 7800);
      }
    }, dur + 100);
  });

  /* ---------------------------------------------------------
     Lenis (scroll suave «slow motion»)
     --------------------------------------------------------- */
  safe('lenis', () => {
    if (window.Lenis && !reduced && fine) {
      lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    }
  });

  /* ---------------------------------------------------------
     Menú móvil + encabezado
     --------------------------------------------------------- */
  const hdr = $('#hdr'), burger = $('#burger'), menu = $('#menu');
  const closeMenu = () => {
    if (!menu || !menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open'); burger.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Abrir menú');
    menu.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('menu-open');
    if (lenis) lenis.start();
  };
  safe('menu', () => {
    if (!burger || !menu) return;
    burger.addEventListener('click', () => {
      const open = !menu.classList.contains('is-open');
      if (!open) return closeMenu();
      menu.classList.add('is-open'); burger.classList.add('is-open');
      burger.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-label', 'Cerrar menú');
      menu.setAttribute('aria-hidden', 'false');
      document.body.classList.add('menu-open');
      if (lenis) lenis.stop();
    });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
    addEventListener('resize', () => { if (innerWidth >= 900) closeMenu(); });
  });

  /* ---------------------------------------------------------
     Enlaces ancla con scroll suave
     --------------------------------------------------------- */
  safe('anchors', () => {
    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (!id || id.length < 2) return;
        const el = document.getElementById(id.slice(1));
        if (!el) return;
        e.preventDefault();
        closeMenu();
        if (lenis) lenis.scrollTo(el, { offset: -76 });
        else el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', id);
      });
    });
    const top = $('#toTop');
    if (top) top.addEventListener('click', () => {
      if (lenis) lenis.scrollTo(0); else scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  });

  /* ---------------------------------------------------------
     Revelado al hacer scroll (IntersectionObserver + geometría)
     --------------------------------------------------------- */
  safe('reveal', () => {
    const els = $$('[data-reveal]');
    const show = (el) => el.classList.add('is-in');
    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
      }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
      els.forEach((el) => io.observe(el));
    }
    const geo = () => {
      const h = innerHeight;
      els.forEach((el) => {
        if (el.classList.contains('is-in')) return;
        const r = el.getBoundingClientRect();
        if (r.top < h * 0.96 && r.bottom > 0) { show(el); if (io) io.unobserve(el); }
      });
    };
    let queued = false;
    const sched = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; geo(); }); };
    addEventListener('scroll', sched, { passive: true });
    addEventListener('resize', sched);
    setTimeout(geo, 2000);
    setTimeout(geo, 3500);
    geo();
    // Último recurso: si tras 6 s algo sigue oculto y ya pasó por la ventana, se muestra.
    setTimeout(geo, 6000);
  });

  /* ---------------------------------------------------------
     Brasas (canvas)
     --------------------------------------------------------- */
  class Embers {
    constructor(canvas, opts = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      if (!this.ctx) return;
      this.count = opts.count || (innerWidth < 700 ? 45 : 110);
      this.interactive = !!opts.interactive && fine;
      this.static = !!opts.static;
      this.colors = ['#E1251B', '#FF6A1A', '#FFA21F', '#FFD27A'];
      this.sprites = this.colors.map((c) => Embers.sprite(c));
      this.parts = [];
      this.mouse = { x: -9999, y: -9999 };
      this.visible = false; this.raf = 0; this.last = 0; this.w = 0; this.h = 0;
      this.resize();
      for (let i = 0; i < this.count; i++) this.parts.push(this.spawn(true));
      if ('ResizeObserver' in window) new ResizeObserver(() => this.resize()).observe(canvas);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver((es) => { this.visible = es[0].isIntersecting; this.toggle(); }).observe(canvas);
      } else { this.visible = true; }
      document.addEventListener('visibilitychange', () => this.toggle());
      if (this.interactive && canvas.parentElement) {
        const p = canvas.parentElement;
        p.addEventListener('pointermove', (e) => {
          const r = canvas.getBoundingClientRect();
          this.mouse.x = e.clientX - r.left; this.mouse.y = e.clientY - r.top;
        });
        p.addEventListener('pointerleave', () => { this.mouse.x = this.mouse.y = -9999; });
      }
      if (this.static) this.draw();
    }
    static sprite(col) {
      const s = 32, c = document.createElement('canvas');
      c.width = c.height = s;
      const g = c.getContext('2d');
      const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,255,255,.95)');
      gr.addColorStop(0.18, col);
      gr.addColorStop(0.5, col + '55');
      gr.addColorStop(1, col + '00');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
      return c;
    }
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = this.canvas.getBoundingClientRect();
      this.w = r.width; this.h = r.height;
      this.canvas.width = Math.max(1, Math.round(r.width * dpr));
      this.canvas.height = Math.max(1, Math.round(r.height * dpr));
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.parts.forEach((p) => { if (p.x0 > this.w) p.x0 = Math.random() * this.w; });
      if (this.static) this.draw();
    }
    spawn(initial) {
      const W = this.w || 600, H = this.h || 600;
      const x0 = Math.pow(Math.random(), 1.7) * W;
      return {
        x0, x: x0,
        y: initial ? Math.random() * H : H + 10 + Math.random() * 40,
        r: 0.6 + Math.random() * 2,
        vy: 0.3 + Math.random() * 1.1,
        amp: 6 + Math.random() * 26,
        ph: Math.random() * Math.PI * 2,
        fq: 0.012 + Math.random() * 0.02,
        life: initial ? Math.random() * 400 : 0,
        max: 300 + Math.random() * 420,
        c: Math.floor(Math.random() * 4),
        a: 0.55 + Math.random() * 0.45
      };
    }
    toggle() {
      const on = this.visible && !document.hidden && !this.static;
      if (on && !this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame((t) => this.loop(t)); }
      if (!on && this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
    }
    loop(t) {
      const dt = Math.min(3, (t - this.last) / 16.67); this.last = t;
      this.update(dt); this.draw();
      this.raf = (this.visible && !document.hidden) ? requestAnimationFrame((n) => this.loop(n)) : 0;
    }
    update(dt) {
      const m = this.mouse;
      for (let i = 0; i < this.parts.length; i++) {
        let p = this.parts[i];
        p.life += dt;
        if (p.life >= p.max || p.y < -20) { p = this.parts[i] = this.spawn(false); }
        p.y -= p.vy * dt;
        p.x = p.x0 + Math.sin(p.ph + p.life * p.fq) * p.amp;
        if (this.interactive) {
          const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy);
          if (d < 120 && d > 0.1) {
            const f = (1 - d / 120) * 2.4 * dt;
            p.x0 += (dx / d) * f; p.y += (dy / d) * f;
          }
        }
      }
    }
    draw() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.w, this.h);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of this.parts) {
        const k = Math.sin(Math.PI * clamp(p.life / p.max));
        const alpha = Math.pow(k, 0.8) * p.a * (0.78 + 0.22 * Math.sin(p.life * 0.2 + p.ph));
        if (alpha <= 0.01) continue;
        const s = p.r * 7;
        ctx.globalAlpha = alpha;
        ctx.drawImage(this.sprites[p.c], p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  safe('embers', () => {
    const hero = $('#embersHero'), cta = $('#embersCta');
    if (hero) new Embers(hero, { interactive: true, static: reduced });
    if (cta) new Embers(cta, { interactive: true, static: reduced });
  });

  /* ---------------------------------------------------------
     Tilt 3D y foco spotlight (solo escritorio)
     --------------------------------------------------------- */
  safe('tilt', () => {
    if (!fine || reduced) return;
    $$('[data-tilt]').forEach((el) => {
      let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, inside = false;
      const loop = () => {
        cx = lerp(cx, tx, 0.12); cy = lerp(cy, ty, 0.12);
        el.style.transform = `perspective(900px) rotateX(${cy.toFixed(2)}deg) rotateY(${cx.toFixed(2)}deg)`;
        if (inside || Math.abs(cx - tx) > 0.02 || Math.abs(cy - ty) > 0.02) raf = requestAnimationFrame(loop);
        else { raf = 0; el.style.transform = ''; }
      };
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        tx = px * 12; ty = -py * 12; inside = true;
        if (!raf) raf = requestAnimationFrame(loop);
      });
      el.addEventListener('pointerleave', () => {
        inside = false; tx = 0; ty = 0;
        if (!raf) raf = requestAnimationFrame(loop);
      });
    });
    $$('[data-spot]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  });

  /* ---------------------------------------------------------
     Elementos del loop de scroll
     --------------------------------------------------------- */
  const progressEl = $('#progress');
  const heroEl = $('#inicio'), heroMedia = $('#heroMedia'), hud = $('.hud');
  const tickerTracks = $$('.band__track');
  const manifest = { h2: $('.manifest__text'), words: $$('.manifest__text .w'), iso: $('#manifestIso'), sec: $('#promesa'), last: [] };
  const svcs = $$('.svc');
  const proc = {
    sec: $('#proceso'), steps: $$('.step'), shots: $$('.shot'), dots: $$('.process__dots i'),
    now: $('#stepNow'), dial: $('#dial'), idx: -1
  };
  const expand = { sec: $('#mira'), open: false };
  const gal = { sec: $('#galeria'), stage: $('#galStage'), track: $('#galTrack'), cards: $$('.gcard[data-i]'), dist: 0 };

  let docH = 1, lastY = scrollY, vel = 0, tickRate = 1;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

  const measure = () => { docH = Math.max(1, root.scrollHeight - innerHeight); };

  // Galería horizontal: altura de la sección = recorrido + alto de ventana
  const galSize = () => {
    if (!gal.sec || !gal.track) return;
    if (reduced) { gal.sec.style.height = ''; return; }
    gal.dist = Math.max(0, gal.track.offsetWidth - innerWidth);
    gal.sec.style.height = (gal.dist + innerHeight) + 'px';
  };

  const prog = (el) => {
    const r = el.getBoundingClientRect();
    return clamp((innerHeight - r.top) / (r.height + innerHeight));
  };
  const progSticky = (el) => {
    const r = el.getBoundingClientRect();
    const span = r.height - innerHeight;
    return span > 0 ? clamp(-r.top / span) : 0;
  };
  const visible = (el, pad = 200) => {
    const r = el.getBoundingClientRect();
    return r.bottom > -pad && r.top < innerHeight + pad;
  };

  safe('pointer', () => {
    if (!fine || reduced || !heroEl) return;
    heroEl.addEventListener('pointermove', (e) => {
      const r = heroEl.getBoundingClientRect();
      pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    heroEl.addEventListener('pointerleave', () => { pointer.tx = pointer.ty = 0; });
  });

  /* ---- actualizadores ---- */
  const updHero = (y) => {
    if (!heroEl || y > innerHeight * 1.6) return;
    pointer.x = lerp(pointer.x, pointer.tx, 0.06); pointer.y = lerp(pointer.y, pointer.ty, 0.06);
    if (heroMedia) heroMedia.style.transform = `translate3d(${(-pointer.x * 12).toFixed(2)}px, ${(y * 0.22 - pointer.y * 8).toFixed(2)}px, 0)`;
    if (hud) hud.style.translate = `${(pointer.x * 8).toFixed(2)}px ${(pointer.y * 6).toFixed(2)}px`;
  };

  const updTicker = () => {
    const target = 1 + Math.min(Math.abs(vel) * 0.15, 5);
    tickRate = lerp(tickRate, target, 0.1);
    tickerTracks.forEach((t) => {
      const a = t.getAnimations && t.getAnimations()[0];
      if (a) a.playbackRate = tickRate;
    });
  };

  const updManifest = () => {
    const { h2, words, iso, sec } = manifest;
    if (!h2 || !words.length || !visible(sec, 300)) return;
    const vh = innerHeight, r = h2.getBoundingClientRect();
    const p = clamp((vh * 0.85 - r.top) / (vh * 0.55 + r.height * 0.6));
    const q = clamp((p - 0.15) / 0.7);
    const n = words.length;
    words.forEach((w, i) => {
      const o = (0.14 + 0.86 * clamp(q * (n + 4) - i)).toFixed(2);
      if (manifest.last[i] !== o) { manifest.last[i] = o; w.style.opacity = o; }
    });
    if (iso) iso.style.transform = `translate3d(0, ${((prog(sec) - 0.5) * -140).toFixed(1)}px, 0)`;
  };

  const updStack = () => {
    svcs.forEach((c, i) => {
      const nx = svcs[i + 1];
      if (!nx) return;
      const r = c.getBoundingClientRect(), n = nx.getBoundingClientRect();
      const h = c.offsetHeight;
      const p = clamp((r.top + h - n.top) / Math.max(1, h - 18));
      const key = p.toFixed(3);
      if (c._p === key) return;
      c._p = key;
      c.style.transform = p > 0 ? `scale(${(1 - 0.06 * p).toFixed(4)})` : '';
      c.style.filter = p > 0 ? `brightness(${(1 - 0.45 * p).toFixed(3)})` : '';
    });
  };

  const updProcess = () => {
    if (!proc.sec) return;
    const r = proc.sec.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) return;
    const p = progSticky(proc.sec);
    proc.sec.style.setProperty('--p', p.toFixed(4));
    const idx = Math.min(3, Math.floor(p * 4));
    if (idx === proc.idx) return;
    proc.idx = idx;
    proc.steps.forEach((s, i) => s.classList.toggle('is-active', i === idx));
    proc.shots.forEach((s, i) => s.classList.toggle('is-active', i === idx));
    proc.dots.forEach((d, i) => d.classList.toggle('is-on', i <= idx));
    if (proc.now) proc.now.textContent = String(idx + 1).padStart(2, '0');
    if (proc.dial) proc.dial.style.setProperty('--ang', [-60, -20, 20, 60][idx] + 'deg');
  };

  const updExpand = () => {
    if (!expand.sec) return;
    const r = expand.sec.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) return;
    const raw = progSticky(expand.sec);
    const p = raw * raw * (3 - 2 * raw);
    expand.sec.style.setProperty('--p', p.toFixed(4));
    const open = p > 0.7;
    if (open !== expand.open) { expand.open = open; expand.sec.classList.toggle('is-open', open); }
  };

  const updGallery = () => {
    if (!gal.sec || !gal.track) return;
    const r = gal.sec.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) return;
    const p = progSticky(gal.sec);
    gal.track.style.transform = `translate3d(${(-p * gal.dist).toFixed(1)}px, 0, 0)`;
    const mid = innerWidth / 2;
    gal.cards.forEach((c) => {
      const cr = c.getBoundingClientRect();
      if (cr.right < -50 || cr.left > innerWidth + 50) return;
      const norm = clamp(((cr.left + cr.width / 2) - mid) / innerWidth, -1, 1);
      const img = c.firstElementChild;
      if (img) img.style.transform = `translate3d(${(norm * -6).toFixed(2)}%, 0, 0)`;
    });
  };

  /* ---- loop único ---- */
  const frame = (t) => {
    if (lenis) lenis.raf(t);
    const y = window.scrollY;
    vel = lerp(vel, y - lastY, 0.12); lastY = y;
    if (progressEl) progressEl.style.transform = `scaleX(${clamp(y / docH).toFixed(4)})`;
    if (hdr) hdr.classList.toggle('is-scrolled', y > 40);
    if (!reduced) {
      safe('hero', () => updHero(y));
      safe('ticker', updTicker);
      safe('manifest', updManifest);
      safe('stack', updStack);
      safe('process', updProcess);
      safe('expand', updExpand);
      safe('gallery', updGallery);
    }
    requestAnimationFrame(frame);
  };

  safe('layout', () => { measure(); galSize(); });
  addEventListener('load', () => { measure(); galSize(); });
  let rz = 0;
  addEventListener('resize', () => {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(() => { measure(); galSize(); proc.idx = -1; svcs.forEach((c) => { c._p = null; }); });
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); galSize(); });
  requestAnimationFrame(frame);

  /* ---------------------------------------------------------
     Galería: foco por teclado + lightbox
     --------------------------------------------------------- */
  safe('gallery-a11y', () => {
    if (!gal.sec || !gal.stage) return;
    gal.stage.addEventListener('scroll', () => { if (!reduced) gal.stage.scrollLeft = 0; });
    gal.sec.addEventListener('focusin', (e) => {
      const c = e.target.closest && e.target.closest('.gcard');
      if (!c || reduced || !gal.dist) return;
      const gut = parseFloat(getComputedStyle(gal.track).paddingLeft) || 0;
      const want = clamp((c.offsetLeft - gut) / gal.dist);
      const top = gal.sec.getBoundingClientRect().top + window.scrollY;
      const y = top + want * (gal.sec.offsetHeight - innerHeight);
      if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
    });
  });

  safe('lightbox', () => {
    const lb = $('#lightbox'), img = $('#lbImg'), cap = $('#lbCap'), count = $('#lbCount');
    const bClose = $('#lbClose'), bPrev = $('#lbPrev'), bNext = $('#lbNext');
    const cards = gal.cards;
    if (!lb || !cards.length) return;
    let cur = 0, lastFocus = null;
    const set = (i) => {
      cur = (i + cards.length) % cards.length;
      const c = cards[cur], im = c.querySelector('img');
      img.style.opacity = '0';
      img.src = im.currentSrc || im.src;
      img.alt = im.alt;
      count.textContent = `${String(cur + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
      cap.textContent = c.querySelector('.gcard__cap').textContent;
      img.onload = () => { img.style.opacity = '1'; };
      setTimeout(() => { img.style.opacity = '1'; }, 400);
      // precarga vecinas
      [cur - 1, cur + 1].forEach((j) => { const n = cards[(j + cards.length) % cards.length].querySelector('img'); const pre = new Image(); pre.src = n.currentSrc || n.src; });
    };
    const open = (i) => {
      lastFocus = document.activeElement;
      set(i);
      lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false');
      document.body.classList.add('lb-open');
      if (lenis) lenis.stop();
      bClose.focus();
    };
    const close = () => {
      lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('lb-open');
      if (lenis) lenis.start();
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    };
    cards.forEach((c, i) => c.addEventListener('click', () => open(i)));
    bClose.addEventListener('click', close);
    bPrev.addEventListener('click', () => set(cur - 1));
    bNext.addEventListener('click', () => set(cur + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    addEventListener('keydown', (e) => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') set(cur - 1);
      else if (e.key === 'ArrowRight') set(cur + 1);
      else if (e.key === 'Tab') {
        const f = [bClose, bPrev, bNext];
        const i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    // deslizar
    let sx = 0, sy = 0, down = false;
    lb.addEventListener('pointerdown', (e) => { down = true; sx = e.clientX; sy = e.clientY; });
    lb.addEventListener('pointerup', (e) => {
      if (!down) return; down = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) set(cur + (dx < 0 ? 1 : -1));
    });
  });

  /* ---------------------------------------------------------
     Preguntas: acordeón suave sobre <details>
     --------------------------------------------------------- */
  safe('faq', () => {
    const all = $$('.faq details');
    const openIt = (d) => {
      d.open = true;
      requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-open')));
    };
    const closeIt = (d) => {
      d.classList.remove('is-open');
      setTimeout(() => { if (!d.classList.contains('is-open')) d.open = false; }, 480);
    };
    all.forEach((d) => {
      const s = d.querySelector('summary');
      s.addEventListener('click', (e) => {
        e.preventDefault();
        if (d.open && d.classList.contains('is-open')) closeIt(d);
        else if (d.open && !d.classList.contains('is-open') && !reduced) closeIt(d);
        else { all.forEach((o) => { if (o !== d && o.open) closeIt(o); }); openIt(d); }
      });
    });
  });

  /* ---------------------------------------------------------
     Formulario → WhatsApp
     --------------------------------------------------------- */
  safe('form', () => {
    const form = $('#form');
    if (!form) return;
    const btn = $('#formBtn'), note = $('#formNote');
    const req = $$('input[required]', form);
    const check = (inp) => {
      const ok = inp.value.trim().length > 0;
      inp.closest('.field').classList.toggle('is-invalid', !ok);
      inp.setAttribute('aria-invalid', ok ? 'false' : 'true');
      return ok;
    };
    req.forEach((inp) => {
      inp.addEventListener('blur', () => check(inp));
      inp.addEventListener('input', () => { if (inp.closest('.field').classList.contains('is-invalid')) check(inp); });
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const results = req.map(check);
      if (results.includes(false)) { req[results.indexOf(false)].focus(); return; }
      if (!WHATSAPP_NUMERO) return;
      const v = (id) => ($('#' + id).value || '').trim();
      const lines = ['Hola, Grúas Fénix. Necesito ayuda con mi vehículo.'];
      const add = (label, val) => { if (val) lines.push(`${label}: ${val}`); };
      add('Nombre', v('f-nombre'));
      add('Servicio', v('f-servicio'));
      add('Ubicación', v('f-ubicacion'));
      add('Destino', v('f-destino'));
      add('Vehículo', v('f-vehiculo'));
      add('Estado', v('f-estado'));
      add('Notas', v('f-notas'));
      window.open(waLink(lines.join('\n')), '_blank', 'noopener');
      btn.classList.add('is-sent');
      if (note) note.textContent = '¡Listo! Si WhatsApp no se abrió, toca el botón verde de abajo a la derecha.';
      setTimeout(() => btn.classList.remove('is-sent'), 4000);
    });
  });

})();
