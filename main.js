/* The Code · shared behaviour */
(() => {
  window.__app = true;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis && !$('.p-home')) {
    lenis = new window.Lenis({ lerp: 0.11, smoothWheel: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const t = id === '#top' ? 0 : $(id);
    if (t === null) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(t, { duration: 1.4 });
    else if (t === 0) scrollTo({ top: 0 }); else t.scrollIntoView();
  }));

  /* ---------- Reveal once ---------- */
  $$('[data-reveal]').forEach((el) => [...el.children].forEach((c, i) => c.style.setProperty('--i', i)));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('[data-reveal], .plate').forEach((el) => io.observe(el));

  /* ---------- Bar: solid after hero, hides on scroll down ---------- */
  const bar = $('.bar');
  let lastY = scrollY;

  /* ---------- Scroll-linked work ---------- */
  const hero = $('.hero-o');
  const pics = $$('[data-par]');
  const strips = $$('.strip__track');
  const plates = $$('.plate');

  const onScroll = () => {
    const y = scrollY, vh = innerHeight;
    if (bar && !bar.closest('.p-home')) {
      bar.classList.toggle('is-solid', y > vh * 0.6);
      bar.classList.toggle('is-hidden', y > lastY && y > vh * 1.2);
    }
    lastY = y;

    if (hero && !reduce) {
      const r = hero.getBoundingClientRect();
      const p = clamp(-r.top / (vh * 0.95), 0, 1);
      const e = 1 - Math.pow(1 - p, 3);
      const phone = innerWidth <= 760;
      const r0 = phone ? innerWidth * 0.39 : innerWidth * 0.19;
      const rMax = Math.hypot(innerWidth, vh) / 2 + 4;
      hero.style.setProperty('--r', `${r0 + (rMax - r0) * e}px`);
      hero.style.setProperty('--s', `${1.14 - 0.12 * e}`);
      hero.style.setProperty('--fade', `${clamp(1 - p * 2.6, 0, 1)}`);
      hero.classList.toggle('is-open', p > 0.4);
    }

    // a plate fully covered by the next one is hidden, so nothing sits on hidden text
    plates.forEach((pl, i) => {
      const next = plates[i + 1];
      const nt = next ? next.getBoundingClientRect().top : Infinity;
      if (!reduce) {
        // entering: the photo rises tilted in 3D; covered: it sinks back and darkens
        const top = pl.getBoundingClientRect().top;
        const pp = i === 0 ? clamp(1 - top / vh, 0, 1) : clamp(1 - top / (vh * 0.9), 0, 1);
        const po = next ? clamp(1 - nt / vh, 0, 1) : 0;
        pl.style.setProperty('--pp', (1 - Math.pow(1 - pp, 3)).toFixed(3));
        pl.style.setProperty('--po', po.toFixed(3));
      }
      pl.classList.toggle('is-under', nt <= 0.5);
      pl.classList.toggle('row-out', nt < vh * 0.62);
    });

    if (!reduce) pics.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const c = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.setProperty('--py', `${(-c * 6).toFixed(2)}%`);
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Home: door tilt ---------- */
  $$('.door').forEach((door) => {
    const win = $('.door__win', door);
    if (!win || reduce) return;
    door.addEventListener('pointermove', (e) => {
      if (!fine.matches) return;
      const r = win.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / r.width;
      const y = (e.clientY - (r.top + r.height / 2)) / r.height;
      door.style.setProperty('--ry', `${clamp(x, -1, 1) * 10}deg`);
      door.style.setProperty('--rx', `${clamp(-y, -1, 1) * 8}deg`);
    });
    door.addEventListener('pointerleave', () => { door.style.setProperty('--ry', '0deg'); door.style.setProperty('--rx', '0deg'); });
  });

  /* ---------- Styles index with preview frame ---------- */
  $$('.styles').forEach((root) => {
    const frame = $('.index__frame', root);
    if (!frame) return;
    const pic = $('img', frame);
    let warmed = false;
    const show = (row) => {
      if (!fine.matches) return;
      if (!warmed) { warmed = true; $$('[data-preview]', root).forEach((a) => { new Image().src = a.dataset.preview; }); }
      pic.src = row.dataset.preview;
      const list = $('.index__list', root);
      const y = list.offsetTop + row.offsetTop + row.offsetHeight / 2 - frame.offsetHeight / 2;
      const max = root.offsetHeight - frame.offsetHeight;
      const opening = !frame.classList.contains('is-open');
      if (opening) frame.style.transitionProperty = 'clip-path';
      frame.style.transform = `translateY(${clamp(y, 0, max)}px)`;
      if (opening) { frame.getBoundingClientRect(); frame.style.transitionProperty = ''; }
      frame.classList.add('is-open');
    };
    const hide = () => frame.classList.remove('is-open');
    $$('.index__row', root).forEach((row) => {
      row.addEventListener('pointerenter', () => show(row));
      row.addEventListener('focus', () => show(row));
    });
    $('.index__list', root).addEventListener('pointerleave', hide);
    root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) hide(); });
  });

  /* ---------- Sideways gallery in 3D ---------- */
  strips.forEach((track) => {
    const items = $$('.strip__item', track);
    const paint = () => {
      const mid = track.getBoundingClientRect().left + track.clientWidth / 2;
      items.forEach((it) => {
        const r = it.getBoundingClientRect();
        const d = clamp((r.left + r.width / 2 - mid) / (track.clientWidth / 2), -1.4, 1.4);
        if (reduce) return;
        it.style.setProperty('--ry', `${(-d * 28).toFixed(2)}deg`);
        it.style.setProperty('--tz', `${(-Math.abs(d) * 120).toFixed(1)}px`);
        it.style.setProperty('--sc', `${(1 - Math.abs(d) * 0.06).toFixed(3)}`);
      });
    };
    track.addEventListener('scroll', () => requestAnimationFrame(paint), { passive: true });
    addEventListener('resize', paint);
    // start on the second item, so the row fills the width instead of opening on an empty half
    if (items[1]) {
      const it = items[1];
      const x = it.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft;
      track.style.scrollSnapType = 'none';
      track.scrollLeft = x + it.offsetWidth / 2 - track.clientWidth / 2;
      requestAnimationFrame(() => { track.style.scrollSnapType = ''; });
    }
    paint();
    const step = () => (items[0]?.getBoundingClientRect().width || 300) + 24;
    const ctrl = track.parentElement.querySelector('.strip__ctrl');
    if (ctrl) {
      $('[data-dir="prev"]', ctrl).addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
      $('[data-dir="next"]', ctrl).addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
    }
    // drag with the mouse
    let down = false, sx = 0, sl = 0, moved = false;
    track.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; track.classList.add('is-drag'); });
    addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; track.scrollLeft = sl - dx; });
    addEventListener('pointerup', () => { if (!down) return; down = false; track.classList.remove('is-drag'); });
    track.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  });

  /* ---------- Reviews: one quote per step ---------- */
  $$('.quotes').forEach((root) => {
    const steps = $$('.quotes__steps > div', root);
    const quotes = $$('.quote', root);
    const imgs = $$('.quotes__pic img', root);
    const set = (i) => {
      quotes.forEach((q, k) => q.classList.toggle('is-on', k === i));
      imgs.forEach((im, k) => im.classList.toggle('is-on', k === i));
    };
    set(0);
    const sio = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) set(steps.indexOf(e.target));
    }), { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach((s) => sio.observe(s));
  });

  /* ---------- Barber: today in the hours ---------- */
  const hours = $('.hours');
  if (hours) {
    const d = new Date().getDay(); // 0 = Sunday
    const row = $(`[data-day="${d}"]`, hours);
    if (row) row.classList.add('today');
  }

  /* ---------- Booking: build the WhatsApp message live ---------- */
  const form = $('#reserva-form');
  if (form) {
    const phone = form.dataset.phone;
    const out = $('#msg-text');
    const size = $('#f-size');
    const sizeOut = $('#f-size-out');
    const val = (n) => {
      const els = form.elements[n];
      if (!els) return '';
      if (els instanceof RadioNodeList) {
        const picked = [...els].filter((x) => x.checked).map((x) => x.value);
        return picked.join(', ');
      }
      return els.type === 'checkbox' ? (els.checked ? els.value : '') : els.value.trim();
    };
    const sizeLabel = () => {
      const v = +size.value;
      if (v >= 40) return 'pieza grande (más de 40 cm)';
      return `unos ${v} cm`;
    };
    const fmtDate = (s) => {
      if (!s) return '';
      const [y, m, d] = s.split('-').map(Number);
      return new Date(y, m - 1, d).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    };
    const build = () => {
      const name = val('nombre');
      const lines = [];
      lines.push(`Hola Poldo, soy ${name || '[tu nombre]'}. Quiero pedir cita para un tatuaje.`);
      const estilo = val('estilo'); if (estilo) lines.push(`• Estilo: ${estilo}`);
      const zona = val('zona'); if (zona) lines.push(`• Zona: ${zona}`);
      lines.push(`• Tamaño: ${sizeLabel()}`);
      const idea = val('idea'); lines.push(`• Idea: ${idea || '[cuéntale tu idea]'}`);
      const primero = val('primero'); if (primero) lines.push(`• ${primero}`);
      const cuando = val('cuando'); if (cuando) lines.push(`• Me viene bien: ${cuando}`);
      const fecha = fmtDate(val('fecha')); if (fecha) lines.push(`• A partir del ${fecha}`);
      lines.push('Te mando fotos de referencia por aquí.');
      return lines.join('\n');
    };
    const paint = () => {
      sizeOut.textContent = +size.value >= 40 ? '40+ cm' : `${size.value} cm`;
      const t = build();
      out.innerHTML = t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/\[([^\]]+)\]/g, '<mark>$1</mark>');
    };
    form.addEventListener('input', paint);
    form.addEventListener('change', paint);
    paint();
    const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    const f = $('#f-fecha'); if (f) f.min = today.toISOString().slice(0, 10);

    const check = (id, ok) => {
      const el = $(id); const err = $(`${id}-err`);
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (err) err.textContent = ok ? '' : err.dataset.msg;
      return ok;
    };
    $('#send-wa').addEventListener('click', (e) => {
      e.preventDefault();
      const a = check('#f-nombre', val('nombre').length > 1);
      const b = check('#f-idea', val('idea').length > 4);
      if (!a || !b) { (!a ? $('#f-nombre') : $('#f-idea')).focus(); return; }
      const url = `https://wa.me/${phone}?text=${encodeURIComponent(build())}`;
      window.open(url, '_blank', 'noopener');
    });
    form.addEventListener('submit', (e) => { e.preventDefault(); $('#send-wa').click(); });
    // a style row in the index preselects that style in the form
    $$('[data-estilo]').forEach((row) => row.addEventListener('click', () => {
      const r = [...form.elements.estilo].find((x) => x.value === row.dataset.estilo);
      if (r) { r.checked = true; paint(); }
    }));
  }
})();
