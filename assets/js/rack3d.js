// Interactive 3D network rack assembly (Three.js).
// Builds an open-frame 19" rack and animates its assembly on a timeline:
// frame -> power -> network -> servers -> cabling -> power-on.
// All units are centimetres. Mount point: <div data-rack3d>…</div>
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';


/* ------------------------------------------------------------------ */
/* Dimensions                                                          */
/* ------------------------------------------------------------------ */
const U = 4.445;            // one rack unit
const BASE = 6;             // floor to bottom of U1
const RU = 24;              // rack height in U
const TOPY = BASE + RU * U; // top of U24
const FW = 48.26;           // 19" faceplate width
const BODY_W = 43.4;        // chassis width
const FZ = 0.35;            // device front face z
const POST_X = 23.25, POST = 3, FRONT_POST_Z = -1.5, REAR_POST_Z = -61.5;
const yOf = (u) => BASE + (u - 1) * U;

const DEVICES = [
  { id: 'pp1', type: 'patch', u: 24, h: 1, depth: 8, edge: '#16181b' },
  { id: 'pp2', type: 'patch2', u: 22, h: 1, depth: 8, edge: '#16181b' },
  { id: 'fw', type: 'firewall', u: 20, h: 1, depth: 28, edge: '#c9cdd2', silver: true },
  { id: 'nas', type: 'nas', u: 16, h: 3, depth: 45, edge: '#1b1e22' },
  { id: 'rtr', type: 'router', u: 14, h: 1, depth: 35, edge: '#c4c9ce', silver: true },
  { id: 'sw1', type: 'switch', u: 12, h: 1, depth: 30, edge: '#b9bec4', silver: true },
  { id: 'sw2', type: 'switch', u: 11, h: 1, depth: 30, edge: '#b9bec4', silver: true },
  { id: 'srv1', type: 'server', u: 9, h: 1, depth: 58, edge: '#17191c' },
  { id: 'srv2', type: 'server', u: 8, h: 1, depth: 58, edge: '#17191c' },
  { id: 'bak', type: 'backup', u: 5, h: 2, depth: 58, edge: '#17191c' },
  { id: 'ups', type: 'ups', u: 2, h: 2, depth: 45, edge: '#151618' },
  { id: 'pdu', type: 'pdu', u: 1, h: 1, depth: 10, edge: '#121315' },
];

const STEPS = [
  { stage: 1, key: 'base', text: 'Setting the base frame and leveling feet', dur: 1.5, shot: 'frame' },
  { stage: 1, key: 'rails', text: 'Raising the vertical mounting rails', dur: 2.0, shot: 'frame' },
  { stage: 1, key: 'top', text: 'Installing the top support frame', dur: 1.4, shot: 'frameTop' },
  { stage: 1, key: 'braces', text: 'Side braces fitted: rack frame structurally complete', dur: 1.6, shot: 'wide' },
  { stage: 2, key: 'pdu', text: 'Installing the APC PDU at the bottom', dur: 1.7, shot: 'power', device: 'pdu' },
  { stage: 2, key: 'ups', text: 'Installing the APC UPS above the PDU', dur: 1.9, shot: 'power', device: 'ups' },
  { stage: 2, key: 'mains', text: 'Connecting the UPS to the PDU and mains power', dur: 2.6, shot: 'powerRear' },
  { stage: 3, key: 'fw', text: 'Installing the firewall', dur: 1.5, shot: 'netTop', device: 'fw' },
  { stage: 3, key: 'nas', text: 'Installing the NAS storage system', dur: 1.7, shot: 'netTop', device: 'nas' },
  { stage: 3, key: 'rtr', text: 'Installing the router', dur: 1.4, shot: 'netMid', device: 'rtr' },
  { stage: 3, key: 'sw1', text: 'Installing network switch 1', dur: 1.3, shot: 'netMid', device: 'sw1' },
  { stage: 3, key: 'sw2', text: 'Installing network switch 2', dur: 1.3, shot: 'netMid', device: 'sw2' },
  { stage: 3, key: 'pp1', text: 'Installing patch panel 1', dur: 1.3, shot: 'netTop', device: 'pp1' },
  { stage: 3, key: 'pp2', text: 'Installing patch panel 2', dur: 1.3, shot: 'netTop', device: 'pp2' },
  { stage: 4, key: 'srv1', text: 'Sliding in Dell server 1', dur: 1.5, shot: 'servers', device: 'srv1' },
  { stage: 4, key: 'srv2', text: 'Sliding in Dell server 2', dur: 1.5, shot: 'servers', device: 'srv2' },
  { stage: 4, key: 'bak', text: 'Installing the backup server', dur: 1.7, shot: 'servers', device: 'bak' },
  { stage: 5, key: 'mgmt', text: 'Installing vertical cable management', dur: 2.0, shot: 'mgmt' },
  { stage: 5, key: 'blue1', text: 'Patching blue Ethernet from patch panels to switches', dur: 4.2, shot: 'closeBlue' },
  { stage: 5, key: 'blue2', text: 'Connecting firewall, router, NAS and servers to the switches', dur: 3.8, shot: 'closeSwitch' },
  { stage: 5, key: 'orange', text: 'Routing orange uplink cables through the cable manager', dur: 3.6, shot: 'orange' },
  { stage: 5, key: 'power', text: 'Connecting power cords to the PDU', dur: 3.6, shot: 'powerCords' },
  { stage: 6, key: 'lights', text: 'Powering on: status lights coming up', dur: 2.4, shot: 'lights' },
  { stage: 6, key: 'switches', text: 'Switches active: links coming up port by port', dur: 2.4, shot: 'closeSwitch2' },
  { stage: 6, key: 'servers', text: 'Server and storage activity', dur: 2.2, shot: 'serversLit' },
  { stage: 6, key: 'ups', text: 'UPS online: 230.0 V, battery fully charged', dur: 2.2, shot: 'upsClose' },
  { stage: 6, key: 'final', text: 'Rack complete, powered on and ready for network configuration', dur: 10, shot: 'orbit' },
];
const STAGE_NAMES = { 1: 'Rack frame', 2: 'Power infrastructure', 3: 'Network equipment', 4: 'Server infrastructure', 5: 'Cable management', 6: 'Final configuration' };

// Camera shots: target, distance, azimuth (deg from front, toward +x), elevation (deg)
const SHOTS = {
  frame: { t: [0, 55, -30], r: 300, az: 32, el: 16 },
  frameTop: { t: [0, 82, -30], r: 260, az: 24, el: 20 },
  wide: { t: [0, 58, -28], r: 285, az: 28, el: 12 },
  power: { t: [0, 14, -12], r: 125, az: -24, el: 10 },
  powerRear: { t: [0, 16, -45], r: 160, az: -140, el: 14 },
  netTop: { t: [0, 90, -12], r: 155, az: 20, el: 6 },
  netMid: { t: [0, 62, -12], r: 150, az: -18, el: 5 },
  servers: { t: [0, 34, -12], r: 140, az: 24, el: 6 },
  mgmt: { t: [10, 60, -10], r: 225, az: 42, el: 8 },
  closeBlue: { t: [12, 103, 2], r: 66, az: 30, el: 8 },
  closeSwitch: { t: [8, 58, 2], r: 64, az: 26, el: 6 },
  orange: { t: [22, 96, -2], r: 100, az: 56, el: 12 },
  powerCords: { t: [-16, 24, -22], r: 130, az: -62, el: 10 },
  lights: { t: [0, 58, -10], r: 210, az: -14, el: 5 },
  closeSwitch2: { t: [0, 57, 2], r: 76, az: -10, el: 4 },
  serversLit: { t: [0, 34, 0], r: 100, az: 16, el: 4 },
  upsClose: { t: [2, 15, 2], r: 66, az: 12, el: 5 },
};

const LABELS = [
  { n: '1', title: 'Patch Panels', desc: 'Organizes and manages network cable connections.', dev: ['pp1', 'pp2'], step: 'pp1' },
  { n: '2', title: 'Firewall', desc: 'Monitors and controls incoming and outgoing traffic.', dev: ['fw'], step: 'fw' },
  { n: '3', title: 'NAS', desc: 'Centralized storage for files, backups and data access.', dev: ['nas'], step: 'nas' },
  { n: '4', title: 'Router', desc: 'Routes traffic between different networks.', dev: ['rtr'], step: 'rtr' },
  { n: '5', title: 'Switches', desc: 'Connect devices and manage data flow.', dev: ['sw1', 'sw2'], step: 'sw1' },
  { n: '6', title: 'Servers', desc: 'Run applications and services.', dev: ['srv1', 'srv2'], step: 'srv1' },
  { n: '7', title: 'Cable Management', desc: 'Keeps cables organized for easy maintenance.', right: true, pos: [34.5, 88, 3.7], step: 'mgmt' },
  { n: '8', title: 'Server Backup', desc: 'Backup server for data protection and recovery.', right: true, dev: ['bak'], step: 'bak' },
  { n: '9', title: 'UPS', desc: 'Backup power during outages.', dev: ['ups'], step: 'ups' },
  { n: '10', title: 'PDU', desc: 'Distributes power to every device.', dev: ['pdu'], step: 'pdu' },
  { n: '', title: 'Rack Frame', desc: 'Standard 19" open-frame rack.', right: true, pos: [26, TOPY + 2.5, -1.5], step: 'braces' },
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t) => { const c1 = 1.4, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const D2R = Math.PI / 180;

// Faceplate painter: draws in centimetres with origin at bottom-centre, y up.
class Face {
  constructor(W, H, s = 26) {
    this.W = W; this.H = H; this.s = s;
    this.c = document.createElement('canvas');
    this.c.width = Math.round(W * s);
    this.c.height = Math.round(H * s);
    this.g = this.c.getContext('2d');
    this.ports = []; this.leds = []; this.displays = {};
  }
  X(x) { return (x + this.W / 2) * this.s; }
  Y(y) { return (this.H - y) * this.s; }
  rect(x, y, w, h, fill) { this.g.fillStyle = fill; this.g.fillRect(this.X(x), this.Y(y + h), w * this.s, h * this.s); }
  rrect(x, y, w, h, r, fill, stroke, lw = 0.05) {
    const g = this.g;
    g.beginPath();
    g.roundRect(this.X(x), this.Y(y + h), w * this.s, h * this.s, r * this.s);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw * this.s; g.stroke(); }
  }
  circle(x, y, r, fill, stroke, lw = 0.05) {
    const g = this.g;
    g.beginPath(); g.arc(this.X(x), this.Y(y), r * this.s, 0, Math.PI * 2);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw * this.s; g.stroke(); }
  }
  text(str, x, y, size, color, align = 'left', weight = 700, family = 'Inter, Arial, sans-serif') {
    const g = this.g;
    g.font = `${weight} ${size * this.s}px ${family}`;
    g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color;
    g.fillText(str, this.X(x), this.Y(y));
  }
  // Brushed / powder-coated finish with a soft bevel highlight.
  finish(base, brushed = false) {
    const g = this.g, w = this.c.width, h = this.c.height;
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    if (brushed) {
      for (let yy = 0; yy < h; yy++) {
        g.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${Math.random() * 0.06})` : `rgba(0,0,0,${Math.random() * 0.06})`;
        g.fillRect(0, yy, w, 1);
      }
    } else {
      for (let i = 0; i < w * h / 60; i++) {
        g.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`;
        g.fillRect(Math.random() * w, Math.random() * h, 1, 1);
      }
    }
    const bev = g.createLinearGradient(0, 0, 0, h);
    bev.addColorStop(0, 'rgba(255,255,255,0.16)');
    bev.addColorStop(0.08, 'rgba(255,255,255,0.03)');
    bev.addColorStop(0.9, 'rgba(0,0,0,0.04)');
    bev.addColorStop(1, 'rgba(0,0,0,0.28)');
    g.fillStyle = bev; g.fillRect(0, 0, w, h);
  }
  ears(dark = true) {
    const line = dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.18)';
    for (const sx of [-1, 1]) {
      this.rect(sx > 0 ? 21.7 : -21.75, 0, 0.05, this.H, line);
      const ys = this.H < 5 ? [this.H / 2] : [U * 0.5, this.H - U * 0.5];
      for (const y of ys) {
        this.circle(sx * 22.95, y, 0.42, '#8a9097', '#3a3e43', 0.06);
        this.rect(sx * 22.95 - 0.28, y - 0.04, 0.56, 0.08, '#40454b');
        this.rect(sx * 22.95 - 0.04, y - 0.28, 0.08, 0.56, '#40454b');
      }
    }
  }
  rj45(x, y, frame = '#8d939a') {
    this.rrect(x - 0.66, y - 0.56, 1.32, 1.12, 0.08, frame);
    this.rect(x - 0.56, y - 0.46, 1.12, 0.92, '#08090a');
    for (let k = 0; k < 8; k++) this.rect(x - 0.42 + k * 0.12, y + 0.24, 0.05, 0.14, '#b8942f');
    this.rect(x - 0.2, y - 0.46, 0.4, 0.2, '#1a1c1f');
    this.ports.push({ x, y });
    return this.ports.length - 1;
  }
  sfp(x, y) {
    this.rrect(x - 0.74, y - 0.5, 1.48, 1.0, 0.06, '#a9aeb4');
    this.rect(x - 0.62, y - 0.38, 1.24, 0.76, '#0a0b0c');
  }
  led(x, y, w, h, kind, extra = {}) {
    this.rrect(x - w / 2, y - h / 2, w, h, Math.min(w, h) * 0.3, '#0c0d0e');
    this.leds.push({ x, y, w, h, kind, ...extra });
  }
  vents(x0, x1, y0, y1, color = 'rgba(0,0,0,0.55)') {
    for (let x = x0; x < x1; x += 0.42) this.rrect(x, y0, 0.2, y1 - y0, 0.1, color);
  }
}

/* ------------------------------------------------------------------ */
/* Faceplates (modelled on the reference rack)                          */
/* ------------------------------------------------------------------ */
const PAINT = {
  patch(f, variant = 1) {
    f.finish('#141619');
    f.ears();
    const y = f.H * 0.42;
    for (let i = 0; i < 24; i++) {
      const x = i < 12 ? -18.9 + i * 1.55 : 1.85 + (i - 12) * 1.55;
      f.rj45(x, y, variant === 1 ? '#1d2024' : '#0f1012');
      if (variant === 1) f.text(String(i + 1), x, f.H - 0.55, 0.42, '#e8edf2', 'center', 600);
      else f.text(String(i + 1), x, 0.42, 0.36, '#aeb6bf', 'center', 600);
    }
    if (variant === 1) f.rect(-19.6, f.H - 0.95, 39.3, 0.04, 'rgba(255,255,255,0.18)');
    f.text('CAT6', 20.5, f.H / 2, 0.36, '#7d8690', 'center', 700);
  },
  patch2(f) { PAINT.patch(f, 2); },

  firewall(f) {
    f.finish('#d6dade', true);
    f.ears(false);
    f.text('FORTINET', -19.6, f.H / 2 + 0.1, 1.05, '#c8202f', 'left', 800);
    ['PWR', 'STA', 'HA'].forEach((t, i) => {
      f.led(-9.2 + i * 1.0, f.H * 0.6, 0.42, 0.26, i === 2 ? 'statusBlue' : 'status');
      f.text(t, -9.2 + i * 1.0, f.H * 0.3, 0.26, '#5b6168', 'center', 700);
    });
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 5; i++) {
        const x = -4.5 + i * 1.55, y = r ? 1.32 : 3.02;
        const idx = f.rj45(x, y, '#9aa0a6');
        f.led(x + 0.42, r ? y - 0.8 : y + 0.8, 0.3, 0.16, 'port', { port: idx });
      }
    }
    f.sfp(5.2, 3.02); f.sfp(5.2, 1.32); f.sfp(7.0, 3.02); f.sfp(7.0, 1.32);
    f.rrect(9.4, 2.55, 1.2, 0.9, 0.1, '#3f6fb5'); f.text('CONSOLE', 10.0, 1.9, 0.22, '#5b6168', 'center', 700);
    f.rrect(11.2, 2.7, 1.0, 0.5, 0.05, '#0d0e10');
    f.vents(13, 20.8, 0.9, f.H - 0.9, 'rgba(60,64,70,0.55)');
  },

  nas(f) {
    f.finish('#1a1d21');
    f.ears();
    for (let i = 0; i < 8; i++) {
      const x0 = -20.6 + i * 4.35, w = 4.0;
      f.rrect(x0, 0.8, w, 11.5, 0.2, '#23272c', '#0e1012', 0.06);
      for (let yy = 3.1; yy < 10.4; yy += 0.42) {
        for (let xx = x0 + 0.5; xx < x0 + w - 0.4; xx += 0.42) f.circle(xx, yy, 0.1, '#0c0d0f');
      }
      f.rrect(x0 + 0.3, 1.1, w - 0.6, 1.4, 0.25, '#30353b');
      f.rect(x0 + 0.8, 1.7, w - 1.6, 0.18, '#1b1e22');
      f.led(x0 + w / 2 - 0.7, 11.55, 0.5, 0.26, 'drive');
      f.led(x0 + w / 2 + 0.7, 11.55, 0.5, 0.26, 'act');
    }
    f.text('NAS', 18.4, 11.6, 0.95, '#e6ebf0', 'center', 800);
    f.circle(18.4, 9.5, 0.65, '#2a2e33', '#555b62', 0.08);
    f.led(18.4, 9.5, 0.55, 0.55, 'powerBlue');
    [17.2, 18.4, 19.6].forEach((x) => f.led(x, 7.9, 0.4, 0.24, 'status'));
    f.rj45(17.6, 5.1, '#8d939a'); f.rj45(19.3, 5.1, '#8d939a');
    f.rrect(17.8, 2.2, 1.2, 0.55, 0.05, '#0d0e10');
    f.text('USB', 18.4, 1.6, 0.26, '#7d8690', 'center', 700);
  },

  router(f) {
    f.finish('#ccd1d6', true);
    f.ears(false);
    f.text('CISCO', -19.6, f.H / 2 + 0.05, 1.0, '#1b5f8f', 'left', 800);
    ['SYS', 'ACT'].forEach((t, i) => {
      f.led(-11.6 + i * 1.1, f.H * 0.62, 0.42, 0.26, 'status');
      f.text(t, -11.6 + i * 1.1, f.H * 0.3, 0.26, '#5b6168', 'center', 700);
    });
    for (let i = 0; i < 4; i++) {
      const x = -5 + i * 1.6;
      const idx = f.rj45(x, f.H / 2 - 0.2, '#3d9b6d');
      f.led(x + 0.42, f.H / 2 + 0.6, 0.3, 0.16, 'port', { port: idx });
      f.text(`GE0/${i}`, x, 0.45, 0.24, '#5b6168', 'center', 700);
    }
    f.sfp(2.4, f.H / 2 - 0.2); f.sfp(4.2, f.H / 2 - 0.2);
    f.rrect(6.4, 1.6, 1.2, 0.9, 0.1, '#7fb5d6'); f.text('CON', 7.0, 0.95, 0.24, '#5b6168', 'center', 700);
    f.rrect(8.4, 1.8, 1.0, 0.5, 0.05, '#0d0e10');
    f.vents(10.5, 19.2, 0.8, f.H - 0.8, 'rgba(60,64,70,0.5)');
    f.led(20.3, f.H / 2, 0.42, 0.42, 'power');
  },

  switch(f) {
    f.finish('#c2c7cd', true);
    f.ears(false);
    ['SYS', 'PWR', 'FAN'].forEach((t, i) => {
      f.led(-20.85 + i * 0.95, 2.6, 0.36, 0.24, 'status');
      f.text(t, -20.85 + i * 0.95, 1.95, 0.22, '#5b6168', 'center', 700);
    });
    f.text('48-PORT GIGABIT', -20.5, 3.65, 0.24, '#4a5057', 'left', 800);
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 24; i++) {
        const x = -17.0 + i * 1.36 + Math.floor(i / 6) * 0.72;
        const y = r ? 1.28 : 3.06;
        const idx = f.rj45(x, y, '#8d939a');
        f.led(x, r ? 0.48 : 3.9, 0.52, 0.16, 'port', { port: idx });
      }
    }
    f.sfp(18.6, 3.06); f.sfp(18.6, 1.28); f.sfp(20.3, 3.06); f.sfp(20.3, 1.28);
  },

  server(f) {
    f.finish('#121417');
    f.ears();
    // perforated bezel
    f.rrect(-18.1, 0.35, 36.2, f.H - 0.7, 0.3, '#0b0c0e', '#2b2f34', 0.06);
    let row = 0;
    for (let y = 0.7; y < f.H - 0.6; y += 0.36, row++) {
      for (let x = -17.7 + (row % 2) * 0.21; x < 17.8; x += 0.42) f.circle(x, y, 0.12, '#25292e');
    }
    f.rrect(-4.2, f.H / 2 - 1.05, 8.4, 2.1, 1.05, '#121417', '#5d636a', 0.06);
    f.text('DELL', 0, f.H / 2 + 0.04, 1.15, '#d4d9de', 'center', 800);
    f.circle(-20.65, 2.85, 0.5, '#24272b', '#565c63', 0.06);
    f.led(-20.65, 2.85, 0.42, 0.42, 'power');
    f.circle(-19.3, 2.85, 0.32, '#24272b', '#565c63', 0.05);
    f.led(-20.0, 1.25, 1.5, 0.2, 'statusBlue');
    for (let k = 0; k < 8; k++) f.led(-15.8 + k * 4.4, 0.55, 0.55, 0.14, k % 2 ? 'act' : 'drive');
    f.rj45(19.0, 2.17, '#8d939a'); f.rj45(20.65, 2.17, '#8d939a');
  },

  backup(f) {
    f.finish('#15171a');
    f.ears();
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 3; r++) {
        const x0 = -20.6 + c * 4.35, y0 = 0.4 + r * 2.8;
        f.rrect(x0, y0, 4.1, 2.62, 0.15, '#22262b', '#0e1012', 0.05);
        f.rect(x0 + 0.3, y0 + 0.4, 2.6, 0.12, '#30353b');
        for (let xx = x0 + 0.4; xx < x0 + 3; xx += 0.36) f.circle(xx, y0 + 1.5, 0.09, '#0c0d0f');
        f.led(x0 + 3.55, y0 + 1.9, 0.32, 0.32, r === 1 ? 'act' : 'drive');
      }
    }
    f.rrect(-1.5, 4.0, 10, 3.6, 0.2, '#04090f', '#3a3f45', 0.08);
    f.displays.lcd = { x: -1.2, y: 4.3, w: 9.4, h: 3.0 };
    f.text('DELL', 12.6, 6.9, 0.95, '#d4d9de', 'center', 800);
    f.text('BACKUP APPLIANCE', 12.6, 5.6, 0.32, '#8a929b', 'center', 700);
    f.rj45(15.2, 2.2, '#8d939a'); f.rj45(16.85, 2.2, '#8d939a');
    f.circle(20.2, 7.0, 0.55, '#24272b', '#565c63', 0.06);
    f.led(20.2, 7.0, 0.45, 0.45, 'power');
    f.led(11.4, 2.4, 0.4, 0.24, 'status'); f.led(12.4, 2.4, 0.4, 0.24, 'statusBlue');
    f.vents(-1.4, 8.6, 0.9, 3.2, 'rgba(0,0,0,0.6)');
  },

  ups(f) {
    f.finish('#141517');
    f.ears();
    for (let r = 0; r < 7; r++) {
      for (let x = -20.9 + (r % 2) * 0.3; x < -4; x += 0.62) f.rrect(x, 0.8 + r * 1.05, 0.38, 0.72, 0.15, '#060607');
    }
    f.text('APC', -2.6, 6.75, 1.7, '#f2f4f6', 'left', 900);
    f.text('Smart-UPS', -2.6, 5.15, 0.5, '#9aa2ab', 'left', 600);
    f.rrect(2.8, 2.3, 10.2, 5.0, 0.25, '#05080c', '#2e3237', 0.1);
    f.displays.lcd = { x: 3.15, y: 2.65, w: 9.5, h: 4.3 };
    [14.9, 16.3, 17.7].forEach((x) => f.circle(x, 5.4, 0.45, '#2b2e33', '#4d5359', 0.05));
    f.circle(20.0, 5.0, 0.95, '#2b2e33', '#5d636a', 0.08);
    f.led(20.0, 5.0, 0.7, 0.7, 'upsRing');
    f.led(14.9, 2.9, 0.45, 0.28, 'upsOnline');
    f.rrect(16.3 - 0.22, 2.9 - 0.14, 0.45, 0.28, 0.08, '#3a2a0c');
    f.rrect(17.7 - 0.22, 2.9 - 0.14, 0.45, 0.28, 0.08, '#3a0c0c');
  },

  pdu(f) {
    f.finish('#111214');
    f.ears();
    f.rrect(-20.3, 0.85, 1.9, 2.7, 0.15, '#2a0c0c', '#111', 0.05);
    f.led(-19.35, 2.2, 1.45, 2.2, 'pduswitch');
    f.text('APC', -17.6, 2.75, 0.85, '#f2f4f6', 'left', 900);
    f.text('PDU', -17.6, 1.55, 0.42, '#9aa2ab', 'left', 700);
    for (let k = 0; k < 10; k++) {
      const x = -12 + k * 3.25, y = f.H / 2;
      f.rrect(x - 1.2, y - 1.4, 2.4, 2.8, 0.2, '#060607', '#2b2d30', 0.08);
      f.rrect(x - 0.85, y - 1.0, 1.7, 1.9, 0.35, '#141518');
      f.rect(x - 0.55, y - 0.15, 0.2, 0.6, '#000');
      f.rect(x + 0.35, y - 0.15, 0.2, 0.6, '#000');
      f.rect(x - 0.1, y - 0.75, 0.2, 0.45, '#000');
      f.ports.push({ x, y });
    }
    f.rrect(19.8, 1.2, 1.3, 2.0, 0.15, '#1f2124', '#3c4045', 0.05);
  },
};

function lcdTexture(kind) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = kind === 'ups' ? 232 : 164;
  const g = c.getContext('2d');
  if (kind === 'ups') {
    const bg = g.createLinearGradient(0, 0, 0, c.height);
    bg.addColorStop(0, '#2f82ff'); bg.addColorStop(1, '#174fbf');
    g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#ffffff';
    g.font = '800 92px "JetBrains Mono", "Courier New", monospace';
    g.textBaseline = 'middle';
    g.fillText('230.0V', 26, 92);
    g.font = '700 30px Inter, Arial, sans-serif';
    g.fillText('ONLINE', 30, 186);
    g.fillText('LOAD 38%', 220, 186);
    // battery icon
    g.strokeStyle = '#fff'; g.lineWidth = 5;
    g.strokeRect(408, 40, 80, 40); g.fillRect(488, 52, 8, 16);
    for (let i = 0; i < 4; i++) g.fillRect(414 + i * 18, 46, 13, 28);
    g.font = '700 24px Inter, Arial, sans-serif';
    g.fillText('100%', 414, 110);
  } else {
    g.fillStyle = '#062014'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#5dffa8';
    g.font = '700 40px "JetBrains Mono", "Courier New", monospace';
    g.textBaseline = 'middle';
    g.fillText('BACKUP  OK', 26, 48);
    g.font = '600 28px "JetBrains Mono", "Courier New", monospace';
    g.fillText('JOBS 24/24  12.4TB', 26, 112);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function holesTexture() {
  const c = document.createElement('canvas');
  c.width = 48; c.height = 72;
  const g = c.getContext('2d');
  g.fillStyle = '#4a4f57'; g.fillRect(0, 0, 48, 72);
  g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(0, 0, 6, 72);
  g.fillStyle = '#07080a';
  // EIA-310 hole spacing within one U: 6.35 / 22.225 / 38.1 mm of 44.45
  for (const f of [0.143, 0.5, 0.857]) g.fillRect(17, 72 * f - 7, 14, 14);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */
function init(root) {
  const stageEl = root.querySelector('.rack3d-stage');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'rack3d-canvas';
  stageEl.prepend(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.domElement.className = 'rack3d-labels';
  stageEl.appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  {
    const c = document.createElement('canvas');
    c.width = 4; c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#0b1d14'); grad.addColorStop(0.6, '#06120c'); grad.addColorStop(1, '#030805');
    g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
    const bg = new THREE.CanvasTexture(c);
    bg.colorSpace = THREE.SRGBColorSpace;
    scene.background = bg;
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(34, 1, 1, 4000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 40;
  controls.maxDistance = 600;
  controls.maxPolarAngle = Math.PI * 0.53;
  controls.target.set(0, 58, -28);

  // Lights
  scene.add(new THREE.HemisphereLight('#9cc4ff', '#0a0f1c', 0.45));
  const key = new THREE.DirectionalLight('#ffffff', 2.1);
  key.position.set(130, 230, 170);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -120, right: 120, top: 150, bottom: -60, near: 50, far: 600 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.25;
  key.target.position.set(0, 50, -30);
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#38bdf8', 1.4);
  rim.position.set(-180, 140, -160);
  scene.add(rim);
  const fill = new THREE.DirectionalLight('#dbe8ff', 0.55);
  fill.position.set(-90, 70, 220);
  scene.add(fill);

  // Floor with a soft fade-out edge
  {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, '#fff'); grad.addColorStop(0.55, '#888'); grad.addColorStop(1, '#000');
    g.fillStyle = grad; g.fillRect(0, 0, 256, 256);
    const alpha = new THREE.CanvasTexture(c);
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(190, 72),
      new THREE.MeshStandardMaterial({ color: '#0a1322', roughness: 0.6, metalness: 0.2, transparent: true, alphaMap: alpha, envMapIntensity: 0.12 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -30);
    floor.receiveShadow = true;
    scene.add(floor);
    const ring = new THREE.Mesh(new THREE.RingGeometry(58, 58.6, 96), new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.18 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.05, -30);
    scene.add(ring);
  }

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  /* ---------------- Rack frame ---------------- */
  const frameMat = new THREE.MeshStandardMaterial({ color: '#3a3f46', metalness: 0.85, roughness: 0.36, emissive: '#22d3ee', emissiveIntensity: 0, envMapIntensity: 0.9 });
  const holes = holesTexture();
  holes.repeat.set(1, (TOPY - BASE) / U);
  holes.anisotropy = maxAniso;
  const postMat = new THREE.MeshStandardMaterial({ map: holes, metalness: 0.8, roughness: 0.4, emissive: '#22d3ee', emissiveIntensity: 0, envMapIntensity: 0.9 });
  const shadowed = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
  const box = (w, h, d, mat) => shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat));

  function rectFrame(y, h) {
    const g = new THREE.Group();
    const span = POST_X * 2 + POST;
    const depth = FRONT_POST_Z - REAR_POST_Z + POST;
    const zc = (FRONT_POST_Z + REAR_POST_Z) / 2;
    const f = box(span, h, POST, frameMat); f.position.set(0, y, FRONT_POST_Z);
    const r = box(span, h, POST, frameMat); r.position.set(0, y, REAR_POST_Z);
    const l = box(POST, h, depth, frameMat); l.position.set(-POST_X, y, zc);
    const rr = box(POST, h, depth, frameMat); rr.position.set(POST_X, y, zc);
    g.add(f, r, l, rr);
    return g;
  }
  const base = rectFrame(BASE - 1.6, 3.2);
  for (const x of [-POST_X, POST_X]) {
    for (const z of [FRONT_POST_Z, REAR_POST_Z]) {
      const stem = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 3, 16), frameMat));
      stem.position.set(x, 2.6, z);
      const pad = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 0.8, 24), new THREE.MeshStandardMaterial({ color: '#15171a', roughness: 0.6, metalness: 0.3 })));
      pad.position.set(x, 0.4, z);
      base.add(stem, pad);
    }
  }
  scene.add(base);

  const posts = [];
  for (const x of [-POST_X, POST_X]) {
    for (const z of [FRONT_POST_Z, REAR_POST_Z]) {
      const geo = new THREE.BoxGeometry(POST, TOPY - BASE + 3.2, POST);
      geo.translate(0, (TOPY - BASE + 3.2) / 2, 0);
      const m = shadowed(new THREE.Mesh(geo, postMat));
      m.position.set(x, BASE - 1.6, z);
      posts.push(m);
      scene.add(m);
    }
  }
  const top = rectFrame(TOPY + 1.6, 3.2);
  scene.add(top);

  const braces = new THREE.Group();
  for (const x of [-POST_X, POST_X]) {
    for (const y of [BASE + 32, BASE + 74]) {
      const b = box(2, 2, FRONT_POST_Z - REAR_POST_Z - POST, frameMat);
      b.position.set(x, y, (FRONT_POST_Z + REAR_POST_Z) / 2);
      braces.add(b);
    }
  }
  scene.add(braces);

  /* ---------------- Devices ---------------- */
  const ledGeo = new THREE.BoxGeometry(1, 1, 1);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const devices = {};
  for (const def of DEVICES) {
    const H = def.h * U - 0.06;
    const face = new Face(FW, H);
    PAINT[def.type](face);
    const tex = new THREE.CanvasTexture(face.c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    const faceMat = new THREE.MeshStandardMaterial({ map: tex, metalness: def.silver ? 0.55 : 0.3, roughness: def.silver ? 0.38 : 0.5, envMapIntensity: 0.9 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: def.edge, metalness: def.silver ? 0.7 : 0.5, roughness: 0.4, envMapIntensity: 0.9 });
    const bodyMat = new THREE.MeshStandardMaterial({ color: def.silver ? '#9ea3a9' : '#1c1f23', metalness: 0.6, roughness: 0.5, envMapIntensity: 0.45 });

    const group = new THREE.Group();
    const plate = shadowed(new THREE.Mesh(new THREE.BoxGeometry(FW, H, FZ), [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, edgeMat]));
    plate.position.set(0, H / 2, FZ / 2);
    const body = shadowed(new THREE.Mesh(new THREE.BoxGeometry(BODY_W, H - 0.1, def.depth), bodyMat));
    body.position.set(0, H / 2, -def.depth / 2);
    group.add(plate, body);

    let leds = null;
    if (face.leds.length) {
      leds = new THREE.InstancedMesh(ledGeo, ledMat, face.leds.length);
      const m = new THREE.Matrix4();
      face.leds.forEach((l, i) => {
        m.compose(new THREE.Vector3(l.x, l.y, FZ + 0.05), new THREE.Quaternion(), new THREE.Vector3(l.w, l.h, 0.12));
        leds.setMatrixAt(i, m);
        leds.setColorAt(i, new THREE.Color(0.05, 0.055, 0.06));
        l.seed = hash(i * 13.7 + def.u);
      });
      group.add(leds);
    }

    const displays = {};
    for (const [name, r] of Object.entries(face.displays)) {
      const mat = new THREE.MeshBasicMaterial({ map: lcdTexture(def.type === 'ups' ? 'ups' : 'backup'), toneMapped: false, color: 0x000000 });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.h), mat);
      mesh.position.set(r.x + r.w / 2, r.y + r.h / 2, FZ + 0.02);
      group.add(mesh);
      displays[name] = mat;
    }

    const yb = yOf(def.u);
    group.position.set(0, yb, 0);
    group.visible = false;
    scene.add(group);
    devices[def.id] = { ...def, H, yb, group, face, leds, displays, connected: new Set() };
  }
  const portPos = (id, i, dz = 0) => {
    const d = devices[id], p = d.face.ports[i];
    return new THREE.Vector3(p.x, d.yb + p.y, FZ + dz);
  };

  /* ---------------- Cable management ---------------- */
  const mgmtMat = new THREE.MeshStandardMaterial({ color: '#111316', metalness: 0.3, roughness: 0.55, envMapIntensity: 0.6 });
  const mgmtSpine = (() => {
    const h = TOPY - BASE;
    const geo = new THREE.BoxGeometry(1.2, h, 1.2);
    geo.translate(0, h / 2, 0);
    const m = shadowed(new THREE.Mesh(geo, mgmtMat));
    m.position.set(34.6, BASE, 0.2);
    scene.add(m);
    return m;
  })();
  const rings = [];
  for (let u = RU; u >= 2; u -= 2) {
    const g = new THREE.Group();
    const torus = shadowed(new THREE.Mesh(new THREE.TorusGeometry(3.7, 0.34, 10, 32), mgmtMat));
    torus.rotation.x = Math.PI / 2;
    torus.scale.set(1, 0.78, 1);
    const arm = box(3.2, 0.9, 0.9, mgmtMat);
    arm.position.set(3.4, 0, -3.1);
    g.add(torus, arm);
    g.position.set(29.6, yOf(u) + U / 2, 3.7);
    g.scale.setScalar(0.001);
    scene.add(g);
    rings.push(g);
  }

  /* ---------------- Cables ---------------- */
  const cableMats = {
    blue: new THREE.MeshStandardMaterial({ color: '#1f6fe8', roughness: 0.42, metalness: 0.05, envMapIntensity: 0.6 }),
    orange: new THREE.MeshStandardMaterial({ color: '#f28a1f', roughness: 0.42, metalness: 0.05, envMapIntensity: 0.6 }),
    power: new THREE.MeshStandardMaterial({ color: '#141619', roughness: 0.55, metalness: 0.1, envMapIntensity: 0.5 }),
  };
  const clearMat = new THREE.MeshStandardMaterial({ color: '#d7e1ea', roughness: 0.15, metalness: 0, transparent: true, opacity: 0.55 });
  const plugGeo = { head: new THREE.BoxGeometry(1.12, 0.86, 0.95), boot: new THREE.BoxGeometry(1.24, 1.06, 1.9), power: new THREE.BoxGeometry(1.9, 2.3, 2.6) };
  const cables = [];
  const RADIAL = 7;

  function rj45Plug(color, at) {
    const g = new THREE.Group();
    const head = new THREE.Mesh(plugGeo.head, clearMat); head.position.z = 0.15;
    const boot = shadowed(new THREE.Mesh(plugGeo.boot, cableMats[color])); boot.position.z = 1.55;
    g.add(head, boot);
    g.position.copy(at);
    g.visible = false;
    scene.add(g);
    return g;
  }
  function powerPlug(at, rear = false) {
    const m = shadowed(new THREE.Mesh(plugGeo.power, cableMats.power));
    m.position.copy(at).add(new THREE.Vector3(0, 0, rear ? -1.3 : 1.3));
    m.visible = false;
    scene.add(m);
    return m;
  }
  function addCable(points, color, group, radius, plugs) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), false, 'catmullrom', 0.5);
    const segs = Math.min(320, Math.max(40, Math.round(curve.getLength() / 0.8)));
    const geo = new THREE.TubeGeometry(curve, segs, radius, RADIAL, false);
    geo.setDrawRange(0, 0);
    const mesh = shadowed(new THREE.Mesh(geo, cableMats[color]));
    scene.add(mesh);
    const c = { mesh, segs, group, plugs: plugs || [] };
    cables.push(c);
    return c;
  }

  // Blue patch cords: out of the port, right along the faceplate, down/up the
  // cable manager, then back across into the target port.
  let blueLane = 0;
  function blue(group, a, ai, b, bi) {
    const P = portPos(a, ai), Q = portPos(b, bi);
    devices[a].connected.add(ai); devices[b].connected.add(bi);
    const lane = blueLane++;
    const lx = 26.9 + (lane % 4) * 0.72, lz = 2.9 + (Math.floor(lane / 4) % 4) * 0.72;
    const pts = [[P.x, P.y, FZ + 2.4], [P.x, P.y, FZ + 3.2], [P.x + 1.8, P.y - 0.55, lz + 0.3], [lx - 3, P.y - 0.75, lz]];
    const sgn = Q.y < P.y ? -1 : 1;
    if (Math.abs(Q.y - P.y) > 5) {
      pts.push([lx, P.y + sgn * 2.4, lz], [lx, Q.y - sgn * 2.4, lz]);
    } else {
      pts.push([lx, (P.y + Q.y) / 2, lz]);
    }
    pts.push([lx - 3, Q.y - 0.75, lz], [Q.x + 1.8, Q.y - 0.55, lz + 0.3], [Q.x, Q.y, FZ + 3.2], [Q.x, Q.y, FZ + 2.4]);
    addCable(pts, 'blue', group, 0.29, [{ obj: rj45Plug('blue', P), at: 0 }, { obj: rj45Plug('blue', Q), at: 1 }]);
  }
  // Orange uplinks: into the outer lane of the cable manager and up out of the rack.
  let orangeLane = 0;
  function orangeUp(a, ai) {
    const P = portPos(a, ai);
    devices[a].connected.add(ai);
    const lane = orangeLane++;
    const ox = 30.5 + (lane % 3) * 0.72, oz = 2.9 + (Math.floor(lane / 3) % 4) * 0.72;
    const pts = [[P.x, P.y, FZ + 2.4], [P.x, P.y, FZ + 3.2], [P.x + 1.8, P.y - 0.5, oz + 0.3], [ox - 3, P.y - 0.7, oz],
      [ox, P.y + 2.4, oz], [ox, TOPY + 4, oz], [ox - 0.5, TOPY + 11, oz - 4], [ox - 2, TOPY + 15, -18], [ox - 4, TOPY + 16.5, -42]];
    addCable(pts, 'orange', 'orange', 0.29, [{ obj: rj45Plug('orange', P), at: 0 }]);
  }
  function orangeLink(a, ai, b, bi) {
    const P = portPos(a, ai), Q = portPos(b, bi);
    devices[a].connected.add(ai); devices[b].connected.add(bi);
    const lane = orangeLane++;
    const ox = 30.5 + (lane % 3) * 0.72, oz = 2.9 + (Math.floor(lane / 3) % 4) * 0.72;
    const sgn = Q.y < P.y ? -1 : 1;
    const pts = [[P.x, P.y, FZ + 2.4], [P.x, P.y, FZ + 3.2], [P.x + 1.8, P.y - 0.5, oz + 0.3], [ox - 3, P.y - 0.7, oz],
      [ox, P.y + sgn * 2.4, oz], [ox, Q.y - sgn * 2.4, oz], [ox - 3, Q.y - 0.7, oz], [Q.x + 1.8, Q.y - 0.5, oz + 0.3], [Q.x, Q.y, FZ + 3.2], [Q.x, Q.y, FZ + 2.4]];
    addCable(pts, 'orange', 'orange', 0.29, [{ obj: rj45Plug('orange', P), at: 0 }, { obj: rj45Plug('orange', Q), at: 1 }]);
  }
  // Power cords: from each chassis' rear, down the left side, forward and into a PDU outlet.
  function powerCord(group, id, lane, outlet) {
    const d = devices[id];
    const yc = d.yb + d.H / 2;
    const O = portPos('pdu', outlet);
    const lx = -26.5 - lane * 0.62, pz = 3.7 + lane * 0.3;
    const start = new THREE.Vector3(-15, yc, -d.depth - 2.6);
    const pts = [start, [-15, yc, -d.depth - 5], [-19.5, yc - 0.6, -d.depth - 6], [lx + 1.5, yc - 1.4, -d.depth - 5.5],
      [lx, Math.max(O.y + 9, yc - 4), Math.min(-12, -d.depth + 6)], [lx, O.y + 4, -6 + lane * 0.3], [lx + 1.6, O.y + 1.6 + lane * 0.12, pz],
      [O.x - 1.6, O.y + 1.2 + lane * 0.12, pz], [O.x, O.y, FZ + 4.2], [O.x, O.y, FZ + 2.6]];
    addCable(pts, 'power', group, 0.4, [{ obj: powerPlug(new THREE.Vector3(-15, yc, -d.depth), true), at: 0 }, { obj: powerPlug(O), at: 1 }]);
    d.connected.add('power');
  }

  // Blue: patch panels -> switches (as in the reference)
  for (let i = 0; i < 16; i++) blue('blue1', 'pp1', i, 'sw1', i);
  for (let i = 0; i < 8; i++) blue('blue1', 'pp2', i, 'sw2', i);
  // Blue: firewall, router, NAS, servers, backup -> switches
  for (let i = 0; i < 4; i++) blue('blue2', 'fw', i, 'sw1', 24 + i);
  for (let i = 0; i < 3; i++) blue('blue2', 'rtr', i, 'sw2', 24 + i);
  blue('blue2', 'nas', 0, 'sw1', 28); blue('blue2', 'nas', 1, 'sw1', 29);
  blue('blue2', 'srv1', 0, 'sw2', 28); blue('blue2', 'srv1', 1, 'sw2', 29);
  blue('blue2', 'srv2', 0, 'sw2', 30); blue('blue2', 'srv2', 1, 'sw2', 31);
  blue('blue2', 'bak', 0, 'sw1', 30); blue('blue2', 'bak', 1, 'sw1', 31);
  // Orange: uplinks out of the top, plus switch -> router and firewall WAN
  for (let i = 18; i < 24; i++) orangeUp('pp1', i);
  for (let i = 44; i < 48; i++) orangeUp('sw1', i);
  for (let i = 44; i < 48; i++) orangeUp('sw2', i);
  orangeUp('fw', 4); orangeUp('fw', 9);
  orangeLink('sw1', 40, 'rtr', 3);
  // Power
  ['fw', 'nas', 'rtr', 'sw1', 'sw2', 'srv1', 'srv2', 'bak'].forEach((id, k) => powerCord('power', id, k, k + 1));
  powerCord('mains', 'ups', 8, 0);
  {
    const u = devices.ups;
    const y = u.yb + u.H / 2;
    addCable([[12, y, -u.depth - 2.6], [12, y, -u.depth - 5], [13, y - 3, -u.depth - 8], [14, 1.2, -u.depth - 12], [18, 0.5, -u.depth - 30], [26, 0.5, -u.depth - 70]],
      'power', 'mains', 0.45, [{ obj: powerPlug(new THREE.Vector3(12, y, -u.depth), true), at: 0 }]);
  }

  /* ---------------- Timeline ---------------- */
  let acc = 0;
  STEPS.forEach((s, i) => { s.index = i; s.start = acc; acc += s.dur; s.end = acc; });
  const END = acc;
  const stepBy = Object.fromEntries(STEPS.map((s) => [s.key, s]));
  const stageStart = {};
  STEPS.forEach((s) => { if (stageStart[s.stage] === undefined) stageStart[s.stage] = s.start; });
  const pOf = (key, T) => { const s = stepBy[key]; return clamp01((T - s.start) / s.dur); };

  // LED behaviour: which step lights it, its colour and whether it flickers.
  const COL = { G: [0.35, 3.6, 1.0], B: [0.5, 1.6, 4.4], R: [4.4, 0.35, 0.25], OFF: [0.05, 0.055, 0.06] };
  const LED_KIND = {
    power: ['lights', 'G'], powerBlue: ['lights', 'B'], status: ['lights', 'G'], statusBlue: ['lights', 'B'],
    pduswitch: ['lights', 'R'], port: ['switches', 'G', 'flicker'], drive: ['servers', 'B'], act: ['servers', 'G', 'blink'],
    upsOnline: ['ups', 'G'], upsRing: ['ups', 'G'],
  };
  const lightOrder = ['pdu', 'ups', 'fw', 'rtr', 'sw1', 'sw2', 'nas', 'srv1', 'srv2', 'bak'];
  for (const d of Object.values(devices)) {
    const order = Math.max(0, lightOrder.indexOf(d.id));
    d.face.leds.forEach((l, i) => {
      const [stepKey, col, mode] = LED_KIND[l.kind];
      const s = stepBy[stepKey];
      l.col = COL[col]; l.mode = mode;
      l.enabled = l.kind !== 'port' || d.connected.has(l.port);
      let off = 0;
      if (stepKey === 'lights') off = l.kind === 'pduswitch' ? 0 : 0.2 + order * 0.16 + (i % 4) * 0.03;
      else if (stepKey === 'switches') off = ((l.x + 22) / 44) * s.dur * 0.65 + (d.id === 'sw2' ? 0.2 : 0);
      else if (stepKey === 'servers') off = Math.max(0, order - 6) * 0.25 + l.seed * 0.4;
      else off = 0.3;
      l.onAt = s.start + off;
    });
  }

  const tmpColor = new THREE.Color();
  function updateLeds(T, now) {
    for (const d of Object.values(devices)) {
      if (!d.leds) continue;
      d.face.leds.forEach((l, i) => {
        let k = 0;
        if (l.enabled && T >= l.onAt) {
          k = Math.min(1, (T - l.onAt) / 0.15);
          if (l.mode === 'flicker' && hash(Math.floor(now * (8 + l.seed * 10)) + l.seed * 91) < 0.28) k *= 0.12;
          if (l.mode === 'blink' && hash(Math.floor(now * (4 + l.seed * 6)) + l.seed * 53) < 0.5) k *= 0.08;
        }
        const c = l.col, o = COL.OFF;
        tmpColor.setRGB(o[0] + (c[0] - o[0]) * k, o[1] + (c[1] - o[1]) * k, o[2] + (c[2] - o[2]) * k);
        d.leds.setColorAt(i, tmpColor);
      });
      d.leds.instanceColor.needsUpdate = true;
    }
  }

  function setGrowth(c, g) {
    const n = Math.floor(g * c.segs) * RADIAL * 6;
    c.mesh.geometry.setDrawRange(0, n);
    c.mesh.visible = n > 0;
    for (const p of c.plugs) p.obj.visible = p.at === 0 ? g > 0.001 : g >= 0.999;
  }

  const groupCables = {};
  for (const c of cables) (groupCables[c.group] = groupCables[c.group] || []).push(c);

  function apply(T) {
    // Stage 1: frame
    const pb = pOf('base', T);
    base.visible = pb > 0;
    const eb = Math.max(0.001, easeOutBack(pb));
    base.scale.set(eb, Math.max(0.001, Math.min(1, pb * 3)), eb);
    const pr = pOf('rails', T);
    posts.forEach((m, i) => {
      const p = clamp01((pr - i * 0.12) / 0.64);
      m.visible = p > 0;
      m.scale.y = Math.max(0.001, easeInOutCubic(p));
    });
    const pt = pOf('top', T);
    top.visible = pt > 0;
    top.position.y = (1 - easeOutCubic(pt)) * 45;
    const pbr = pOf('braces', T);
    braces.visible = pbr > 0;
    braces.scale.z = Math.max(0.001, easeOutCubic(clamp01(pbr / 0.6)));
    const pulse = Math.sin(clamp01(pbr) * Math.PI) * 0.45;
    frameMat.emissiveIntensity = postMat.emissiveIntensity = pulse;

    // Devices slide in along their rails
    for (const s of STEPS) {
      if (!s.device) continue;
      const d = devices[s.device];
      const p = pOf(s.key, T);
      d.group.visible = p > 0;
      const e = easeOutCubic(p);
      d.group.position.z = (1 - e) * 95;
      d.group.position.y = d.yb + (1 - e) * 1.5;
    }

    // Cable manager
    const pm = pOf('mgmt', T);
    mgmtSpine.visible = pm > 0;
    mgmtSpine.scale.y = Math.max(0.001, easeInOutCubic(clamp01(pm / 0.55)));
    rings.forEach((r, i) => {
      const p = clamp01((pm - 0.25 - i * 0.05) / 0.25);
      r.visible = p > 0;
      r.scale.setScalar(Math.max(0.001, easeOutBack(p)));
    });

    // Cables grow along their routes, staggered within each step
    for (const [grp, list] of Object.entries(groupCables)) {
      const p = pOf(grp, T);
      list.forEach((c, i) => {
        const delay = (i / list.length) * 0.55;
        setGrowth(c, clamp01((p - delay) / 0.45));
      });
    }

    // Displays
    const pu = pOf('ups', T);
    devices.ups.displays.lcd.color.setScalar(0.02 + easeOutCubic(pu) * 1.25);
    const ps = pOf('servers', T);
    devices.bak.displays.lcd.color.setScalar(0.02 + easeOutCubic(ps) * 1.15);
  }

  /* ---------------- Labels ---------------- */
  const labels = LABELS.map((L) => {
    const el = document.createElement('div');
    el.className = 'rk-label' + (L.right ? ' rk-label--right' : '');
    el.innerHTML = `<div class="rk-tag">${L.n ? `<span class="rk-num">${L.n}</span>` : ''}<span class="rk-txt"><b>${L.title}</b><small>${L.desc}</small></span></div>`;
    const obj = new CSS2DObject(el);
    if (L.pos) obj.position.set(...L.pos);
    else {
      const ds = L.dev.map((id) => devices[id]);
      const y = ds.reduce((a, d) => a + d.yb + d.H / 2, 0) / ds.length;
      obj.position.set(L.right ? 35.5 : -25.4, y, FZ);
    }
    scene.add(obj);
    return { el, obj, step: L.step };
  });
  let labelsOn = true;
  function updateLabels(T) {
    const front = Math.cos(cur.az * D2R) > 0.05;
    for (const l of labels) l.el.classList.toggle('on', labelsOn && front && T >= stepBy[l.step].end - 0.15);
  }

  /* ---------------- Camera ---------------- */
  const cur = { t: new THREE.Vector3(0, 55, -30), r: 300, az: 32, el: 16 };
  let autoCam = true;
  function shotAt(T) {
    const idx = stepIndexAt(T);
    const s = STEPS[idx];
    if (s.shot === 'orbit') {
      const k = T - s.start;
      return { t: [0, 58, -28], r: 255 - Math.sin(k * 0.2) * 22, az: 14 + Math.sin(k * 0.22) * 36, el: 9 + Math.sin(k * 0.31) * 5 };
    }
    return SHOTS[s.shot];
  }
  function stepIndexAt(T) {
    for (let i = STEPS.length - 1; i >= 0; i--) if (T >= STEPS[i].start) return i;
    return 0;
  }
  function aspectScale() {
    const a = camera.aspect;
    return a < 1.3 ? Math.min(1.6, 1.25 / a) : 1;
  }
  function placeCamera() {
    const r = cur.r, el = cur.el * D2R, az = cur.az * D2R;
    camera.position.set(cur.t.x + r * Math.cos(el) * Math.sin(az), cur.t.y + r * Math.sin(el), cur.t.z + r * Math.cos(el) * Math.cos(az));
    camera.lookAt(cur.t);
    controls.target.copy(cur.t);
  }
  function updateCamera(T, dt, snap) {
    if (!autoCam) { controls.update(); return; }
    const s = shotAt(T);
    const k = snap ? 1 : 1 - Math.exp(-dt * 2.2);
    cur.t.lerp(new THREE.Vector3(...s.t), k);
    cur.r += (s.r * aspectScale() - cur.r) * k;
    let dAz = s.az - cur.az;
    dAz = ((dAz + 540) % 360) - 180;
    cur.az += dAz * k;
    cur.el += (s.el - cur.el) * k;
    placeCamera();
  }
  function syncCurFromCamera() {
    const off = camera.position.clone().sub(controls.target);
    cur.t.copy(controls.target);
    cur.r = off.length();
    cur.el = Math.asin(off.y / cur.r) / D2R;
    cur.az = Math.atan2(off.x, off.z) / D2R;
  }
  controls.addEventListener('start', () => {
    if (autoCam) { autoCam = false; ui.autocam.checked = false; }
  });

  /* ---------------- Post-processing ---------------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.35, 1.6);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---------------- UI ---------------- */
  const ui = {
    play: root.querySelector('[data-act="play"]'),
    restart: root.querySelector('[data-act="restart"]'),
    prev: root.querySelector('[data-act="prev"]'),
    next: root.querySelector('[data-act="next"]'),
    scrub: root.querySelector('.rack3d-scrub'),
    labels: root.querySelector('[data-act="labels"]'),
    autocam: root.querySelector('[data-act="autocam"]'),
    fs: root.querySelector('[data-act="fullscreen"]'),
    stageName: root.querySelector('.rack3d-stage-name'),
    stepText: root.querySelector('.rack3d-step-text'),
    counter: root.querySelector('.rack3d-counter'),
    chips: [...root.querySelectorAll('[data-stage]')],
  };
  ui.scrub.max = String(Math.round(END * 100));

  let T = 0, playing = false, pauseAt = null, lastStep = -1, started = false;
  function setPlaying(v) {
    playing = v;
    root.classList.toggle('is-playing', v);
    ui.play.setAttribute('aria-label', v ? 'Pause' : 'Play');
  }
  function seek(t, keepPlaying = true) {
    T = Math.max(0, Math.min(END, t));
    pauseAt = null;
    if (!keepPlaying) setPlaying(false);
  }
  ui.play.addEventListener('click', () => {
    if (!playing && T >= END - 0.01) T = 0;
    pauseAt = null;
    setPlaying(!playing);
  });
  ui.restart.addEventListener('click', () => {
    T = 0; pauseAt = null; setPlaying(true);
    if (!autoCam) { autoCam = true; ui.autocam.checked = true; }
    updateCamera(0, 0, true);
  });
  ui.prev.addEventListener('click', () => {
    const i = stepIndexAt(T);
    seek(T - STEPS[i].start > 0.35 ? STEPS[i].start : STEPS[Math.max(0, i - 1)].start, false);
  });
  ui.next.addEventListener('click', () => {
    let i = stepIndexAt(T);
    if (T >= STEPS[i].end - 0.02 && i < STEPS.length - 1) i++;
    if (T >= STEPS[i].end - 0.02) return;
    pauseAt = STEPS[i].end;
    setPlaying(true);
  });
  ui.scrub.addEventListener('input', () => seek(Number(ui.scrub.value) / 100));
  ui.labels.addEventListener('change', () => { labelsOn = ui.labels.checked; });
  ui.autocam.addEventListener('change', () => {
    autoCam = ui.autocam.checked;
    if (autoCam) syncCurFromCamera();
  });
  ui.chips.forEach((chip) => chip.addEventListener('click', () => {
    seek(stageStart[chip.dataset.stage]);
    setPlaying(true);
  }));
  ui.fs && ui.fs.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else root.requestFullscreen && root.requestFullscreen();
  });

  function updateUI() {
    const i = stepIndexAt(T);
    if (i !== lastStep) {
      lastStep = i;
      const s = STEPS[i];
      ui.stageName.textContent = `Stage ${s.stage} · ${STAGE_NAMES[s.stage]}`;
      ui.stepText.textContent = s.text;
      ui.counter.textContent = `Step ${i + 1} / ${STEPS.length}`;
      ui.chips.forEach((c) => c.classList.toggle('active', Number(c.dataset.stage) === s.stage));
      root.classList.toggle('is-complete', s.key === 'final');
    }
    ui.scrub.value = String(Math.round(Math.min(T, END) * 100));
    ui.scrub.style.setProperty('--p', `${(Math.min(T, END) / END) * 100}%`);
  }

  /* ---------------- Loop ---------------- */
  function resize() {
    const w = stageEl.clientWidth, h = stageEl.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    composer.setPixelRatio(renderer.getPixelRatio());
    labelRenderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    root.classList.toggle('rack3d--compact', w < 720);
    root.classList.toggle('rack3d--tiny', w < 480);
  }
  new ResizeObserver(resize).observe(stageEl);
  resize();
  // Small screens: start with labels off so numbered tags don't crowd the rack.
  if (stageEl.clientWidth < 480) { labelsOn = false; ui.labels.checked = false; }

  let visible = false, raf = 0, last = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (playing) {
      T += dt;
      if (pauseAt !== null && T >= pauseAt) { T = pauseAt; pauseAt = null; setPlaying(false); }
    }
    // After the timeline ends the final orbit keeps going while "playing".
    apply(Math.min(T, END));
    updateLeds(Math.min(T, END), now / 1000);
    updateCamera(T, dt, false);
    updateLabels(Math.min(T, END));
    updateUI();
    composer.render();
    labelRenderer.render(scene, camera);
    raf = visible ? requestAnimationFrame(frame) : 0;
  }
  function startLoop() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

  // Visibility: only animate while on screen. The observer can report a stale
  // (pre-scroll) layout, so we also check the real position on scroll/resize.
  function setVisible(v) {
    visible = v;
    if (!visible) return;
    if (!started) {
      started = true;
      if (reduceMotion) { T = END; setPlaying(false); } else setPlaying(true);
      updateCamera(T, 0, true);
    }
    startLoop();
  }
  function checkVisible() {
    const r = stageEl.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const shown = Math.min(r.bottom, vh) - Math.max(r.top, 0);
    setVisible(r.height > 0 && shown > r.height * 0.15);
  }
  let checkQueued = false;
  const queueCheck = () => {
    if (checkQueued) return;
    checkQueued = true;
    requestAnimationFrame(() => { checkQueued = false; checkVisible(); });
  };
  root._rackObserver = new IntersectionObserver((entries) => setVisible(entries[0].isIntersecting), { threshold: 0.15 });
  root._rackObserver.observe(stageEl);
  window.addEventListener('scroll', queueCheck, { passive: true });
  window.addEventListener('resize', queueCheck);
  document.addEventListener('fullscreenchange', queueCheck);
  setTimeout(checkVisible, 0);

  // Testing hook: window.__rack3d.seek(seconds)
  window.__rack3d = { seek: (t) => { seek(t, false); updateCamera(t, 0, true); }, state: () => ({ T, playing, visible, started, raf }), END, steps: STEPS.map((s) => [s.key, s.start]) };

  apply(0);
  updateCamera(0, 0, true);
  updateUI();
  root.classList.add('rack3d--ready');
}

/* ---------------- Boot (after all declarations) ---------------- */
const root = document.querySelector('[data-rack3d]');
if (root) {
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  try { init(root); } catch (err) {
    console.error(err);
    root.classList.add('rack3d--error');
  }
}
