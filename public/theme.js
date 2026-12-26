// Theme choice. Loaded in <head>, before anything is drawn, so a page never flashes the wrong colours.
(function () {
  const KEY = 'zs-theme', MODES = ['light', 'dark', 'auto'], COLORS = ['violet', 'ocean', 'emerald', 'sunset', 'rose', 'aurora', 'gold', 'crimson', 'neon', 'graphite'];
  const root = document.documentElement, system = matchMedia('(prefers-color-scheme: dark)');
  const read = () => {
    let v = {}; try { v = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
    return { mode: MODES.includes(v.mode) ? v.mode : 'light', color: COLORS.includes(v.color) ? v.color : 'violet' };
  };
  let now = read(), fade, wiping = false;
  function apply() {
    root.dataset.theme = now.mode === 'auto' ? (system.matches ? 'dark' : 'light') : now.mode;
    root.dataset.color = now.color;
    let m = document.querySelector('meta[name=theme-color]');
    if (!m) { m = document.createElement('meta'); m.name = 'theme-color'; document.head.appendChild(m); }
    m.content = root.dataset.theme === 'dark' ? '#0c0d17' : '#ffffff';
  }
  apply();
  document.addEventListener('DOMContentLoaded', apply);
  system.addEventListener('change', () => { if (now.mode === 'auto') apply(); });
  // another open tab changed the theme
  addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { now = read(); apply(); dispatchEvent(new Event('zs:theme')); } });
  // back/forward can restore a page frozen with an older choice
  addEventListener('pageshow', (e) => { if (e.persisted) { now = read(); apply(); dispatchEvent(new Event('zs:theme')); } });
  window.zsTheme = {
    get: () => ({ ...now }),
    set(change, from) {
      const next = { ...now, ...change }; if (next.mode === now.mode && next.color === now.color) return;
      // the new colours spread out from the button that was pressed
      if (from && document.startViewTransition && !wiping && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        root.style.setProperty('--wx', x + 'px'); root.style.setProperty('--wy', y + 'px'); root.style.setProperty('--wr', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 'px');
        root.classList.add('wiping'); wiping = true; const end = () => { wiping = false; root.classList.remove('wiping'); };
        document.startViewTransition(() => this.set(change)).finished.then(end, end); return;
      }
      now = { ...now, ...change };
      try { localStorage.setItem(KEY, JSON.stringify(now)); } catch {}
      if (!wiping) root.classList.add('theming'); clearTimeout(fade); fade = setTimeout(() => root.classList.remove('theming'), 450);   // surfaces fade; clicks keep working
      apply();
    }
  };
})();
