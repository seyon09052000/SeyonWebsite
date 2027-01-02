function initProductExplorer(products) {
  const switcher = document.getElementById('productSwitcher');
  const preview = document.getElementById('heroVis');
  const description = document.getElementById('previewDescription');
  const link = document.getElementById('previewLink');
  const previous = document.getElementById('previewPrev');
  const next = document.getElementById('previewNext');
  const motionToggle = document.getElementById('motionToggle');
  const featuredProducts = document.getElementById('featuredProducts');

  motionToggle.addEventListener('click', () => {
    setTimeout(() => dispatchEvent(new Event('zs:motion')));
    const paused = document.body.classList.toggle('motion-paused');
    const label = paused ? 'Play animations' : 'Pause animations';
    motionToggle.textContent = paused ? '▶ Play' : 'Ⅱ Pause';
    motionToggle.setAttribute('aria-pressed', String(paused));
    motionToggle.setAttribute('aria-label', label);
    motionToggle.title = label;
  });

  if (!products.length) {
    featuredProducts.innerHTML = '<p class="empty">Product details will be available here.</p>';
    preview.innerHTML = '<p class="empty">Product previews will be available here.</p>';
    previous.disabled = true;
    next.disabled = true;
    return;
  }

  let selected = 0, turning = null;
  motionToggle.before(spinButton(() => { if (turning) turning.around(); }));
  featuredProducts.innerHTML = products.map((product, index) => `
    <a class="featured-product" href="/products/${esc(product.slug)}"
      style="--n:${index};--product-accent:${esc(product.accent || '#6366f1')}">
      <span class="featured-icon">${productLogoMarkup(product)}</span>
      <div><h3>${esc(product.name)}</h3><p>${esc(product.category)}</p></div>
    </a>`).join('');
  switcher.innerHTML = products.map((product, index) => {
    // The logos are already at the top of the page, so this list is about the visitor's business instead.
    return `<button type="button" class="biz-tab" style="--product-accent:${esc(product.accent || '#6366f1')}" data-index="${index}" aria-pressed="false" aria-controls="heroVis">
      <span class="biz-logo preview-mark">${productLogoMarkup(product)}</span><b>${esc((product.industries || []).join(', ') || product.category)}</b><span>${esc(product.name)}</span>
    </button>`;
  }).join('');

  function render(index) {
    preview.style.setProperty('--preview-enter-x', index < selected ? '-20px' : '20px');
    selected = (index + products.length) % products.length;
    const product = products[selected];
    preview.style.setProperty('--product-accent', product.accent || '#6366f1');
    preview.parentElement.style.setProperty('--product-accent', product.accent || '#6366f1');
    const previewScreen = product.screens && product.screens.find((screen) => screen.kind === PRODUCT_ART_SCREENS[product.slug]);
    const artwork = product.artwork
      ? `<img class="product-artwork" src="${esc(product.artwork)}" alt="${esc(productArtworkAlt(product))}" decoding="async">`
      : previewScreen && typeof screenHTML === 'function' ? screenHTML(product, previewScreen) : mock(product, true);
    const ring = product.screens && product.screens.length > 2 && typeof startShowcase === 'function';
    if (ring) { preview.innerHTML = showcaseHTML(product); turning = startShowcase(preview, product, { every: 3000 }); }
    else preview.innerHTML = `<div class="preview-window ${product.frame === 'phone' ? 'mobile-preview' : ''}">
      <div class="preview-brand"><span class="preview-mark">${productLogoMarkup(product)}</span>
        <strong>${esc(product.name)}</strong><span>${esc(product.category)}</span></div>
      <div class="preview-screen product-art-${esc(product.slug)}">${artwork}</div>
    </div>`;
    description.innerHTML = `<strong>${esc(product.name)}</strong><span>${esc(product.tagline)}</span>`;
    link.href = '/products/' + product.slug;
    link.innerHTML = `Explore ${esc(product.name)} <span aria-hidden="true">↗</span>`;
    link.setAttribute('aria-label', 'View ' + product.name);
    window.zsChosen = product.slug; dispatchEvent(new CustomEvent('zs:chosen', { detail: product.slug }));   // the 3D trays press this product's key (stage.js)
    switcher.querySelectorAll('button').forEach((button, buttonIndex) => {
      button.setAttribute('aria-pressed', String(buttonIndex === selected));
    });
  }

  switcher.addEventListener('click', event => {
    const button = event.target.closest('button[data-index]');
    if (button) render(Number(button.dataset.index));
  });
  previous.addEventListener('click', () => render(selected - 1));
  next.addEventListener('click', () => render(selected + 1));
  previous.disabled = products.length < 2;
  next.disabled = products.length < 2;
  render(selected);

  // On wide screens the preview moves on by itself every 9 seconds while it is in view.
  // It stops for good once the visitor chooses a product, and waits while they point at it, use the keyboard in it, or pause animations.
  const area = switcher.closest('section');
  if (products.length < 2 || !matchMedia('(min-width: 1001px) and (prefers-reduced-motion: no-preference)').matches) return;
  const frame = preview.parentElement;
  const lock = () => { const keep = selected; let tallest = 0; frame.style.minHeight = ''; products.forEach((_, i) => { render(i); tallest = Math.max(tallest, frame.offsetHeight); }); frame.style.minHeight = tallest + 'px'; render(keep); };   // one height for every product
  lock(); Promise.all(products.filter(p => p.artwork).map(p => { const i = new Image(); i.src = p.artwork; return i.decode().catch(() => {}); })).then(lock);   // again once the pictures are in
  let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; lock(); } });
  let timer = 0, seen = false, busy = false, done = false;
  const sync = () => {
    clearTimeout(timer); const on = seen && !busy && !done && !document.hidden && !document.body.classList.contains('motion-paused');
    area.classList.toggle('auto-play', on); description.setAttribute('aria-live', on ? 'off' : 'polite');
    if (on) timer = setTimeout(() => { render(selected + 1); sync(); }, 9000);   // long enough for three of its screens
  };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { threshold: .35 }).observe(area);
  area.addEventListener('pointerenter', () => { busy = true; sync(); }); area.addEventListener('pointerleave', () => { busy = false; sync(); });
  area.addEventListener('focusin', () => { busy = true; sync(); }); area.addEventListener('focusout', () => { busy = false; sync(); });
  [switcher, previous, next].forEach(el => el.addEventListener('click', () => { done = true; sync(); }));
  motionToggle.addEventListener('click', sync); document.addEventListener('visibilitychange', sync);
}
