// Animated Cat6 + fiber cables fanning out of a bundle and connecting to a
// rotating globe. Fiber carries light pulses; Cat6 carries trains of signal bits.
// Usage: <div class="cable-visual"><canvas class="cables"></canvas></div>
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = Math.PI / 180;
  const rand = (a, b) => a + Math.random() * (b - a);

  function makeGlow(rgb) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${rgb},1)`);
    grad.addColorStop(0.2, `rgba(${rgb},0.8)`);
    grad.addColorStop(0.5, `rgba(${rgb},0.22)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return c;
  }
  const GLOW_FIBER = makeGlow('255,184,77');
  const GLOW_WHITE = makeGlow('255,246,220');
  const GLOW_CAT6 = makeGlow('74,222,128');
  const GLOW_NODE = makeGlow('103,232,249');

  const STYLE = {
    cat6: { edge: '#172554', body: '#2563eb', shine: 'rgba(191,219,254,0.55)' },
    fiber: { edge: '#7c2d12', body: '#d97706', shine: 'rgba(254,243,199,0.7)' },
  };

  function bez(c, t) {
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, cc = 3 * u * t * t, d = t * t * t;
    return [
      a * c[0][0] + b * c[1][0] + cc * c[2][0] + d * c[3][0],
      a * c[0][1] + b * c[1][1] + cc * c[2][1] + d * c[3][1],
    ];
  }

  function init(canvas) {
    const host = canvas.parentElement;
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, globe, cables = [], pulses = [], arcs = [], ripples = [];
    let rot = 0, time = 0, last = 0, running = false, raf = 0;

    function build() {
      const r = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(r.width));
      H = Math.max(1, Math.round(r.height));
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';

      const mobile = W < 480;
      globe = mobile
        ? { x: W * 0.5, y: H * 0.3, r: Math.min(W * 0.3, H * 0.22) }
        : { x: W * 0.66, y: H * 0.37, r: Math.min(W, H) * 0.3 };
      const bx = mobile ? W * 0.5 : W * 0.2;
      const by = H + 40;
      const toBundle = Math.atan2(by - globe.y, bx - globe.x);
      const N = mobile ? 16 : 24;

      cables = [];
      for (let i = 0; i < N; i++) {
        const type = i % 2 ? 'cat6' : 'fiber';
        const toGlobe = Math.random() < 0.65;
        const start = [bx + rand(-24, 24), by];
        let end, nrm;
        if (toGlobe) {
          const ang = toBundle + rand(-1.3, 1.3);
          nrm = [Math.cos(ang), Math.sin(ang)];
          end = [globe.x + nrm[0] * globe.r * 1.03, globe.y + nrm[1] * globe.r * 1.03];
        } else if (Math.random() < 0.55) {
          end = [rand(-40, mobile ? W + 40 : W * 0.5), -40];
          nrm = [0, 1];
        } else {
          const left = mobile ? Math.random() < 0.5 : true;
          end = [left ? -40 : W + 40, rand(H * 0.05, H * 0.55)];
          nrm = [left ? 1 : -1, 0];
        }
        cables.push({
          type, start, end, nrm, toGlobe,
          rise: rand(0.3, 0.55) * H,
          reach: rand(0.35, 0.8) * globe.r + 30,
          phase: rand(0, Math.PI * 2),
          w: type === 'cat6' ? (mobile ? 3.6 : 4.6) : (mobile ? 2.2 : 2.8),
          flash: 0, pts: [], lens: [], len: 0,
        });
      }
      // Draw thicker Cat6 first so thin fiber sits on top.
      cables.sort((a, b) => b.w - a.w);
      pulses = []; arcs = []; ripples = [];
      update(0);
      cables.forEach((c) => { if (Math.random() < 0.7) spawn(c, Math.random()); });
    }

    // Recompute each cable's swaying bezier + a sampled polyline for even pulse speed.
    function update() {
      for (const c of cables) {
        const s = Math.sin(time * 0.7 + c.phase), s2 = Math.cos(time * 0.6 + c.phase);
        const p0 = c.start;
        const p1 = [p0[0] + s * 14, p0[1] - c.rise];
        const p2 = [c.end[0] + c.nrm[0] * c.reach + s * 8, c.end[1] + c.nrm[1] * c.reach + s2 * 8];
        c.ctrl = [p0, p1, p2, c.end];
        c.pts = []; c.lens = [0];
        const steps = 36;
        for (let i = 0; i <= steps; i++) {
          const p = bez(c.ctrl, i / steps);
          if (i) {
            const q = c.pts[i - 1];
            c.lens.push(c.lens[i - 1] + Math.hypot(p[0] - q[0], p[1] - q[1]));
          }
          c.pts.push(p);
        }
        c.len = c.lens[steps];
      }
    }

    function at(c, d) {
      if (d <= 0) return c.pts[0];
      if (d >= c.len) return c.pts[c.pts.length - 1];
      let i = 1;
      while (c.lens[i] < d) i++;
      const t = (d - c.lens[i - 1]) / (c.lens[i] - c.lens[i - 1]);
      const a = c.pts[i - 1], b = c.pts[i];
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }

    function spawn(c, progress) {
      if (c.type === 'fiber') {
        pulses.push({ c, d: (progress || 0) * c.len, speed: rand(240, 420), tail: rand(45, 95) });
      } else {
        const bits = Array.from({ length: 10 }, () => (Math.random() < 0.6 ? 1 : 0));
        bits[0] = 1;
        pulses.push({ c, d: (progress || 0) * c.len, speed: rand(110, 170), bits, gap: 8 });
      }
    }

    // A point on the globe's visible face (for connection arcs).
    function globePoint() {
      const la = rand(-55, 55) * D, lo = rand(-70, 70) * D;
      return [globe.x + Math.cos(la) * Math.sin(lo) * globe.r * 0.92, globe.y - Math.sin(la) * globe.r * 0.92];
    }

    function drawGlobe() {
      const { x, y, r } = globe;
      // atmosphere
      const atm = ctx.createRadialGradient(x, y, r * 0.9, x, y, r * 1.45);
      atm.addColorStop(0, 'rgba(37,99,235,0.28)');
      atm.addColorStop(1, 'rgba(37,99,235,0)');
      ctx.fillStyle = atm;
      ctx.beginPath(); ctx.arc(x, y, r * 1.45, 0, Math.PI * 2); ctx.fill();
      // body
      const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      body.addColorStop(0, 'rgba(22,48,90,0.95)');
      body.addColorStop(1, 'rgba(8,18,34,0.98)');
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(103,232,249,0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // rotating dot grid with pseudo-continents
      const tilt = 0.38, ct = Math.cos(tilt), st = Math.sin(tilt);
      for (let lat = -78; lat <= 78; lat += 6) {
        const la = lat * D, cl = Math.cos(la), sl = Math.sin(la);
        const stepLon = Math.max(5, 5 / Math.max(cl, 0.2));
        for (let lon = 0; lon < 360; lon += stepLon) {
          const lo = lon * D;
          const lr = lo + rot;
          const x0 = cl * Math.sin(lr), y0 = sl, z0 = cl * Math.cos(lr);
          const yy = y0 * ct - z0 * st, zz = y0 * st + z0 * ct;
          if (zz < 0) continue;
          const land = Math.sin(lo * 2 + 1.3) * Math.cos(la * 2.4) + Math.sin(lo * 3.7 + la * 4) * 0.55 + Math.cos(lo * 1.3 - la) * 0.35 > 0.5;
          ctx.globalAlpha = (land ? 0.4 : 0.08) + zz * (land ? 0.6 : 0.22);
          ctx.fillStyle = land ? '#67e8f9' : '#60a5fa';
          const s = land ? 1.7 : 1.1;
          ctx.fillRect(x + x0 * r - s / 2, y - yy * r - s / 2, s, s);
        }
      }
      ctx.globalAlpha = 1;
    }

    function drawCable(c) {
      const st = STYLE[c.type];
      const [p0, p1, p2, p3] = c.ctrl;
      const path = (ox, oy) => {
        ctx.beginPath();
        ctx.moveTo(p0[0] + ox, p0[1] + oy);
        ctx.bezierCurveTo(p1[0] + ox, p1[1] + oy, p2[0] + ox, p2[1] + oy, p3[0] + ox, p3[1] + oy);
      };
      ctx.lineCap = 'round';
      path(0, 0); ctx.strokeStyle = st.edge; ctx.lineWidth = c.w + 1.6; ctx.stroke();
      path(0, 0); ctx.strokeStyle = st.body; ctx.lineWidth = c.w; ctx.stroke();
      path(-c.w * 0.2, -c.w * 0.15); ctx.strokeStyle = st.shine; ctx.lineWidth = Math.max(0.8, c.w * 0.28); ctx.stroke();

      if (!c.toGlobe) return;
      const [ex, ey] = c.end;
      if (c.type === 'cat6') {
        // RJ45 plug
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(Math.atan2(c.nrm[1], c.nrm[0]));
        ctx.fillStyle = 'rgba(226,232,240,0.85)';
        ctx.fillRect(-2, -4.5, 10, 9);
        ctx.fillStyle = 'rgba(250,204,21,0.9)';
        for (let k = 0; k < 4; k++) ctx.fillRect(-2, -3.5 + k * 2.2, 2, 1.2);
        ctx.restore();
      }
    }

    function drawNodes() {
      for (const c of cables) {
        if (!c.toGlobe) continue;
        const [ex, ey] = c.end;
        const s = (c.type === 'fiber' ? 14 : 10) + c.flash * 26;
        ctx.globalAlpha = (c.type === 'fiber' ? 0.55 : 0.3) + c.flash * 0.6;
        ctx.drawImage(c.type === 'fiber' ? GLOW_FIBER : GLOW_NODE, ex - s / 2, ey - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
    }

    function drawPulses(dt) {
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i], c = p.c;
        p.d += p.speed * dt;
        const tailLen = p.bits ? p.bits.length * p.gap : p.tail;
        if (p.d - tailLen > c.len) { pulses.splice(i, 1); continue; }
        if (!p.arrived && p.d >= c.len) {
          p.arrived = true;
          if (c.toGlobe) {
            c.flash = 1;
            if (Math.random() < 0.55) {
              const others = cables.filter((o) => o.toGlobe && o !== c);
              const b = Math.random() < 0.5 && others.length ? others[Math.floor(Math.random() * others.length)].end : globePoint();
              arcs.push({ a: c.end.slice(), b: b.slice(), t: 0, fade: 1, speed: rand(0.6, 1.1), color: c.type });
            }
          }
        }
        if (p.bits) {
          // Cat6: a train of signal bits (1 = bright, 0 = dim)
          for (let k = 0; k < p.bits.length; k++) {
            const d = p.d - k * p.gap;
            if (d < 0 || d > c.len) continue;
            const [x, y] = at(c, d);
            if (p.bits[k]) {
              ctx.globalAlpha = 0.95;
              ctx.drawImage(GLOW_CAT6, x - 6, y - 6, 12, 12);
              ctx.fillStyle = '#dcfce7';
              ctx.fillRect(x - 1.1, y - 1.1, 2.2, 2.2);
            } else {
              ctx.globalAlpha = 0.35;
              ctx.drawImage(GLOW_CAT6, x - 3, y - 3, 6, 6);
            }
          }
        } else {
          // Fiber: a bright light streak with a fading tail
          const steps = 10;
          for (let s = steps; s >= 1; s--) {
            const d = p.d - (p.tail * s) / steps;
            if (d < 0 || d > c.len) continue;
            const [x, y] = at(c, d);
            const a = 1 - s / (steps + 1);
            const r = 2.5 + 6 * a;
            ctx.globalAlpha = a * 0.7;
            ctx.drawImage(GLOW_FIBER, x - r, y - r, r * 2, r * 2);
          }
          if (p.d <= c.len) {
            const [x, y] = at(c, p.d);
            ctx.globalAlpha = 1;
            ctx.drawImage(GLOW_WHITE, x - 9, y - 9, 18, 18);
          }
        }
      }
      ctx.globalAlpha = 1;
    }

    function drawArcs(dt) {
      for (let i = arcs.length - 1; i >= 0; i--) {
        const a = arcs[i];
        if (a.t < 1) {
          a.t = Math.min(1, a.t + a.speed * dt);
          if (a.t === 1) ripples.push({ x: a.b[0], y: a.b[1], r: 0, life: 1 });
        } else {
          a.fade -= dt * 0.9;
          if (a.fade <= 0) { arcs.splice(i, 1); continue; }
        }
        // control point lifted away from the globe centre
        const mx = (a.a[0] + a.b[0]) / 2, my = (a.a[1] + a.b[1]) / 2;
        let vx = mx - globe.x, vy = my - globe.y;
        const vl = Math.hypot(vx, vy) || 1;
        const lift = globe.r * 0.55 + Math.hypot(a.b[0] - a.a[0], a.b[1] - a.a[1]) * 0.25;
        const cx = mx + (vx / vl) * lift, cy = my + (vy / vl) * lift;
        const q = (t) => {
          const u = 1 - t;
          return [u * u * a.a[0] + 2 * u * t * cx + t * t * a.b[0], u * u * a.a[1] + 2 * u * t * cy + t * t * a.b[1]];
        };
        const rgb = a.color === 'fiber' ? '255,184,77' : '103,232,249';
        ctx.strokeStyle = `rgba(${rgb},${0.35 * a.fade})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        const n = 24;
        for (let k = 0; k <= n * a.t; k++) {
          const [x, y] = q(k / n);
          k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
        if (a.t < 1) {
          const [x, y] = q(a.t);
          ctx.drawImage(a.color === 'fiber' ? GLOW_FIBER : GLOW_NODE, x - 8, y - 8, 16, 16);
        }
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.r += dt * 28; r.life -= dt * 1.2;
        if (r.life <= 0) { ripples.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(103,232,249,${r.life * 0.8})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = r.life;
        ctx.drawImage(GLOW_NODE, r.x - 6, r.y - 6, 12, 12);
        ctx.globalAlpha = 1;
      }
    }

    function render(dt) {
      time += dt;
      rot += dt * 0.12;
      update();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // Cables running off-canvas pass behind the globe; globe cables plug into it.
      cables.forEach((c) => { if (!c.toGlobe) drawCable(c); });
      drawGlobe();
      ctx.globalCompositeOperation = 'lighter';
      drawArcs(dt);
      ctx.globalCompositeOperation = 'source-over';
      cables.forEach((c) => { if (c.toGlobe) drawCable(c); });
      ctx.globalCompositeOperation = 'lighter';
      drawNodes();
      drawPulses(dt);
      ctx.globalCompositeOperation = 'source-over';
      for (const c of cables) {
        c.flash = Math.max(0, c.flash - dt * 1.5);
        const rate = c.type === 'fiber' ? 0.9 : 0.55;
        if (Math.random() < rate * dt) spawn(c, 0);
      }
    }

    function frame(t) {
      if (!running) return;
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      render(dt);
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (running || reduceMotion) return;
      running = true; last = 0;
      raf = requestAnimationFrame(frame);
    }
    function stop() { running = false; cancelAnimationFrame(raf); }

    build();
    if (reduceMotion) render(0);

    let rt;
    new ResizeObserver(() => {
      clearTimeout(rt);
      rt = setTimeout(() => { build(); if (reduceMotion) render(0); }, 120);
    }).observe(host);

    let onScreen = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((e) => {
        onScreen = e[0].isIntersecting;
        onScreen && !document.hidden ? start() : stop();
      }).observe(host);
    } else { onScreen = true; start(); }
    document.addEventListener('visibilitychange', () => {
      document.hidden || !onScreen ? stop() : start();
    });
  }

  document.querySelectorAll('canvas.cables').forEach(init);
})();
