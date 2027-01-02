// Extras for the premium look (luxe.css). Loaded by layout() on every public page.
(function () {
  // Pages open at once: the browser prepares a page when the visitor points at its link. Browsers without this ignore it.
  if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules') && !(navigator.connection && navigator.connection.saveData)) {
    const s = document.createElement('script'); s.type = 'speculationrules';
    s.textContent = JSON.stringify({ prerender: [{ where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/admin*' } }, { not: { href_matches: '/api/*' } }, { not: { selector_matches: '[target=_blank]' } }] }, eagerness: 'moderate' }] });
    document.head.append(s);
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  // main buttons lean a little towards the pointer
  let held = null; const free = () => { if (held) held.style.translate = ''; held = null; };
  document.addEventListener('pointermove', (e) => {
    const b = e.target.closest && e.target.closest('.btn.primary, .header-demo'); if (b !== held) free(); if (!b) return; held = b;
    const r = b.getBoundingClientRect(); b.style.translate = `${((e.clientX - r.left) / r.width - .5) * 8}px ${((e.clientY - r.top) / r.height - .5) * 6}px`;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', free);
})();
