// The 3D stage on the home page. Source file: after a change run `npm run build:3d`, which writes public/scene3d.js.
// One canvas, three modules: software (a keypad of products), ai (papers in, draft out), hardware (laptop and parts).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, MeshStandardMaterial, MeshBasicMaterial, MeshLambertMaterial, LineBasicMaterial, LineSegments,
  Shape, ShapeGeometry, ExtrudeGeometry, SphereGeometry, BoxGeometry, PlaneGeometry, BufferGeometry, Float32BufferAttribute, CanvasTexture, SRGBColorSpace,
  ShaderMaterial, Points, TubeGeometry, Curve, HemisphereLight, DirectionalLight, PointLight, Color, Object3D, Raycaster, Vector2, Vector3, PCFShadowMap, ShadowMaterial, AdditiveBlending, PMREMGenerator
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const FONT = '"Sora", "Segoe UI", Arial, sans-serif';
const ease = (from, to, rate, dt) => from + (to - from) * (1 - Math.exp(-rate * dt));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function roundRect(w, h, r) {
  const s = new Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
// A slab with soft edges, lying flat: w along x, d along z, bottom at y = 0.
function slab(w, d, t, r, bevel = Math.min(.05, t / 3)) {
  const g = new ExtrudeGeometry(roundRect(w - bevel * 2, d - bevel * 2, Math.max(.01, r - bevel)), { depth: t - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 10 });
  g.translate(0, 0, bevel); g.rotateX(-Math.PI / 2); return g;
}
// A flat rounded picture with 0..1 texture coordinates, facing +z.
function plate(w, h, r) {
  const g = new ShapeGeometry(roundRect(w, h, r), 10), p = g.attributes.position, uv = [];
  for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / w + .5, p.getY(i) / h + .5);
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); return g;
}
function paint(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}
const std = (color, roughness = .5, metalness = 0, more) => new MeshStandardMaterial({ color, roughness, metalness, ...more });
const cast = (m, receive = true) => { m.castShadow = true; m.receiveShadow = receive; return m; };

/* ---------- Software: every product is a key on one keypad ---------- */
// The same crops the page uses for wide logos: [width, left, top, height/width] as parts of the tile.
const CROPS = { invoicely: [3.7931, -.1207, -.1207, 1 / 3], zenfit: [2.2599, -.0621, -.0565, .5] };
function logoTexture(product, redraw) {
  const bg = { motorkatha: '#14187a', zilliontrip: '#2f80ed' }[product.slug] || '#ffffff';
  let ctx;
  const tex = paint(512, 512, (c) => { ctx = c; c.fillStyle = bg; c.fillRect(0, 0, 512, 512); });
  const img = new Image();
  img.onload = () => {
    const crop = CROPS[product.slug], S = 512;
    if (crop) ctx.drawImage(img, crop[1] * S, crop[2] * S, crop[0] * S, crop[0] * S * crop[3]);
    else {
      const pad = ['vidyaone', 'kadai', 'motorkatha', 'zilliontrip', 'zillion-arena'].includes(product.slug) ? 0 : 44, a = (img.naturalWidth / img.naturalHeight) || 1, box = S - pad * 2;
      const w = a >= 1 ? box : box * a, h = a >= 1 ? box / a : box; const put = () => ctx.drawImage(img, (S - w) / 2, (S - h) / 2, w, h); put();
      if (!pad) { const [r, g, b, a] = ctx.getImageData(S / 2, 14, 1, 1).data; if (a) { ctx.fillStyle = `rgb(${r},${g},${b})`; ctx.fillRect(0, 0, S, S); put(); } }   // the logo's own colour fills its rounded corners
    }
    tex.needsUpdate = true; redraw();
  };
  img.src = product.slug === 'kadai' ? '/assets/products/kadai/logo-mark.svg' : product.logo;
  return tex;
}
function software({ products, tint, redraw }) {
  const outer = new Group(), root = new Group(), keys = [], targets = [], hitBox = new BoxGeometry(1.6, .85, 1.6), SIZE = 1.5, STEP = 1.72, cols = products.length > 6 ? 4 : 3, rows = Math.ceil(products.length / cols);
  outer.add(root); if (cols > 3) root.scale.setScalar(.86);   // four across, kept inside the same space
  const board = cast(new Mesh(slab(cols * STEP + .34, rows * STEP + .34, .42, .5, .09), tint('board'))); root.add(board);
  const well = new Mesh(plate(cols * STEP + .02, rows * STEP + .02, .42), new MeshLambertMaterial({ color: '#15171d' })); well.rotation.x = -Math.PI / 2; well.position.y = .425; well.receiveShadow = true; root.add(well);
  const cap = slab(SIZE, SIZE, .52, .34, .1), face = plate(SIZE - .2, SIZE - .2, .25);
  products.forEach((product, i) => {
    const inRow = Math.min(cols, products.length - Math.floor(i / cols) * cols), g = new Group();
    g.position.set((i % cols - (inRow - 1) / 2) * STEP, .5, (Math.floor(i / cols) - (rows - 1) / 2) * STEP);
    g.add(cast(new Mesh(cap, std('#3a3e48', .26, .92))));   // dark anodised metal; the logo carries the colour
    const f = new Mesh(face, new MeshBasicMaterial({ map: logoTexture(product, redraw), toneMapped: false })); f.rotation.x = -Math.PI / 2; f.position.y = .523; f.receiveShadow = true; g.add(f);
    g.userData = { product, press: 0, home: g.position.y, i }; keys.push(g); root.add(g);
    // the pointer tests a still, hidden box: the key itself moves, and would slip out from under the pointer
    const t = new Mesh(hitBox); t.visible = false; t.position.set(g.position.x, g.position.y + .3, g.position.z); t.userData.key = g; targets.push(t); root.add(t);
  });
  let age = 0;
  return { root: outer, keys, targets, yaw: -.5, lift: -.35, enter() { age = 0; },
    update(t, dt, hot, still) {
      age = still ? 9 : age + dt;
      // a slow wave runs over the keys; the one under the pointer goes down
      keys.forEach((k) => { const u = k.userData; u.press = ease(u.press, hot === k ? 1 : 0, 14, dt); k.position.y = u.home + (.13 + .13 * Math.sin(t * 1.3 - u.i * .85)) * (1 - u.press) - .05 * u.press + Math.pow(1 - clamp(age * 1.7 - .35 - u.i * .17, 0, 1), 3) * 1.9; });   // on arrival the keys drop in one after another
    } };
}

/* ---------- AI: everyday papers go in, a draft to check comes out ---------- */
const sheet = (title, lines, accent) => (c, w, h) => {
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = accent; c.fillRect(0, 0, w, 16);
  c.fillStyle = '#12163a'; c.font = `700 50px ${FONT}`; c.textBaseline = 'top'; c.fillText(title, 40, 54);
  lines.forEach((l, i) => { const y = 148 + i * 56; c.fillStyle = '#d5d9ea'; c.beginPath(); c.roundRect(40, y, (w - 80) * l[0], 22, 11); c.fill(); if (l[1]) { c.fillStyle = accent; c.beginPath(); c.roundRect(w - 40 - 86, y, 86, 22, 11); c.fill(); } });
};
function ai({ tint }) {
  const root = new Group(), paperMat = (draw) => new MeshStandardMaterial({ map: paint(512, 420, draw), roughness: .75 }), edge = std('#e9ebf7', .7);
  const card = (w, h, draw) => { const g = new Group(), b = cast(new Mesh(slab(w, h, .07, .12, .02), edge)); b.rotation.x = Math.PI / 2; g.add(b); const f = new Mesh(plate(w - .05, h - .05, .1), paperMat(draw)); f.position.z = .075; f.receiveShadow = true; g.add(f); return g; };
  const papers = [
    card(1.5, 1.23, sheet('Supplier bill', [[.55, 1], [.45, 1], [.6, 1], [.3, 1]], '#f97316')),
    card(1.5, 1.23, sheet('Enquiry', [[.9], [1], [.7], [.4]], '#16a34a')),
    card(1.5, 1.23, sheet('Paper register', [[.6, 1], [.6, 1], [.6, 1], [.6, 1]], '#0ea5e9'))
  ];
  papers.forEach((p, i) => { p.position.set(-3.05 + (i === 1 ? -.35 : 0), 1.4 - i * 1.4, i === 1 ? .35 : 0); p.rotation.set(0, .42, [.06, -.03, -.07][i]); p.userData.y = p.position.y; root.add(p); });
  const out = card(2.1, 1.72, (c, w, h) => {
    sheet('Draft ready', [[1], [.86], [.94]], '#6d4bff')(c, w, h);
    c.fillStyle = '#6d4bff'; c.beginPath(); c.roundRect(40, 322, 300, 66, 33); c.fill(); c.fillStyle = '#fff'; c.font = `700 30px ${FONT}`; c.fillText('You check it', 88, 340);
  });
  out.position.set(3, 0, .3); out.rotation.y = -.42; root.add(out);

  // the network in the middle: four columns of nodes, joined up
  const cols = [3, 5, 5, 3], pts = cols.map((n, x) => Array.from({ length: n }, (_, y) => new Vector3(-1.32 + x * .88, (y - (n - 1) / 2) * .68, ((x * 7 + y * 5) % 4 - 1.5) * .26)));
  const flat = pts.flat(), nodes = new InstancedMesh(new SphereGeometry(.125, 24, 16), tint('node'), flat.length), o = new Object3D();
  root.add(nodes);
  const ends = [], links = pts.slice(0, -1).flatMap((c, x) => c.flatMap((a, i) => pts[x + 1].filter((_, j) => Math.abs(j / Math.max(1, pts[x + 1].length - 1) - i / Math.max(1, c.length - 1)) < .55).map((b) => [a, b])));
  links.forEach(([a, b]) => ends.push(...a.toArray(), ...b.toArray()));
  const lg = new BufferGeometry(); lg.setAttribute('position', new Float32BufferAttribute(ends, 3)); root.add(new LineSegments(lg, tint('wire')));
  // sparks: paper -> network -> draft, each on its own route
  const N = 14, sparks = new InstancedMesh(new SphereGeometry(.062, 12, 10), tint('spark'), N), routes = Array.from({ length: N }, (_, k) => {
    const p = papers[k % 3].position, r = [new Vector3(p.x + .7, p.y, p.z)]; let i = k % 3;
    pts.forEach((c, x) => { i = x ? clamp(Math.round(i / Math.max(1, pts[x - 1].length - 1) * (c.length - 1)) + (k * 3 + x) % 3 - 1, 0, c.length - 1) : i; r.push(c[i]); });
    r.push(new Vector3(2.1, (k % 5 - 2) * .22, .3)); return r;
  });
  root.add(sparks); const v = new Vector3();
  return { root, yaw: -.12, lift: 0,
    update(t) {
      papers.forEach((p, i) => { p.position.y = p.userData.y + Math.sin(t * .9 + i * 1.9) * .06; }); out.position.y = Math.sin(t * .8) * .07;
      flat.forEach((p, i) => { o.position.copy(p); o.scale.setScalar(1 + .22 * Math.sin(t * 2.2 - p.x * 2.4 + i * .4)); o.updateMatrix(); nodes.setMatrixAt(i, o.matrix); }); nodes.instanceMatrix.needsUpdate = true;
      routes.forEach((r, k) => { const u = ((t * .17 + k / N) % 1) * (r.length - 1), s = Math.floor(u); v.lerpVectors(r[s], r[Math.min(s + 1, r.length - 1)], u - s); o.position.copy(v); o.scale.setScalar(clamp(Math.min(u, r.length - 1 - u) * 4, .01, 1)); o.updateMatrix(); sparks.setMatrixAt(k, o.matrix); }); sparks.instanceMatrix.needsUpdate = true;
    } };
}

/* ---------- Hardware: a laptop that opens, with memory and storage beside it ---------- */
function hardware({ tint }) {
  const root = new Group(), metal = std('#8b909c', .34, .9), dark = std('#171a2e', .6);
  root.add(cast(new Mesh(slab(4.3, 2.9, .17, .24, .05), metal)));
  const deck = new Mesh(plate(3.8, 1.42, .1), dark); deck.rotation.x = -Math.PI / 2; deck.position.set(0, .173, -.42); deck.receiveShadow = true; root.add(deck);
  const pad = new Mesh(plate(1.35, .78, .08), std('#b4b9ca', .42, .3)); pad.rotation.x = -Math.PI / 2; pad.position.set(0, .173, .88); pad.receiveShadow = true; root.add(pad);
  const COL = 13, ROW = 4, keyboard = new InstancedMesh(slab(.24, .24, .055, .05, .015), std('#343958', .55), COL * ROW + 1), o = new Object3D(); let n = 0;
  for (let r = 0; r < ROW; r++) for (let c = 0; c < COL; c++) { o.position.set((c - (COL - 1) / 2) * .284, .175, -.98 + r * .275); o.updateMatrix(); keyboard.setMatrixAt(n++, o.matrix); }
  o.position.set(0, .175, .13); o.scale.set(6.2, 1, .85); o.updateMatrix(); keyboard.setMatrixAt(n, o.matrix); root.add(keyboard);
  const lid = new Group(); lid.position.set(0, .15, -1.42);
  const shell = cast(new Mesh(slab(4.3, 2.75, .09, .24, .03), metal)); shell.position.z = 1.375; lid.add(shell);
  const screen = new Mesh(plate(4.08, 2.53, .15), new MeshBasicMaterial({ toneMapped: false, map: paint(1024, 635, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#10143c'); g.addColorStop(1, '#2a1a78'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const box = (x, y, bw, bh, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, bw, bh, r); c.fill(); };
    box(36, 36, 190, h - 72, 24, 'rgba(255,255,255,.09)'); for (let i = 0; i < 6; i++) { box(62, 74 + i * 78, 34, 34, 10, i === 1 ? '#8f7bff' : 'rgba(255,255,255,.3)'); box(110, 84 + i * 78, i % 2 ? 84 : 66, 14, 7, 'rgba(255,255,255,.38)'); }
    ['#4d8dff', '#8f7bff', '#2fc79a'].forEach((f, i) => { box(256 + i * 248, 36, 224, 124, 22, 'rgba(255,255,255,.1)'); box(280 + i * 248, 64, 38, 38, 12, f); box(280 + i * 248, 120, 128, 14, 7, 'rgba(255,255,255,.5)'); });
    box(256, 186, 720, h - 222, 24, 'rgba(255,255,255,.1)'); [.42, .6, .5, .74, .62, .86, .7, .96].forEach((v, i) => box(300 + i * 84, h - 74 - v * 280, 46, v * 280, 12, i === 7 ? '#8f7bff' : 'rgba(143,170,255,.62)'));
  }) }));
  screen.rotation.x = Math.PI / 2; screen.position.set(0, -.004, 1.375); screen.scale.y = 1; lid.add(screen); root.add(lid);
  // memory stick
  const ram = new Group(); ram.add(cast(new Mesh(slab(2, .56, .07, .04, .015), tint('board')))); for (let i = 0; i < 6; i++) { const chip = cast(new Mesh(new BoxGeometry(.22, .06, .27), dark)); chip.position.set(-.76 + i * .305, .1, -.04); ram.add(chip); }
  const gold = new Mesh(new BoxGeometry(1.86, .075, .07), std('#e3b54b', .35, .4)); gold.position.set(0, .036, .25); ram.add(gold); ram.position.set(3, 1.5, .5); ram.rotation.set(.95, -.4, .35); root.add(ram);
  // solid-state drive
  const ssd = new Group(); ssd.add(cast(new Mesh(slab(1.25, .92, .13, .1, .03), dark))); const label = new Mesh(plate(.98, .62, .06), new MeshStandardMaterial({ roughness: .6, map: paint(256, 162, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2563ff'); g.addColorStop(1, '#7436f5'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = `700 62px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SSD', w / 2, h / 2 + 4); }) }));
  label.rotation.x = -Math.PI / 2; label.position.y = .133; ssd.add(label); ssd.position.set(-3, 1.6, .5); ssd.rotation.set(.9, .45, -.12); root.add(ssd);
  let open = 0;
  return { root, yaw: -.38, lift: -.75, enter() { open = 0; },
    update(t, dt, hot, still) {
      open = still ? 1 : ease(open, 1, 2.1, dt); lid.rotation.x = -open * 1.87;   // flat on the keys -> leaning back
      ram.position.y = 1.5 + Math.sin(t * 1.1) * .1; ram.rotation.z = .35 + Math.sin(t * .7) * .07; ssd.position.y = 1.6 + Math.sin(t + 2) * .1; ssd.rotation.z = -.12 + Math.sin(t * .8 + 1) * .07;
    } };
}

/* ---------- About: the infinity ribbon from the logo ---------- */
class Infinity3 extends Curve {
  constructor(size, depth) { super(); this.size = size; this.depth = depth; }
  getPoint(u, p = new Vector3()) { const t = u * Math.PI * 2, d = 1 + Math.sin(t) ** 2; return p.set(this.size * Math.cos(t) / d, this.size * 1.18 * Math.sin(t) * Math.cos(t) / d, this.depth * Math.sin(t)); }
}
function ribbon({ tint, tone }) {
  const root = new Group(), path = new Infinity3(3.15, .62), geo = new TubeGeometry(path, 260, .36, 24, true), n = geo.attributes.position.count;
  geo.setAttribute('color', new Float32BufferAttribute(new Float32Array(n * 3), 3));
  root.add(cast(new Mesh(geo, std('#ffffff', .24, .12, { vertexColors: true }))));
  const N = 9, beads = new InstancedMesh(new SphereGeometry(.1, 20, 14), tint('spark'), N), orbit = new Infinity3(3.75, 1.15), o = new Object3D(), v = new Vector3(); root.add(beads);
  const paintTube = () => { const a = new Color(tone('--blue', '#2563ff')), b = new Color(tone('--violet', '#7436f5')), c = new Color(), col = geo.attributes.color; for (let i = 0; i < n; i++) { c.lerpColors(a, b, clamp(geo.attributes.position.getX(i) / 6.6 + .5, 0, 1)); col.setXYZ(i, c.r, c.g, c.b); } col.needsUpdate = true; };
  paintTube();
  return { root, recolour: paintTube, yaw: -.25, lift: .75, tilt: -.42, floorless: true,
    update(t) { root.rotation.z = Math.sin(t * .5) * .07; for (let i = 0; i < N; i++) { orbit.getPoint((t * .055 + i / N) % 1, v); o.position.copy(v); o.scale.setScalar(.75 + .4 * Math.sin(t * 1.6 + i * 2)); o.updateMatrix(); beads.setMatrixAt(i, o.matrix); } beads.instanceMatrix.needsUpdate = true; } };
}

/* ---------- Contact: a phone in the middle of a conversation ---------- */
function chat({ tint }) {
  const root = new Group(), phone = new Group(), body = cast(new Mesh(slab(2.2, 4.2, .2, .36, .07), std('#23273f', .35, .3))); body.rotation.x = Math.PI / 2; phone.add(body);
  const face = new Mesh(plate(2.02, 4.02, .29), new MeshBasicMaterial({ toneMapped: false, map: paint(512, 1019, (c, w, h) => {
    c.fillStyle = '#eef0fb'; c.fillRect(0, 0, w, h); c.fillStyle = '#17803c'; c.fillRect(0, 0, w, 150); c.fillStyle = '#fff'; c.beginPath(); c.arc(76, 92, 32, 0, 7); c.fill(); c.font = `700 36px ${FONT}`; c.textBaseline = 'middle'; c.fillText('Zillion Software', 126, 94);
    const say = (x, y, bw, bh, f, l) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, bw, bh, 28); c.fill(); c.fillStyle = l; for (let i = 0; i < Math.floor(bh / 44) - 1 || i === 0; i++) { c.beginPath(); c.roundRect(x + 28, y + 32 + i * 40, (bw - 56) * [1, .82, .6][i % 3], 16, 8); c.fill(); } };
    say(32, 196, 330, 150, '#fff', '#c9cee3'); say(150, 378, 330, 110, '#c9f2d4', '#86c79a'); say(32, 520, 300, 150, '#fff', '#c9cee3'); say(210, 702, 270, 110, '#c9f2d4', '#86c79a');
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(28, h - 116, w - 150, 76, 38); c.fill(); c.fillStyle = '#17803c'; c.beginPath(); c.arc(w - 66, h - 78, 38, 0, 7); c.fill();
  }) })); face.position.z = .206; phone.add(face); phone.rotation.z = -.08; root.add(phone);
  const bubble = (w, h, mat, side) => { const g = new Group(), b = cast(new Mesh(slab(w, h, .3, h * .42, .1), mat)); b.rotation.x = Math.PI / 2; g.add(b); const tail = cast(new Mesh(slab(.42, .42, .3, .1, .08), mat)); tail.rotation.x = Math.PI / 2; const hold = new Group(); hold.add(tail); hold.rotation.z = Math.PI / 4; hold.position.set(side * w * .27, -h / 2 + .06, 0); g.add(hold); return g; };
  const ask = bubble(2.1, 1.1, std('#ffffff', .4), 1), reply = bubble(1.75, 1.1, tint('board'), -1), dots = [];
  for (let i = 0; i < 3; i++) { const d = new Mesh(new SphereGeometry(.13, 20, 14), std('#ffffff', .4)); d.position.set((i - 1) * .4, 0, .34); reply.add(d); dots.push(d); }
  [[1.4, .16], [.95, -.16]].forEach(([w, y]) => { const l = new Mesh(plate(w, .13, .065), std('#aab0cf', .6)); l.position.set((w - 1.4) / 2, y, .312); ask.add(l); });
  ask.position.set(-2.35, 1.05, .5); ask.rotation.y = .3; reply.position.set(2.2, -.35, .7); reply.rotation.y = -.3; root.add(ask, reply);
  return { root, yaw: -.12, lift: .75, tilt: -.42, floorless: true,
    update(t) { phone.position.y = Math.sin(t * .9) * .08; ask.position.y = 1.05 + Math.sin(t * 1.1 + 1) * .12; reply.position.y = -.35 + Math.sin(t * 1.1 + 2.6) * .12; dots.forEach((d, i) => { d.position.y = Math.max(0, Math.sin(t * 5 - i * .8)) * .16; }); } };
}

/* ---------- Home: the logo's ribbon as 64 moving threads, with dust around it ---------- */
function flow({ tone }) {
  const root = new Group(), THREADS = 64, STEPS = 200, a = [], idx = [];
  for (let k = 0; k < THREADS; k++) for (let i = 0; i < STEPS; i++) { a.push(i / STEPS, k / (THREADS - 1), 0); const n = k * STEPS; idx.push(n + i, n + (i + 1) % STEPS); }
  const uni = { t: { value: 0 }, a: { value: new Color() }, b: { value: new Color() }, m: { value: new Vector2() } };
  const lines = new BufferGeometry(); lines.setAttribute('position', new Float32BufferAttribute(a, 3)); lines.setIndex(idx);
  const mesh = new LineSegments(lines, new ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `uniform float t; uniform vec2 m; varying float vx; varying float vk;
      void main() { float s = position.x * 6.2831853, k = position.y - .5, d = 1. + sin(s) * sin(s);
        float w = 1.75 + .35 * sin(s * 2. + t * .5), turn = s * 1.0 + t * .22 + k * 1.1;
        vec3 p = vec3(5.6 * cos(s) / d, 6.4 * sin(s) * cos(s) / d, 1.5 * sin(s));
        p += k * w * vec3(cos(turn) * .75, sin(turn), cos(turn * .5 + 1.) * 1.3);
        p.y += .14 * sin(s * 3. + t * 1.1 + k * 4.);
        vec2 to = m - p.xy; float pull = exp(-dot(to, to) * .16); p.z += pull * 1.5; p.xy -= to * pull * .16;
        vx = p.x / 12. + .5; vk = abs(k) * 2.; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_Position.z = gl_Position.w * .9999; }`,
    fragmentShader: `uniform vec3 a; uniform vec3 b; varying float vx; varying float vk;
      void main() { gl_FragColor = vec4(mix(a, b, clamp(vx, 0., 1.)), (.15 + .2 * vk)); }` }));
  mesh.frustumCulled = false; root.add(mesh);
  const N = 170, q = []; for (let i = 0; i < N; i++) { const r = (n) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); }; q.push((r(1) - .5) * 26, (r(2) - .5) * 11, (r(3) - .5) * 9); }
  const dust = new BufferGeometry(); dust.setAttribute('position', new Float32BufferAttribute(q, 3));
  const points = new Points(dust, new ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `uniform float t; varying float v; void main() { vec3 p = position; p.y += sin(t * .35 + p.x * 2.) * .5; p.x += cos(t * .22 + p.z * 3.) * .5; v = .35 + .65 * abs(sin(t * .7 + p.x * 9.)); vec4 e = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * e; gl_Position.z = gl_Position.w * .9999; gl_PointSize = 58. / -e.z; }`,
    fragmentShader: `uniform vec3 b; varying float v; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(b, vec3(1.), .55), smoothstep(.5, .05, d) * v * .7); }` }));
  points.frustumCulled = false; root.add(points);
  const recolour = () => { uni.a.value.set(tone('--blue', '#2563ff')).lerp(new Color('#fff'), .24); uni.b.value.set(tone('--violet', '#7436f5')).lerp(new Color('#fff'), .24); }; recolour();
  const aim = new Vector2(); let turn = 0;
  return { root, recolour, yaw: 0, point(x, y) { aim.set(x * 9 - 3, -y * 4.4); turn = x; },
    update(t, dt) { uni.t.value = t; uni.m.value.lerp(aim, 1 - Math.exp(-4 * dt)); this.yaw = ease(this.yaw, turn * .16, 3, dt); root.rotation.y = this.yaw; } };
}

/* ---------- Home, top of the page: the product keypad floating in front of the ribbon ---------- */
function home(ctx) {
  const root = new Group(), back = flow(ctx), front = software(ctx), pad = new Group();
  back.root.rotation.x = -.45; back.root.position.set(0, .7, -2.6); front.root.rotation.y = front.yaw; pad.add(front.root); pad.scale.setScalar(1.02); pad.position.y = .5; root.add(back.root, pad);
  return { root, keys: front.keys, targets: front.targets, pad, recolour: back.recolour, yaw: 0, lift: 0, side: 4.55, floorless: true, enter: front.enter, point: back.point,
    update(t, dt, hot, still) { back.update(t, dt); front.update(t, dt, hot, still); } };
}

/* ---------- Product pages: the product's own key, turning ---------- */
function logo({ products, redraw }) {
  const root = new Group(), p = products[0], spin = new Group(), tex = logoTexture(p, redraw);
  const block = cast(new Mesh(slab(4.6, 4.6, 1.15, 1.05, .24), std('#2a2d35', .28, .9))); block.rotation.x = Math.PI / 2; block.position.z = -.575; spin.add(block);
  [1, -1].forEach((s) => { const f = new Mesh(plate(3.95, 3.95, .8), new MeshBasicMaterial({ map: tex, toneMapped: false })   /* unlit: logos keep their exact colours */); f.position.z = s * .582; if (s < 0) f.rotation.y = Math.PI; spin.add(f); });
  root.add(spin); let age = 0;
  return { root, yaw: 0, lift: .75, tilt: -.42, floorless: true, enter() { age = 0; },
    update(t, dt, hot, still) { age = still ? 9 : age + dt; const e = 1 - Math.pow(1 - clamp(age / 1.9, 0, 1), 4); spin.rotation.y = (e - 1) * Math.PI * 2 + (still ? -.35 : Math.sin(t * .7) * .55); spin.rotation.x = .1 + Math.sin(t * .9) * .07; spin.position.y = Math.sin(t * 1.1) * .1; } };
}

/* ---------- The stage ---------- */
export function mountStage({ canvas, products, sharp = 2, start = 'software', onHover, onOpen, calm, zoom = 1 }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), camera = new PerspectiveCamera(30, 1, .1, 60);
  scene.add(new HemisphereLight('#eef0f6', '#14151a', .7));
  const pm = new PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .95; pm.dispose();   // soft studio light for the metal to reflect
  const key = new DirectionalLight('#ffffff', 2.7); key.position.set(-3.5, 8, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.normalBias = .03;
  Object.assign(key.shadow.camera, { left: -5.5, right: 9, top: 5.5, bottom: -5.5, near: 1, far: 20 }); scene.add(key);
  const glow = new PointLight('#b79bff', 40, 20); glow.position.set(5, 2.5, -4); scene.add(glow);
  const floor = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ opacity: .34 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  // materials that follow the visitor's colour theme
  const mats = { board: std('#1b1d23', .32, .92), node: std('#ffffff', .3, 0, { emissiveIntensity: .55 }), wire: new LineBasicMaterial({ transparent: true, opacity: .38 }), spark: new MeshBasicMaterial({ blending: AdditiveBlending, transparent: true, toneMapped: false }) };
  const recolour = () => { const css = getComputedStyle(document.documentElement), get = (n, d) => css.getPropertyValue(n).trim() || d; mats.board.color.set(get('--board', '#1b1d23')); const a = get('--st-accent', '#a9b4ff'); mats.node.color.set(a); mats.node.emissive.set(get('--solid', '#3b35e6')); mats.wire.color.set(a); mats.spark.color.set('#fff').lerp(new Color(a), .35); glow.color.set(get('--violet', '#7436f5')); Object.values(mods).forEach((m) => m.recolour && m.recolour()); redraw(); };

  const make = { software, ai, hardware, ribbon, chat, home, logo }, mods = {};
  let name = '', now = null, old = null, frame = 0, last = 0, clock = 1.2, visible = false, paused = !!calm, hot = null, chosen = null, spin = 0, spinTo = 0, lean = 0, leanTo = 0, tip = 0, tipTo = 0, round = 0, grab = null, dead = false;
  const ctx = { products, tint: (k) => mats[k], tone: (n, d) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d, redraw: () => redraw() };
  function redraw() { if (!frame && visible && !dead) { last = performance.now(); frame = requestAnimationFrame(tick); } }
  function show(next) {
    if (!make[next] || next === name) return; name = next; setHot(null);
    if (!mods[next]) { mods[next] = make[next](ctx); mods[next].k = 0; scene.add(mods[next].root); }
    if (old && old !== mods[next]) old.root.visible = false;
    old = now; now = mods[next]; now.root.visible = true; now.k = paused || !old ? now.k : 0; if (paused) { now.k = 1; if (old) { old.root.visible = false; old = null; } }
    now.enter && now.enter(); spinTo = spin = tipTo = tip = round = 0; redraw();
  }
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 800 ? 1.75 : sharp)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.zoom = zoom; const d = clamp(15.2 / Math.min(camera.aspect / 1.16, 1), 15.2, 27); camera.position.set(0, d * .5, d * .87); camera.lookAt(0, .45, 0); camera.updateProjectionMatrix(); redraw(); }
  function place(m, k, away) { const e = 1 - Math.pow(1 - k, 3), s = .72 + .28 * e; m.root.scale.setScalar(Math.max(.001, away ? 1 - e : s * (k > 0 ? 1 : 0))); m.root.position.y = m.lift + (m === mods.ai ? .55 : 0) + (away ? -e * 1.2 : (1 - e) * 1.6); if (m.side) { m.root.position.x = Math.min(m.side, camera.aspect * 1.72); m.pad.scale.setScalar(1.02 * clamp(camera.aspect / 2.45, .6, 1)); } const yaw = spin + turned() + (away ? e : e - 1) * 1.1 + Math.sin(clock * .45) * .17; if (m.pad) { m.pad.rotation.x = tip; m.pad.rotation.y = yaw; m.root.rotation.y = m.yaw; } else m.root.rotation.y = m.yaw + yaw; m.root.rotation.x = (m === mods.ai ? -.46 : m.tilt || 0) + lean + (m.pad ? 0 : tip); }
  // one full turn, slow at both ends
  const turned = () => round * round * (3 - 2 * round) * Math.PI * 2;
  function tick(ts) {
    frame = 0; const dt = Math.min(.05, (ts - last) / 1000 || .016); last = ts; if (!paused) clock += dt;
    spin = ease(spin, spinTo, 9, dt); lean = ease(lean, leanTo, 6, dt); tip = ease(tip, tipTo, 9, dt); if (round) { round += dt / 2.4; if (round >= 1) round = 0; }
    if (now) { now.k = paused ? 1 : Math.min(1, now.k + dt / 1.05); place(now, now.k); now.update(clock, dt, hot || chosen, paused); floor.position.y = now === mods.ai ? -2.6 : now.lift - .02; glow.intensity = now.pad ? 0 : 60; floor.visible = now !== mods.ai && !now.floorless && Math.abs(tip) < .12; }
    if (old) { old.gone = (old.gone || 0) + dt / .45; if (old.gone >= 1) { old.root.visible = false; old.gone = 0; old = null; } else place(old, old.gone, true); }
    renderer.render(scene, camera);
    const settling = round > 0 || Math.abs(tip - tipTo) > .001 || Math.abs(spin - spinTo) > .001 || Math.abs(lean - leanTo) > .001 || (now && now.keys && now.keys.some((k) => Math.abs(k.userData.press - ((hot || chosen) === k ? 1 : 0)) > .01));
    if (visible && (!paused || settling)) frame = requestAnimationFrame(tick);
  }

  // pointer: turn by dragging (any direction with a mouse; sideways by touch, so the page can still scroll), double-click to set it straight, press a key by hovering, open a product by clicking it
  const ray = new Raycaster(), xy = new Vector2();
  function pick(e) { if (!now || !now.targets) return null; const r = canvas.getBoundingClientRect(); xy.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(xy, camera); const hit = ray.intersectObjects(now.targets, false)[0]; return hit ? hit.object.userData.key : null; }
  function setHot(k) { if (k === hot) return; hot = k; canvas.style.cursor = k ? 'pointer' : ''; onHover && onHover(k ? k.userData.product : null); redraw(); }
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; grab = { x: e.clientX, y: e.clientY, from: spinTo, tip: tipTo, moved: false, id: e.pointerId }; if (e.pointerType !== 'mouse') setHot(pick(e)); });
  canvas.addEventListener('pointermove', (e) => {
    if (grab) { const dx = e.clientX - grab.x, dy = e.pointerType === 'touch' ? 0 : e.clientY - grab.y; if (!grab.moved && Math.hypot(dx, dy) > 6) { grab.moved = true; setHot(null); try { canvas.setPointerCapture(grab.id); } catch {} } if (grab.moved) { spinTo = grab.from + dx * .009; tipTo = grab.tip + dy * .009; redraw(); } return; }
    if (e.pointerType !== 'mouse') return; setHot(pick(e)); if (!paused) { const r = canvas.getBoundingClientRect(); leanTo = ((e.clientY - r.top) / r.height - .5) * .16; redraw(); }
  });
  const drop = (e) => { const g = grab; grab = null; if (g && !g.moved && e.type === 'pointerup') { const k = pick(e); if (k && onOpen) onOpen(k.userData.product); } if (g && g.moved && now && now.pad) { spinTo = Math.round(spinTo / Math.PI / 2) * Math.PI * 2; tipTo = 0; redraw(); } if (e.pointerType !== 'mouse') setHot(null); };   // home: the tray swings back, so it never rests over the product names
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  canvas.addEventListener('pointerleave', () => { if (!grab) { setHot(null); leanTo = 0; redraw(); } });
  canvas.addEventListener('dblclick', () => { spinTo = Math.round(spinTo / Math.PI / 2) * Math.PI * 2; tipTo = 0; redraw(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; });
  canvas.addEventListener('webglcontextrestored', () => { dead = false; redraw(); });

  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; redraw(); }).observe(canvas);
  new MutationObserver(recolour).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-color'] });
  recolour(); show(start); size();
  return { show, turn(by) { spinTo += by; redraw(); }, press(slug) { setHot((now && now.keys && now.keys.find((k) => k.userData.product.slug === slug)) || null); }, // keep one product's key down and turn the tray towards it
    choose(slug) { chosen = (now && now.keys && now.keys.find((k) => k.userData.product.slug === slug)) || null; if (chosen && !grab) { spinTo = Math.round(spinTo / Math.PI / 2) * Math.PI * 2 - chosen.position.x * .16; tipTo = 0; } redraw(); },
    around() { if (!round) round = .001; redraw(); },
    point(x, y) { if (now && now.point && !paused) { now.point(x, y); redraw(); } }, pause(on) { paused = on; redraw(); } };
}
