// Homepage header: a 3D scene of an AI core with four glass screens
// (website, dashboard, app, code) floating around it, linked by data lines.
// Renders with Three.js + bloom; pauses off screen, on a hidden tab or when
// the visitor presses pause; a single still frame under reduced motion.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const ORANGE = '#f0a35e';
const INK = '#d6dbe0';      // brightest UI text (kept under the bloom threshold)
const MUTED = 'rgba(214,219,224,.42)';
const FAINT = 'rgba(214,219,224,.14)';

/* ------------------------------------------------------------------ */
/* Screen artwork, drawn once into canvases                            */
/* ------------------------------------------------------------------ */
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function bar(g, x, y, w, h = 10, c = FAINT) { g.fillStyle = c; rr(g, x, y, w, h, h / 2); g.fill(); }
function panelBg(g, w, h) {
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, 'rgba(38,43,50,.97)'); gr.addColorStop(1, 'rgba(17,20,24,.97)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}
function chrome(g, w, label) {
  ['#e8715a', '#f0b45e', '#8fb88a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(40 + i * 26, 36, 8, 0, 7); g.fill(); });
  g.fillStyle = 'rgba(214,219,224,.07)'; rr(g, 140, 20, 330, 32, 16); g.fill();
  g.fillStyle = MUTED; g.font = '500 17px Inter, sans-serif'; g.fillText(label, 160, 42);
  g.fillStyle = 'rgba(214,219,224,.08)'; g.fillRect(0, 72, w, 2);
}

function drawWebsite() {
  const [c, g] = cnv(1024, 640); panelBg(g, 1024, 640); chrome(g, 1024, 'allvra.com');
  g.fillStyle = INK; g.font = '700 24px Inter, sans-serif'; g.fillText('Allvra', 56, 128);
  [560, 640, 720, 800].forEach((x) => bar(g, x, 114, 56, 8));
  g.fillStyle = ORANGE; rr(g, 880, 102, 96, 34, 17); g.fill();
  g.fillStyle = '#1b1e22'; g.font = '700 15px Inter, sans-serif'; g.fillText('Start', 910, 125);
  g.fillStyle = INK; g.font = '800 62px Inter, sans-serif'; g.fillText('Built to', 56, 236);
  g.fillStyle = ORANGE; g.fillText('convert.', 56, 304);
  bar(g, 56, 336, 380, 10, 'rgba(214,219,224,.22)'); bar(g, 56, 358, 300, 10);
  g.strokeStyle = 'rgba(214,219,224,.4)'; g.lineWidth = 2; rr(g, 56, 392, 150, 44, 22); g.stroke();
  g.fillStyle = INK; g.font = '600 16px Inter, sans-serif'; g.fillText('Learn more', 86, 420);
  const im = g.createLinearGradient(560, 160, 970, 420);
  im.addColorStop(0, 'rgba(240,163,94,.9)'); im.addColorStop(0.55, 'rgba(240,163,94,.25)'); im.addColorStop(1, 'rgba(60,66,74,.5)');
  g.fillStyle = im; rr(g, 560, 168, 410, 268, 18); g.fill();
  g.fillStyle = 'rgba(17,20,24,.55)'; rr(g, 610, 214, 230, 160, 10); g.fill();
  g.fillStyle = 'rgba(214,219,224,.5)'; rr(g, 590, 374, 270, 12, 6); g.fill();
  [56, 368, 680].forEach((x, i) => {
    g.fillStyle = 'rgba(214,219,224,.05)'; rr(g, x, 476, 290, 128, 16); g.fill();
    g.strokeStyle = 'rgba(214,219,224,.1)'; g.lineWidth = 2; g.stroke();
    bar(g, x + 24, 502, 70, 10, i === 0 ? ORANGE : 'rgba(214,219,224,.35)'); bar(g, x + 24, 530, 220, 9); bar(g, x + 24, 552, 170, 9);
  });
  return c;
}

function drawDashboard() {
  const [c, g] = cnv(1024, 640); panelBg(g, 1024, 640); chrome(g, 1024, 'Marketing');
  g.fillStyle = MUTED; g.font = '600 17px Inter, sans-serif'; g.fillText('Revenue', 52, 124);
  g.fillStyle = INK; g.font = '800 46px Inter, sans-serif'; g.fillText('$128,400', 52, 176);
  g.fillStyle = ORANGE; g.font = '700 20px Inter, sans-serif'; g.fillText('+32%', 290, 174);
  const pts = [[52, 420], [130, 392], [210, 404], [290, 340], [370, 356], [450, 292], [530, 306], [610, 236], [690, 222]];
  const ar = g.createLinearGradient(0, 220, 0, 440); ar.addColorStop(0, 'rgba(240,163,94,.45)'); ar.addColorStop(1, 'rgba(240,163,94,0)');
  g.beginPath(); g.moveTo(52, 440); pts.forEach(([x, y]) => g.lineTo(x, y)); g.lineTo(690, 440); g.closePath(); g.fillStyle = ar; g.fill();
  g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = ORANGE; g.lineWidth = 5; g.lineJoin = 'round'; g.stroke();
  [3, 5, 8].forEach((i) => { g.fillStyle = INK; g.beginPath(); g.arc(pts[i][0], pts[i][1], 7, 0, 7); g.fill(); });
  for (let i = 0; i < 4; i++) {
    const y = 108 + i * 84;
    g.fillStyle = i === 0 ? 'rgba(240,163,94,.12)' : 'rgba(214,219,224,.05)'; rr(g, 740, y, 240, 66, 14); g.fill();
    g.fillStyle = i === 0 ? 'rgba(240,163,94,.8)' : 'rgba(214,219,224,.3)'; g.beginPath(); g.arc(774, y + 33, 15, 0, 7); g.fill();
    bar(g, 802, y + 20, 120, 9, 'rgba(214,219,224,.35)'); bar(g, 802, y + 38, 150, 8);
  }
  const hs = [.35, .5, .42, .6, .55, .72, .84, 1];
  hs.forEach((h, i) => {
    const x = 52 + i * 62, bh = h * 120;
    const bg = g.createLinearGradient(0, 600 - bh, 0, 600);
    const col = i > 5 ? '240,163,94' : '214,219,224';
    bg.addColorStop(0, `rgba(${col},${i > 5 ? .95 : .45})`); bg.addColorStop(1, `rgba(${col},.08)`);
    g.fillStyle = bg; rr(g, x, 600 - bh, 40, bh, 6); g.fill();
  });
  g.lineWidth = 18; g.strokeStyle = 'rgba(214,219,224,.1)'; g.beginPath(); g.arc(860, 530, 62, 0, 7); g.stroke();
  g.strokeStyle = ORANGE; g.lineCap = 'round'; g.beginPath(); g.arc(860, 530, 62, -1.57, 3.3); g.stroke();
  g.fillStyle = INK; g.font = '800 26px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('69%', 860, 540); g.textAlign = 'left';
  return c;
}

function drawPhone() {
  const [c, g] = cnv(512, 1024);
  const bg = g.createLinearGradient(0, 0, 512, 1024); bg.addColorStop(0, '#2c3138'); bg.addColorStop(1, '#121519');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 1024);
  const gl = g.createRadialGradient(420, 60, 10, 420, 60, 420); gl.addColorStop(0, 'rgba(240,163,94,.55)'); gl.addColorStop(1, 'rgba(240,163,94,0)');
  g.fillStyle = gl; g.fillRect(0, 0, 512, 1024);
  g.fillStyle = '#07080a'; rr(g, 196, 26, 120, 34, 17); g.fill();
  g.fillStyle = INK; g.font = '700 22px Inter, sans-serif'; g.fillText('9:41', 52, 52);
  [['Sales today', '$8.4k'], ['Orders', '126']].forEach(([l, v], i) => {
    const x = 40 + i * 224;
    g.fillStyle = 'rgba(214,219,224,.13)'; rr(g, x, 104, 208, 160, 34); g.fill();
    g.fillStyle = MUTED; g.font = '600 20px Inter, sans-serif'; g.fillText(l, x + 24, 150);
    g.fillStyle = INK; g.font = '800 46px Inter, sans-serif'; g.fillText(v, x + 24, 226);
  });
  const cols = [['#ffcf9f', '#f0a35e'], ['#eef0f2', '#b9bec3'], ['#5b6168', '#2b2f34'], ['#f0a35e', '#c26a1f'],
    ['#8e959d', '#4b5157'], ['#ffe2c6', '#f6b67a'], ['#e9ebee', '#aab0b6'], ['#3a3f46', '#1d2024']];
  for (let i = 0; i < 16; i++) {
    const x = 46 + (i % 4) * 108, y = 304 + Math.floor(i / 4) * 116, [a, b] = cols[(i * 3) % cols.length];
    const gr = g.createLinearGradient(x, y, x + 84, y + 84); gr.addColorStop(0, a); gr.addColorStop(1, b);
    g.fillStyle = gr; rr(g, x, y, 84, 84, 22); g.fill();
  }
  g.fillStyle = 'rgba(214,219,224,.16)'; rr(g, 28, 852, 456, 128, 42); g.fill();
  [0, 1, 2, 3].forEach((i) => {
    const [a, b] = cols[[3, 1, 2, 5][i]], x = 58 + i * 108;
    const gr = g.createLinearGradient(x, 874, x + 84, 958); gr.addColorStop(0, a); gr.addColorStop(1, b);
    g.fillStyle = gr; rr(g, x, 874, 84, 84, 22); g.fill();
  });
  return c;
}

function drawCode() {
  const [c, g] = cnv(1024, 640); panelBg(g, 1024, 640); chrome(g, 1024, 'orders.ts');
  const K = ORANGE, F = '#ffd6ae', S = '#b9c9b4', T = 'rgba(214,219,224,.8)', C = 'rgba(214,219,224,.32)';
  const lines = [
    [[C, '// sync new orders to your CRM']],
    [[K, 'export async function '], [F, 'syncOrders'], [T, '() {']],
    [[T, '  '], [K, 'const '], [T, 'orders = '], [K, 'await '], [F, 'fetchOrders'], [T, '();']],
    [[T, '  '], [K, 'for '], [T, '('], [K, 'const '], [T, 'o '], [K, 'of '], [T, 'orders) {']],
    [[T, '    '], [K, 'await '], [T, 'crm.'], [F, 'upsert'], [T, '(o.customer);']],
    [[T, '    '], [K, 'await '], [T, 'invoices.'], [F, 'create'], [T, '(o);']],
    [[T, '    '], [K, 'await '], [T, 'notify.'], [F, 'team'], [T, '('], [S, "'sales'"], [T, ');']],
    [[T, '  }']],
    [[T, '  '], [K, 'return '], [T, 'orders.length;']],
    [[T, '}']],
  ];
  g.font = '500 21px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  lines.forEach((parts, i) => {
    const y = 128 + i * 40;
    g.fillStyle = 'rgba(214,219,224,.22)'; g.fillText(String(i + 1).padStart(2, ' '), 34, y);
    let x = 84;
    parts.forEach(([col, txt]) => { g.fillStyle = col; g.fillText(txt, x, y); x += g.measureText(txt).width; });
  });
  g.fillStyle = ORANGE; g.fillRect(84, 128 + 10 * 40 - 20, 12, 24);
  g.fillStyle = 'rgba(214,219,224,.08)'; g.fillRect(724, 74, 2, 566);
  ['Build', 'Test', 'Deploy'].forEach((l, i) => {
    const y = 112 + i * 160;
    g.fillStyle = 'rgba(214,219,224,.05)'; rr(g, 752, y, 236, 72, 16); g.fill();
    g.fillStyle = ORANGE; g.beginPath(); g.arc(792, y + 36, 18, 0, 7); g.fill();
    g.strokeStyle = '#1b1e22'; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(783, y + 36); g.lineTo(790, y + 43); g.lineTo(802, y + 30); g.stroke();
    g.fillStyle = INK; g.font = '600 22px Inter, sans-serif'; g.fillText(l, 826, y + 44);
  });
  return c;
}

function glowTexture() {
  const [c, g] = cnv(128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,236,214,1)'); gr.addColorStop(0.2, 'rgba(240,163,94,.65)'); gr.addColorStop(1, 'rgba(240,163,94,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */
function roundedShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function makeScreen(canvas, w, h, r, glassMat) {
  const group = new THREE.Group();
  const shape = roundedShape(w, h, r);
  const depth = 0.05;
  const slabGeo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 4, curveSegments: 16 });
  slabGeo.translate(0, 0, -depth - 0.018);
  group.add(new THREE.Mesh(slabGeo, glassMat));

  const faceGeo = new THREE.ShapeGeometry(shape, 16);
  const uv = faceGeo.attributes.uv, pos = faceGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const face = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  face.position.z = 0.004;
  group.add(face);

  const edgePts = shape.getPoints(40).map((p) => new THREE.Vector3(p.x, p.y, 0.008));
  const edge = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(edgePts),
    new THREE.LineBasicMaterial({ color: new THREE.Color(ORANGE).multiplyScalar(1.25), transparent: true, opacity: 0.55 }));
  group.add(edge);
  group.userData = { w, h, tex };
  return group;
}

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */
async function init(root) {
  const canvas = root.querySelector('.h3d-canvas');
  const pauseBtn = root.querySelector('.h3d-pause');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { root.classList.add('h3d--fallback'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  // Make sure the screen artwork uses the site font.
  if (document.fonts) {
    try { await Promise.race([Promise.all(['500 20px Inter', '600 20px Inter', '700 20px Inter', '800 20px Inter'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* fall back to system font */ }
  }

  const scene = new THREE.Scene();
  const BG = new THREE.Color('#111418');
  scene.background = BG;
  scene.fog = new THREE.Fog(BG, 8, 15);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0.35, 9);

  scene.add(new THREE.AmbientLight('#ffffff', 0.5));
  const key = new THREE.DirectionalLight('#ffffff', 1.1); key.position.set(-3, 4, 5); scene.add(key);
  const coreLight = new THREE.PointLight(ORANGE, 14, 7, 2); scene.add(coreLight);

  // --- AI core ---
  const core = new THREE.Group(); scene.add(core);
  const glow = glowTexture();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6 }));
  halo.scale.setScalar(2.3); core.add(halo);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.46, 64, 64),
    new THREE.MeshStandardMaterial({ color: '#3a2412', emissive: ORANGE, emissiveIntensity: 1.35, roughness: 0.35, metalness: 0.1 }));
  core.add(orb);
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 1),
    new THREE.MeshBasicMaterial({ color: '#f6d7b8', wireframe: true, transparent: true, opacity: 0.16 }));
  core.add(shell);
  const rings = [];
  [[1.02, 1.15, 0.25], [1.24, -0.55, 0.9]].forEach(([rad, rx, rz], i) => {
    const ring = new THREE.Group(); ring.rotation.set(rx, 0, rz);
    ring.add(new THREE.Mesh(new THREE.TorusGeometry(rad, 0.006, 8, 200),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(ORANGE).multiplyScalar(i ? 0.8 : 1.3), transparent: true, opacity: i ? 0.45 : 0.85 })));
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 16), new THREE.MeshBasicMaterial({ color: '#fff3e6' }));
    bead.position.x = rad; ring.add(bead);
    const beadGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    beadGlow.scale.setScalar(0.35); bead.add(beadGlow);
    core.add(ring); rings.push(ring);
  });
  // "AI" mark on the core
  {
    const [c, g] = cnv(256, 128);
    g.fillStyle = '#24180e'; g.font = '800 92px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('AI', 128, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false }));
    mark.scale.set(0.62, 0.31, 1); mark.renderOrder = 5; core.add(mark);
  }

  // --- Glass screens ---
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#1a1e23', metalness: 0.25, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, envMapIntensity: 0.9 });
  const rig = new THREE.Group(); scene.add(rig);
  const SCREENS = [
    { art: drawWebsite(), w: 1.92, h: 1.2, r: 0.07, pos: [-2.25, 1.0, 0.2], yaw: 0.38, out: false },
    { art: drawDashboard(), w: 1.92, h: 1.2, r: 0.07, pos: [2.3, 0.95, -0.3], yaw: -0.4, out: true },
    { art: drawPhone(), w: 0.74, h: 1.48, r: 0.12, pos: [-1.55, -1.12, 0.9], yaw: 0.3, out: true },
    { art: drawCode(), w: 1.92, h: 1.2, r: 0.07, pos: [2.05, -1.12, 0.55], yaw: -0.34, out: false },
  ];
  const screens = SCREENS.map((d, i) => {
    const s = makeScreen(d.art, d.w, d.h, d.r, glassMat);
    s.userData = { ...s.userData, ...d, i, base: new THREE.Vector3(...d.pos) };
    s.position.copy(s.userData.base);
    s.rotation.y = d.yaw;
    rig.add(s);
    return s;
  });

  // --- Data links from the core to each screen ---
  const N = 48;
  const links = screens.map((s) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.32 }));
    scene.add(line);
    const packets = [0, 0.5].map(() => {
      const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      p.scale.setScalar(0.26); scene.add(p); return p;
    });
    return { s, line, geo, curve: new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()), packets };
  });
  const tmp = new THREE.Vector3();
  function updateLinks(t) {
    links.forEach((L, i) => {
      const { w, h, base } = L.s.userData;
      // Anchor on the screen corner that faces the core.
      tmp.set(-Math.sign(base.x) * w * 0.42, -Math.sign(base.y) * h * 0.38, 0);
      L.s.localToWorld(tmp);
      const end = tmp.clone();
      const start = end.clone().sub(core.position).normalize().multiplyScalar(0.62);
      const mid = start.clone().add(end).multiplyScalar(0.5); mid.y += 0.35 * Math.sign(base.y || 1); mid.z += 0.3;
      L.curve.v0.copy(start); L.curve.v1.copy(mid); L.curve.v2.copy(end);
      const arr = L.geo.attributes.position.array;
      for (let k = 0; k < N; k++) { L.curve.getPoint(k / (N - 1), tmp); arr[k * 3] = tmp.x; arr[k * 3 + 1] = tmp.y; arr[k * 3 + 2] = tmp.z; }
      L.geo.attributes.position.needsUpdate = true;
      L.packets.forEach((p, j) => {
        let u = ((t * 0.32 + j * 0.5 + i * 0.17) % 1);
        if (!L.s.userData.out) u = 1 - u; // inputs flow into the core, outputs flow out
        L.curve.getPoint(u, p.position);
        p.material.opacity = Math.sin(Math.PI * u) * 0.95;
      });
    });
  }

  // --- A little floating dust for depth ---
  {
    const n = 90, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = (Math.random() - 0.5) * 11; arr[i * 3 + 1] = (Math.random() - 0.5) * 6; arr[i * 3 + 2] = (Math.random() - 0.5) * 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const dust = new THREE.Points(g, new THREE.PointsMaterial({ color: '#c9ced4', size: 0.025, transparent: true, opacity: 0.35, depthWrite: false }));
    scene.add(dust); rig.userData.dust = dust;
  }

  // --- Post-processing ---
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.7, 0.4, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---------------- Layout ---------------- */
  // The canvas covers the whole header; the camera view is shifted so the
  // scene sits to the right of the copy on desktop and below it on phones.
  let W = 0, H = 0, mobile = false;
  function layout() {
    W = root.clientWidth; H = root.clientHeight;
    if (!W || !H) return;
    mobile = W < 900;
    renderer.setSize(W, H, false);
    composer.setSize(W, H);
    camera.aspect = W / H;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    let cx, cy, regionW, regionH;
    if (mobile) {
      const copy = root.querySelector('.h3d-copy');
      const top = copy ? copy.offsetTop + copy.offsetHeight : H * 0.55;
      regionW = W; regionH = Math.max(260, H - top - 10);
      cx = W / 2; cy = top + regionH / 2;
    } else {
      regionW = W * 0.56; regionH = H * 0.92;
      cx = W * 0.705; cy = H * 0.5;
    }
    const halfW = mobile ? 3.75 : 3.6, halfH = 2.05; // scene extent in world units
    const d = Math.max(halfW * H / (tan * regionW), halfH * H / (tan * regionH));
    camera.position.z = Math.max(6, d);
    scene.fog.near = camera.position.z - 1.5; scene.fog.far = camera.position.z + 6;
    camera.setViewOffset(W, H, -(cx - W / 2), -(cy - H / 2), W, H);
    camera.updateProjectionMatrix();
  }

  /* ---------------- Animation ---------------- */
  const pointer = new THREE.Vector2(), look = new THREE.Vector2();
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = root.getBoundingClientRect();
    pointer.set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
  });
  root.addEventListener('pointerleave', () => pointer.set(0, 0));

  let t = 0, last = 0, raf = 0, visible = true, paused = reduced;
  const baseCam = camera.position.clone();
  function step(dt) {
    t += dt;
    look.lerp(pointer, Math.min(1, dt * 3));
    rig.rotation.y = Math.sin(t * 0.18) * 0.16 + look.x * 0.25;
    rig.rotation.x = look.y * 0.12;
    screens.forEach((s) => {
      const { base, i, yaw } = s.userData;
      s.position.set(base.x, base.y + Math.sin(t * 0.7 + i * 1.7) * 0.06, base.z);
      s.rotation.set(Math.sin(t * 0.5 + i) * 0.03, yaw + Math.sin(t * 0.4 + i * 2) * 0.05, 0);
    });
    shell.rotation.y = t * 0.15; shell.rotation.x = t * 0.08;
    rings[0].rotation.z += dt * 0.6; rings[1].rotation.z -= dt * 0.35;
    halo.material.opacity = 0.55 + Math.sin(t * 1.6) * 0.08;
    rig.userData.dust.rotation.y = t * 0.02;
    camera.position.x = baseCam.x + look.x * 0.4;
    camera.position.y = 0.35 - look.y * 0.25;
    camera.lookAt(0, 0, 0);
    rig.updateMatrixWorld(true);
    updateLinks(t);
  }
  function render() { composer.render(); }
  function frame(now) {
    raf = 0;
    if (!visible || document.hidden || paused) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    step(dt); render();
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && visible && !document.hidden && !paused) { last = 0; raf = requestAnimationFrame(frame); } }

  function setPaused(p) {
    paused = p;
    root.classList.toggle('is-paused', p);
    pauseBtn.setAttribute('aria-label', p ? 'Play animation' : 'Pause animation');
    kick();
  }
  pauseBtn.addEventListener('click', () => setPaused(!paused));

  layout();
  baseCam.copy(camera.position);
  t = reduced ? 2.2 : 0;
  step(0); render();
  root.classList.add('is-ready');

  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { visible = e[0].isIntersecting; kick(); }).observe(root);
  document.addEventListener('visibilitychange', kick);
  let rz = 0;
  new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { layout(); baseCam.copy(camera.position); step(0); render(); }); }).observe(root);
  setPaused(paused);

  window.__hero3d = { state: () => ({ t, paused, visible, mobile }), seek: (v) => { t = v; step(0); render(); } };
}

const root = document.querySelector('[data-hero3d]');
if (root) init(root);
