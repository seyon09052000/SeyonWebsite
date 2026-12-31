// Small motions that need script. Everything scroll-driven is plain CSS in motion.css.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // card screens turn towards the pointer
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) document.addEventListener('pointermove', (e) => {
    const c = e.target.closest && e.target.closest('.card'); if (!c) return; const r = c.getBoundingClientRect();
    c.style.setProperty('--tx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(2)); c.style.setProperty('--ty', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(2));
  }, { passive: true });
  // a soft light on cards follows the pointer (surfaces.css draws it)
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) document.addEventListener('pointermove', (e) => {
    const c = e.target.closest && e.target.closest('.card, .both-card, .vm-card, .svc-card, .hl > div, .quote, .proof-item, .trust-card, .glance li'); if (!c) return; const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', Math.round(e.clientX - r.left) + 'px'); c.style.setProperty('--my', Math.round(e.clientY - r.top) + 'px');
  }, { passive: true });
  // the glass product panel at the top leans towards the pointer
  const panel = document.querySelector('.hero .featured-products, .pstage-visual .product-visual'), hero = panel && panel.closest('.hero-main, .pstage');
  if (panel && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const set = (x, y, on) => { panel.style.setProperty('--px', x); panel.style.setProperty('--py', y); panel.style.setProperty('--on', on); }, lim = (v) => Math.max(-1, Math.min(1, v)).toFixed(3);
    hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(), p = panel.getBoundingClientRect(); set(lim((e.clientX - p.left - p.width / 2) / (r.width / 2)), lim((e.clientY - p.top - p.height / 2) / (r.height / 2)), panel.matches(':hover') ? 1 : 0); }, { passive: true });
    hero.addEventListener('pointerleave', () => set(0, 0, 0));
  }
  // endless loops run only while they can be seen, and one at a time at the top of the page
  const seen = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('off-view', !e.isIntersecting)));
  document.querySelectorAll('.rs-track, .slab').forEach((el) => seen.observe(el));
  const tray = document.querySelector('.home .hero-main'); if (tray) new IntersectionObserver(([e]) => document.body.classList.toggle('tray-in-view', e.intersectionRatio > .45), { threshold: [0, .45, .5] }).observe(tray);
  // section headings: wrap each word so it can rise into place. Coloured parts stay whole.
  document.querySelectorAll('section h2').forEach((h) => {
    if (h.closest('.featured-products, .legal') || h.classList.contains('split')) return; let n = 0;
    const wrap = (node) => { const o = document.createElement('span'), i = document.createElement('i'); o.className = 'hw'; i.style.setProperty('--n', n++); i.append(node); o.append(i); return o; };
    [...h.childNodes].forEach((c) => {
      if (c.nodeType === 1) { const gap = document.createComment(''); c.replaceWith(gap); gap.replaceWith(wrap(c)); return; }
      if (c.nodeType !== 3) return; const f = document.createDocumentFragment(); c.data.split(/(\s+)/).forEach((t) => { if (t) f.append(/\S/.test(t) ? wrap(t) : ' '); }); c.replaceWith(f);
    });
    h.classList.add('split');
  });
  // the vision statement: one span per word, so each can light up in turn
  const v = document.getElementById('vision');
  if (v && v.textContent && CSS.supports('animation-timeline: view()')) {
    const words = v.textContent.split(/\s+/); v.classList.add('lit'); v.textContent = '';
    words.forEach((w, i) => { const s = document.createElement('span'); s.style.setProperty('--w', (i / words.length).toFixed(3)); s.textContent = w; v.append(s, ' '); });
  }
})();
