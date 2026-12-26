// The AI and hardware stage on the home page: tabs, words and buttons. The 3D code itself (/scene3d.js) loads only when the stage is close to view.
function initStage(products, site) {
  const root = document.getElementById('stage3d'); if (!root) return;
  const canvas = root.querySelector('canvas'), copy = root.querySelector('.s3-copy'), hint = root.querySelector('.s3-hint'), tabs = [...root.querySelectorAll('[role=tab]')], pauseBtn = root.querySelector('[data-s3=pause]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TEXT = {
    ai: ['Let AI do the first draft.', 'Bills to type in, enquiries to sort, registers to copy out. Tell us which job eats your day and we will say plainly whether AI is worth using for it.', `<a class="btn s3-btn" target="_blank" rel="noopener" href="${waLink(site, 'Hello, I would like to ask about using AI in my business.')}">Ask us about AI</a>`, 'Papers go in, a draft comes out, a person checks it.'],
    hardware: ['The machine it all runs on.', 'Laptops, desktops, custom PCs and spare parts, with repair and setup, through our partner LapupTech.', '<a class="btn s3-btn" href="/services">See hardware and services</a>', 'Drag to turn.']
  };
  let current = tabs[0].dataset.mod, stage = null, paused = calm;
  function choose(name) {
    current = name; const [title, text, action, tip] = TEXT[name];
    tabs.forEach((t) => { const on = t.dataset.mod === name; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on) copy.setAttribute('aria-labelledby', t.id); });
    copy.innerHTML = `<h3>${title}</h3><p>${text}</p>${action}`; hint.textContent = tip; if (stage) stage.show(name);
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => choose(t.dataset.mod));
    t.addEventListener('keydown', (e) => { const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); const n = tabs[(to + tabs.length) % tabs.length]; n.focus(); choose(n.dataset.mod); });
  });
  const syncPause = () => { pauseBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paused ? 'M8 5v14l11-7z' : 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z'}"/></svg>`; pauseBtn.setAttribute('aria-label', paused ? 'Play 3D motion' : 'Pause 3D motion'); };
  root.querySelector('.s3-tools').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || !stage) return;
    if (b.dataset.s3 === 'pause') { paused = !paused; stage.pause(paused); syncPause(); } else stage.turn(b.dataset.s3 === 'left' ? -.6 : .6);
  });
  choose(current); syncPause();
  const near = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return; near.disconnect();
    try {
      const { mountStage } = await import('/scene3d.js'); if (document.fonts) await document.fonts.load('700 40px "DM Sans"').catch(() => {});
      stage = mountStage({ canvas, products, start: current, calm: paused,
        onHover: (p) => { hint.textContent = p ? `${p.name}: ${p.tagline}` : TEXT[current][3]; },
        onOpen: (p) => { location.href = '/products/' + p.slug; } });
      root.classList.add('ready');
    } catch (err) { root.classList.add('no-3d'); }   // no WebGL: the words and links still work
  }, { rootMargin: '700px 0px' });
  near.observe(root);
}

// One 3D model at the top of an inner page: <section class="page-hero" data-model="software|hardware|ribbon|chat">.
async function initHeroModel(products) {
  const hero = document.querySelector('[data-model]'); if (!hero || (navigator.connection && navigator.connection.saveData)) return;
  const box = document.createElement('div'); box.className = 'hero-model'; box.innerHTML = '<canvas aria-hidden="true"></canvas><button type="button"></button>'; hero.append(box); hero.classList.add('has-model');
  const button = box.querySelector('button'); let paused = matchMedia('(prefers-reduced-motion: reduce)').matches, stage;
  const sync = () => { document.body.classList.toggle('motion-paused', paused); button.setAttribute('aria-label', paused ? 'Play motion' : 'Pause motion'); button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paused ? 'M8 5v14l11-7z' : 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z'}"/></svg>`; };
  sync(); button.addEventListener('click', () => { paused = !paused; sync(); if (stage) stage.pause(paused); });
  try {
    const { mountStage } = await import('/scene3d.js'); if (document.fonts) await document.fonts.load('700 40px "DM Sans"').catch(() => {});
    stage = mountStage({ canvas: box.querySelector('canvas'), products, start: hero.dataset.model, calm: paused, onHover: (p) => { box.title = p ? p.name : ''; }, onOpen: (p) => { location.href = '/products/' + p.slug; } });
    box.classList.add('ready');
  } catch (err) { box.remove(); hero.classList.remove('has-model'); }   // no WebGL: the page looks as it did before
}

// Home page, top: the products are keys on a 3D keypad, in front of a live ribbon. The list of names under it works the same keys.
// Without WebGL the panel of product icons (home.js) is shown instead. Phones get the keypad without the ribbon.
async function initHeroKeypad(products) {
  const hero = document.querySelector('.home .hero-main'), panel = hero && hero.querySelector('.featured-products'); if (!panel || !products.length || (navigator.connection && navigator.connection.saveData)) return;
  const wide = matchMedia('(min-width: 1001px)').matches, canvas = document.createElement('canvas'); canvas.className = 'hero-flow'; canvas.setAttribute('aria-hidden', 'true');
  hero.classList.add('has-keypad'); if (wide) hero.prepend(canvas); else panel.prepend(canvas);
  const links = [...panel.querySelectorAll('.featured-product')], mark = (p) => links.forEach((a) => a.classList.toggle('on', !!p && a.getAttribute('href') === '/products/' + p.slug));
  try {
    const { mountStage } = await import('/scene3d.js'), still = () => document.body.classList.contains('motion-paused') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stage = mountStage({ canvas, products, start: wide ? 'home' : 'software', sharp: 1.5, calm: still(), onHover: mark, onOpen: (p) => { location.href = '/products/' + p.slug; } });
    hero.classList.add('ready');
    if (wide) hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); stage.point((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1); }, { passive: true });
    links.forEach((a) => { const slug = a.getAttribute('href').split('/').pop(); ['pointerenter', 'focus'].forEach((t) => a.addEventListener(t, () => stage.press(slug))); ['pointerleave', 'blur'].forEach((t) => a.addEventListener(t, () => stage.press(''))); });
    new MutationObserver(() => stage.pause(still())).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  } catch (err) { canvas.remove(); hero.classList.remove('has-keypad'); }
}
// Product pages: the logo as a turning 3D block. The flat logo stays until it is ready.
async function initLogoModel(products) {
  const mark = document.querySelector('.pstage .phead-mark'), p = products.find((x) => location.pathname.replace(/\/+$/, '').endsWith('/products/' + x.slug)); if (!mark || !p || (navigator.connection && navigator.connection.saveData)) return;
  const canvas = document.createElement('canvas'); canvas.className = 'logo-model'; canvas.setAttribute('aria-hidden', 'true');
  try { const { mountStage } = await import('/scene3d.js'); mark.append(canvas); mountStage({ canvas, products: [p], start: 'logo', calm: matchMedia('(prefers-reduced-motion: reduce)').matches }); setTimeout(() => mark.classList.add('has-model'), 250); } catch (err) { canvas.remove(); }
}
