// Visual effects + interactive features. Loaded by layout() on every page.
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  // scroll progress bar
  const bar = document.createElement('div'); bar.className = 'progress'; document.body.appendChild(bar);
  addEventListener('scroll', () => {
    const h = document.documentElement; bar.style.transform = `scaleX(${h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)})`;
  }, { passive: true });

  // header gains a hairline once the page moves
  const head = document.querySelector('.site-header');
  if (head) { const edge = () => head.classList.toggle('scrolled', scrollY > 8); addEventListener('scroll', edge, { passive: true }); edge(); }

  // reveal on scroll + counters
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting && e.boundingClientRect.top > 0) return; e.target.classList.add('in'); setTimeout(() => e.target.classList.add('done'), 1300); io.unobserve(e.target);
    if (e.target.dataset.count) count(e.target);
  }), { rootMargin: '100000px 0px -6% 0px', threshold: 0.05 });
  function count(el) {
    const n = +el.dataset.count; if (reduce || !n) { el.textContent = n; return; }
    const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0);
  }
  function scan() {
    document.querySelectorAll('.card,.hl>div,.quote,.callouts li,.contacts a,.stat2,.vision>div,main h2,section.s h2,.product-logo-section h2,.show>div,.feat li,.rec,.footer-cta').forEach((el) => {
      if (el.dataset.fx) return; el.dataset.fx = 1; if (!reduce) { el.style.setProperty('--i', Math.min(5, [...el.parentElement.children].indexOf(el))); el.classList.add('reveal'); } io.observe(el);
    });
    document.querySelectorAll('[data-count]').forEach((el) => { if (!el.dataset.fx) { el.dataset.fx = 1; io.observe(el); } });
  }
  let t; new MutationObserver(() => { clearTimeout(t); t = setTimeout(scan, 30); }).observe(document.body, { childList: true, subtree: true });
  scan();

  // card spotlight + tilt
  if (false && fine && !reduce) {
    document.addEventListener('pointermove', (e) => {
      const c = e.target.closest && e.target.closest('.card'); if (!c) return;
      const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
      c.style.transform = `perspective(900px) rotateX(${((y / r.height) - .5) * -5}deg) rotateY(${((x / r.width) - .5) * 6}deg) translateY(-4px)`;
    });
    document.addEventListener('pointerout', (e) => { const c = e.target.closest && e.target.closest('.card'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });
  }

  // ---------- Hero ribbon follows the pointer a little ----------
  const stage = document.querySelector('.hero-main');
  if (stage && fine && !reduce) stage.addEventListener('pointermove', (e) => {
    stage.style.setProperty('--rx', ((e.clientX / innerWidth - .5) * -36).toFixed(1) + 'px'); stage.style.setProperty('--ry', ((e.clientY / innerHeight - .5) * -26).toFixed(1) + 'px');
  }, { passive: true });

  // phones: hide the floating chat button while a contact section is on screen (it has its own WhatsApp button)
  const talk = document.querySelector('.sec-contact');
  if (talk) new IntersectionObserver(([e]) => document.documentElement.classList.toggle('contact-in-view', e.isIntersecting && innerWidth <= 760), { rootMargin: '0px 0px -35% 0px' }).observe(talk);

  // ---------- Glass highlight on whatever is pressed ----------
  if (!reduce) {
    const TAP = '.btn,.card,.mega-item,.mega-links a,.mega-btn,.nav-dd-btn,.header-nav > a,.header-tool,.header-call,.header-demo,.header-menu-toggle,.tabbar a,.product-logo-tile,.product-choice,.featured-product,.chipbtn,.preview-controls button,.contacts a,.both-card,.svc-card,.wa-float,.footer-back-top,.eq-x,details.box > summary,.tour-tab,[role=tab]';
    let glass;
    const release = () => { const g = glass; glass = null; if (!g) return; setTimeout(() => { g.classList.add('out'); setTimeout(() => g.remove(), 500); }, 140); };
    document.addEventListener('pointerdown', (e) => {
      if (e.button) return; let el = e.target.closest && e.target.closest(TAP); if (!el || el.disabled) return; release();
      if (el.matches('.product-choice')) el = el.querySelector('.product-logo-tile') || el;
      if (el.matches('summary')) el = el.parentElement.open ? el : el.parentElement;
      const r = el.getBoundingClientRect(), g = document.createElement('span'); g.className = 'glass-press'; g.setAttribute('aria-hidden', 'true');
      g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(el).borderRadius}`;
      g.style.setProperty('--gx', e.clientX - r.left + 'px'); g.style.setProperty('--gy', e.clientY - r.top + 'px');
      document.body.appendChild(g); glass = g;
    }, { passive: true });
    ['pointerup', 'pointercancel', 'blur'].forEach((t) => addEventListener(t, release, { passive: true }));
    addEventListener('scroll', release, { passive: true });
  }

  // ---------- Command palette (Ctrl/Cmd+K or "/") ----------
  let pal, items = [], sel = 0;
  async function openPalette() {
    if (pal) return; const { products, site } = await catalog();
    items = [
      ...products.map((p) => ({ t: p.name, s: p.tagline, i: p.logo, href: '/products/' + p.slug, k: (p.name + p.tagline + p.category + (p.industries || []).join(' ') + p.platforms.join(' ')).toLowerCase() })),
      { t: 'All products', s: 'Browse the directory', i: '', href: '/products', k: 'products directory all' },
      { t: 'WhatsApp us', s: site.whatsapp_display, i: '', href: waLink(site), ext: 1, k: 'whatsapp chat contact' },
      ...site.contacts.map((c) => ({ t: 'Call ' + c.name, s: c.phone, i: '', href: telHref(c.phone), k: 'call phone contact ' + c.name.toLowerCase() }))
    ];
    pal = document.createElement('div'); pal.className = 'pal';
    pal.innerHTML = `<div class="pal-box" role="dialog" aria-label="Search"><input placeholder="Search products, platforms, industries…" aria-label="Search"><ul></ul><div class="pal-foot">↑↓ to move · Enter to open · Esc to close</div></div>`;
    document.body.appendChild(pal); const inp = pal.querySelector('input'), ul = pal.querySelector('ul');
    const draw = () => {
      const q = inp.value.trim().toLowerCase(); const r = items.filter((x) => !q || q.split(/\s+/).every((w) => x.k.includes(w)));
      sel = Math.min(sel, Math.max(0, r.length - 1)); pal._r = r;
      ul.innerHTML = r.length ? r.map((x, n) => `<li class="${n === sel ? 'on' : ''}" data-n="${n}">${x.i ? `<img src="${esc(x.i)}" alt="">` : '<span class="pi">↗</span>'}<div><b>${esc(x.t)}</b><span>${esc(x.s)}</span></div></li>`).join('') : '<li class="none">No results</li>';
    };
    const go = (x) => { if (!x) return; if (x.ext) open(x.href, '_blank'); else location.href = x.href; };
    inp.oninput = () => { sel = 0; draw(); };
    inp.onkeydown = (e) => {
      if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, pal._r.length - 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(); e.preventDefault(); }
      else if (e.key === 'Enter') go(pal._r[sel]);
    };
    ul.onclick = (e) => { const li = e.target.closest('li[data-n]'); if (li) go(pal._r[+li.dataset.n]); };
    pal.onclick = (e) => { if (e.target === pal) closePalette(); };
    draw(); inp.focus();
  }
  function closePalette() { if (pal) { pal.remove(); pal = null; } }
  addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '');
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); pal ? closePalette() : openPalette(); }
    else if (e.key === 'Escape') closePalette();
  });
  document.addEventListener('click', (e) => { if (e.target.closest('#searchBtn')) openPalette(); });
})();
