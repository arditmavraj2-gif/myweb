// Animated circuit-board background: a central "processor" with traces
// fanning out and glowing data pulses travelling along them.
// Usage: <canvas class="circuit" data-chip-x="0.5" data-chip-y="0.5"></canvas>
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = {
    trace: 'rgba(56, 189, 248, 0.16)',
    traceBright: 'rgba(56, 189, 248, 0.32)',
    via: 'rgba(103, 232, 249, 0.45)',
    pad: 'rgba(56, 189, 248, 0.10)',
    pulse: [103, 232, 249],
    pulseAlt: [96, 165, 250],
  };

  // Pre-rendered glow sprite (cheaper than shadowBlur every frame)
  function makeGlow(rgb) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${rgb},1)`);
    grad.addColorStop(0.18, `rgba(${rgb},0.85)`);
    grad.addColorStop(0.45, `rgba(${rgb},0.25)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return c;
  }
  const GLOW = makeGlow(COLORS.pulse.join(','));
  const GLOW_ALT = makeGlow(COLORS.pulseAlt.join(','));

  const rand = (a, b) => a + Math.random() * (b - a);

  // A trace is a polyline with precomputed cumulative lengths for sampling.
  function makePath(points) {
    const lens = [0];
    for (let i = 1; i < points.length; i++) {
      const dx = points[i][0] - points[i - 1][0];
      const dy = points[i][1] - points[i - 1][1];
      lens.push(lens[i - 1] + Math.hypot(dx, dy));
    }
    return { points, lens, length: lens[lens.length - 1] };
  }
  function pointAt(path, d) {
    const { points, lens } = path;
    if (d <= 0) return points[0];
    if (d >= path.length) return points[points.length - 1];
    let i = 1;
    while (lens[i] < d) i++;
    const t = (d - lens[i - 1]) / (lens[i] - lens[i - 1]);
    return [
      points[i - 1][0] + (points[i][0] - points[i - 1][0]) * t,
      points[i - 1][1] + (points[i][1] - points[i - 1][1]) * t,
    ];
  }

  function init(canvas) {
    const host = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    const staticLayer = document.createElement('canvas');
    const sctx = staticLayer.getContext('2d');
    let W = 0, H = 0, dpr = 1, chip, paths = [], pulses = [], last = 0, running = false, rafId = 0;
    let burstTimer = 0, chipFlash = 0;

    function build() {
      const rect = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));
      for (const c of [canvas, staticLayer]) {
        c.width = W * dpr;
        c.height = H * dpr;
      }
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';

      const mobile = W < 700;
      const cx = W * parseFloat(mobile ? (canvas.dataset.chipXMobile || 0.5) : (canvas.dataset.chipX || 0.5));
      const cy = H * parseFloat(mobile ? (canvas.dataset.chipYMobile || 0.5) : (canvas.dataset.chipY || 0.5));
      const size = Math.max(56, Math.min(104, Math.min(W, H) * 0.16));
      chip = { cx, cy, size };
      paths = [];

      // Breakout traces: pins on each chip edge fan out in two 45° stages
      // (lateral offset grows proportionally, so traces never cross).
      const pinsPerSide = mobile ? 9 : 13;
      const half = size / 2;
      const margin = 40;
      const sides = [
        { out: [1, 0], lat: [0, 1] },   // right
        { out: [-1, 0], lat: [0, 1] },  // left
        { out: [0, 1], lat: [1, 0] },   // bottom
        { out: [0, -1], lat: [1, 0] },  // top
      ];
      const k1 = 1.3, k2 = 0.9;
      for (const s of sides) {
        const reach = s.out[0] ? (s.out[0] > 0 ? W - cx : cx) : (s.out[1] > 0 ? H - cy : cy);
        const a1 = size * 0.35, a2 = size * rand(0.6, 0.9);
        for (let i = 0; i < pinsPerSide; i++) {
          if (Math.random() < 0.12) continue; // a few unused pins look natural
          const o = (i - (pinsPerSide - 1) / 2) * (size * 0.8 / (pinsPerSide - 1));
          const sign = Math.sign(o);
          const P = (along, lat) => [cx + s.out[0] * along + s.lat[0] * lat, cy + s.out[1] * along + s.lat[1] * lat];
          let along = half, lat = o;
          const pts = [P(along, lat)];
          along += a1; pts.push(P(along, lat));
          const d1 = Math.abs(o) * k1; along += d1; lat += sign * d1; pts.push(P(along, lat));
          along += a2; pts.push(P(along, lat));
          const d2 = Math.abs(lat) * k2; along += d2; lat += sign * d2; pts.push(P(along, lat));
          // Run outward, sometimes stopping early at a via.
          const end = Math.random() < 0.3 ? along + rand(30, Math.max(40, reach * 0.5)) : reach + margin;
          if (end > along) pts.push(P(end, lat));
          paths.push(Object.assign(makePath(pts), { fromChip: true, via: end < reach }));
        }
      }

      // Background traces filling the corners: orthogonal/45° random walks.
      const area = W * H;
      const count = Math.round(area / (mobile ? 14000 : 11000));
      const keepOut = size * 3.2;
      for (let n = 0; n < count; n++) {
        let x = rand(0, W), y = rand(0, H);
        if (Math.abs(x - cx) < keepOut && Math.abs(y - cy) < keepOut) continue;
        const pts = [[x, y]];
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071]];
        let dir = dirs[Math.floor(rand(0, 4))];
        const segs = Math.floor(rand(2, 5));
        for (let sgi = 0; sgi < segs; sgi++) {
          const len = rand(30, 140);
          x += dir[0] * len; y += dir[1] * len;
          pts.push([x, y]);
          // turn by ±45°
          const idx = dirs.indexOf(dir);
          const turn = { 0: [4, 6], 1: [5, 7], 2: [4, 5], 3: [6, 7], 4: [0, 2], 5: [1, 2], 6: [0, 3], 7: [1, 3] }[idx];
          dir = dirs[turn[Math.random() < 0.5 ? 0 : 1]];
        }
        paths.push(Object.assign(makePath(pts), { fromChip: false, via: true }));
      }

      drawStatic();
      pulses = [];
      const initial = Math.round(paths.length * 0.35);
      for (let i = 0; i < initial; i++) spawnPulse(Math.random());
    }

    function drawStatic() {
      const g = sctx;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.lineCap = 'round';
      g.lineJoin = 'round';

      for (const p of paths) {
        g.strokeStyle = p.fromChip ? COLORS.traceBright : COLORS.trace;
        g.lineWidth = p.fromChip ? 1.4 : 1.1;
        g.beginPath();
        p.points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.stroke();
        // vias (end rings) and start pads
        const ends = p.fromChip ? [p.points[p.points.length - 1]] : [p.points[0], p.points[p.points.length - 1]];
        if (p.via) {
          for (const [x, y] of ends) {
            g.strokeStyle = COLORS.via;
            g.lineWidth = 1.2;
            g.beginPath(); g.arc(x, y, 2.6, 0, Math.PI * 2); g.stroke();
          }
        }
      }

      // Small decorative component pads scattered around
      g.fillStyle = COLORS.pad;
      const pads = Math.round((W * H) / 40000);
      for (let i = 0; i < pads; i++) {
        const x = rand(0, W), y = rand(0, H);
        if (Math.abs(x - chip.cx) < chip.size * 2 && Math.abs(y - chip.cy) < chip.size * 2) continue;
        const w = rand(10, 26), h = rand(6, 14);
        g.fillRect(x, y, w, h);
      }

      // The processor package
      const { cx, cy, size } = chip;
      const half = size / 2;
      g.fillStyle = 'rgba(5, 14, 28, 0.95)';
      g.strokeStyle = 'rgba(103, 232, 249, 0.55)';
      g.lineWidth = 1.5;
      roundRect(g, cx - half, cy - half, size, size, 6);
      g.fill(); g.stroke();
      // pin stubs
      g.strokeStyle = 'rgba(103, 232, 249, 0.35)';
      g.lineWidth = 1;
      const stubs = 10;
      for (let i = 0; i < stubs; i++) {
        const o = -half + 8 + (i * (size - 16)) / (stubs - 1);
        g.beginPath();
        g.moveTo(cx + o, cy - half); g.lineTo(cx + o, cy - half - 5);
        g.moveTo(cx + o, cy + half); g.lineTo(cx + o, cy + half + 5);
        g.moveTo(cx - half, cy + o); g.lineTo(cx - half - 5, cy + o);
        g.moveTo(cx + half, cy + o); g.lineTo(cx + half + 5, cy + o);
        g.stroke();
      }
    }

    function roundRect(g, x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    }

    function spawnPulse(progress, fromChipOnly) {
      const pool = fromChipOnly ? paths.filter((p) => p.fromChip) : paths;
      if (!pool.length) return;
      const path = pool[Math.floor(Math.random() * pool.length)];
      // Chip traces: mostly data flowing out of the processor, some flowing in.
      const outward = path.fromChip ? Math.random() < 0.75 : Math.random() < 0.5;
      pulses.push({
        path,
        d: (progress || 0) * path.length,
        speed: rand(70, 190) * (fromChipOnly ? 1.4 : 1),
        outward,
        tail: rand(28, 60),
        alt: Math.random() < 0.25,
      });
    }

    function drawChipCore(t) {
      const { cx, cy, size } = chip;
      const inner = size * 0.46;
      const beat = 0.55 + 0.25 * Math.sin(t * 0.0025) + chipFlash * 0.6;
      // halo
      ctx.globalAlpha = Math.min(1, 0.35 + chipFlash * 0.5);
      const halo = size * (2.2 + chipFlash);
      ctx.drawImage(GLOW, cx - halo / 2, cy - halo / 2, halo, halo);
      ctx.globalAlpha = 1;
      // die
      ctx.fillStyle = `rgba(34, 211, 238, ${Math.min(1, beat)})`;
      ctx.fillRect(cx - inner / 2, cy - inner / 2, inner, inner);
      // die grid lines
      ctx.strokeStyle = 'rgba(5, 14, 28, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 1; i < 4; i++) {
        const o = -inner / 2 + (inner * i) / 4;
        ctx.moveTo(cx + o, cy - inner / 2); ctx.lineTo(cx + o, cy + inner / 2);
        ctx.moveTo(cx - inner / 2, cy + o); ctx.lineTo(cx + inner / 2, cy + o);
      }
      ctx.stroke();
    }

    function frame(t) {
      if (!running) return;
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(staticLayer, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Periodic "clock burst": the processor fires a wave of data outward.
      burstTimer -= dt;
      if (burstTimer <= 0) {
        burstTimer = rand(2.2, 4);
        chipFlash = 1;
        const n = Math.round(rand(8, 16));
        for (let i = 0; i < n; i++) spawnPulse(0, true);
        pulses.slice(-n).forEach((p) => { p.outward = true; p.d = 0; });
      }
      chipFlash = Math.max(0, chipFlash - dt * 1.6);

      ctx.globalCompositeOperation = 'lighter';
      const target = Math.round(paths.length * 0.35);
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.d += p.speed * dt;
        if (p.d - p.tail > p.path.length) {
          pulses.splice(i, 1);
          continue;
        }
        const pos = (d) => pointAt(p.path, p.outward ? d : p.path.length - d);
        const sprite = p.alt ? GLOW_ALT : GLOW;
        // trail
        const steps = 8;
        for (let s = steps; s >= 1; s--) {
          const dd = p.d - (p.tail * s) / steps;
          if (dd < 0 || dd > p.path.length) continue;
          const [x, y] = pos(dd);
          const a = 1 - s / (steps + 1);
          const r = 3 + 5 * a;
          ctx.globalAlpha = a * 0.55;
          ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
        }
        // head
        if (p.d <= p.path.length) {
          const [x, y] = pos(p.d);
          ctx.globalAlpha = 1;
          ctx.drawImage(sprite, x - 9, y - 9, 18, 18);
          ctx.fillStyle = '#e0fbff';
          ctx.beginPath(); ctx.arc(x, y, 1.4, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      while (pulses.length < target) spawnPulse(0);

      drawChipCore(t);
      rafId = requestAnimationFrame(frame);
    }

    function start() {
      if (running || reduceMotion) return;
      running = true;
      last = 0;
      rafId = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(rafId);
    }
    function renderStill() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(staticLayer, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawChipCore(0);
    }

    build();
    if (reduceMotion) renderStill();

    let resizeT;
    new ResizeObserver(() => {
      clearTimeout(resizeT);
      resizeT = setTimeout(() => { build(); if (reduceMotion) renderStill(); }, 120);
    }).observe(host);

    // Only animate while visible on screen and the tab is active.
    let onScreen = true;
    if ('IntersectionObserver' in window) {
      canvas._io = new IntersectionObserver((entries) => {
        onScreen = entries[0].isIntersecting;
        onScreen && !document.hidden ? start() : stop();
      }).observe(host);
    }
    document.addEventListener('visibilitychange', () => {
      document.hidden || !onScreen ? stop() : start();
    });
    start();
  }

  document.querySelectorAll('canvas.circuit').forEach(init);
})();
