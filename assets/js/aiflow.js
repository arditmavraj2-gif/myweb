// AI Automation section: a live workflow engine visual.
// Nodes are HTML buttons laid over a <canvas> that draws the connections,
// travelling data particles and glows. Workflow content lives in
// aiflow-workflows.js. Each lane's state is a pure function of a shared
// simulation clock, so pause, step and restart are exact.
import { WORKFLOWS } from './aiflow-workflows.js';

const ICONS = {
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  ai: '<path d="m5 17 5-5-5-5"/><path d="m12 17 5-5-5-5"/><path d="M20 4v3M18.5 5.5h3" stroke-width="1.5"/>',
  'ai-in': '<path d="M3 12h9"/><path d="m8.5 8 4 4-4 4"/><rect x="15" y="4" width="6" height="16" rx="1.6"/><path d="M18 9v6" stroke-width="1.5"/>',
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  bars: '<path d="M3 3v18h18"/><path d="M7 16v-5"/><path d="M12 16V8"/><path d="M17 16v-3"/>',
  sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  trend: '<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  reply: '<path d="M9 17l-5-5 5-5"/><path d="M20 18v-2a4 4 0 0 0-4-4H4"/>',
  'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.66 3.58 3 8 3s8-1.34 8-3V5"/><path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3"/>',
  table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  'shield-check': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  'file-up': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 18v-6"/><path d="m9 15 3-3 3 3"/>',
  braces: '<path d="M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1"/><path d="M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1"/>',
  'file-text': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  server: '<rect x="2" y="3" width="20" height="7" rx="2"/><rect x="2" y="14" width="20" height="7" rx="2"/><path d="M6 6.5h.01M6 17.5h.01"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
};
const icon = (name, sw = 1.8) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.ai}</svg>`;

// Seconds for each phase of a run.
const T = { in: 1.0, proc: 1.05, ai: 2.4, transit: 0.85, out: 1.0, hold: 2.1, gap: 0.9 };
const COL = { blue: '190,210,198', orange: '201,120,58', green: '63,148,103' };
const KIND_LABEL = { input: 'Trigger', recall: 'Data step', ai: 'AI Processor', action: 'Automation step', output: 'Output' };

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mod = (a, n) => ((a % n) + n) % n;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeIO = (t) => 0.5 - Math.cos(Math.PI * t) / 2;
const pctSaved = (sc) => Math.round((1 - sc.ai / sc.manual) * 100);
const fmtH = (h) => {
  if (h > 0 && h < 1) return Math.round(h * 60) + ' min';
  return (Number.isInteger(h) ? h : h.toFixed(1)) + ' h';
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function schedule(wf) {
  const ph = [];
  let t = 0;
  const add = (o, d) => { ph.push({ ...o, t0: t, t1: (t += d) }); return ph[ph.length - 1]; };
  const L = { nodePh: [], edgePh: {} };
  L.edgePh.in = add({ type: 'edge' }, T.in);
  wf.steps.forEach((s, k) => {
    L.nodePh[k] = add({ type: 'node', k }, s.kind === 'ai' ? T.ai : T.proc);
    if (k < wf.steps.length - 1) L.edgePh['s' + k] = add({ type: 'edge' }, T.transit);
  });
  L.edgePh.out = add({ type: 'edge' }, T.out);
  L.holdPh = add({ type: 'hold' }, T.hold);
  add({ type: 'gap' }, T.gap);
  L.gapStart = L.holdPh.t1;
  L.ph = ph;
  L.cycle = t;
  return L;
}

// Cubic bezier with an arc-length lookup table, for evenly paced particles.
function makeEdge(p0, p1, p2, p3, props) {
  const N = 40, pts = [], acc = [0];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
    const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
    pts.push([x, y]);
    if (i) acc.push(acc[i - 1] + Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]));
  }
  const len = acc[N];
  const path = new Path2D();
  path.moveTo(p0[0], p0[1]);
  path.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
  const at = (s) => {
    s = clamp(s, 0, len);
    let i = 1;
    while (i < N && acc[i] < s) i++;
    const f = (s - acc[i - 1]) / ((acc[i] - acc[i - 1]) || 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
  };
  return { ...props, len, path, at, seed: Math.random() };
}

function sprite(rgb) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${rgb},1)`);
  gr.addColorStop(0.2, `rgba(${rgb},0.7)`);
  gr.addColorStop(0.5, `rgba(${rgb},0.18)`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return c;
}

function init(root) {
  const $ = (s) => root.querySelector(s);
  const stage = $('.af-stage'), canvas = $('.af-canvas'), layer = $('.af-layer'), pop = $('.af-pop');
  const tabsEl = $('.af-tabs');
  const ctx = canvas.getContext('2d');
  const SPR = { [COL.blue]: sprite(COL.blue), [COL.orange]: sprite(COL.orange), [COL.green]: sprite(COL.green) };

  const lanes = WORKFLOWS.map((wf, i) => ({ wf, i, ...schedule(wf), phase0: i * 2.55 + 1.1, nodes: [], idx: -1, st: '' }));
  lanes.forEach((L) => (L.phase = L.phase0));

  let sim = 0, playing = !reduceMotion, visible = false, raf = 0, last = 0;
  let sel = Math.max(0, WORKFLOWS.findIndex((w) => w.id === (root.dataset.default || 'data')));
  let watchLane = null, watchUntil = 0, vertical = false;
  let W = 0, H = 0, S = 56, dpr = 1, edges = [], popAt = null;
  let tasks = 18240, saved = 1462.5;
  const hubs = {};

  // ---------- DOM ----------
  tabsEl.innerHTML = lanes.map((L) => `
    <button class="af-tab" role="tab" data-lane="${L.i}" aria-selected="false">
      <span class="af-tab-dot"></span><span class="af-tab-name">${esc(L.wf.short)}</span>
      <span class="af-tab-save">−${pctSaved(L.wf.scenario)}%</span><span class="af-tab-bar"><i></i></span>
    </button>`).join('');
  lanes.forEach((L) => { L.tab = tabsEl.children[L.i]; L.tabBar = L.tab.querySelector('i'); });

  const mkHub = (cls, ic, label) => {
    const el = document.createElement('div');
    el.className = 'af-hub ' + cls;
    el.innerHTML = `<span class="af-hub-core">${icon(ic)}</span><span class="af-hub-label">${label}</span>`;
    layer.appendChild(el);
    return el;
  };
  hubs.in = mkHub('af-hub--in', 'bolt', 'Business <br>Events');
  hubs.out = mkHub('af-hub--out', 'server', 'Your <br>Systems');

  lanes.forEach((L) => {
    const t = document.createElement('button');
    t.className = 'af-lane-title';
    t.dataset.lane = L.i;
    t.innerHTML = `<span>${esc(L.wf.name)}</span><em>−${pctSaved(L.wf.scenario)}% time</em><i class="af-lane-ok">${icon('check', 2.6)} Completed</i>`;
    layer.appendChild(t);
    L.title = t;
    L.wf.steps.forEach((s, k) => {
      const b = document.createElement('button');
      b.className = `af-node af-node--${s.kind} is-idle`;
      b.dataset.lane = L.i;
      b.dataset.k = k;
      b.setAttribute('aria-label', `${s.title} (${L.wf.name}, step ${k + 1}). Show details`);
      b.innerHTML = `<span class="af-box">${icon(s.icon)}<span class="af-check">${icon('check', 3)}</span></span>
        <span class="af-port af-port--in"></span><span class="af-port af-port--out"></span>
        <span class="af-label"><b>${esc(s.title)}</b><small>${esc(s.sub)}</small></span>`;
      layer.appendChild(b);
      L.nodes.push({ el: b, st: 'idle', x: 0, y: 0 });
    });
  });

  // ---------- Layout ----------
  function layout() {
    W = stage.clientWidth;
    if (!W) return;
    vertical = W < 700;
    root.classList.toggle('af--vertical', vertical);
    S = vertical ? 50 : W >= 1100 ? 58 : W >= 900 ? 52 : 46;
    root.style.setProperty('--af-s', S + 'px');
    edges = [];
    const hubR = 20;
    const place = (el, x, y) => { el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };

    if (!vertical) {
      const hubX = 40, resX = W - 40, top = 14;
      const laneH = S + (W >= 900 ? 90 : 84);
      H = top + lanes.length * laneH;
      const hubY = H / 2;
      const x0 = hubX + Math.max(110, W * 0.12), x1 = resX - Math.max(100, W * 0.11);
      lanes.forEach((L) => {
        const n = L.wf.steps.length, y = top + L.i * laneH + 30 + S / 2, gap = (x1 - x0) / (n - 1);
        L.hidden = false;
        root.classList.toggle('af--compact', gap < 125);
        root.style.setProperty('--af-lw', Math.min(140, gap - 18) + 'px');
        place(L.title, x0 - S / 2, y - S / 2 - 30);
        L.nodes.forEach((nd, k) => { nd.x = x0 + k * gap; nd.y = y; place(nd.el, nd.x - S / 2, nd.y - S / 2); nd.el.hidden = false; });
        const a = [hubX + hubR, hubY], b = [x0 - S / 2, y], dx = b[0] - a[0];
        edges.push(makeEdge(a, [a[0] + dx * 0.55, a[1]], [b[0] - dx * 0.45, b[1]], b, { lane: L.i, key: 'in', col: COL.blue }));
        for (let k = 0; k < n - 1; k++) {
          const p = [L.nodes[k].x + S / 2, y], q = [L.nodes[k + 1].x - S / 2, y], d = q[0] - p[0];
          edges.push(makeEdge(p, [p[0] + d / 3, y], [p[0] + (2 * d) / 3, y], q,
            { lane: L.i, key: 's' + k, col: L.wf.steps[k].kind === 'ai' ? COL.orange : COL.blue }));
        }
        const c = [L.nodes[n - 1].x + S / 2, y], e = [resX - hubR, hubY], dx2 = e[0] - c[0];
        edges.push(makeEdge(c, [c[0] + dx2 * 0.45, c[1]], [e[0] - dx2 * 0.55, e[1]], e, { lane: L.i, key: 'out', col: COL.green }));
      });
      place(hubs.in, hubX - hubR, hubY - hubR);
      place(hubs.out, resX - hubR, hubY - hubR);
    } else {
      root.classList.remove('af--compact');
      const L = lanes[sel], n = L.wf.steps.length, x = 22 + S / 2, step = 92;
      const hubY = 34, y0 = hubY + 82;
      lanes.forEach((o) => {
        o.hidden = o !== L;
        o.title.hidden = true;
        o.nodes.forEach((nd) => (nd.el.hidden = o !== L));
      });
      L.nodes.forEach((nd, k) => { nd.x = x; nd.y = y0 + k * step; place(nd.el, nd.x - S / 2, nd.y - S / 2); });
      const resY = y0 + (n - 1) * step + 82;
      H = resY + 40;
      root.style.setProperty('--af-lw', (W - x - S / 2 - 30) + 'px');
      const vEdge = (a, b, bend, key, col) => {
        const dy = b[1] - a[1];
        edges.push(makeEdge(a, [a[0] + bend, a[1] + dy * 0.4], [b[0] + bend, b[1] - dy * 0.4], b, { lane: L.i, key, col }));
      };
      vEdge([x, hubY + hubR], [x, y0 - S / 2], 14, 'in', COL.blue);
      for (let k = 0; k < n - 1; k++) {
        vEdge([x, L.nodes[k].y + S / 2], [x, L.nodes[k + 1].y - S / 2], k % 2 ? 12 : -12, 's' + k,
          L.wf.steps[k].kind === 'ai' ? COL.orange : COL.blue);
      }
      vEdge([x, L.nodes[n - 1].y + S / 2], [x, resY - hubR], 14, 'out', COL.green);
      place(hubs.in, x - hubR, hubY - hubR);
      place(hubs.out, x - hubR, resY - hubR);
    }
    lanes.forEach((L) => { if (!vertical) L.title.hidden = false; });
    stage.style.height = H + 'px';
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    if (popAt) positionPop();
    render();
  }

  // ---------- State ----------
  const tauOf = (L) => mod(sim + L.phase, L.cycle);
  function edgeState(L, key, tau) {
    const ph = L.edgePh[key];
    if (tau >= L.gapStart || tau < ph.t0) return { trav: false, p: -1 };
    if (tau >= ph.t1) return { trav: true, p: -1 };
    return { trav: false, p: (tau - ph.t0) / (ph.t1 - ph.t0) };
  }
  function nodeState(L, k, tau) {
    const ph = L.nodePh[k];
    if (tau >= L.gapStart || tau < ph.t0) return ['idle', 0];
    if (tau >= ph.t1) return ['done', 1];
    return ['active', (tau - ph.t0) / (ph.t1 - ph.t0)];
  }
  const phaseIdx = (L, tau) => { const i = L.ph.findIndex((p) => tau < p.t1); return i < 0 ? L.ph.length - 1 : i; };
  let pulseIn = -9, pulseOut = -9;

  function update(fireEvents) {
    let aiActive = 0;
    if (watchLane !== null && sim > watchUntil) { watchLane = null; root.classList.remove('af--watch'); }
    lanes.forEach((L) => {
      const tau = tauOf(L), idx = phaseIdx(L, tau);
      if (fireEvents && idx !== L.idx && L.idx !== -1) {
        const p = L.ph[idx];
        if (p === L.edgePh.in) pulseIn = sim;
        if (p === L.holdPh) {
          pulseOut = sim;
          tasks += 1;
          saved += (L.wf.scenario.manual - L.wf.scenario.ai) / L.wf.scenario.items;
        }
      }
      L.idx = idx;
      let laneSt = 'idle';
      L.nodes.forEach((nd, k) => {
        const [st, p] = nodeState(L, k, tau);
        if (st !== nd.st) { nd.el.classList.replace('is-' + nd.st, 'is-' + st); nd.st = st; }
        if (st === 'active') {
          nd.el.style.setProperty('--p', p.toFixed(3));
          laneSt = L.wf.steps[k].kind === 'ai' ? 'ai' : 'run';
          if (L.wf.steps[k].kind === 'ai') aiActive++;
        }
      });
      const inHold = tau >= L.holdPh.t0 && tau < L.gapStart;
      if (inHold) laneSt = 'done';
      else if (laneSt === 'idle' && tau < L.gapStart) laneSt = 'run';
      if (laneSt !== L.st) {
        L.tab.dataset.st = laneSt;
        L.title.classList.toggle('is-done', laneSt === 'done');
        L.st = laneSt;
      }
      L.tabBar.style.transform = `scaleX(${Math.min(1, tau / L.gapStart).toFixed(3)})`;
    });
    hubs.in.classList.toggle('is-pulse', sim - pulseIn < 0.45);
    hubs.out.classList.toggle('is-pulse', sim - pulseOut < 0.6);
    setText('active', aiActive);
    setText('tasks', Math.round(tasks).toLocaleString('en-US'));
    setText('saved', saved.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
    if (popAt) updatePopStatus();
  }
  const hudCache = {};
  function setText(k, v) {
    if (hudCache[k] === v) return;
    hudCache[k] = v;
    const el = root.querySelector(`[data-af="${k}"]`);
    if (el) el.textContent = v;
  }

  // ---------- Drawing ----------
  function comet(e, p, alpha) {
    const head = easeIO(p) * e.len, tail = Math.min(e.len * 0.75, 120), N = 16;
    ctx.lineCap = 'round';
    for (let j = 0; j < N; j++) {
      const a = head - tail * (1 - j / N), b = head - tail * (1 - (j + 1) / N);
      if (b <= 0) continue;
      const pa = e.at(Math.max(0, a)), pb = e.at(b), f = (j + 1) / N;
      ctx.strokeStyle = `rgba(${e.col},${(f * f * 0.75 * alpha).toFixed(3)})`;
      ctx.lineWidth = 0.8 + f * 2.6;
      ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    }
    const h = e.at(head);
    ctx.globalAlpha = alpha * 0.6;
    ctx.drawImage(SPR[e.col], h[0] - 22, h[1] - 22, 44, 44);
    ctx.fillStyle = 'rgba(235,240,236,0.75)';
    ctx.beginPath(); ctx.arc(h[0], h[1], 2.3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  function render() {
    if (!W) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const dimOf = (lane) => (watchLane !== null && lane !== watchLane ? 0.25 : 1);
    const states = edges.map((e) => edgeState(lanes[e.lane], e.key, tauOf(lanes[e.lane])));

    // Glow pools under active / finished nodes (drawn beneath the HTML nodes).
    ctx.globalCompositeOperation = 'lighter';
    lanes.forEach((L) => {
      if (L.hidden) return;
      const dim = dimOf(L.i);
      L.nodes.forEach((nd, k) => {
        if (nd.st === 'idle') return;
        const ai = L.wf.steps[k].kind === 'ai';
        const col = nd.st === 'done' ? COL.green : ai ? COL.orange : COL.blue;
        const r = S * (nd.st === 'active' ? (ai ? 2.3 : 1.7) : 1.3);
        ctx.globalAlpha = (nd.st === 'active' ? (ai ? 0.3 : 0.16) : 0.06) * dim;
        ctx.drawImage(SPR[col], nd.x - r, nd.y - r, r * 2, r * 2);
      });
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // Connection lines.
    edges.forEach((e, i) => {
      const s = states[i], dim = dimOf(e.lane), isSel = e.lane === sel;
      ctx.globalAlpha = dim;
      if (s.trav) {
        ctx.strokeStyle = e.col === COL.orange ? 'rgba(201,130,75,0.45)' : e.col === COL.green ? 'rgba(63,148,103,0.5)' : 'rgba(63,148,103,0.4)';
        ctx.lineWidth = 1.9;
      } else {
        ctx.strokeStyle = isSel && !vertical ? 'rgba(225,238,230,0.36)' : 'rgba(215,230,220,0.22)';
        ctx.lineWidth = 1.4;
      }
      ctx.stroke(e.path);
    });
    ctx.globalAlpha = 1;

    // Ambient trickle along every line + the active data packets.
    ctx.globalCompositeOperation = 'lighter';
    edges.forEach((e, i) => {
      const dim = dimOf(e.lane), span = e.len + 260;
      const s = mod(sim * 46 + e.seed * span, span);
      if (s < e.len) {
        const pt = e.at(s);
        ctx.globalAlpha = 0.28 * dim;
        ctx.drawImage(SPR[COL.blue], pt[0] - 7, pt[1] - 7, 14, 14);
      }
      if (states[i].p >= 0) comet(e, states[i].p, dim);
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---------- Loop ----------
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (playing) sim += dt;
    update(true);
    render();
    if (playing && visible) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && playing && visible) { last = 0; raf = requestAnimationFrame(frame); } }
  function redraw() { update(false); render(); }

  // ---------- Selection, popover, detail ----------
  const detail = {
    name: $('[data-af-name]'), desc: $('[data-af-desc]'), steps: $('[data-af-steps]'), task: $('[data-af-task]'),
  };
  function select(i, opts = {}) {
    sel = i;
    lanes.forEach((L) => {
      L.tab.setAttribute('aria-selected', L.i === i ? 'true' : 'false');
      L.title.classList.toggle('is-sel', L.i === i);
      L.nodes.forEach((nd) => nd.el.classList.toggle('is-sel', L.i === i));
    });
    const wf = WORKFLOWS[i];
    detail.name.textContent = wf.name;
    detail.desc.textContent = wf.desc;
    detail.task.textContent = wf.scenario.task;
    detail.steps.innerHTML = wf.steps.map((s) =>
      `<li class="${s.kind === 'ai' ? 'is-ai' : ''}">${esc(s.title)}</li>`).join('');
    if (vertical) layout();
    if (opts.race !== false) race.start();
    if (popAt && popAt[0] !== i) closePop();
    redraw();
  }

  function openPop(i, k) {
    const s = WORKFLOWS[i].steps[k], wf = WORKFLOWS[i];
    popAt = [i, k];
    pop.className = 'af-pop' + (s.kind === 'ai' ? ' af-pop--ai' : '');
    pop.innerHTML = `
      <button class="af-pop-x" aria-label="Close details">×</button>
      <span class="af-pop-kind">${KIND_LABEL[s.kind]} · Step ${k + 1} of ${wf.steps.length}</span>
      <h4>${esc(s.title)}</h4>
      <p>${esc(s.info)}</p>
      ${s.tools ? `<div class="af-pop-tools">${s.tools.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
      <div class="af-pop-time">
        <div><small>Manual, per item</small><b>${esc(s.manual)}</b></div>
        <span aria-hidden="true">→</span>
        <div class="is-ai"><small>Automated</small><b>${esc(s.ai)}</b></div>
      </div>
      <span class="af-pop-status" data-af-pop-status></span>`;
    pop.hidden = false;
    pop.querySelector('.af-pop-x').addEventListener('click', closePop);
    positionPop();
    updatePopStatus();
  }
  function positionPop() {
    const nd = lanes[popAt[0]].nodes[popAt[1]];
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let x = vertical ? clamp(nd.x + S / 2 + 12, 8, W - pw - 8) : clamp(nd.x - pw / 2, 8, W - pw - 8);
    let y = vertical ? nd.y - 20 : nd.y + S / 2 + 54;
    if (y + ph > H - 6) y = vertical ? H - ph - 6 : nd.y - S / 2 - ph - 14;
    if (vertical) y = clamp(y, 6, H - ph - 6);
    pop.style.transform = `translate(${Math.round(x)}px,${Math.round(Math.max(6, y))}px)`;
  }
  function updatePopStatus() {
    const el = pop.querySelector('[data-af-pop-status]');
    if (!el) return;
    const st = lanes[popAt[0]].nodes[popAt[1]].st;
    const txt = st === 'active' ? 'Processing now' : st === 'done' ? 'Completed for this run' : 'Waiting for data';
    if (el.dataset.st !== st) { el.dataset.st = st; el.textContent = txt; }
  }
  function closePop() { popAt = null; pop.hidden = true; }

  layer.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lane]');
    if (!b) return;
    const i = +b.dataset.lane;
    if (i !== sel) select(i);
    if (b.dataset.k !== undefined) {
      const k = +b.dataset.k;
      if (popAt && popAt[0] === i && popAt[1] === k) closePop(); else openPop(i, k);
    }
    e.stopPropagation();
  });
  tabsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lane]');
    if (b) select(+b.dataset.lane);
  });
  tabsEl.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const n = (sel + (e.key === 'ArrowRight' ? 1 : -1) + lanes.length) % lanes.length;
    select(n);
    lanes[n].tab.focus();
    e.preventDefault();
  });
  stage.addEventListener('click', (e) => { if (popAt && !pop.contains(e.target)) closePop(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && popAt) closePop(); });

  // ---------- Controls ----------
  const playBtn = $('[data-af-act="play"]');
  function setPlaying(v) {
    playing = v;
    root.classList.toggle('af--paused', !v);
    playBtn.setAttribute('aria-label', v ? 'Pause' : 'Play');
    playBtn.dataset.state = v ? 'playing' : 'paused';
    if (v) kick(); else redraw();
  }
  function restart() {
    sim = 0;
    lanes.forEach((L) => { L.phase = L.phase0; L.idx = -1; });
    watchLane = null;
    root.classList.remove('af--watch');
    redraw();
  }
  function step() {
    setPlaying(false);
    const L = lanes[sel], tau = tauOf(L);
    const next = L.ph.find((p) => p.t1 > tau + 0.001);
    sim += (next ? next.t1 : L.cycle) - tau + 0.001;
    update(true);
    render();
  }
  function watch() {
    const L = lanes[sel];
    L.phase = mod(-sim + 0.0001, L.cycle);
    L.idx = -1;
    watchLane = sel;
    watchUntil = sim + L.gapStart;
    root.classList.add('af--watch');
    closePop();
    const r = stage.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) stage.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    setPlaying(true);
    redraw();
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-af-act]');
    if (!b) return;
    const a = b.dataset.afAct;
    if (a === 'play') setPlaying(!playing);
    else if (a === 'restart') { restart(); setPlaying(true); }
    else if (a === 'step') step();
    else if (a === 'watch') watch();
    else if (a === 'replay') race.start(true);
  });

  // ---------- Manual vs AI comparison ----------
  const race = (() => {
    const q = (s) => $(`[data-af-race="${s}"]`);
    const el = {
      box: $('.af-race'), mFill: q('m-fill'), aFill: q('a-fill'), mTime: q('m-time'), aTime: q('a-time'),
      mItems: q('m-items'), aItems: q('a-items'), clock: q('clock'),
      sM: q('s-manual'), sA: q('s-ai'), sS: q('s-saved'), sP: q('s-pct'),
    };
    let t0 = 0, rid = 0, seen = false, sc = null;
    const DUR = 6500; // ms for the manual bar to fill
    function paint(e) {
      const pm = Math.min(1, e / DUR), ratio = sc.ai / sc.manual, pa = Math.min(1, e / (DUR * ratio));
      el.mFill.style.transform = `scaleX(${pm})`;
      el.aFill.style.transform = `scaleX(${pa * ratio})`;
      el.mTime.textContent = fmtH(+(sc.manual * pm).toFixed(1)) ;
      el.aTime.textContent = fmtH(+(sc.ai * pa).toFixed(1));
      el.mItems.textContent = `${Math.floor(sc.items * pm)} / ${sc.items} ${sc.unit}`;
      el.aItems.textContent = `${Math.floor(sc.items * pa)} / ${sc.items} ${sc.unit}`;
      el.box.classList.toggle('a-done', pa >= 1);
      el.box.classList.toggle('m-done', pm >= 1);
      el.clock.textContent = 'Elapsed: ' + fmtH(+(sc.manual * pm).toFixed(1));
      const k = 1 - Math.pow(1 - Math.min(1, e / 1600), 3);
      el.sM.textContent = fmtH(+(sc.manual * k).toFixed(1));
      el.sA.textContent = fmtH(+(sc.ai * k).toFixed(1));
      el.sS.textContent = fmtH(+((sc.manual - sc.ai) * k).toFixed(1));
      el.sP.textContent = Math.round(pctSaved(sc) * k) + '%';
      return pm < 1 || k < 1;
    }
    function tick(now) {
      rid = paint(now - t0) ? requestAnimationFrame(tick) : 0;
    }
    function start(force) {
      sc = WORKFLOWS[sel].scenario;
      cancelAnimationFrame(rid);
      if (reduceMotion || (!seen && !force)) { paint(1e9); return; }
      t0 = performance.now();
      rid = requestAnimationFrame(tick);
    }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((en) => {
        if (en[0].isIntersecting && !seen) { seen = true; io.disconnect(); start(true); }
      }, { threshold: 0.35 });
      io.observe(el.box);
    } else seen = true;
    return { start };
  })();

  // ---------- Visibility & resize ----------
  function setVisible(v) {
    if (v === visible) return;
    visible = v;
    if (v) kick();
  }
  const checkVisible = () => {
    const r = stage.getBoundingClientRect();
    setVisible(r.bottom > 0 && r.top < window.innerHeight && !document.hidden);
  };
  if ('IntersectionObserver' in window) {
    root._afObserver = new IntersectionObserver((en) => setVisible(en[0].isIntersecting && !document.hidden));
    root._afObserver.observe(stage);
  }
  window.addEventListener('scroll', checkVisible, { passive: true });
  document.addEventListener('visibilitychange', checkVisible);
  let rz = 0;
  const onResize = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { layout(); checkVisible(); }); };
  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(stage);
  else window.addEventListener('resize', onResize);

  // ---------- Boot ----------
  if (reduceMotion) sim = 7.3; // a representative mid-run frame
  layout();
  select(sel, { race: true });
  setPlaying(playing);
  root.classList.add('af--ready');
  checkVisible();
  setTimeout(checkVisible, 0);

  window.__aiflow = { state: () => ({ sim, playing, visible, sel }), seek: (t) => { sim = t; redraw(); } };
}

const root = document.querySelector('[data-aiflow]');
if (root) {
  const go = () => { try { init(root); } catch (err) { console.error(err); root.classList.add('af--error'); } };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
}
