// Site-wide animated background: a slow fly-through of a 3D "data tunnel"
// with glowing particles, light streaks, grid lines and floating numbers.
// Creates its own fixed <canvas> behind all page content.
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.id = 'bg-tunnel';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  const rand = (a, b) => a + Math.random() * (b - a);
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; // ~[-1,1], centre-weighted

  function makeGlow(rgb) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${rgb},1)`);
    grad.addColorStop(0.25, `rgba(${rgb},0.75)`);
    grad.addColorStop(0.55, `rgba(${rgb},0.2)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return c;
  }
  const PALETTE = [
    { rgb: '40,120,80', sprite: null, w: 0.5 },    // green
    { rgb: '26,90,60', sprite: null, w: 0.3 },    // dark green
    { rgb: '190,115,55', sprite: null, w: 0.15 },  // orange
    { rgb: '190,205,195', sprite: null, w: 0.05 }, // near-white
  ];
  PALETTE.forEach((p) => (p.sprite = makeGlow(p.rgb)));
  function pickColor() {
    let r = Math.random();
    for (const p of PALETTE) { if ((r -= p.w) <= 0) return p; }
    return PALETTE[0];
  }

  const ZFAR = 14, ZNEAR = 0.22, FOCUS = 3.2;
  let W = 0, H = 0, dpr = 1, F = 1, TW = 1, TH = 0.6;
  let parts = [], labels = [], travel = 0, boost = 0, lastScroll = window.scrollY;
  let running = false, raf = 0, last = 0;

  function newParticle(p, z) {
    const r = Math.random();
    let x, y;
    if (r < 0.55) { // side walls, brightest band around mid-height
      x = (Math.random() < 0.5 ? -1 : 1) * TW * rand(0.92, 1.35);
      y = TH * gauss() * 1.1;
    } else if (r < 0.78) { // floor / ceiling
      y = (Math.random() < 0.5 ? -1 : 1) * TH * rand(0.95, 1.35);
      x = TW * rand(-1.2, 1.2);
    } else { // sparse particles floating inside the tunnel
      x = TW * rand(-0.9, 0.9);
      y = TH * rand(-0.9, 0.9);
    }
    p = p || {};
    p.x = x; p.y = y;
    p.z = z !== undefined ? z : rand(ZNEAR, ZFAR);
    p.size = rand(0.004, 0.014) * (Math.random() < 0.06 ? 2.5 : 1);
    p.color = pickColor();
    p.streak = Math.random() < 0.22 ? rand(0.25, 1.4) : 0;
    p.twinkle = rand(0, Math.PI * 2);
    p.gain = r < 0.55 ? 1.15 : r < 0.78 ? 0.9 : 0.6;
    return p;
  }

  function newLabel(l, z) {
    l = l || {};
    const wall = Math.random();
    if (wall < 0.7) {
      l.x = (Math.random() < 0.5 ? -1 : 1) * TW * rand(0.35, 0.95);
      l.y = TH * rand(-0.95, 0.95);
    } else {
      l.x = TW * rand(-0.9, 0.9);
      l.y = (Math.random() < 0.5 ? -1 : 1) * TH * rand(0.5, 0.95);
    }
    l.z = z !== undefined ? z : rand(1, ZFAR);
    l.text = (Math.random() * 9000 + 100).toFixed(2);
    l.amber = Math.random() < 0.15;
    l.next = rand(0.4, 2.5);
    return l;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    TW = 1;
    TH = Math.max(0.55, Math.min(1.7, H / W));
    F = (W / 2) * 0.95 / TW; // walls reach the screen edge at z≈0.95
    const area = W * H;
    const nParts = Math.round(Math.min(1400, Math.max(450, area / 1100)));
    const nLabels = W < 700 ? 14 : 30;
    parts = Array.from({ length: nParts }, () => newParticle());
    labels = Array.from({ length: nLabels }, () => newLabel());
  }

  const proj = (x, y, z) => [W / 2 + (x / z) * F, H / 2 + (y / z) * F];
  // Fade in from the far fog, fade out right in front of the camera.
  const fog = (z) => Math.max(0, Math.min(1, (1 - z / ZFAR) * 1.25)) * Math.min(1, (z - ZNEAR) / 0.5);

  function drawGrid() {
    ctx.lineWidth = 1;
    // Longitudinal lines along the walls, receding to the vanishing point.
    const zA = 0.5, zB = ZFAR;
    ctx.strokeStyle = 'rgba(34,160,90,0.05)';
    ctx.beginPath();
    for (let i = -4; i <= 4; i++) {
      const y = (i / 4) * TH, x = (i / 4) * TW;
      for (const [px, py] of [[-TW, y], [TW, y], [x, -TH], [x, TH]]) {
        const a = proj(px, py, zA), b = proj(px, py, zB);
        ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      }
    }
    ctx.stroke();
    // Transverse frames that travel toward the viewer.
    const spacing = 1.6;
    for (let k = 0; k < ZFAR / spacing; k++) {
      let z = k * spacing - (travel % spacing);
      if (z < ZNEAR + 0.1) z += ZFAR;
      const a = fog(z) * 0.09;
      if (a < 0.004) continue;
      const [x1, y1] = proj(-TW, -TH, z), [x2, y2] = proj(TW, TH, z);
      ctx.strokeStyle = `rgba(34,160,90,${a})`;
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    }
  }

  function drawWallGlow() {
    // Soft bright bands on the side walls, like light spilling from server racks.
    for (const side of [-1, 1]) {
      const cx = side < 0 ? W * 0.04 : W * 0.96;
      const g = ctx.createRadialGradient(cx, H / 2, 0, cx, H / 2, Math.max(W, H) * 0.38);
      g.addColorStop(0, 'rgba(34,110,70,0.1)');
      g.addColorStop(0.45, 'rgba(22,128,61,0.06)');
      g.addColorStop(1, 'rgba(22,128,61,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function render(dt, t) {
    const speed = 0.55 + boost; // world units per second (slow drift)
    const dz = speed * dt;
    travel += dz;
    boost *= Math.pow(0.04, dt);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawWallGlow();
    drawGrid();

    ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      p.z -= dz;
      if (p.z < ZNEAR) newParticle(p, ZFAR - rand(0, 1));
      const f = fog(p.z);
      if (f <= 0.01) continue;
      const [sx, sy] = proj(p.x, p.y, p.z);
      if (sx < -80 || sx > W + 80 || sy < -80 || sy > H + 80) continue;
      // Depth of field: out-of-focus particles grow into dim bokeh discs.
      const blur = Math.min(1, Math.abs(p.z - FOCUS) / FOCUS);
      let r = (p.size * F) / p.z;
      r = r * (1 + blur * 2.2) + 0.6;
      if (r > 70) r = 70;
      const tw = 0.75 + 0.25 * Math.sin(t * 0.002 + p.twinkle);
      const a = 0.6 * Math.min(1, f * tw * p.gain * (1 - blur * 0.55) * (p.z < 1.2 ? 0.45 : 1));
      if (p.streak) {
        const [ex, ey] = proj(p.x, p.y, p.z + p.streak);
        ctx.strokeStyle = `rgba(${p.color.rgb},${a * 0.55})`;
        ctx.lineWidth = Math.max(0.6, r * 0.35);
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      }
      ctx.globalAlpha = a;
      ctx.drawImage(p.color.sprite, sx - r * 2, sy - r * 2, r * 4, r * 4);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // Floating telemetry numbers
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const l of labels) {
      l.z -= dz;
      if (l.z < 0.6) newLabel(l, ZFAR - rand(0, 2));
      l.next -= dt;
      if (l.next <= 0) { l.text = (Math.random() * 9000 + 100).toFixed(2); l.next = rand(0.6, 3); }
      const f = fog(l.z) * Math.min(1, (l.z - 0.6) / 1.2);
      if (f <= 0.02) continue;
      const [sx, sy] = proj(l.x, l.y, l.z);
      const size = Math.min(34, (0.06 * F) / l.z);
      if (size < 6) continue;
      const blur = Math.min(1, Math.abs(l.z - FOCUS) / (FOCUS * 1.6));
      ctx.font = `600 ${size.toFixed(1)}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = l.amber
        ? `rgba(255,150,60,${f * 0.4 * (1 - blur * 0.6)})`
        : `rgba(110,205,145,${f * 0.5 * (1 - blur * 0.6)})`;
      ctx.fillText(l.text, sx, sy);
    }

    // Vignette keeps the edges and foreground content readable.
    const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, 'rgba(2,6,4,0)');
    v.addColorStop(1, 'rgba(2,6,4,0.65)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }

  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    render(dt, t);
    raf = requestAnimationFrame(frame);
  }
  function start() {
    if (running || reduceMotion) return;
    running = true; last = 0;
    raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  resize();
  if (reduceMotion) render(0, 0); else start();

  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { resize(); if (reduceMotion) render(0, 0); }, 150);
  });
  // Scrolling gives the fly-through a gentle push forward.
  window.addEventListener('scroll', () => {
    const d = Math.abs(window.scrollY - lastScroll);
    lastScroll = window.scrollY;
    boost = Math.min(2.5, boost + d * 0.004);
  }, { passive: true });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
})();
