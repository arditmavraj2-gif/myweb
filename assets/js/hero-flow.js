// Ambient automation flow drawn behind the homepage hero.
// Data packets travel from inputs, through an AI processor, to actions and
// outputs. Purely decorative: pointer-events off, pauses when off screen,
// and renders a single still frame for reduced-motion users.
(function () {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'hero-flow';
  canvas.setAttribute('aria-hidden', 'true');
  hero.insertBefore(canvas, hero.firstChild);
  const ctx = canvas.getContext('2d');

  const ORANGE = '240,163,94';
  const INK = '40,46,54';
  const ICON = {
    mail: 'M4 6h16v12H4z M4 7l8 6 8-6',
    form: 'M4 5h16v14H4z M4 9h16 M7 13h6 M7 16h10',
    file: 'M7 3h7l4 4v14H7z M14 3v4h4 M10 12h5 M10 16h5',
    users: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M3 19c0-3 3-5 6-5s6 2 6 5 M16 5a3 3 0 0 1 0 6 M18 14c2 .5 3 2.5 3 5',
    shield: 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z M9 12l2 2 4-4',
    chat: 'M4 5h16v11H9l-5 4z',
    bars: 'M5 20V10 M12 20V4 M19 20v-7',
    send: 'M4 12l16-8-6 16-3-7z',
  };
  const paths = {};
  for (const k in ICON) paths[k] = new Path2D(ICON[k]);

  // Normalised positions inside the flow region (x: column, y: row).
  const NODES = [
    { id: 'mail', label: 'Email', icon: 'mail', x: 0, y: 0.18 },
    { id: 'form', label: 'Web form', icon: 'form', x: 0, y: 0.5 },
    { id: 'file', label: 'Invoice', icon: 'file', x: 0, y: 0.82 },
    { id: 'ai', label: 'AI processor', ai: true, x: 0.36, y: 0.5 },
    { id: 'crm', label: 'CRM', icon: 'users', x: 0.68, y: 0.2 },
    { id: 'val', label: 'Validate', icon: 'shield', x: 0.68, y: 0.5 },
    { id: 'tic', label: 'Support', icon: 'chat', x: 0.68, y: 0.8 },
    { id: 'rep', label: 'Report', icon: 'bars', x: 1, y: 0.33 },
    { id: 'not', label: 'Notify', icon: 'send', x: 1, y: 0.68 },
  ];
  const byId = {};
  NODES.forEach(n => { byId[n.id] = n; n.flash = 0; n.busy = 0; n.done = 0; });
  const EDGES = [
    ['mail', 'ai'], ['form', 'ai'], ['file', 'ai'],
    ['ai', 'crm'], ['ai', 'val'], ['ai', 'tic'],
    ['crm', 'rep'], ['val', 'rep'], ['val', 'not'], ['tic', 'not'],
  ].map(([a, b]) => ({ a: byId[a], b: byId[b] }));
  const outOf = id => EDGES.filter(e => e.a.id === id);

  let W = 0, H = 0, compact = false;
  const packets = [];
  const queue = []; // AI node work: { at }

  function layout() {
    const r = hero.getBoundingClientRect();
    W = r.width; H = r.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const shade = hero.querySelector('.hero-shade');
    const shadeW = shade ? shade.offsetWidth : 0;
    compact = W < 900;
    const x0 = compact ? W * 0.1 : Math.max(W * 0.56, W - shadeW - 560);
    const x1 = W - shadeW - (compact ? 40 : 70);
    const y0 = H * (compact ? 0.1 : 0.16), y1 = H * (compact ? 0.9 : 0.84);
    NODES.forEach(n => {
      n.px = x0 + n.x * (x1 - x0);
      n.py = y0 + n.y * (y1 - y0);
      n.r = n.ai ? (compact ? 24 : 30) : (compact ? 16 : 20);
    });
    EDGES.forEach(e => {
      const dx = (e.b.px - e.a.px) * 0.5;
      e.p = [e.a.px + e.a.r, e.a.py, e.a.px + dx, e.a.py, e.b.px - dx, e.b.py, e.b.px - e.b.r, e.b.py];
    });
  }

  function bez(p, t) {
    const u = 1 - t;
    return [
      u * u * u * p[0] + 3 * u * u * t * p[2] + 3 * u * t * t * p[4] + t * t * t * p[6],
      u * u * u * p[1] + 3 * u * u * t * p[3] + 3 * u * t * t * p[5] + t * t * t * p[7],
    ];
  }

  function send(edge) { packets.push({ e: edge, t: 0, dur: 1.5 + Math.random() * 0.4 }); }

  function arrive(node) {
    node.flash = 1;
    if (node.ai) { node.busy = 1; queue.push({ at: now + 0.9 }); return; }
    const outs = outOf(node.id);
    if (!outs.length) { node.done = 1; return; }
    // Fan out to one (sometimes two) next steps.
    const pick = outs[Math.floor(Math.random() * outs.length)];
    send(pick);
    if (outs.length > 1 && Math.random() < 0.3) send(outs.find(o => o !== pick));
  }

  let now = 0, nextSpawn = 0.2;
  function update(dt) {
    now += dt;
    if (now >= nextSpawn) {
      const srcs = NODES.filter(n => n.x === 0);
      const s = srcs[Math.floor(Math.random() * srcs.length)];
      s.flash = 1;
      send(outOf(s.id)[0]);
      nextSpawn = now + 1.3 + Math.random() * 0.9;
    }
    for (let i = queue.length - 1; i >= 0; i--) {
      if (now >= queue[i].at) {
        queue.splice(i, 1);
        byId.ai.busy = queue.length ? 1 : 0;
        const outs = outOf('ai');
        send(outs[Math.floor(Math.random() * outs.length)]);
      }
    }
    for (let i = packets.length - 1; i >= 0; i--) {
      const p = packets[i];
      p.t += dt / p.dur;
      if (p.t >= 1) { packets.splice(i, 1); arrive(p.e.b); }
    }
    NODES.forEach(n => {
      n.flash = Math.max(0, n.flash - dt * 0.9);
      n.done = Math.max(0, n.done - dt * 0.6);
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.globalAlpha = compact ? 0.2 : 1;

    // Edges
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 5]);
    ctx.strokeStyle = `rgba(${INK},0.16)`;
    EDGES.forEach(e => {
      const p = e.p;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]); ctx.stroke();
    });
    ctx.setLineDash([]);

    // Packets with short trails
    packets.forEach(pk => {
      const ease = pk.t < 0.5 ? 2 * pk.t * pk.t : 1 - Math.pow(-2 * pk.t + 2, 2) / 2;
      const steps = 10;
      for (let s = 0; s < steps; s++) {
        const tt = Math.max(0, ease - (s / steps) * 0.14);
        const [x, y] = bez(pk.e.p, tt);
        ctx.fillStyle = `rgba(${ORANGE},${0.5 * (1 - s / steps)})`;
        ctx.beginPath(); ctx.arc(x, y, 2.6 * (1 - s / steps * 0.6), 0, Math.PI * 2); ctx.fill();
      }
      const [x, y] = bez(pk.e.p, ease);
      ctx.fillStyle = `rgba(${ORANGE},0.22)`;
      ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgb(${ORANGE})`;
      ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
    });

    // Nodes
    NODES.forEach(n => {
      const f = n.flash;
      if (n.ai) {
        ctx.fillStyle = `rgba(${ORANGE},${0.08 + 0.1 * f})`;
        ctx.beginPath(); ctx.arc(n.px, n.py, n.r + 12 + 4 * Math.sin(now * 2), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fdf1e6';
        ctx.strokeStyle = `rgba(${ORANGE},0.9)`;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(n.px, n.py, n.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (n.busy) {
          ctx.strokeStyle = `rgb(${ORANGE})`; ctx.lineWidth = 2.4;
          const a = now * 4;
          ctx.beginPath(); ctx.arc(n.px, n.py, n.r + 5, a, a + 1.3); ctx.stroke();
        }
        ctx.fillStyle = '#c26a1f';
        ctx.font = `800 ${compact ? 13 : 16}px Orbitron, Inter, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('AI', n.px, n.py + 1);
      } else {
        ctx.fillStyle = f > 0.02 ? `rgba(253,241,230,${0.6 + 0.4 * f})` : '#ffffff';
        ctx.strokeStyle = f > 0.02 ? `rgba(${ORANGE},${0.35 + 0.65 * f})` : `rgba(${INK},0.2)`;
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(n.px, n.py, n.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        const s = n.r / 20 * 0.72;
        ctx.save();
        ctx.translate(n.px - 12 * s, n.py - 12 * s); ctx.scale(s, s);
        ctx.strokeStyle = `rgba(${INK},${0.55 + 0.3 * f})`; ctx.lineWidth = 1.8 / s * 0.9;
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.stroke(paths[n.icon]);
        ctx.restore();
        if (n.done > 0.02) {
          const cx = n.px + n.r * 0.72, cy = n.py - n.r * 0.72;
          ctx.globalAlpha = (compact ? 0.2 : 1) * Math.min(1, n.done * 2);
          ctx.fillStyle = '#2b2f34';
          ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(cx - 3, cy); ctx.lineTo(cx - 0.8, cy + 2.2); ctx.lineTo(cx + 3.2, cy - 2.2); ctx.stroke();
          ctx.globalAlpha = compact ? 0.2 : 1;
        }
      }
      if (!compact) {
        ctx.fillStyle = `rgba(${INK},${n.ai ? 0.7 : 0.5})`;
        ctx.font = `${n.ai ? 600 : 500} 11px Inter, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        ctx.fillText(n.label, n.px, n.py + n.r + (n.ai ? 14 : 8));
      }
    });
    ctx.restore();
  }

  layout();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    // One still frame showing a packet mid-flow.
    byId.ai.flash = 1; byId.val.flash = 0.8;
    packets.push({ e: EDGES[1], t: 0.6, dur: 1 }, { e: EDGES[4], t: 0.4, dur: 1 });
    draw();
    window.addEventListener('resize', () => { layout(); draw(); });
    return;
  }

  let visible = true, raf = 0, last = 0;
  function frame(ts) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
    last = ts;
    update(dt); draw();
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && visible && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }

  new IntersectionObserver(es => { visible = es[0].isIntersecting; start(); }).observe(hero);
  document.addEventListener('visibilitychange', start);
  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layout(); draw(); }, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  window.__heroFlow = { packets, nodes: NODES };
  start();
})();
