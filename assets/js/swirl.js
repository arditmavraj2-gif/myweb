/* Allvra hero: a slowly turning white sculpted swirl (Three.js). */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.querySelector('.hero-gl');
const panel = document.querySelector('.hero-panel');

function supportsWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}

try {
  if (canvas && panel && supportsWebGL()) init();
} finally {
  // tell the loader the heavy startup work is done
  window.__allvraGL = true;
  window.dispatchEvent(new Event('allvra:gl'));
}

function ribbonGeometry() {
  const T = 2.6 * Math.PI * 2, N = 560, M = 28;
  const pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, th = u * T;
    const r = 2.6 * Math.pow(1 - u, 1.15) + 0.18;
    const cx = r * Math.cos(th), cy = r * Math.sin(th), cz = -1.9 * Math.pow(u, 0.8);
    const w = 2.15 * (0.25 + 0.75 * Math.pow(1 - u, 0.85));
    const tilt = 0.25 + 0.85 * Math.sin(u * 6.2 + 0.5);
    const rx = Math.cos(th), ry = Math.sin(th);
    const dx = rx * tilt, dy = ry * tilt, dz = 1;
    const L = Math.hypot(dx, dy, dz);
    for (let j = 0; j <= M; j++) {
      const v = j / M - 0.5;
      const bulge = 0.08 * Math.cos(v * Math.PI);
      pos.push(cx + (v * w * dx) / L + rx * bulge, cy + (v * w * dy) / L + ry * bulge, cz + (v * w * dz) / L);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * (M + 1) + j, b = a + M + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function init() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return; }
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

  const holder = new THREE.Group();
  holder.rotation.set(-0.5, 0.55, 0.25);
  scene.add(holder);
  const spin = new THREE.Group();
  holder.add(spin);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.66, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.75 });
  const mesh = new THREE.Mesh(ribbonGeometry(), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  spin.add(mesh);

  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(3, 5, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.55);
  fill.position.set(-5, -2, 4);
  scene.add(fill);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6e6e6, 0.45));

  const desk = window.matchMedia('(min-width: 1024px)');
  function layout() {
    const w = panel.clientWidth, h = panel.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // centre of the swirl on the panel, and its radius as a share of panel height
    const cx = desk.matches ? 0.53 : 0.62, cy = desk.matches ? 0.42 : 0.34;
    const share = desk.matches ? 0.335 : Math.min(0.3, (w / h) * 0.42);
    const halfH = 2.9 / share / 2;
    camera.position.set(0.3, -0.15, halfH / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.lookAt(0.1, 0, -0.6);
    camera.setViewOffset(w, h, -(cx * w - w / 2), -(cy * h - h / 2), w, h);
    camera.updateProjectionMatrix();
  }
  layout();
  new ResizeObserver(layout).observe(panel);

  let mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('pointermove', (e) => {
    tx = (e.clientX / window.innerWidth - 0.5);
    ty = (e.clientY / window.innerHeight - 0.5);
  }, { passive: true });

  // stay still behind the loading screen; start turning when the page is revealed
  let started = !document.body.classList.contains('is-loading');
  let visible = true, running = !reduce, last = performance.now(), t = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    spin.rotation.z = -t * 0.16;
    holder.rotation.x = -0.5 + Math.sin(t * 0.35) * 0.06 + my * 0.12;
    holder.rotation.y = 0.55 + Math.cos(t * 0.28) * 0.08 + mx * 0.16;
    const s = 1 + Math.sin(t * 0.5) * 0.02;
    spin.scale.set(s, s, s);
    renderer.render(scene, camera);
    if (running && visible && started) raf = requestAnimationFrame(frame);
    else raf = 0;
  }
  // compile shaders and draw the first frame now, while the screen is still blank
  renderer.compile(scene, camera);
  let raf = 0;
  frame(performance.now());
  function wake() { if (!raf && running && visible && started && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; wake(); }).observe(panel);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  window.addEventListener('allvra:start', () => { started = true; wake(); });
  if (reduce) { t = 2; frame(performance.now()); }
}
