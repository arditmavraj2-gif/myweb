/* Allvra hero: a field of digits. Streams of numbers fall onto it and send out ripples (Three.js). */
import * as THREE from 'three';

const canvas = document.querySelector('.hero-gl');
const panel = document.querySelector('.hero-panel');

function supportsWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}

/* 0-9 drawn once into a strip: white glyphs on transparent, tinted in the shader */
function glyphAtlas() {
  const S = 64, c = document.createElement('canvas');
  c.width = S * 10; c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '500 50px ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace';
  for (let i = 0; i < 10; i++) g.fillText(String(i), i * S + S / 2, S / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  return tex;
}

const RIPPLES = 8, DROP_LEN = 34, FALL_SPEED = 7.5, STEP = 0.21;

const common = /* glsl */`
  uniform float uTime;
  float hash(float n) { return fract(sin(n) * 43758.5453123); }
`;

const fieldVert = /* glsl */`
  ${common}
  attribute float aSeed;
  uniform float uScale, uSize, uBase, uEdge;
  uniform vec4 uRip[${RIPPLES}];
  varying float vA, vG;
  float surface(vec2 p) {
    float h = 0.0;
    for (int i = 0; i < ${RIPPLES}; i++) {
      vec4 r = uRip[i];
      float age = uTime - r.z;
      if (r.w <= 0.0 || age < 0.0 || age > 11.0) continue;
      float d = distance(p, r.xy);
      float R = age * 1.3;
      float fade = r.w * exp(-age * 0.3) * smoothstep(0.0, 0.5, age);
      float ring = exp(-pow((d - R) / 0.6, 2.0)) + 0.4 * exp(-pow((d - R + 1.6) / 0.5, 2.0));
      float splash = r.w * exp(-d * d / 0.5) * exp(-age * 1.6) * smoothstep(-0.05, 0.25, age);
      h += fade * ring + splash;
    }
    return h;
  }
  void main() {
    vec3 p = position;
    float h = surface(p.xz);
    p.y += h * 0.6;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float dist = -mv.z;
    float k = clamp(h, 0.0, 1.6);
    gl_PointSize = uSize * uScale / dist * (1.0 + 0.5 * k);
    float slot = floor(uTime * 0.3 + aSeed * 11.0);
    float r = hash(aSeed * 91.7 + slot * 13.1);
    vG = r < 0.7 ? 0.0 : floor(hash(aSeed * 17.3 + slot * 3.7) * 9.0) + 1.0;
    float fog = smoothstep(30.0, 6.0, dist) * (1.0 - smoothstep(uEdge * 0.55, uEdge, abs(position.x)));
    float flicker = 0.55 + 0.45 * hash(aSeed * 3.1 + slot);
    vA = fog * min(1.0, uBase * flicker + k * 0.75);
  }
`;

const dropVert = /* glsl */`
  ${common}
  attribute float aSlot, aIdx;
  uniform float uScale, uSize;
  uniform vec4 uDrop[${RIPPLES}];
  varying float vA, vG;
  void main() {
    vec4 d = uDrop[int(aSlot)];
    float y = (d.z - uTime) * ${FALL_SPEED.toFixed(2)} + aIdx * ${STEP.toFixed(2)};
    bool on = d.w > 0.0 && y >= 0.0 && y < 16.0;
    vec4 mv = modelViewMatrix * vec4(d.x, y, d.y, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = on ? uSize * uScale / -mv.z : 0.0;
    vG = floor(hash(aSlot * 7.1 + aIdx * 1.7 + floor(uTime * 9.0 + aIdx)) * 10.0);
    vA = on ? smoothstep(16.0, 8.0, y) : 0.0;
  }
`;

const frag = /* glsl */`
  uniform sampler2D uAtlas;
  uniform vec3 uInk;
  varying float vA, vG;
  void main() {
    if (vA < 0.01) discard;
    vec2 uv = vec2((gl_PointCoord.x + vG) / 10.0, 1.0 - gl_PointCoord.y);
    float a = texture2D(uAtlas, uv).a * vA;
    if (a < 0.01) discard;
    gl_FragColor = vec4(uInk, a);
  }
`;

function init() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = window.matchMedia('(max-width: 1023px)').matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return; }
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 80);
  const atlas = glyphAtlas();
  const ink = new THREE.Color(0x161314);

  /* the field: a grid of digits lying on the ground */
  const DX = small ? 0.15 : 0.11, DZ = small ? 0.17 : 0.14;
  const X0 = small ? -9 : -13, X1 = -X0, Z0 = -34, Z1 = 2.5;
  const pts = [], seeds = [];
  for (let z = Z0; z <= Z1; z += DZ) for (let x = X0; x <= X1; x += DX) {
    pts.push(x, 0, z);
    seeds.push(Math.random() * 100);
  }
  const fieldGeo = new THREE.BufferGeometry();
  fieldGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  fieldGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));

  const rip = Array.from({ length: RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0));
  const drops = Array.from({ length: RIPPLES }, () => new THREE.Vector4(0, 0, -99, 0));
  const shared = { uTime: { value: 0 }, uScale: { value: 800 }, uAtlas: { value: atlas }, uInk: { value: ink } };
  const fieldMat = new THREE.ShaderMaterial({
    uniforms: { ...shared, uSize: { value: 0.16 }, uBase: { value: 0.17 }, uEdge: { value: X1 }, uRip: { value: rip } },
    vertexShader: fieldVert, fragmentShader: frag, transparent: true, depthWrite: false
  });
  const field = new THREE.Points(fieldGeo, fieldMat);
  field.frustumCulled = false;
  scene.add(field);

  /* the falling streams of digits */
  const slots = [], idx = [], dpos = [];
  for (let s = 0; s < RIPPLES; s++) for (let i = 0; i < DROP_LEN; i++) { slots.push(s); idx.push(i); dpos.push(0, 0, 0); }
  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.Float32BufferAttribute(dpos, 3));
  dropGeo.setAttribute('aSlot', new THREE.Float32BufferAttribute(slots, 1));
  dropGeo.setAttribute('aIdx', new THREE.Float32BufferAttribute(idx, 1));
  const dropMat = new THREE.ShaderMaterial({
    uniforms: { ...shared, uSize: { value: 0.15 }, uDrop: { value: drops } },
    vertexShader: dropVert, fragmentShader: frag, transparent: true, depthWrite: false
  });
  const stream = new THREE.Points(dropGeo, dropMat);
  stream.frustumCulled = false;
  scene.add(stream);

  /* drops land at random spots in view; each one sends out a ripple */
  let t = 0, next = 0, slot = 0;
  function drop(at, x, z, amp) {
    const s = slot++ % RIPPLES;
    drops[s].set(x, z, at, 1);
    rip[s].set(x, z, at, amp);
  }
  function spot() { return [(Math.random() - 0.5) * (small ? 6 : 12), -1 - Math.random() * 11]; }
  function schedule() {
    while (next <= t + 0.2) {
      const [x, z] = spot();
      drop(next + 2.0, x, z, 0.75 + Math.random() * 0.55);
      next += 1.7 + Math.random() * 1.6;
    }
  }
  // start mid-scene: a few ripples already spreading
  [[-3.2, 2.5, -7], [-6.5, -4, -12], [-1.1, 1.2, -4.5]].forEach(([at, x, z]) => drop(at, x, z, 1));
  next = 0.6;

  const desk = window.matchMedia('(min-width: 1024px)');
  const look = new THREE.Vector3();
  function layout() {
    const w = panel.clientWidth, h = panel.clientHeight;
    if (!w || !h) return;
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = desk.matches ? 46 : 58;
    camera.updateProjectionMatrix();
    shared.uScale.value = (h * pr) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  }
  layout();
  new ResizeObserver(layout).observe(panel);

  let mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('pointermove', (e) => {
    tx = (e.clientX / window.innerWidth - 0.5);
    ty = (e.clientY / window.innerHeight - 0.5);
  }, { passive: true });

  function place() {
    mx += (tx - mx) * 0.04; my += (ty - my) * 0.04;
    const sway = Math.sin(t * 0.12) * 0.6;
    camera.position.set(sway + mx * 0.9, 4.6 - my * 0.35, 4.6);
    look.set(sway * 0.5 + mx * 0.4, 0, -4.5);
    camera.lookAt(look);
  }

  // stay still behind the loading screen; start moving when the page is revealed
  let started = !document.body.classList.contains('is-loading');
  let visible = true, running = !reduce, last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (running && started) t += dt;
    schedule();
    shared.uTime.value = t;
    place();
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
}

try {
  if (canvas && panel && supportsWebGL()) init();
} finally {
  // tell the loader the heavy startup work is done
  window.__allvraGL = true;
  window.dispatchEvent(new Event('allvra:gl'));
}
