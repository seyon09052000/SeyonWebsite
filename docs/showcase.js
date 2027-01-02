// The product screens as a turning 3D ring. Plain CSS 3D, so text stays sharp and no WebGL is needed.
const P3_LAYERS = '<i></i>'.repeat(5);
function showcaseHTML(p) {
  const phone = p.frame === 'phone';
  return `<div class="p3 ${phone ? 'p3-phone' : ''}" style="--product-accent:${esc(p.accent || '#6366f1')}"><div class="p3-view"><div class="p3-floor"></div><div class="p3-float"><div class="p3-ring">${p.screens.map((s, i) => `<div class="p3-item" data-i="${i}" style="--i:${i}">
    ${P3_LAYERS}<div class="p3-back">${productLogoMarkup(p)}</div><div class="p3-front">${screenHTML(p, s)}</div></div>`).join('')}</div></div></div></div>`;
}
// opts: every = ms per screen, onShow(i), auto = false to start still. Returns { show(i), pause(bool) }.
function startShowcase(root, p, opts = {}) {
  const box = root.querySelector('.p3'), ring = box.querySelector('.p3-ring'), items = [...box.querySelectorAll('.p3-item')], n = items.length, step = 360 / n;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, W = p.frame === 'phone' ? 236 : 440, H = p.frame === 'phone' ? 440 : 312;
  // every screen fills its panel: longer ones are drawn a little smaller
  items.forEach((el) => {
    const mk = el.querySelector('.mk'); let k = 1;
    for (let t = 0; t < 3; t++) { mk.style.setProperty('--mw', W / k + 'px'); mk.style.setProperty('--mh', 'auto'); const h = mk.offsetHeight; if (h * k <= H + 1) break; k = Math.max(.5, Math.min(k * .97, H / h)); }
    mk.style.setProperty('--mw', W / k + 'px'); mk.style.setProperty('--mh', H / k + 'px'); mk.style.setProperty('--mk', k);
  });
  const size = () => { if (box.clientWidth) box.style.setProperty('--k', Math.min(p.frame === 'phone' ? .84 : 1.1, box.clientWidth / (p.frame === 'phone' ? 470 : 560)).toFixed(3)); };
  size(); const ro = new ResizeObserver(size); ro.observe(box);
  let pos = 0, timer = 0, seen = false, busy = false, paused = opts.auto === false || still;
  const at = () => ((Math.round(pos) % n) + n) % n;
  const draw = () => { ring.style.setProperty('--turn', -pos * step + 'deg'); items.forEach((el, i) => el.classList.toggle('on', i === at())); };
  const queue = () => {
    clearTimeout(timer); if (!box.isConnected) { ro.disconnect(); io.disconnect(); return; }
    if (seen && !busy && !paused && !document.hidden && !document.body.classList.contains('motion-paused')) timer = setTimeout(() => { if (box.isConnected && !document.body.classList.contains('motion-paused')) go(pos + 1); queue(); }, opts.every || 3000);
  };
  const go = (to) => { pos = to; draw(); if (opts.onShow) opts.onShow(at()); };
  const near = (i) => { let d = (((i - at()) % n) + n) % n; if (d > n / 2) d -= n; go(Math.round(pos) + d); };   // the short way round
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; box.classList.toggle('seen', seen); queue(); }, { threshold: .25 }); io.observe(box);
  box.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { busy = true; queue(); } });
  box.addEventListener('pointerleave', () => { if (!drag) { busy = false; queue(); } });
  // drag to turn; a plain click on a side screen brings it to the front
  let drag = null;
  box.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { x: e.clientX, from: pos, moved: false, hit: e.target.closest('.p3-item') }; busy = true; queue(); });
  box.addEventListener('pointermove', (e) => {
    if (!drag) return; const dx = e.clientX - drag.x; if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) { drag.moved = true; box.setPointerCapture(e.pointerId); box.classList.add('dragging'); }
    pos = drag.from - dx / (box.clientWidth * .42); draw();
  });
  const drop = (e) => {
    if (!drag) return; const d = drag; drag = null; box.classList.remove('dragging'); busy = e.pointerType === 'mouse' && box.matches(':hover');
    if (d.moved) go(Math.round(pos)); else if (e.type === 'pointerup' && d.hit) near(+d.hit.dataset.i); queue();
  };
  box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
  document.addEventListener('visibilitychange', queue); addEventListener('zs:motion', queue);
  draw();
  return { around: () => { ring.classList.add('round'); go(Math.round(pos) + n); setTimeout(() => ring.classList.remove('round'), 2500); queue(); }, show: (i) => { near(i); queue(); }, pause: (v) => { paused = v; queue(); }, get paused() { return paused; } };
}
// Product pages: the picture at the top is a solid slab. Drag it any way (sideways by touch), press 360° for a full turn, double-click to set it straight.
function initSlab() {
  const turn = document.querySelector('.slab-turn'); if (!turn) return; let x = 0, y = 0, grab = null;
  const draw = () => { turn.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`; };
  const slow = (on) => { turn.classList.toggle('round', on); };
  turn.addEventListener('dragstart', (e) => e.preventDefault());
  turn.addEventListener('pointerdown', (e) => { if (e.button) return; grab = { px: e.clientX, py: e.clientY, x, y }; slow(false); turn.classList.add('held'); turn.setPointerCapture(e.pointerId); });
  turn.addEventListener('pointermove', (e) => { if (!grab) return; y = grab.y + (e.clientX - grab.px) * .55; if (e.pointerType !== 'touch') x = grab.x - (e.clientY - grab.py) * .55; draw(); });
  ['pointerup', 'pointercancel'].forEach((t) => turn.addEventListener(t, () => { grab = null; turn.classList.remove('held'); }));
  turn.addEventListener('dblclick', () => { slow(true); x = Math.round(x / 360) * 360; y = Math.round(y / 360) * 360; draw(); });
  const tags = document.querySelector('.stage-tags');
  tags.before(spinButton(() => { slow(true); y += 360; draw(); dispatchEvent(new Event('zs:around')); }, 'under-slab'));   // the logo block turns with it
}
