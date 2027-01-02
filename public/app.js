// Shared helpers: layout, catalog, product cards, forms.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STATUS = {
  live: ['Live', 'b-live'], public_beta: ['Public Beta', 'b-beta'], private_beta: ['Private Beta', 'b-beta'],
  coming_soon: ['Coming Soon', 'b-soon'], in_development: ['In Development', 'b-dev'],
  draft: ['Status to be confirmed', 'b-draft'], deprecated: ['Deprecated', 'b-old']
};
const badge = (s) => { const [t, c] = STATUS[s] || [s, 'b-draft']; return `<span class="badge ${c}">${t}</span>`; };
// Plain words for visitors; the data and the filters keep the short name.
const platformName = (x) => (x === 'PWA' ? 'Installable app' : x);
function productArtworkAlt(p) {
  const labels = { screenshot: 'product screen', illustration: 'illustrative product preview', promotional: 'promotional artwork' };
  return `${p.name} ${labels[p.artwork_type] || 'product image'}`;
}
function productArtworkNote(p) {
  const notes = {
    screenshot: 'Screenshot from the product app.',
    illustration: 'Illustrative product UI using sample data.',
    promotional: 'Promotional graphic from the product materials.'
  };
  return notes[p.artwork_type] || 'Product image from the product source materials.';
}
const PRODUCT_ART_SCREENS = {
  vidyaone: 'cal',
  invoicely: 'list',
  motorkatha: 'kanban',
  kadai: 'form',
  'zillion-arena': 'slots',
  zenfit: 'qr',
  zilliontrip: 'kanban'
};

let _catalog;
async function catalog() {
  // The static GitHub Pages build ships the same data as a plain file (window.SEYON_STATIC is set by the build).
  if (!_catalog) { const r = await fetch(window.SEYON_STATIC ? '/api/catalog.json' : '/api/catalog'); _catalog = await r.json(); }
  return _catalog;
}

// Theme picker in the header. theme.js (in <head>) stores and applies the choice; themes.css holds the colours.
const THEME_MODES = [
  ['light', 'Light', '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'],
  ['dark', 'Dark', '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/>'],
  ['auto', 'Auto', '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>']
];
const THEME_COLORS = [['violet', 'Zillion', '#2563ff, #7436f5'], ['ocean', 'Ocean', '#0a63b0, #12a5bd'], ['emerald', 'Emerald', '#047452, #4fae2c'], ['sunset', 'Sunset', '#e8590c, #c4246a'], ['rose', 'Rose', '#d42a72, #9b3fdb'], ['aurora', 'Aurora', '#0fa3a3, #7a4df0'], ['gold', 'Gold', '#8a5a00, #e0a92e'], ['crimson', 'Crimson', '#b3141f, #ff5a4d'], ['neon', 'Neon', '#12b5e8, #d417c4'], ['graphite', 'Graphite', '#2f3850, #8b96b3']];
const themePickerHTML = () => `<div class="theme-pick"><button type="button" class="theme-btn" id="themePick" aria-label="Theme" aria-expanded="false" aria-controls="themePop"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/></svg></button>
  <div class="theme-pop" id="themePop" hidden>
    <fieldset><legend>Appearance</legend><div class="theme-modes">${THEME_MODES.map(([k, t, p]) => `<label><input type="radio" name="zs-mode" value="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${t}</label>`).join('')}</div></fieldset>
    <fieldset><legend>Colour</legend><div class="theme-colors">${THEME_COLORS.map(([k, t, c]) => `<label><input type="radio" name="zs-color" value="${k}"><i style="--sw:linear-gradient(135deg,${c})" aria-hidden="true"></i>${t}</label>`).join('')}</div></fieldset>
  </div></div>`;
function wireThemePicker() {
  const btn = document.querySelector('#themePick'), pop = document.querySelector('#themePop'); if (!btn || !window.zsTheme) return;
  const sync = () => { const t = zsTheme.get(); pop.querySelectorAll('input').forEach((i) => { i.checked = i.value === (i.name === 'zs-mode' ? t.mode : t.color); }); };
  const open = (on) => { pop.hidden = !on; btn.setAttribute('aria-expanded', String(on)); if (on) sync(); };
  btn.addEventListener('click', () => open(pop.hidden));
  pop.addEventListener('change', (e) => zsTheme.set({ [e.target.name === 'zs-mode' ? 'mode' : 'color']: e.target.value }, e.target.closest('label')));
  document.addEventListener('click', (e) => { if (!pop.hidden && !e.target.closest('.theme-pick')) open(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) { open(false); btn.focus(); } });
  document.querySelector('.theme-pick').addEventListener('focusout', (e) => { if (e.relatedTarget && !e.relatedTarget.closest('.theme-pick')) open(false); });
  addEventListener('zs:theme', sync); sync();
}

window.seyonAnalytics = {
  track(eventName, payload = {}) {
    const event = {
      event: eventName,
      page: window.location.pathname,
      title: document.title,
      timestamp: new Date().toISOString(),
      payload
    };
    try {
      const key = 'seyon-analytics-events';
      const current = JSON.parse(localStorage.getItem(key) || '[]');
      current.push(event);
      localStorage.setItem(key, JSON.stringify(current.slice(-100)));
    } catch {}
    if (window.dispatchEvent) {
      window.dispatchEvent(new CustomEvent('seyon:analytics', { detail: event }));
    }
    if (window.SEYON_ANALYTICS_ENDPOINT) {
      try {
        fetch(window.SEYON_ANALYTICS_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(event),
          keepalive: true
        }).catch(() => {});
      } catch {}
    }
    return event;
  },
  getEvents() {
    try { return JSON.parse(localStorage.getItem('seyon-analytics-events') || '[]'); } catch { return []; }
  }
};

(async () => {
  const analyticsReady = () => window.seyonAnalytics && window.seyonAnalytics.track;
  if (document.prerendering) await new Promise((r) => document.addEventListener('prerenderingchange', r, { once: true }));   // a page prepared ahead counts only once it is opened
  if (analyticsReady()) {
    window.seyonAnalytics.track('page_view', { referrer: document.referrer || null });
  }
})();

// Services offered through our supporting partner LapupTech (https://www.lapuptech.com/).
const LAPUPTECH_URL = 'https://www.lapuptech.com/';
const SERVICES = [
  ['laptop-desktop-sales', '💻', 'Laptop and desktop sales', 'New and refurbished options, matched to your needs.'],
  ['laptop-repair', '🛠️', 'Laptop repair', 'Motherboard-level servicing and fault finding.'],
  ['servicing-thermal-paste', '🌡️', 'Servicing and thermal paste', 'Cleaning and thermal paste replacement to fix heat and noise.'],
  ['part-replacement', '🔧', 'Part replacement', 'Screen, keyboard, battery, hinge, RAM and SSD.'],
  ['custom-gaming-pcs', '🎮', 'Custom gaming PCs', 'Built around your games and budget.'],
  ['workstations', '🖥️', 'Workstations', 'High-performance systems for video editing and professional apps.'],
  ['spare-parts', '🧩', 'Spare parts', 'RAM, SSDs, graphics cards, processors and motherboards.'],
  ['windows-software-setup', '🪟', 'Windows and software setup', 'Installation, drivers and software configuration.'],
  ['data-recovery', '💾', 'Data recovery and troubleshooting', 'Help for failed drives and system problems.'],
  ['remote-support', '🌐', 'Remote support', 'Help with software and setup problems over the internet.'],
  ['custom-software', '⌨️', 'Custom software', 'Web applications, bike showroom and school management software.']
];
const serviceMenuHTML = () => `<div class="mega" id="svcMenu" role="region" aria-label="Services"><div class="wrap mega-inner">
  <div class="mega-grid">${SERVICES.map(([id, ic, t, d]) => `<a class="mega-item" href="/services#${id}"><span class="mega-ic" aria-hidden="true">${ic}</span><span><b>${esc(t)}</b><small>${esc(d)}</small></span></a>`).join('')}</div>
  <div class="mega-foot"><span>Services by our partner LapupTech</span><span class="mega-links"><a href="/services">All services</a><a href="${LAPUPTECH_URL}" target="_blank" rel="noopener">More at lapuptech.com ↗</a></span></div>
</div></div>`;

// Dropdown panels for Products, About and Contact (simple details at a glance).
const productMenuHTML = (products) => `<div class="mega" id="menu-products" role="region" aria-label="Products"><div class="wrap mega-inner">
  <div class="mega-grid mega-grid-3">${products.map((p) => `<a class="mega-item" href="/products/${esc(p.slug)}"><span class="mega-ic mega-logo">${productLogoMarkup(p)}</span><span><b>${esc(p.name)}</b><small>${esc(p.summary || p.tagline)}</small></span></a>`).join('')}</div>
  <div class="mega-foot"><span>${products.length} products for schools, shops, showrooms, gyms, sports venues and travel operators</span><span class="mega-links"><a href="/products">Browse all products</a><a href="/#find">Find the right one ↗</a></span></div>
</div></div>`;
const ABOUT_MENU = [
  ['🏢', 'Who we are', 'What we build and why.', '/about'],
  ['🎯', 'Vision and mission', 'What we are working towards.', '/about#our-vision'],
  ['🔒', 'Privacy policy', 'How we handle personal data under Indian law.', '/privacy'],
  ['📄', 'Terms of use', 'The terms for using this website.', '/terms']
];
const aboutMenuHTML = () => `<div class="mega" id="menu-about" role="region" aria-label="About"><div class="wrap mega-inner">
  <div class="mega-grid mega-grid-3">${ABOUT_MENU.map(([ic, t, d, h]) => `<a class="mega-item" href="${h}"><span class="mega-ic" aria-hidden="true">${ic}</span><span><b>${esc(t)}</b><small>${esc(d)}</small></span></a>`).join('')}</div>
  <div class="mega-foot"><span>Simple, dependable software</span><span class="mega-links"><a href="/about">About us</a><a href="/services">Our IT services ↗</a></span></div>
</div></div>`;
const contactMenuHTML = (site) => `<div class="mega" id="menu-contact" role="region" aria-label="Contact"><div class="wrap mega-inner"><div class="mega-grid mega-grid-3">
  <a class="mega-item mega-call" href="${telHref(site.whatsapp_display)}"><span class="mega-ic mega-callic" aria-hidden="true">📞</span><span><b>Call us</b><small>${esc(site.whatsapp_display)} · tap to call</small></span></a>
  <a class="mega-item" href="${waLink(site, 'Hello, I would like to know more about your software.')}" target="_blank" rel="noopener"><span class="mega-ic mega-wa" aria-hidden="true">💬</span><span><b>WhatsApp us</b><small>${esc(site.whatsapp_display)}</small></span></a>
  ${site.contacts.map((c) => `<a class="mega-item" href="${telHref(c.phone)}"><span class="mega-ic" aria-hidden="true">📞</span><span><b>${esc(c.name)}</b><small>${esc(c.phone)}</small></span></a>`).join('')}
  ${site.contact_email ? `<a class="mega-item" href="mailto:${esc(site.contact_email)}"><span class="mega-ic" aria-hidden="true">✉️</span><span><b>Email</b><small>${esc(site.contact_email)}</small></span></a>` : ''}
</div><div class="mega-foot"><span>Free walkthrough by phone or WhatsApp</span><span class="mega-links"><a href="/contact">Contact page</a><button type="button" class="mega-btn" data-enquiry="demo">Book a free demo</button></span></div></div></div>`;
const navDd = (key, label, panel, active, mini, end) => `<div class="nav-dd${mini ? ' mini' : ''}${end ? ' end' : ''}" data-dd="${key}" data-open="false"><button type="button" class="nav-dd-btn" aria-expanded="false" aria-haspopup="true" ${active === key ? 'aria-current="page"' : ''}>${label} <span class="chev" aria-hidden="true"></span></button>${panel}</div>`;

function wireDropdowns() {
  const all = [...document.querySelectorAll('.nav-dd')]; if (!all.length) return;
  const fine = () => matchMedia('(hover:hover) and (min-width:1151px)').matches;
  const closeAll = (except) => all.forEach((d) => { if (d !== except) { d.dataset.open = 'false'; d.querySelector('.nav-dd-btn').setAttribute('aria-expanded', 'false'); } });
  all.forEach((dd) => {
    const btn = dd.querySelector('.nav-dd-btn'); let t;
    const set = (open) => { clearTimeout(t); if (open) closeAll(dd); dd.dataset.open = String(open); btn.setAttribute('aria-expanded', String(open)); };
    // With a mouse the menu already opens on hover, so a click must keep it open; on touch screens a click toggles.
    btn.addEventListener('click', () => set(fine() ? true : dd.dataset.open !== 'true'));
    dd.addEventListener('mouseenter', () => { if (fine()) set(true); });
    dd.addEventListener('mouseleave', () => { if (fine()) t = setTimeout(() => set(false), 180); });
    dd.querySelectorAll('.mega a, .mega button').forEach((a) => a.addEventListener('click', () => set(false)));
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.nav-dd')) closeAll(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const o = all.find((d) => d.dataset.open === 'true'); if (o) { closeAll(); o.querySelector('.nav-dd-btn').focus(); } } });
}

function ensureHead() {
  const add = (sel, html) => { if (!document.head.querySelector(sel)) document.head.insertAdjacentHTML('beforeend', html); };
  const title = document.title, desc = document.querySelector('meta[name=description]')?.content || '';
  add('link[rel=icon]', '<link rel="icon" href="/favicon.svg" type="image/svg+xml">');
  add('link[rel=manifest]', '<link rel="manifest" href="/site.webmanifest">');
  add('meta[property="og:type"]', '<meta property="og:type" content="website">');
  add('meta[property="og:site_name"]', '<meta property="og:site_name" content="Zillion Software">');
  add('meta[property="og:title"]', `<meta property="og:title" content="${esc(title)}">`);
  if (desc) add('meta[property="og:description"]', `<meta property="og:description" content="${esc(desc)}">`);
  add('meta[property="og:image"]', `<meta property="og:image" content="${location.origin}/assets/brand/zillion-share.jpg">`);
  add('meta[name="twitter:card"]', '<meta name="twitter:card" content="summary_large_image">');
  add('link[rel=canonical]', `<link rel="canonical" href="${location.origin}${location.pathname}">`);
}

// Legal pages: build a sticky "On this page" list from the section headings and highlight the one being read.
function buildLegalToc() {
  const L = document.querySelector('.legal'); if (!L || L.dataset.toc) return; L.dataset.toc = 1;
  const hs = [...L.querySelectorAll('h2')]; if (hs.length < 3) return;
  hs.forEach((h, i) => { if (!h.id) h.id = 'sec-' + (i + 1); });
  const body = document.createElement('div'); body.className = 'legal-body';
  while (L.firstChild) body.appendChild(L.firstChild);
  const toc = document.createElement('nav'); toc.className = 'legal-toc'; toc.setAttribute('aria-label', 'On this page');
  toc.innerHTML = '<b>On this page</b>' + hs.map((h) => `<a href="#${esc(h.id)}">${esc(h.textContent)}</a>`).join('');
  L.classList.add('legal-layout'); L.append(toc, body);
  if (!('IntersectionObserver' in window)) return;
  const links = new Map([...toc.querySelectorAll('a')].map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { links.forEach((a) => a.classList.remove('on')); links.get(e.target.id)?.classList.add('on'); } }), { rootMargin: '-20% 0px -70% 0px' });
  hs.forEach((h) => io.observe(h));
}

// Phones: an app-style tab bar with the five main pages.
const TAB_ICONS = {
  home: '<path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5"/>', products: '<rect x="4" y="4" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2"/>',
  services: '<rect x="4.5" y="5" width="15" height="10.5" rx="2"/><path d="M2.5 19h19"/>', about: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>', contact: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z"/>'
};
function addTabBar(active) {
  if (document.querySelector('.tabbar')) return;
  const bar = document.createElement('nav'); bar.className = 'tabbar'; bar.setAttribute('aria-label', 'Quick navigation');
  bar.innerHTML = [['home', 'Home', '/'], ['products', 'Products', '/products'], ['services', 'Services', '/services'], ['about', 'About', '/about'], ['contact', 'Contact', '/contact']]
    .map(([k, t, h]) => `<a href="${h}" ${active === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${TAB_ICONS[k]}</svg>${t}</a>`).join('');
  document.body.appendChild(bar);
}

async function layout(active) {
  ensureHead();
  buildLegalToc();
  const { site, products, services } = await catalog();
  // The services list is managed in the admin dashboard (data/services.json); fall back to the built-in list if missing.
  if (services && services.items) { SERVICES.length = 0; services.items.forEach((s) => SERVICES.push([s.id, s.icon, s.title, s.description, s.group])); window.SERVICE_GROUPS = services.groups || {}; }
  document.querySelector('#nav').innerHTML = `<nav class="top site-header" aria-label="Main navigation"><div class="wrap header-inner">
    <div class="header-branding"><a class="brand" href="/" aria-label="${esc(site.company)} home"><span class="logo-crop header-logo"><img src="/assets/brand/zillion-light.webp" alt="Zillion Software: Beyond the Impossible"></span></a></div>
    ${themePickerHTML()}
    <button type="button" class="header-menu-toggle" id="menuBtn" aria-expanded="false" aria-controls="headerMenu"><span class="menu-glyph" aria-hidden="true"></span>Menu</button>
    <div class="header-menu" id="headerMenu">
      <div class="header-nav"><a href="/" ${active === 'home' ? 'aria-current="page"' : ''}>Home</a>${navDd('products', 'Products', productMenuHTML(products), active)}${navDd('services', 'Services', serviceMenuHTML(), active)}${navDd('about', 'About', aboutMenuHTML(), active)}${navDd('contact', 'Contact', contactMenuHTML(site), active)}</div>
      <div class="header-actions"><button type="button" class="header-tool" id="searchBtn" aria-label="Search products"><span class="search-glyph" aria-hidden="true"></span>Search</button>        <a class="header-call" href="${telHref(site.whatsapp_display)}" aria-label="Call us on ${esc(site.whatsapp_display)}"><span class="call-glyph" aria-hidden="true">📞</span><span class="call-text">Call us</span></a>
        <a class="header-demo" href="/#contact" data-enquiry="demo">Book a demo <span aria-hidden="true">↗</span></a></div>
    </div></div></nav>`;
  document.querySelector('#foot').innerHTML = `<footer class="site-footer"><div class="wrap">
    <div class="footer-top">
    <nav class="footer-links" aria-label="Footer"><h3>Quick links</h3><a href="/products">All products <span aria-hidden="true">↗</span></a><a href="/services">IT services</a><a href="/about">About us</a><a href="/contact">Contact</a><a href="/#faq">FAQ</a><a href="/#reviews">Customer reviews</a>${site.contact_email ? `<a href="mailto:${esc(site.contact_email)}">${esc(site.contact_email)}</a>` : ''}<a href="/privacy">Privacy policy</a><a href="/terms">Terms of use</a></nav></div>
    </div><div class="footer-bottom">
      <a class="footer-signature" href="/" aria-label="${esc(site.company)} home"><span class="logo-crop"><img src="/assets/brand/zillion-light.webp" alt="Zillion Software: Beyond the Impossible"></span></a>
      <a class="footer-partner" href="/services"><span>Hardware partner</span><img class="partner-logo" src="/assets/brand/lapuptech.webp" alt="${esc(site.partner)}" width="570" height="503" loading="lazy"></a>
      <p>© ${new Date().getFullYear()}, ${esc(site.company)}. All rights reserved.</p>
      <a class="footer-back-top" href="#nav">Back to top <span aria-hidden="true">↑</span></a>
    </div></footer>
    <a class="wa-float" href="${waLink(site)}" target="_blank" rel="noopener">💬 WhatsApp us</a>
    <div class="lb" id="lb"><img alt=""></div>`;
  if(!window.__fx){window.__fx=1;const s=document.createElement('script');s.src='/fx.js';document.body.appendChild(s);const q=document.createElement('script');q.src='/enquiry.js';document.body.appendChild(q);const m=document.createElement('script');m.src='/motion.js';document.body.appendChild(m);const x=document.createElement('script');x.src='/luxe.js';document.body.appendChild(x);if(document.querySelector('[data-model]')){const h=document.createElement('script');h.src='/stage.js';h.onload=()=>initHeroModel(products);document.body.appendChild(h);}}
  wireDropdowns();
  wireThemePicker();
  addTabBar(active);
  const menuButton = document.querySelector('#menuBtn');
  const menu = document.querySelector('#headerMenu');
  menuButton.onclick = () => {
    const expanded = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(expanded));
    menu.dataset.open = String(expanded);
  };
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) {
      menuButton.setAttribute('aria-expanded', 'false');
      menu.dataset.open = 'false';
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
      menuButton.setAttribute('aria-expanded', 'false');
      menu.dataset.open = 'false';
      menuButton.focus();
    }
  });
  document.addEventListener('click', (e) => {
    const lb = document.querySelector('#lb');
    if (e.target.matches('.gallery img')) { lb.querySelector('img').src = e.target.src; lb.classList.add('on'); }
    else if (lb.contains(e.target)) lb.classList.remove('on');
  });

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-enquiry]');
    if (target) {
      window.seyonAnalytics.track('cta_click', {
        type: target.dataset.enquiry || 'unknown',
        product: target.dataset.product || null,
        location: active || 'page'
      });
    }

    const productLink = event.target.closest('a[href*="/products/"]');
    if (productLink) {
      const slug = productLink.getAttribute('href').split('/products/')[1]?.replace(/\/?$/, '');
      if (slug) {
        window.seyonAnalytics.track('product_click', { slug, source: active || 'page' });
      }
    }
  });
}

// WhatsApp + phone helpers (numbers come from data/site.json)
const waLink = (site, text) => `https://wa.me/${site.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}`;
const telHref = (n) => 'tel:+91' + n.replace(/\D/g, '');
const contactLinks = (site) => site.contacts.map((c) => `<a href="${telHref(c.phone)}">${esc(c.name)} ${esc(c.phone)}</a>`).join(' · ');

// Original illustrated product screen (sample data, not a real screenshot).
function mock(p, small) {
  const m = p.mock; if (!m) return `<img class="logo" src="${esc(p.logo)}" alt="${esc(p.name)} logo">`;
  const pts = m.hero[2], mx = Math.max(...pts);
  const line = pts.map((v, i) => `${(i * 100 / (pts.length - 1)).toFixed(1)},${(36 - v / mx * 32).toFixed(1)}`).join(' ');
  const dot = (n) => small ? '' : `<span class="dot d${n}">${n}</span>`;
  const inner = `<div class="mk-bar"><i></i><i></i><i></i><b>${esc(m.title)}</b></div><div class="mk-body">
    <div class="rel"><div class="mk-hero"><small>${esc(m.hero[0])}</small><strong>${esc(m.hero[1])}</strong><svg viewBox="0 0 100 40" preserveAspectRatio="none"><polyline points="${line}" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>${dot(1)}</div>
    <div class="rel"><div class="mk-stats">${m.stats.map((s) => `<div><b>${esc(s[1])}</b><span>${esc(s[0])}</span></div>`).join('')}</div>${dot(2)}</div>
    <div class="rel"><div class="mk-list">${m.rows.map((r) => `<div class="mk-row"><span class="av">${esc(r[0])}</span><p><b>${esc(r[1])}</b><span>${esc(r[2])}</span></p><em>${esc(r[3])}</em></div>`).join('')}</div>${dot(3)}</div></div>
    <div class="mk-tabs rel">${m.tabs.map((t) => `<span>${esc(t)}</span>`).join('')}${dot(4)}</div>`;
  const body = p.frame === 'phone' ? `<div class="mk-in">${inner}</div>` : inner;
  return `<div class="mk ${p.frame === 'phone' ? 'phone' : ''} ${small ? 'sm' : ''}" style="--a:${esc(p.accent)}" role="img" aria-label="Illustrative ${esc(p.name)} screen with sample data">${body}</div>`;
}

// Square app-style mark for a product (wide wordmarks are cropped to their emblem by CSS).
function productLogoMarkup(product) {
  const logo = product.slug === 'kadai' ? '/assets/products/kadai/logo-mark.svg' : product.logo;
  return `<span class="product-symbol" data-product="${esc(product.slug)}">
    <img src="${esc(logo)}" alt="" width="152" height="152">
  </span>`;
}

function card(p) {
  const cardScreen = p.screens && p.screens.find((screen) => screen.kind === PRODUCT_ART_SCREENS[p.slug]);
  const media = p.artwork
    ? `<img class="product-artwork" src="${esc(p.artwork)}" alt="${esc(productArtworkAlt(p))}" loading="lazy" decoding="async">`
    : cardScreen && typeof screenHTML === 'function' ? screenHTML({ ...p, frame: 'browser' }, cardScreen) : mock(p, true);
  const action = { live: 'View product', public_beta: 'View beta', private_beta: 'View beta', coming_soon: 'Get notified', in_development: 'Get notified' }[p.status] || 'Learn more';
  return `<a class="card" href="/products/${esc(p.slug)}" style="--a:${esc(p.accent || '#3b82f6')}"><div class="shot product-art-${esc(p.slug)}"><div class="shot-frame">${media}</div></div><div class="body">
    <div class="row" style="gap:12px;flex-wrap:nowrap"><span class="clogo">${productLogoMarkup(p)}</span><h3 style="font-size:1.3rem">${esc(p.name)}</h3></div>${p.status === 'draft' ? '' : `<div>${badge(p.status)}</div>`}
    <p>${esc(p.tagline)}</p>
    <div class="row"><span class="chip">${esc(p.category)}</span></div>
    <span class="go">${action} →</span></div></a>`;
}

// Forms -------------------------------------------------------------
async function post(url, data, msgEl) {
  msgEl.className = 'msg'; msgEl.textContent = 'Sending…';
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || 'Failed');
    msgEl.className = 'msg ok'; msgEl.textContent = j.duplicate ? 'You are already on the list.' : 'Thank you — we have received it.'; return true;
  } catch (e) { msgEl.className = 'msg err'; msgEl.textContent = e.message; return false; }
}
