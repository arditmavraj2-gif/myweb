// Homepage header reel. Cycles through the scenes in .reel-stage and the
// matching titles, keeps the visual scaled to its column, and draws a
// fly-through data network on the background canvas. Pauses when the
// header is off screen or the tab is hidden.
(function () {
  const reel = document.querySelector('[data-reel]');
  if (!reel) return;

  const scenes = [...reel.querySelectorAll('.reel-scene')];
  const titles = [...reel.querySelectorAll('.reel-title')];
  const bars = [...reel.querySelectorAll('.reel-progress i')];
  const goBtns = [...reel.querySelectorAll('[data-go]')];
  const pauseBtn = reel.querySelector('.reel-pause');
  const stage = reel.querySelector('.reel-stage');
  const canvas = reel.querySelector('.reel-bg');
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Seconds each scene stays on screen.
  const DUR = reduced ? [7, 7, 7, 7, 7, 7, 7] : [5.6, 5, 4.4, 5, 5, 5.6, 5.2];
  // Background mood per scene: network brightness and fly-through speed.
  const MOOD = [
    { glow: 1, speed: 1.5 }, { glow: 0.45, speed: 0.45 }, { glow: 0.5, speed: 0.5 },
    { glow: 0.45, speed: 0.45 }, { glow: 0.6, speed: 0.6 }, { glow: 0.8, speed: 0.9 },
    { glow: 1, speed: 1.3 },
  ];

  // userPaused: the visitor pressed pause (or asked for reduced motion).
  // held: pointer over the visual or keyboard focus inside the header, which
  // stops the scene from advancing without freezing it.
  let idx = 0, t = 0, userPaused = reduced, held = false, visible = true, raf = 0, last = 0;
  let glow = MOOD[0].glow, speed = MOOD[0].speed;

  // ---------- Scene switching ----------
  const timers = new WeakMap();
  function show(el, on) {
    clearTimeout(timers.get(el));
    if (on) {
      el.classList.remove('is-off', 'is-on');
      void el.offsetWidth; // restart the scene's entrance animations
      el.classList.add('is-on');
    } else if (el.classList.contains('is-on')) {
      el.classList.add('is-off');
      timers.set(el, setTimeout(() => el.classList.remove('is-on', 'is-off'), 1000));
    }
  }
  function go(n) {
    const prev = idx;
    idx = (n + scenes.length) % scenes.length;
    t = 0;
    show(scenes[prev], false); show(titles[prev], false);
    show(scenes[idx], true); show(titles[idx], true);
    bars.forEach((b, i) => { b.style.transform = `scaleX(${i < idx ? 1 : 0})`; });
    goBtns.forEach((b, i) => { if (i === idx) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }

  // ---------- Fit the fixed-size scene artwork to the stage ----------
  function fit() {
    const w = stage.clientWidth, h = stage.clientHeight;
    const k = Math.min(1.12, w / 660, h / 470);
    stage.style.setProperty('--k', k.toFixed(3));
  }

  // ---------- Background: 3D network fly-through ----------
  let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, pts = [], streaks = [];
  const glowSprite = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,214,170,1)'); gr.addColorStop(0.25, 'rgba(240,163,94,.55)'); gr.addColorStop(1, 'rgba(240,163,94,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
  })();
  const rnd = (a, b) => a + Math.random() * (b - a);
  function spawnPoint(p, far) {
    p.x = rnd(-1.8, 1.8); p.y = rnd(-1.1, 1.1); p.z = far ? 1 : rnd(0.08, 1);
    p.o = Math.random() < 0.22; // orange node
    return p;
  }
  function spawnStreak(s) {
    s.a = rnd(0, Math.PI * 2); s.r = rnd(10, 80); s.len = rnd(80, 260); s.v = rnd(260, 520);
    s.o = Math.random() < 0.55; s.w = rnd(0.8, 1.8);
    return s;
  }
  function resize() {
    const r = reel.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const sr = stage.getBoundingClientRect();
    cx = sr.left - r.left + sr.width / 2; cy = sr.top - r.top + sr.height / 2;
    const n = W < 700 ? 70 : W < 1100 ? 110 : 140;
    while (pts.length < n) pts.push(spawnPoint({}, false));
    pts.length = n;
    const m = W < 700 ? 5 : 9;
    while (streaks.length < m) streaks.push(spawnStreak({}));
    streaks.length = m;
    fit();
  }

  function draw(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const f = Math.min(W, H) * 0.62;
    const proj = [];
    for (const p of pts) {
      p.z -= dt * 0.085 * speed;
      if (p.z < 0.06) spawnPoint(p, true);
      const s = f / (p.z * 2.2);
      const sx = cx + p.x * s * 0.9, sy = cy + p.y * s * 0.9;
      const depth = 1 - p.z;
      const a = Math.min(1, depth * 1.6) * Math.min(1, (p.z - 0.06) * 8) * glow;
      proj.push([sx, sy, a, p]);
    }
    // Links between nearby nodes (in 3D, so the mesh holds together while flying)
    ctx.lineWidth = 1;
    for (let i = 0; i < pts.length; i++) {
      const A = pts[i], pa = proj[i];
      if (pa[2] < 0.03) continue;
      for (let j = i + 1; j < pts.length; j++) {
        const B = pts[j];
        const dx = A.x - B.x, dy = A.y - B.y, dz = (A.z - B.z) * 2.2;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > 0.16) continue;
        const pb = proj[j];
        const a = (1 - d2 / 0.16) * Math.min(pa[2], pb[2]) * 0.32;
        if (a < 0.01) continue;
        ctx.strokeStyle = (A.o && B.o) ? `rgba(240,163,94,${a * 1.4})` : `rgba(210,220,232,${a})`;
        ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
      }
    }
    // Nodes
    ctx.globalCompositeOperation = 'lighter';
    for (const [sx, sy, a, p] of proj) {
      if (a < 0.02 || sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) continue;
      const r = Math.min(3.2, 0.7 / p.z);
      if (p.o) {
        const g = r * 7;
        ctx.globalAlpha = a * 0.7;
        ctx.drawImage(glowSprite, sx - g, sy - g, g * 2, g * 2);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = p.o ? `rgba(255,214,170,${a})` : `rgba(226,232,238,${a * 0.8})`;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
    // Light streaks racing out from the centre
    const diag = Math.hypot(W, H);
    for (const s of streaks) {
      s.r += dt * s.v * speed;
      if (s.r > diag) spawnStreak(s);
      const c = Math.cos(s.a), si = Math.sin(s.a);
      const x1 = cx + c * s.r, y1 = cy + si * s.r * 0.7;
      const x0 = cx + c * Math.max(0, s.r - s.len), y0 = cy + si * Math.max(0, s.r - s.len) * 0.7;
      const fade = Math.min(1, s.r / 220) * glow;
      const gr = ctx.createLinearGradient(x0, y0, x1, y1);
      const col = s.o ? '240,163,94' : '226,232,238';
      gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(1, `rgba(${col},${0.75 * fade})`);
      ctx.strokeStyle = gr; ctx.lineWidth = s.w;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---------- Loop ----------
  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (!userPaused && !held) {
      t += dt;
      bars[idx].style.transform = `scaleX(${Math.min(1, t / DUR[idx]).toFixed(3)})`;
      if (t >= DUR[idx]) go(idx + 1);
    }
    const m = MOOD[idx];
    glow += (m.glow - glow) * Math.min(1, dt * 1.5);
    speed += (m.speed - speed) * Math.min(1, dt * 1.2);
    draw(reduced || userPaused ? 0 : dt);
    raf = requestAnimationFrame(frame);
  }
  function setVisible(v) {
    visible = v;
    reel.classList.toggle('reel--paused', !v || document.hidden || userPaused);
    if (v && !document.hidden && !raf) { last = 0; raf = requestAnimationFrame(frame); }
  }
  function setUserPaused(p) {
    userPaused = p;
    reel.classList.toggle('is-stopped', p);
    pauseBtn.setAttribute('aria-label', p ? 'Play animation' : 'Pause animation');
    setVisible(visible);
  }

  // ---------- Controls ----------
  pauseBtn.addEventListener('click', () => setUserPaused(!userPaused));
  goBtns.forEach((b, i) => b.addEventListener('click', () => { if (i !== idx) go(i); }));
  stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') held = true; });
  stage.addEventListener('pointerleave', () => { held = false; });
  reel.addEventListener('focusin', () => { held = true; });
  reel.addEventListener('focusout', (e) => { if (!reel.contains(e.relatedTarget)) held = false; });

  resize();
  bars[0].style.transform = 'scaleX(0)';
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((e) => setVisible(e[0].isIntersecting)).observe(reel);
  }
  document.addEventListener('visibilitychange', () => setVisible(visible));
  let rt = 0;
  const onResize = () => { cancelAnimationFrame(rt); rt = requestAnimationFrame(() => { resize(); if (!raf) draw(0); }); };
  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(reel);
  else window.addEventListener('resize', onResize);
  setUserPaused(userPaused);
  setVisible(true);

  window.__reel = { go, state: () => ({ idx, t, visible, userPaused, held }) };
})();
