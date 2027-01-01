// Aventura do Arthas > Corrida nas Colinas: minijogo infantil de subir colinas. Sem anúncios, sem compras, sem contas, sem coleta de dados.
// Tudo (arte e sons) é desenhado e gerado aqui no código.
{
const pl = window.planck;
const V = pl.Vec2;
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;

// ================= Dados do jogo =================
const UPS = [
  { id: 'motor', icon: 'motor' },
  { id: 'pneu', icon: 'pneu' },
  { id: 'mola', icon: 'mola' },
  { id: 'tanque', icon: 'tanque' },
];
const UP_COST = [100, 250, 500, 900, 1500];
const MAX_UP = UP_COST.length;

const VEHICLES = {
  carro: {
    price: 0, color: '#ff5a5f', pitch: 1,
    parts: [[1.15, 0.28, 0, -0.05, 1.3], [0.55, 0.3, -0.15, 0.45, 0.3], [0.9, 0.12, 0, -0.35, 3.5]],
    wheels: [{ x: -0.82, y: -0.42, r: 0.44 }, { x: 0.86, y: -0.42, r: 0.44 }],
    torque: 34, speed: 24, hz: 4.2, fuel: 40, head: [-0.15, 0.78], tilt: 5, pilot: [-0.15, -0.78, 1],
  },
  buggy: {
    price: 600, color: '#ff8a3d', pitch: 1.35,
    parts: [[1.1, 0.2, 0, -0.05, 1.3], [0.7, 0.12, 0.3, -0.3, 6]],
    wheels: [{ x: -0.85, y: -0.42, r: 0.48 }, { x: 0.9, y: -0.42, r: 0.42 }],
    torque: 28, speed: 30, hz: 3.6, fuel: 40, head: [-0.2, 0.7], tilt: 6, pilot: [-0.2, -0.7, 1],
  },
  sorvete: {
    price: 900, color: '#ff9ecf', pitch: 1.1,
    parts: [[1.15, 0.5, 0, 0.2, 0.9], [1.0, 0.12, 0, -0.3, 4]],
    wheels: [{ x: -0.8, y: -0.4, r: 0.42 }, { x: 0.82, y: -0.4, r: 0.42 }],
    torque: 36, speed: 23, hz: 4, fuel: 45, head: [0.7, 0.62], tilt: 5, pilot: [0.7, -0.6, 0.85],
  },
  onibus: {
    price: 1200, color: '#ffd23f', pitch: 0.8,
    parts: [[1.55, 0.45, 0, 0.2, 0.9], [1.3, 0.12, 0, -0.3, 4]],
    wheels: [{ x: -1.05, y: -0.45, r: 0.42 }, { x: 1.1, y: -0.45, r: 0.42 }],
    torque: 44, speed: 20, hz: 4, fuel: 60, head: [1.15, 0.6], tilt: 4, pilot: [1.12, -0.6, 0.85],
  },
  bombeiro: {
    price: 1500, color: '#e8403a', pitch: 0.9,
    parts: [[1.3, 0.32, 0, 0, 1.3], [0.45, 0.35, 0.75, 0.6, 0.3], [1.0, 0.12, 0, -0.3, 4]],
    wheels: [{ x: -0.95, y: -0.42, r: 0.46 }, { x: 0.95, y: -0.42, r: 0.46 }],
    torque: 42, speed: 23, hz: 4.2, fuel: 50, head: [0.8, 0.72], tilt: 5, pilot: [0.78, -0.7, 0.85],
  },
  trator: {
    price: 800, color: '#3ccf5a', pitch: 0.7,
    parts: [[1.05, 0.3, 0.05, 0, 1.6], [0.45, 0.45, -0.45, 0.6, 0.3], [0.7, 0.14, 0.35, -0.3, 6]],
    wheels: [{ x: -0.78, y: -0.25, r: 0.66 }, { x: 0.95, y: -0.45, r: 0.4 }],
    torque: 40, speed: 15, hz: 4.6, fuel: 55, head: [-0.45, 1.2], tilt: 4, pilot: [-0.45, -0.95, 1],
  },
  jipe: {
    price: 2000, color: '#4f8dff', pitch: 1.25,
    parts: [[1.2, 0.3, 0, 0.1, 1.2], [0.6, 0.28, -0.2, 0.6, 0.2], [0.95, 0.14, 0.15, -0.25, 6]],
    wheels: [{ x: -0.98, y: -0.5, r: 0.62 }, { x: 0.98, y: -0.5, r: 0.62 }],
    torque: 32, speed: 26, hz: 3.0, fuel: 45, head: [-0.2, 0.95], tilt: 6, pilot: [-0.2, -0.95, 1],
  },
  foguete: {
    price: 3000, color: '#9b6bff', pitch: 1.6,
    parts: [[1.25, 0.22, 0, 0, 1.4], [0.9, 0.1, 0, -0.25, 3.5]],
    wheels: [{ x: -0.85, y: -0.38, r: 0.4 }, { x: 0.9, y: -0.38, r: 0.4 }],
    torque: 36, speed: 33, hz: 4, fuel: 45, head: [-0.05, 0.62], tilt: 6, pilot: [-0.05, -0.6, 1],
  },
};
const VEH_ORDER = ['carro', 'buggy', 'trator', 'sorvete', 'onibus', 'bombeiro', 'jipe', 'foguete'];

const STAGES = {
  fazenda: { g: 10, amp: 3.4, f: 1, seed: 0, grip: 1,
    sky: ['#3aa8ff', '#8fd3ff', '#e6f7ff'], far: ['#9fdc8a', '#7fcd6c'], mtn: '#a9cbe8', dirt: '#b9794a', dirt2: '#8e5a33', top: '#4cc34f', top2: '#7ee06a', pebble: '#a0643a', dust: '#d8b48a', deco: 'fazenda' },
  praia: { g: 10, amp: 3.8, f: 0.75, seed: 2, grip: 0.85,
    sky: ['#1fb2ff', '#8fdcff', '#ffe9b8'], far: ['#ffd98a', '#f5c26b'], mtn: '#8cc9e8', dirt: '#f0c27a', dirt2: '#d9a35a', top: '#f7d794', top2: '#fff0c4', pebble: '#e3a95a', dust: '#f6e2b4', deco: 'praia' },
  neve: { g: 10, amp: 3.2, f: 1.1, seed: 4, grip: 0.7,
    sky: ['#7aa6ff', '#b9d3ff', '#f4f9ff'], far: ['#dfe9f7', '#c7d7ee'], mtn: '#b8c9e6', dirt: '#9fb4cf', dirt2: '#7f95b3', top: '#ffffff', top2: '#e6f1ff', pebble: '#8aa0bd', dust: '#ffffff', deco: 'neve' },
  lua: { g: 2.2, amp: 5, f: 0.7, seed: 6, grip: 0.9,
    sky: ['#050825', '#141a4d', '#2e3477'], far: ['#4a4f7a', '#5f6493'], mtn: '#2b3063', dirt: '#8d8aa3', dirt2: '#6b6884', top: '#bdbad0', top2: '#d9d7e6', pebble: '#6d6a85', dust: '#d9d7e6', deco: 'lua' },
};
const STAGE_ORDER = ['fazenda', 'praia', 'neve', 'lua'];
// cada lugar tem 5 fases, cada uma com linha de chegada
const LEVELS = [
  { len: 220, amp: 0.7 }, { len: 300, amp: 0.82 }, { len: 380, amp: 0.94 }, { len: 460, amp: 1.05 }, { len: 560, amp: 1.15 },
];
const NLV = LEVELS.length;

// ================= Gravação local =================
const KEY = 'arthas-colinas-v1';
const blankUp = () => ({ motor: 0, pneu: 0, mola: 0, tanque: 0 });
let save = { coins: 0, veh: 'carro', stage: 'fazenda', own: { carro: true }, up: {}, best: {}, muted: false, assist: true };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
for (const v of VEH_ORDER) save.up[v] = Object.assign(blankUp(), save.up[v] || {});
if (!VEHICLES[save.veh]) save.veh = 'carro';
if (!STAGES[save.stage]) save.stage = 'fazenda';
save.lv = save.lv || {}; save.stars = save.stars || {}; save.curLv = save.curLv || {};
for (const s0 of STAGE_ORDER) { save.lv[s0] = Math.max(1, Math.min(NLV, save.lv[s0] | 0 || 1)); save.curLv[s0] = Math.max(1, Math.min(save.lv[s0], save.curLv[s0] | 0 || 1)); }
function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }

function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function normAng(a) { a %= TAU; if (a > Math.PI) a -= TAU; if (a < -Math.PI) a += TAU; return a; }

// ================= Som =================
let ac = null, eng = null;
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
function audio() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const m = ac.createGain(); m.gain.value = save.muted ? 0 : 0.9; m.connect(ac.destination); ac.master = m;
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 60;
    const o2 = ac.createOscillator(); o2.type = 'square'; o2.frequency.value = 30;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
    const g = ac.createGain(); g.gain.value = 0;
    const g2 = ac.createGain(); g2.gain.value = 0.4;
    o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(m); o.start(); o2.start();
    eng = { o, o2, f, g };
    const b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource(); s.buffer = b; s.connect(m); s.start(0);
  } catch (e) { ac = null; }
}
function tone(freq, t0, dur, type = 'sine', vol = 0.25, f2) {
  if (!ac || save.muted) return;
  const t = ac.currentTime + t0, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(ac.master); o.start(t); o.stop(t + dur + 0.05);
}
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
let streak = 0, lastCoinT = -9;
const snd = {
  coin(v) { const n = SCALE[Math.min(streak, SCALE.length - 1)] * (v >= 100 ? 1.5 : 1); tone(n, 0, 0.15, 'triangle', 0.22); tone(n * 1.5, 0.06, 0.2, 'sine', 0.15); },
  horn() { (HORNS[save.look.buzina] || HORNS.bibi)(); },
  boing() { tone(180, 0, 0.35, 'sine', 0.35, 720); tone(360, 0.05, 0.3, 'triangle', 0.12, 1200); },
  yay() { [523, 659, 784, 1047, 1319].forEach((n, i) => tone(n, i * 0.09, 0.3, 'triangle', 0.22)); },
  flip() { [659, 880, 1175].forEach((n, i) => tone(n, i * 0.07, 0.22, 'square', 0.1)); },
  fuel() { for (let i = 0; i < 4; i++) tone(300 + i * 90, i * 0.08, 0.1, 'sine', 0.25, 200 + i * 90); },
  pof() { tone(240, 0, 0.14, 'triangle', 0.25, 90); tone(900, 0, 0.05, 'square', 0.05); },
  thump(v) { tone(90, 0, 0.12, 'sine', Math.min(0.3, v * 0.04), 50); },
  buy() { [784, 988, 1175, 1568].forEach((n, i) => tone(n, i * 0.07, 0.25, 'triangle', 0.2)); },
  no() { tone(220, 0, 0.15, 'square', 0.08); tone(180, 0.16, 0.2, 'square', 0.08); },
  click() { tone(880, 0, 0.06, 'sine', 0.15); },
  low() { tone(660, 0, 0.08, 'sine', 0.1); },
};

// ================= Desenho dos veículos (também usado no menu) =================
function circ(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); }
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
function glossFill(g, col, y0, y1) { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, shade(col, 0.35)); gr.addColorStop(0.55, col); gr.addColorStop(1, shade(col, -0.22)); return gr; }
function drawBear(g, k, bob) { g.save(); g.translate(0, bob); drawPilot(g, k, save.look); g.restore(); }

function drawBody(g, vid, k, t, gasOn, look = save.look) {
  const v = VEHICLES[vid], bob = Math.sin(t * 9) * (gasOn ? k * 0.02 : 0), col = paintOf(look, vid), dk = edgeOf(col);
  g.lineJoin = 'round'; g.lineCap = 'round';
  const shell = (path, y0, y1) => {
    path(); g.fillStyle = bodyFill(g, k, col, y0 * k, y1 * k); g.fill();
    if (look.adesivo !== 'nenhum') { g.save(); path(); g.clip(); drawSticker(g, k, look.adesivo, col); g.restore(); }
    path(); g.strokeStyle = dk; g.lineWidth = k * 0.05; g.stroke();
  };
  const rect = (x, y, w, h, r) => () => rr(g, x * k, y * k, w * k, h * k, r * k);
  const pilot = () => { const [px, py, sc] = v.pilot; g.save(); g.translate(px * k, py * k + bob); g.scale(sc, sc); drawPilot(g, k, look); g.restore(); };
  const lamp = (x, y, r) => { circ(g, x * k, y * k, r * k, '#fff7a8'); circ(g, (x + 0.02) * k, (y - 0.02) * k, r * 0.4 * k, '#fff'); };
  const shine = (x, y, w) => { g.fillStyle = 'rgba(255,255,255,.4)'; rr(g, x * k, y * k, w * k, 0.07 * k, 0.035 * k); g.fill(); };
  if (vid === 'carro') {
    pilot();
    shell(() => { g.beginPath(); g.moveTo(-k * 1.2, k * 0.18); g.lineTo(-k * 1.22, -k * 0.2); g.quadraticCurveTo(-k * 1.2, -k * 0.42, -k * 0.95, -k * 0.42);
      g.lineTo(k * 0.45, -k * 0.42); g.quadraticCurveTo(k * 0.7, -k * 0.42, k * 0.9, -k * 0.3); g.quadraticCurveTo(k * 1.25, -k * 0.2, k * 1.24, k * 0.05); g.quadraticCurveTo(k * 1.22, k * 0.24, k * 1.0, k * 0.24); g.lineTo(-k * 1.05, k * 0.24); g.closePath(); }, -0.42, 0.24);
    shine(-1.0, -0.36, 1.35);
    g.fillStyle = 'rgba(190,235,255,.9)'; g.beginPath(); g.moveTo(k * 0.35, -k * 0.4); g.lineTo(k * 0.55, -k * 0.4); g.lineTo(k * 0.36, -k * 0.98); g.lineTo(k * 0.28, -k * 0.98); g.closePath(); g.fill(); g.strokeStyle = '#555'; g.lineWidth = k * 0.03; g.stroke();
    lamp(1.12, -0.08, 0.1);
    g.fillStyle = '#c43c42'; rr(g, -k * 1.3, k * 0.04, k * 0.18, k * 0.14, k * 0.05); g.fill();
  } else if (vid === 'buggy') {
    g.strokeStyle = '#444'; g.lineWidth = k * 0.08;
    g.beginPath(); g.moveTo(-k * 0.85, -k * 0.2); g.lineTo(-k * 0.62, -k * 1.05); g.lineTo(k * 0.12, -k * 1.05); g.lineTo(k * 0.38, -k * 0.25); g.moveTo(-k * 0.62, -k * 1.05); g.lineTo(-k * 0.2, -k * 0.25); g.stroke();
    pilot();
    shell(() => { g.beginPath(); g.moveTo(-k * 1.18, k * 0.16); g.lineTo(-k * 1.2, -k * 0.22); g.lineTo(k * 0.25, -k * 0.3); g.quadraticCurveTo(k * 1.0, -k * 0.28, k * 1.18, -k * 0.02); g.lineTo(k * 1.12, k * 0.16); g.closePath(); }, -0.3, 0.16);
    shine(-1.05, -0.24, 1.2); lamp(1.08, -0.08, 0.08);
    g.fillStyle = '#444'; rr(g, -k * 1.35, -k * 0.42, k * 0.35, k * 0.1, k * 0.04); g.fill(); g.fillRect(-k * 1.2, -k * 0.35, k * 0.06, k * 0.2);
  } else if (vid === 'trator') {
    g.strokeStyle = '#2f8f3f'; g.lineWidth = k * 0.1;
    g.beginPath(); g.moveTo(-k * 0.85, -k * 0.3); g.lineTo(-k * 0.85, -k * 1.55); g.lineTo(-k * 0.05, -k * 1.55); g.lineTo(-k * 0.05, -k * 0.3); g.stroke();
    g.fillStyle = glossFill(g, '#ffd23f', -k * 1.7, -k * 1.48); rr(g, -k * 1.0, -k * 1.7, k * 1.1, k * 0.22, k * 0.1); g.fill(); g.strokeStyle = '#d99a00'; g.lineWidth = k * 0.04; g.stroke();
    pilot();
    shell(rect(-1.0, -0.45, 2.1, 0.75, 0.18), -0.45, 0.3);
    shell(rect(0.05, -0.78, 1.0, 0.42, 0.14), -0.78, -0.36);
    g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = k * 0.04; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(k * (0.3 + i * 0.2), -k * 0.7); g.lineTo(k * (0.3 + i * 0.2), -k * 0.45); g.stroke(); }
    g.fillStyle = '#555'; rr(g, k * 0.6, -k * 1.3, k * 0.13, k * 0.6, k * 0.05); g.fill(); g.fillStyle = '#333'; rr(g, k * 0.56, -k * 1.36, k * 0.21, k * 0.1, k * 0.04); g.fill();
    lamp(1.02, -0.2, 0.1);
  } else if (vid === 'sorvete') {
    // casquinha gigante no teto
    g.fillStyle = '#e0a45c'; g.beginPath(); g.moveTo(-k * 0.45, -k * 1.05); g.lineTo(-k * 0.2, -k * 1.6); g.lineTo(k * 0.05, -k * 1.05); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = k * 0.02; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-k * (0.45 - i * 0.12), -k * 1.05); g.lineTo(-k * (0.2 - i * 0.05), -k * 1.55); g.stroke(); }
    circ(g, -k * 0.34, -k * 1.62, k * 0.2, '#ff8fd6'); circ(g, -k * 0.06, -k * 1.62, k * 0.2, '#fff3d6'); circ(g, -k * 0.2, -k * 1.85, k * 0.2, '#8a5a2b'); circ(g, -k * 0.2, -k * 2.08, k * 0.07, '#ff5a5f');
    shell(() => { g.beginPath(); g.moveTo(-k * 1.2, k * 0.25); g.lineTo(-k * 1.2, -k * 0.95); g.quadraticCurveTo(-k * 1.2, -k * 1.08, -k * 1.05, -k * 1.08); g.lineTo(k * 0.55, -k * 1.08); g.quadraticCurveTo(k * 1.0, -k * 1.0, k * 1.2, -k * 0.35); g.lineTo(k * 1.2, k * 0.25); g.closePath(); }, -1.08, 0.25);
    g.fillStyle = 'rgba(190,235,255,.9)'; g.beginPath(); g.moveTo(k * 0.45, -k * 0.95); g.quadraticCurveTo(k * 0.9, -k * 0.9, k * 1.05, -k * 0.35); g.lineTo(k * 0.45, -k * 0.35); g.closePath(); g.fill();
    pilot();
    g.fillStyle = '#fff3d6'; rr(g, -k * 0.95, -k * 0.85, k * 1.1, k * 0.5, k * 0.08); g.fill();
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : '#ff5a8a'; g.beginPath(); g.moveTo(-k * (0.98 - i * 0.19), -k * 0.92); g.lineTo(-k * (0.79 - i * 0.19), -k * 0.92); g.lineTo(-k * (0.79 - i * 0.19), -k * 0.78); g.arc(-k * (0.885 - i * 0.19), -k * 0.78, k * 0.095, 0, Math.PI); g.closePath(); g.fill(); }
    circ(g, -k * 0.6, -k * 0.55, k * 0.09, '#ff8fd6'); circ(g, -k * 0.3, -k * 0.55, k * 0.09, '#8a5a2b'); circ(g, 0, -k * 0.55, k * 0.09, '#fff');
    lamp(1.12, -0.05, 0.09);
  } else if (vid === 'onibus') {
    shell(rect(-1.62, -1.08, 3.24, 1.36, 0.22), -1.08, 0.28);
    g.fillStyle = '#2b2b35'; g.fillRect(-k * 1.6, -k * 0.2, k * 3.2, k * 0.08);
    const pass = ['coelho', 'gato', 'panda', 'porquinho'];
    for (let i = 0; i < 4; i++) { const x = -1.42 + i * 0.58; g.fillStyle = 'rgba(190,235,255,.95)'; rr(g, x * k, -k * 0.92, k * 0.46, k * 0.5, k * 0.08); g.fill(); g.save(); g.beginPath(); rr(g, x * k, -k * 0.92, k * 0.46, k * 0.5, k * 0.08); g.clip(); g.translate((x + 0.23) * k, -k * 0.5 + Math.sin(t * 6 + i) * k * 0.02); drawHead(g, k * 0.6, pass[i]); g.restore(); }
    g.fillStyle = 'rgba(190,235,255,.95)'; rr(g, k * 0.9, -k * 0.95, k * 0.6, k * 0.62, k * 0.1); g.fill();
    g.save(); g.beginPath(); rr(g, k * 0.9, -k * 0.95, k * 0.6, k * 0.62, k * 0.1); g.clip(); pilot(); g.restore();
    lamp(1.55, -0.02, 0.09); g.fillStyle = '#ff5a5f'; rr(g, -k * 1.66, -k * 0.1, k * 0.1, k * 0.16, k * 0.03); g.fill();
  } else if (vid === 'bombeiro') {
    shell(rect(-1.35, -0.42, 2.7, 0.7, 0.16), -0.42, 0.28);
    shell(rect(0.3, -1.08, 1.05, 0.7, 0.16), -1.08, -0.38);
    g.fillStyle = 'rgba(190,235,255,.95)'; rr(g, k * 0.55, -k * 0.98, k * 0.7, k * 0.46, k * 0.08); g.fill();
    g.save(); g.beginPath(); rr(g, k * 0.55, -k * 0.98, k * 0.7, k * 0.46, k * 0.08); g.clip(); pilot(); g.restore();
    // escada
    g.strokeStyle = '#f4f6fb'; g.lineWidth = k * 0.06; g.beginPath(); g.moveTo(-k * 1.3, -k * 0.55); g.lineTo(k * 0.25, -k * 0.62); g.moveTo(-k * 1.3, -k * 0.72); g.lineTo(k * 0.25, -k * 0.79); g.stroke();
    g.lineWidth = k * 0.04; for (let i = 0; i < 8; i++) { const x = -1.25 + i * 0.2; g.beginPath(); g.moveTo(x * k, -k * (0.56 + i * 0.005)); g.lineTo(x * k, -k * (0.73 + i * 0.005)); g.stroke(); }
    const on = Math.sin(t * 10) > 0; circ(g, k * 0.6, -k * 1.15, k * 0.09, on ? '#ff3b3b' : '#ffb3b3'); circ(g, k * 0.95, -k * 1.15, k * 0.09, on ? '#9fd8ff' : '#3b82ff');
    g.fillStyle = '#ffd23f'; g.fillRect(-k * 1.35, -k * 0.05, k * 2.7, k * 0.08);
    lamp(1.3, -0.15, 0.09);
  } else if (vid === 'jipe') {
    g.fillStyle = '#333'; rr(g, -k * 0.9, k * 0.05, k * 1.8, k * 0.18, k * 0.06); g.fill();
    pilot();
    g.strokeStyle = shade(col === 'rainbow' ? '#4f8dff' : col, -0.3); g.lineWidth = k * 0.09;
    g.beginPath(); g.moveTo(-k * 0.75, -k * 0.35); g.lineTo(-k * 0.65, -k * 1.25); g.lineTo(k * 0.35, -k * 1.25); g.lineTo(k * 0.5, -k * 0.35); g.stroke();
    shell(rect(-1.25, -0.45, 2.5, 0.65, 0.2), -0.45, 0.2);
    shine(-1.1, -0.39, 2.0); lamp(1.15, -0.15, 0.12);
  } else if (vid === 'foguete') {
    if (gasOn) { const fl = 0.35 + Math.sin(t * 40) * 0.08; g.fillStyle = '#ff8a3d'; g.beginPath(); g.moveTo(-k * 1.2, -k * 0.18); g.lineTo(-k * (1.2 + fl * 2), -k * 0.02); g.lineTo(-k * 1.2, k * 0.14); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(-k * 1.2, -k * 0.1); g.lineTo(-k * (1.2 + fl * 1.1), -k * 0.02); g.lineTo(-k * 1.2, k * 0.06); g.fill(); }
    g.fillStyle = edgeOf(col); for (const sy2 of [-1, 1]) { g.beginPath(); g.moveTo(-k * 1.15, sy2 * k * 0.15); g.lineTo(-k * 1.35, sy2 * k * 0.55); g.lineTo(-k * 0.75, sy2 * k * 0.18); g.closePath(); g.fill(); }
    pilot();
    circ(g, -k * 0.05, -k * 0.62, k * 0.42, 'rgba(190,235,255,.3)'); g.beginPath(); g.arc(-k * 0.05, -k * 0.62, k * 0.42, Math.PI, 0); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = k * 0.04; g.stroke();
    shell(() => { g.beginPath(); g.moveTo(-k * 1.2, -k * 0.28); g.lineTo(k * 0.5, -k * 0.3); g.quadraticCurveTo(k * 1.4, -k * 0.22, k * 1.5, 0); g.quadraticCurveTo(k * 1.4, k * 0.22, k * 0.5, k * 0.24); g.lineTo(-k * 1.2, k * 0.22); g.closePath(); }, -0.3, 0.24);
    shine(-1.0, -0.22, 1.6); circ(g, k * 0.9, -k * 0.02, k * 0.1, '#fff'); circ(g, k * 0.9, -k * 0.02, k * 0.06, '#4fb8ff');
  }
}

function drawWheelAt(g, x, y, r, ang, vid, style = save.look.roda) {
  g.save(); g.translate(x, y); g.rotate(ang);
  circ(g, 0, 0, r, '#2d2d3a');
  g.fillStyle = '#1c1c26'; const nT = 12;
  for (let i = 0; i < nT; i++) { g.rotate(TAU / nT); g.fillRect(r * 0.84, -r * 0.09, r * 0.2, r * 0.18); }
  drawHub(g, r, style, vid);
  g.restore();
  g.beginPath(); g.arc(x, y, r * 0.92, Math.PI * 1.1, Math.PI * 1.45); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = r * 0.12; g.stroke();
}

function drawVehiclePreview(canvas, vid, t) {
  const g = canvas.getContext('2d'), d = Math.min(2, devicePixelRatio || 1);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
  const k = Math.min(w / 3.4, h / 2.9), v = VEHICLES[vid];
  g.save(); g.translate(w / 2, h * 0.62);
  g.fillStyle = '#d9e8f5'; g.beginPath(); g.ellipse(0, k * 1.0, k * 1.75, k * 0.26, 0, 0, TAU); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, k * 0.95, k * 1.7, k * 0.24, 0, 0, TAU); g.fill();
  for (let i = 0; i < 6; i++) { const a = t * 0.8 + i * TAU / 6; circ(g, Math.cos(a) * k * 1.45, k * 0.95 + Math.sin(a) * k * 0.2, k * 0.05, ['#ff5a5f', '#ffd23f', '#3ccf5a', '#4fb8ff', '#b57cff', '#ff8a3d'][i]); }
  g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(0, k * 0.93, k * 1.3, k * 0.1, 0, 0, TAU); g.fill();
  const bounce = Math.abs(Math.sin(t * 3)) * k * 0.04;
  g.translate(0, -bounce);
  drawBody(g, vid, k, t, true);
  for (const wh of v.wheels) drawWheelAt(g, wh.x * k, -wh.y * k + bounce, wh.r * k, t * 2, vid);
  g.restore();
}

// ================= Corrida =================
let run = null;   // estado da corrida atual (null = menu)
function makeGround(st, lv = 1, fin = 1e9) {
  const L = LEVELS[lv - 1] || LEVELS[0];
  const f = st.f * (0.92 + lv * 0.03), sd = st.seed + (lv - 1) * 1.37;
  const raw = x => {
    if (x < 8) return 0;
    const d = x - 8, e = Math.min(1, d / 25);
    const A = Math.min(st.amp * L.amp, 0.9 + d * 0.011);
    return e * A * (0.62 * Math.sin(d * 0.085 * f + sd) + 0.28 * Math.sin(d * 0.21 * f + 1.3 + sd) + 0.1 * Math.sin(d * 0.47 * f + 2.1 + sd))
      + e * 0.9 * Math.sin(d * 0.03 + sd) + e * Math.min(1, d / 200) * 1.2 * Math.sin(d * 0.013 + sd);
  };
  // depois da chegada o chão fica plano para a festa
  const yEnd = raw(fin - 14);
  const base = x => { if (x < fin - 14) return raw(x); const t = Math.min(1, (x - (fin - 14)) / 10); return raw(x) * (1 - t) + yEnd * t; };
  // trechos especiais: rampa de pulo, obstáculos leves e ponte sobre um riacho
  const feats = [], buckets = new Map(), kinds = ['ramp', 'obst', 'bridge', 'ramp', 'obst', 'ramp', 'bridge', 'obst', 'ramp'];
  let fx = 42, fi = 0;
  const add = ft => { feats.push(ft); for (let b = Math.floor(ft.a / 20); b <= Math.floor(ft.b / 20); b++) { if (!buckets.has(b)) buckets.set(b, []); buckets.get(b).push(ft); } };
  const genTo = x => {
    while (fx < x) {
      if (fx > fin - 45) { fx = x + 1; break; }
      const k = kinds[fi++ % kinds.length], h = hash(fx * 0.37 + sd * 11);
      if (k === 'ramp') { add({ k, a: fx, b: fx + 22, h: (0.8 + h * 0.6) * (st.g < 5 ? 1.4 : 1) }); fx += 22; }
      else if (k === 'obst') { add({ k, a: fx, b: fx + 12 }); fx += 12; }
      else { const w = 8 + Math.round(h * 4); add({ k, a: fx, b: fx + w + 12, w, l: fx + 6, r: fx + 6 + w, depth: 3.2 }); fx += w + 12; }
      fx += 38 + hash(fx) * 30;
    }
  };
  const featAt = x => { genTo(x + 200); const list = buckets.get(Math.floor(x / 20)); if (list) for (const ft of list) if (x >= ft.a && x <= ft.b) return ft; return null; };
  const line = (ft, x) => { const ya = base(ft.a), yb = base(ft.b); return ya + (yb - ya) * (x - ft.a) / (ft.b - ft.a); };
  // superfície por onde o carro passa (a ponte conta como chão)
  const surf = x => { const ft = featAt(x); return ft ? line(ft, x) : base(x); };
  const ground = x => {
    const ft = featAt(x);
    if (!ft) return base(x);
    const y = line(ft, x);
    if (ft.k === 'bridge' && x > ft.l && x < ft.r) { const d = Math.min(1, Math.min(x - ft.l, ft.r - x) / 1.3); return y - ft.depth * d * d * (3 - 2 * d); }
    return y;
  };
  ground.surf = surf; ground.featAt = featAt; ground.line = line; ground.feats = feats; ground.genTo = genTo;
  return ground;
}
function startRun() {
  const st = STAGES[save.stage], vd = VEHICLES[save.veh], up = save.up[save.veh];
  const world = new pl.World({ gravity: V(0, -st.g) });
  const lvl = save.curLv[save.stage] || 1, fin = LEVELS[lvl - 1].len;
  const ground = makeGround(st, lvl, fin);
  const R = {
    st, vd, vid: save.veh, sid: save.stage, world, ground, lvl, fin, finished: false, finT: 0, coinsTotal: 0, coinsGot: 0,
    fx: { birds: [], balloon: null, ufo: null, shoot: [], fish: [], bfly: [], nextBird: 2, nextBal: 4, nextUfo: 6, nextShoot: 1, nextFish: 1 }, builtTo: -14,
    coins: [], cans: [], arches: [], deco: [], parts: [], pops: [], obst: [], bridges: [], ramps: [], knocks: [], ghosts: [],
    torque: vd.torque * (1 + 0.2 * up.motor) * Math.max(0.25, Math.min(1, st.g / 10)), speed: vd.speed * (1 + 0.07 * up.motor),
    grip: (0.95 + 0.14 * up.pneu) * st.grip, hz: vd.hz * (1 + 0.12 * up.mola), damp: 0.6 + 0.05 * up.mola,
    fuelMax: vd.fuel * (1 + 0.35 * up.tanque), fuel: 0, earned: 0, dist: 0,
    air: false, airT: 0, spin: 0, flipT: 0, stuckT: 0, refillT: 0, helper: null, t: 0, lowBeep: 0,
  };
  R.fuel = R.fuelMax;
  hideFim?.();
  R.surf = ground.surf;
  R.slope = x => (ground.surf(x + 0.25) - ground.surf(x - 0.25)) / 0.5;
  // o carro derruba caixas: só marca aqui, o efeito vem no quadro seguinte
  world.on('begin-contact', c => {
    const A = c.getFixtureA().getBody(), B = c.getFixtureB().getBody();
    for (const [o, other] of [[A, B], [B, A]]) { const u = o.getUserData(); if (u && u.obst && !u.hit && other.getUserData()?.car) { u.hit = true; R.knocks.push(u); } }
  });
  const wall = world.createBody({ type: 'static', position: V(-9, 3) });
  wall.createFixture(pl.Box(0.5, 8), { friction: 0.6 });
  // carro
  const car = world.createBody({ type: 'dynamic', position: V(0, 1.6), angularDamping: 1.0 });
  for (const [hx, hy, cx, cy, d] of vd.parts) car.createFixture(pl.Box(hx, hy, V(cx, cy), 0), { density: d, friction: 0.5, filterCategoryBits: 2 });
  car.setUserData({ car: true });
  R.car = car; R.wheels = []; R.joints = [];
  for (const w of vd.wheels) {
    const b = world.createBody({ type: 'dynamic', position: V(w.x, 1.6 + w.y), angularDamping: 0.3 });
    b.createFixture(pl.Circle(w.r), { density: 1.0, friction: R.grip, restitution: 0.05, filterCategoryBits: 2 });
    b.setUserData({ car: true });
    const j = world.createJoint(pl.WheelJoint({ motorSpeed: 0, maxMotorTorque: 30, enableMotor: true, frequencyHz: R.hz, dampingRatio: R.damp },
      car, b, b.getPosition(), V(0, 1)));
    R.wheels.push(b); R.joints.push(j);
  }
  run = R;
  while (R.builtTo < 70) buildChunk(R);
  cam.x = 0; cam.y = 2;
  R.best = 0;
  return R;
}
function buildChunk(R) {
  const CH = 40, x0 = R.builtTo, x1 = x0 + CH, G = R.ground, SF = G.surf;
  const pts = [];
  for (let x = x0; x <= x1 + 0.001; x += 0.5) pts.push(V(x, G(x)));
  R.world.createBody({ type: 'static' }).createFixture(pl.Chain(pts, false), { friction: 0.95 });
  // moedas em grupos de 5, seguindo o chão
  for (let x = Math.ceil(x0 / 22) * 22; x < x1; x += 22) {
    if (x < 14) continue;
    const val = x > 600 && hash(x) < 0.12 ? 100 : x > 150 && hash(x + 1) < 0.3 ? 25 : 5;
    const lift = 1.0 + hash(x + 2) * 1.2;
    if (G.featAt(x) || G.featAt(x + 5) || x > R.fin - 12) continue;
    for (let i = 0; i < 5; i++) { const cx = x + i * 1.1; R.coins.push({ x: cx, y: SF(cx) + lift, v: val, got: false }); R.coinsTotal++; }
  }
  // galões de combustível
  let nx = R.nextCan || 110;
  while (nx < x1) { if (nx >= x0 && nx < R.fin - 20) { const ft = G.featAt(nx); const cx = ft && ft.k !== 'obst' ? ft.b + 3 : nx; R.cans.push({ x: cx, y: SF(cx) + 1.0, got: false }); } nx += 150 + nx * 0.04; }
  R.nextCan = nx;
  // arcos de marco a cada 250 m
  for (let x = Math.ceil(x0 / 250) * 250; x < x1; x += 250) if (x > 0 && x < R.fin - 40) R.arches.push({ x, passed: false });
  // borboletas perto das flores
  if (R.st.deco === 'fazenda' || R.st.deco === 'praia') for (let x = Math.ceil(x0 / 17) * 17; x < x1; x += 17) if (hash(x * 2.3) < 0.6) R.fx.bfly.push({ x, y: 0, ph: hash(x) * 6, c: ['#ff8fd6', '#ffd23f', '#9b6bff', '#5fd0f5'][(hash(x + 1) * 4) | 0] });
  // enfeites
  for (let x = Math.ceil(x0 / 3) * 3; x < x1; x += 3) {
    if (x > -7 && x < 6) continue;
    if (G.featAt(x) || G.featAt(x + 2)) continue;
    const h = hash(x * 1.7), xx = x + hash(x) * 2;
    if (h < 0.16) R.deco.push({ x: xx, k: 'big', s: 0.8 + hash(x + 1) * 0.7, c: (hash(x + 2) * 3) | 0 });
    else if (h < 0.45) R.deco.push({ x: xx, k: 'small', s: 0.7 + hash(x + 3) * 0.5, c: (hash(x + 4) * 5) | 0 });
    else if (h < 0.5) R.deco.push({ x: xx, k: 'rock', s: 0.6 + hash(x + 6) * 0.6, c: 0 });
    else if (h < 0.53) R.deco.push({ x: xx, k: 'friend', s: 1, c: (hash(x + 7) * 2) | 0 });
  }
  for (const ft of G.feats) if (ft.a >= x0 && ft.a < x1 && !ft.built) { ft.built = true; buildFeature(R, ft); }
  R.builtTo = x1;
}
function buildFeature(R, ft) {
  const G = R.ground, W = R.world, L = x => G.line(ft, x), dz = R.st.deco;
  if (ft.k === 'ramp') {
    const x0 = ft.a + 4, x1 = ft.a + 9, x2 = ft.a + 10.5;
    const pts = [V(x0, L(x0) - 0.3), V(x1, L(x1) + ft.h), V(x2, L(x2) - 0.3)];
    W.createBody({ type: 'static' }).createFixture(pl.Polygon(pts), { friction: 0.9 });
    R.ramps.push({ ft, pts: pts.map(p => [p.x, p.y]) });
    // moedas no caminho do pulo
    for (let i = 0; i < 6; i++) { const cx = x1 + 1.5 + i * 1.3, t = (i - 2.5) / 2.5; R.coins.push({ x: cx, y: L(cx) + ft.h + 1.6 + (1 - t * t) * 1.3, v: 5, got: false }); R.coinsTotal++; }
  } else if (ft.k === 'obst') {
    // pilha de caixas leves: o carro derruba e segue
    const kind = { fazenda: 'hay', praia: 'ball', neve: 'snow', lua: 'crate' }[dz] || 'crate';
    const cx = ft.a + 6, s = 0.32, rows = [3, 2, 1];
    rows.forEach((n, r) => {
      for (let i = 0; i < n; i++) {
        const x = cx + (i - (n - 1) / 2) * (s * 2.05), y = L(cx) + s + r * s * 2.02 + 0.02;
        const round = (kind === 'ball' || kind === 'snow') && r === 0 ? false : kind === 'ball' || kind === 'snow';
        const b = W.createBody({ type: 'dynamic', position: V(x, y), linearDamping: 0.2, angularDamping: 0.2 });
        b.createFixture(round ? pl.Circle(s) : pl.Box(s, s), { density: 0.06, friction: 0.5, restitution: round ? 0.5 : 0.1 });
        const u = { obst: true, hit: false, kind: round ? kind : (kind === 'snow' ? 'ice' : kind === 'ball' ? 'bucket' : kind), s, round, c: (hash(x * 9) * 4) | 0 };
        b.setUserData(u); u.body = b; R.obst.push(u);
      }
    });
  } else {
    // ponte de tábuas que balança, presa nas duas beiradas
    const xl = ft.l - 0.2, xr = ft.r + 0.2, yl = L(xl), yr = L(xr);
    const n = Math.ceil((xr - xl) / 0.75), len = Math.hypot(xr - xl, yr - yl) * 1.02 / n;
    const anchor = W.createBody({ type: 'static' });
    let prev = anchor, planks = [];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, px = xl + (xr - xl) * t, py = yl + (yr - yl) * t;
      const b = W.createBody({ type: 'dynamic', position: V(px, py), angle: Math.atan2(yr - yl, xr - xl), angularDamping: 0.6, linearDamping: 0.3 });
      b.createFixture(pl.Box(len / 2, 0.09), { density: 2.5, friction: 1.0 });
      const jx = xl + (xr - xl) * (i / n), jy = yl + (yr - yl) * (i / n);
      W.createJoint(pl.RevoluteJoint({}, prev, b, V(jx, jy)));
      prev = b; planks.push(b);
    }
    W.createJoint(pl.RevoluteJoint({}, prev, anchor, V(xr, yr)));
    R.bridges.push({ ft, planks, len });
  }
}
function safeX(R, x) {
  const ft = R.ground.featAt(x);
  if (ft && ft.k === 'bridge' && x > ft.l - 1 && x < ft.r + 1) return ft.r + 2;
  if (ft && ft.k === 'ramp' && x > ft.a + 3 && x < ft.a + 11) return ft.a + 11.5;
  return x;
}
function placeCar(R, x) {
  const y = R.surf(x) + 1.9, a = Math.atan(R.slope(x)) * 0.5, c = Math.cos(a), s = Math.sin(a);
  R.car.setTransform(V(x, y), a); R.car.setLinearVelocity(V(0, 0)); R.car.setAngularVelocity(0); R.car.setAwake(true);
  R.vd.wheels.forEach((w, i) => {
    const b = R.wheels[i];
    b.setTransform(V(x + w.x * c - w.y * s, y + w.x * s + w.y * c), 0);
    b.setLinearVelocity(V(0, 0)); b.setAngularVelocity(0); b.setAwake(true);
  });
}
function burst(R, x, y, n, colors, spd = 4, star = true) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = spd * (0.4 + Math.random());
    R.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 2, life: 1, c: colors[i % colors.length], r: 0.08 + Math.random() * 0.1, g: 1, star: star && i % 2 === 0 });
  }
}
function pop(R, x, y, n, big) { R.pops.push({ x, y, n, life: 1.4, big }); }
function earn(R, n) { R.earned += n; save.coins += n; updHud(); const c = $('hudCoins').parentNode; if (c && c.classList) { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); } }
function rescue(R) {
  const p = R.car.getPosition();
  burst(R, p.x, p.y, 18, ['#fff', '#ffe66d', '#a0e7ff']);
  placeCar(R, safeX(R, p.x + 0.4));
  snd.boing(); R.flipT = 0; R.stuckT = 0; R.spin = 0; R.airT = 0;
}
function touching(b) {
  for (let ce = b.getContactList(); ce; ce = ce.next) { const u = ce.other.getUserData(); if (ce.contact.isTouching() && !(u && (u.car || u.obst))) return true; }
  return false;
}
function physics(R, dt) {
  const gOn = R.finished ? R.car.getLinearVelocity().x < 4 && R.car.getPosition().x < R.fin + 25 : ctl.gas, bOn = R.finished ? false : ctl.back, hasFuel = R.finished || R.fuel > 0;
  const car0 = R.car, a0 = normAng(car0.getAngle()), e0 = normAng(a0 - Math.atan(R.slope(car0.getPosition().x)));
  // com a ajuda ligada, o motor alivia quando o carro empina demais (não vira para trás)
  let tc = 1;
  if (save.assist) { if (gOn && e0 > 0.3) tc = Math.max(0, 1 - (e0 - 0.3) * 2.5); if (bOn && e0 < -0.3) tc = Math.max(0, 1 + (e0 + 0.3) * 2.5); }
  for (const j of R.joints) {
    if (hasFuel && gOn && !bOn) { j.setMotorSpeed(-R.speed); j.setMaxMotorTorque(R.torque * tc); }
    else if (hasFuel && bOn && !gOn) { j.setMotorSpeed(R.speed * 0.55); j.setMaxMotorTorque(R.torque * tc); }
    else { j.setMotorSpeed(0); j.setMaxMotorTorque(hasFuel ? 0.8 : 3); }
  }
  if (hasFuel && (gOn || bOn) && !R.finished) R.fuel = Math.max(0, R.fuel - dt);
  const car = R.car, p = car.getPosition(), a = normAng(car.getAngle()), w = car.getAngularVelocity();
  const air = !R.wheels.some(touching) && !touching(car);
  const I = car.getInertia();
  const assist = save.assist;
  if (air) {
    // no ar: acelerar inclina para trás, frear inclina para a frente (como no gênero)
    const tilt = R.vd.tilt * (assist ? 0.55 : 1);
    if (gOn && !bOn) car.applyTorque(I * tilt, true);
    else if (bOn && !gOn) car.applyTorque(-I * tilt, true);
    else if (assist) { const err = normAng(a - Math.atan(R.slope(p.x + 2))); car.applyTorque(I * (-6 * err - 2.5 * w), true); }
    if (assist && Math.abs(a) > 0.9 && a * w > 0) car.applyTorque(-I * 5 * Math.sign(a), true); // freia antes de virar
    R.airT += dt; R.spin += w * dt;
    if (Math.abs(R.spin) > TAU * 0.92) { R.spin -= Math.sign(R.spin) * TAU; earn(R, 50); pop(R, p.x, p.y + 1.2, 50, true); snd.flip(); burst(R, p.x, p.y, 14, ['#ff5a5f', '#ffd23f', '#3ccf5a', '#4fb8ff']); }
  } else {
    if (assist) { const err = normAng(a - Math.atan(R.slope(p.x))); if (Math.abs(err) > 0.4) car.applyTorque(I * (-8 * (err - Math.sign(err) * 0.4) - 2 * w), true); }
    if (R.air) {
      if (R.airT > 0.8) { const n = Math.round(R.airT * 10); earn(R, n); pop(R, p.x, p.y + 1.2, n, false); }
      snd.thump(Math.abs(car.getLinearVelocity().y) + 2); if (R.airT > 0.5) R.landed = true;
    }
    R.airT = 0; R.spin = 0;
  }
  R.air = air;
  // a cabeça do ursinho tocou no chão? Boing! e tudo volta ao normal (sem fim de jogo)
  const hp = car.getWorldPoint(V(R.vd.head[0], R.vd.head[1]));
  const e = normAng(a - Math.atan(R.slope(p.x)));
  if (hp.y < R.ground(hp.x) + 0.22 && hp.y < R.surf(hp.x) + 0.22) R.flipT += dt * 3;
  else if (Math.abs(e) > 1.25 && (touching(car) || !R.wheels.every(touching))) R.flipT += dt; else R.flipT = Math.max(0, R.flipT - dt);
  const v = car.getLinearVelocity();
  if ((gOn || bOn) && hasFuel && Math.abs(v.x) < 0.2) R.stuckT += dt; else R.stuckT = 0;
  if (R.flipT > 0.9 || R.stuckT > 3 || p.y < R.surf(p.x) - 2.2) rescue(R);
  // acabou o combustível: um balão amigo traz mais
  if (!hasFuel && Math.abs(v.x) < 0.6 && !R.helper) { R.refillT += dt; if (R.refillT > 1.2) R.helper = { y: 9, t: 0 }; }
  if (R.helper) {
    R.helper.t += dt; R.helper.y = Math.max(1.8, 9 - R.helper.t * 4);
    if (R.helper.y <= 1.8 && R.helper.t > 2.2) { R.helper.done = (R.helper.done || 0) + dt; if (R.helper.done > 0.5) { R.fuel = R.fuelMax; snd.fuel(); burst(R, p.x, p.y + 1.5, 14, ['#3ccf5a', '#fff', '#ffd23f']); R.helper = null; R.refillT = 0; } }
  } else if (hasFuel) R.refillT = 0;
  R.world.step(dt, 8, 3);
}

// ================= Tela do jogo =================
const cv = $('c'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, S = 40;
const cam = { x: 0, y: 2 };
function resize() {
  DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  S = Math.min(H / 10.5, W / 13);
  document.body.classList.toggle('portrait', H > W * 1.1);
}
addEventListener('resize', () => { resize(); if (!run && document.body.classList.contains('app-colinas')) $('stagesRow').querySelectorAll('.stg').forEach(b => drawStageThumb(b.querySelector('canvas'), b.dataset.s)); });
addEventListener('orientationchange', () => setTimeout(resize, 250));
resize();
const sx = x => (x - cam.x) * S + W * 0.38;
const sy = y => H * 0.56 - (y - cam.y) * S;
function starPath(g, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); }
const clouds = Array.from({ length: 7 }, (_, i) => ({ x: i * 260 + hash(i) * 120, y: 30 + hash(i + 9) * 110, s: 0.7 + hash(i + 3) * 0.7 }));
const skyDots = Array.from({ length: 70 }, (_, i) => ({ x: hash(i * 3.3), y: hash(i * 7.7) * 0.6, r: 0.6 + hash(i) * 1.6 }));

function drawSky(R, t) {
  const st = R.st, g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, st.sky[0]); g.addColorStop(0.55, st.sky[1]); g.addColorStop(1, st.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const m = Math.min(W, H);
  if (st.deco === 'lua') {
    for (const d of skyDots) circ(ctx, ((d.x * W * 1.5 - cam.x * S * 0.02) % (W * 1.5) + W * 1.5) % (W * 1.5), d.y * H, d.r * (0.7 + 0.3 * Math.sin(t * 2 + d.x * 30)), '#fff');
    const ex = W - m * 0.22, ey = m * 0.22, er = m * 0.1;
    circ(ctx, ex, ey, er, '#3d8bff');
    ctx.fillStyle = '#4cc34f'; ctx.beginPath(); ctx.ellipse(ex - er * 0.3, ey - er * 0.2, er * 0.35, er * 0.5, 0.5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(ex + er * 0.45, ey + er * 0.35, er * 0.3, er * 0.22, 0, 0, TAU); ctx.fill();
    return;
  }
  const span = 7 * 260;
  for (const c of clouds) {
    const x = ((c.x - cam.x * S * 0.08 - t * 8) % span + span) % span - 150, y = c.y * Math.min(1, H / 400), r = 26 * c.s * Math.min(1.4, H / 400);
    const blobs = [[0, 0, 1], [r * 1.1, -r * 0.4, 1.2], [r * 2.2, 0, 0.95], [r * 1.1, r * 0.3, 1]];
    ctx.fillStyle = 'rgba(160,200,235,.45)'; for (const [dx, dy, q] of blobs) { ctx.beginPath(); ctx.arc(x + dx, y + dy + r * 0.18, r * q, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.96)'; for (const [dx, dy, q] of blobs) { ctx.beginPath(); ctx.arc(x + dx, y + dy, r * q, 0, TAU); ctx.fill(); }
  }
  // sol sorridente com brilho
  const ux = W - m * 0.22, uy = m * 0.22, ur = m * 0.09;
  const gl = ctx.createRadialGradient(ux, uy, ur, ux, uy, ur * 4); gl.addColorStop(0, 'rgba(255,240,170,.55)'); gl.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = gl; ctx.fillRect(ux - ur * 4, uy - ur * 4, ur * 8, ur * 8);
  ctx.save(); ctx.translate(ux, uy); ctx.rotate(t * 0.2); ctx.fillStyle = '#ffe14d';
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(ur * 1.1, -ur * 0.18); ctx.lineTo(ur * 1.55, 0); ctx.lineTo(ur * 1.1, ur * 0.18); ctx.fill(); }
  ctx.restore();
  circ(ctx, ux, uy, ur, '#ffd23f');
  if ((t % 4) < 0.15) { ctx.strokeStyle = '#6b3b00'; ctx.lineWidth = ur * 0.08; for (const ex of [-0.35, 0.35]) { ctx.beginPath(); ctx.moveTo(ux + ur * (ex - 0.1), uy - ur * 0.1); ctx.lineTo(ux + ur * (ex + 0.1), uy - ur * 0.1); ctx.stroke(); } }
  else { circ(ctx, ux - ur * 0.35, uy - ur * 0.1, ur * 0.1, '#6b3b00'); circ(ctx, ux + ur * 0.35, uy - ur * 0.1, ur * 0.1, '#6b3b00'); }
  ctx.beginPath(); ctx.arc(ux, uy + ur * 0.1, ur * 0.45, 0.2, Math.PI - 0.2); ctx.strokeStyle = '#6b3b00'; ctx.lineWidth = ur * 0.09; ctx.lineCap = 'round'; ctx.stroke();
  circ(ctx, ux - ur * 0.6, uy + ur * 0.25, ur * 0.13, '#ffab5c'); circ(ctx, ux + ur * 0.6, uy + ur * 0.25, ur * 0.13, '#ffab5c');
  if (st.deco === 'neve') for (let i = 0; i < 40; i++) { const x = (hash(i) * W + t * 20 * (0.5 + hash(i + 1)) - cam.x * S * 0.1) % W, y = (hash(i + 2) * H + t * 40 * (0.6 + hash(i + 3))) % H; circ(ctx, (x + W) % W, y, 2 + hash(i) * 2, 'rgba(255,255,255,.9)'); }
}
function drawFar(R) {
  const st = R.st, lift = cam.y * S;
  // montanhas distantes com neblina
  if (st.deco !== 'praia') {
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 30; x += 30) { const wx = x + cam.x * S * 0.08; ctx.lineTo(x, H * 0.5 - Math.abs(Math.sin(wx * 0.004)) * H * 0.18 - Math.sin(wx * 0.011 + 2) * H * 0.04 + lift * 0.05); }
    ctx.lineTo(W, H); ctx.fillStyle = st.mtn; ctx.fill();
    const hz = ctx.createLinearGradient(0, H * 0.3, 0, H * 0.75); hz.addColorStop(0, 'rgba(255,255,255,0)'); hz.addColorStop(1, st.deco === 'lua' ? 'rgba(40,45,100,.5)' : 'rgba(255,255,255,.45)');
    ctx.fillStyle = hz; ctx.fillRect(0, H * 0.3, W, H);
  } else {
    const sea = ctx.createLinearGradient(0, H * 0.55, 0, H); sea.addColorStop(0, '#5fd0f5'); sea.addColorStop(1, '#1d8fd1');
    ctx.fillStyle = sea; ctx.fillRect(0, H * 0.55 + lift * 0.1, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let i = 0; i < 14; i++) { const x = ((i * 97 - cam.x * S * 0.15 + R.t * 12) % (W + 60) + W + 60) % (W + 60) - 30; ctx.fillRect(x, H * 0.58 + lift * 0.1 + (i % 3) * 14, 22, 3); }
  }
  [[0.2, st.far[0], 60, 0.64, 0.006], [0.42, st.far[1], 42, 0.74, 0.011]].forEach(([par, col, amp, base, fr], li) => {
    if (st.deco === 'praia' && li === 0) return;
    const yAt = x => { const wx = x + cam.x * S * par; return H * base - Math.sin(wx * fr) * amp - Math.sin(wx * fr * 2.3 + 1) * amp * 0.4 + lift * par * 0.3; };
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, yAt(x));
    ctx.lineTo(W, H); ctx.fillStyle = col; ctx.fill();
    // arvorezinhas no morro mais perto
    if (li === 1 && st.deco !== 'lua') {
      const tc = shade(col, -0.18), span = 70, off = (cam.x * S * par) % span;
      for (let x = -off; x < W + span; x += span) {
        const id = Math.round((x + cam.x * S * par) / span); if (hash(id) < 0.45) continue;
        const y = yAt(x), r = 9 + hash(id + 1) * 7;
        if (st.deco === 'neve' || (st.deco === 'fazenda' && hash(id + 2) < 0.3)) { ctx.fillStyle = tc; ctx.beginPath(); ctx.moveTo(x - r, y + 2); ctx.lineTo(x, y - r * 2.6); ctx.lineTo(x + r, y + 2); ctx.fill(); }
        else if (st.deco === 'praia') { ctx.strokeStyle = tc; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 3, y - r * 2); ctx.stroke(); circ(ctx, x + 3, y - r * 2, r * 0.7, tc); }
        else { circ(ctx, x, y - r, r, tc); circ(ctx, x - r * 0.7, y - r * 0.5, r * 0.7, tc); circ(ctx, x + r * 0.7, y - r * 0.5, r * 0.7, tc); }
      }
    }
  });
}

function drawDeco(R, d, fore) {
  const y = R.ground(d.x), px = sx(d.x), py = sy(y), k = S * d.s, kind = R.st.deco;
  if (fore !== (d.k === 'small')) return;
  if (d.k === 'big') {
    if (kind === 'fazenda') {
      ctx.fillStyle = '#8a5a2b'; ctx.fillRect(px - k * 0.12, py - k * 1.2, k * 0.24, k * 1.2);
      const cols = ['#2fa84f', '#46b85a', '#ff8fb1'], c = cols[d.c];
      circ(ctx, px, py - k * 1.6, k * 0.7, c); circ(ctx, px - k * 0.45, py - k * 1.25, k * 0.5, c); circ(ctx, px + k * 0.45, py - k * 1.25, k * 0.5, c);
      if (d.c === 0) for (let i = 0; i < 3; i++) circ(ctx, px + (i - 1) * k * 0.35, py - k * (1.3 + (i % 2) * 0.4), k * 0.09, '#ff4d4d');
    } else if (kind === 'praia') {
      ctx.strokeStyle = '#a0703c'; ctx.lineWidth = k * 0.18; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + k * 0.4, py - k * 1.2, px + k * 0.2, py - k * 2.2); ctx.stroke();
      ctx.fillStyle = '#2fa84f';
      for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(px + k * 0.2, py - k * 2.2); ctx.rotate(-2.6 + i * 0.9); ctx.beginPath(); ctx.ellipse(k * 0.55, 0, k * 0.6, k * 0.16, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      circ(ctx, px + k * 0.1, py - k * 2.05, k * 0.12, '#7a4a1c');
    } else if (kind === 'neve') {
      ctx.fillStyle = '#7a5230'; ctx.fillRect(px - k * 0.1, py - k * 0.5, k * 0.2, k * 0.5);
      for (let i = 0; i < 3; i++) { ctx.fillStyle = '#2f8f5f'; ctx.beginPath(); ctx.moveTo(px - k * (0.8 - i * 0.18), py - k * (0.4 + i * 0.6)); ctx.lineTo(px, py - k * (1.3 + i * 0.6)); ctx.lineTo(px + k * (0.8 - i * 0.18), py - k * (0.4 + i * 0.6)); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(px - k * 0.2, py - k * (1.1 + i * 0.6)); ctx.lineTo(px, py - k * (1.3 + i * 0.6)); ctx.lineTo(px + k * 0.2, py - k * (1.1 + i * 0.6)); ctx.fill(); }
    } else {
      ctx.fillStyle = '#6d6a85'; ctx.beginPath(); ctx.ellipse(px, py + k * 0.05, k * 0.9, k * 0.25, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#a9a6bf'; ctx.beginPath(); ctx.ellipse(px, py, k * 0.7, k * 0.15, 0, 0, TAU); ctx.fill();
    }
  } else if (d.k === 'small') {
    const q = S * 0.22 * d.s;
    if (kind === 'fazenda' || kind === 'praia' && d.c > 2) {
      if (kind === 'praia') { ctx.fillStyle = ['#ff8fb1', '#ffd6a5', '#fff'][d.c % 3]; ctx.beginPath(); ctx.arc(px, py, q * 0.9, Math.PI, 0); ctx.fill(); return; }
      ctx.strokeStyle = '#2f8f3f'; ctx.lineWidth = Math.max(1.5, q * 0.25); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - q * 2.2); ctx.stroke();
      const cols = ['#ff5a5f', '#ffd23f', '#b57cff', '#ff8fd6', '#ffffff'];
      for (let i = 0; i < 5; i++) { const a = i * 1.2566; circ(ctx, px + Math.cos(a) * q * 0.55, py - q * 2.2 + Math.sin(a) * q * 0.55, q * 0.45, cols[d.c]); }
      circ(ctx, px, py - q * 2.2, q * 0.35, '#ffb300');
    } else if (kind === 'neve') { circ(ctx, px, py - q * 0.5, q * 0.6, '#fff'); }
    else if (kind === 'lua') { circ(ctx, px, py - q * 0.2, q * 0.35, '#9d9ab5'); }
  } else if (d.k === 'rock') {
    ctx.fillStyle = kind === 'neve' ? '#c9d6ea' : '#a7a2b8'; ctx.beginPath(); ctx.ellipse(px, py, k * 0.4, k * 0.25, 0, Math.PI, 0); ctx.fill();
  } else if (d.k === 'friend') {
    // bichinhos que dão tchau
    const near = Math.abs(R.car.getPosition().x - d.x) < 5, b = Math.sin(R.t * 4 + d.x) * S * 0.05 - (near ? Math.abs(Math.sin(R.t * 9 + d.x)) * S * 0.45 : 0);
    if (near && !d.cheered) { d.cheered = true; R.parts.push({ x: d.x, y: R.ground(d.x) + 1.6, vx: 0, vy: 1.2, life: 1.2, c: '#ff5a8a', r: 0.22, g: -0.05, shape: 'heart' }); }
    if (kind === 'fazenda') { // ovelhinha
      for (const [dx, dy] of [[-0.3, 0], [0, -0.15], [0.3, 0], [-0.15, 0.1], [0.15, 0.1]]) circ(ctx, px + dx * S, py - S * 0.55 + dy * S + b, S * 0.28, '#fff');
      circ(ctx, px + S * 0.5, py - S * 0.6 + b, S * 0.18, '#444'); circ(ctx, px + S * 0.55, py - S * 0.65 + b, S * 0.04, '#fff');
      ctx.fillStyle = '#444'; ctx.fillRect(px - S * 0.25, py - S * 0.3, S * 0.08, S * 0.3); ctx.fillRect(px + S * 0.2, py - S * 0.3, S * 0.08, S * 0.3);
    } else if (kind === 'praia') { // caranguejo
      circ(ctx, px, py - S * 0.2 + b, S * 0.28, '#ff5a3c'); circ(ctx, px - S * 0.1, py - S * 0.45 + b, S * 0.06, '#222'); circ(ctx, px + S * 0.1, py - S * 0.45 + b, S * 0.06, '#222');
      circ(ctx, px - S * 0.38, py - S * 0.35 + b * 2, S * 0.12, '#ff5a3c'); circ(ctx, px + S * 0.38, py - S * 0.35 - b * 2, S * 0.12, '#ff5a3c');
    } else if (kind === 'neve') { // boneco de neve
      circ(ctx, px, py - S * 0.35, S * 0.38, '#fff'); circ(ctx, px, py - S * 0.95, S * 0.26, '#fff');
      circ(ctx, px - S * 0.08, py - S * 1.0, S * 0.03, '#222'); circ(ctx, px + S * 0.08, py - S * 1.0, S * 0.03, '#222');
      ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.moveTo(px, py - S * 0.95); ctx.lineTo(px + S * 0.25, py - S * 0.92); ctx.lineTo(px, py - S * 0.89); ctx.fill();
      ctx.fillStyle = '#ff5a5f'; ctx.fillRect(px - S * 0.25, py - S * 0.74, S * 0.5, S * 0.08);
    } else { // alienzinho amigo
      circ(ctx, px, py - S * 0.5 + b, S * 0.3, '#7ee06a'); circ(ctx, px, py - S * 0.55 + b, S * 0.11, '#fff'); circ(ctx, px + S * 0.02, py - S * 0.55 + b, S * 0.05, '#222');
      ctx.strokeStyle = '#7ee06a'; ctx.lineWidth = S * 0.05; ctx.beginPath(); ctx.moveTo(px, py - S * 0.78 + b); ctx.lineTo(px, py - S * 1.0 + b); ctx.stroke(); circ(ctx, px, py - S * 1.02 + b, S * 0.07, '#ffd23f');
    }
  }
}
function drawGround(R) {
  const st = R.st, G = R.ground, x0 = cam.x - W * 0.38 / S - 1, x1 = cam.x + W * 0.62 / S + 1;
  ctx.beginPath(); ctx.moveTo(sx(x0), H + 10);
  for (let x = x0; x <= x1; x += 0.25) ctx.lineTo(sx(x), sy(G(x)));
  ctx.lineTo(sx(x1), H + 10); ctx.closePath();
  const dg = ctx.createLinearGradient(0, sy(cam.y), 0, sy(cam.y - 9)); dg.addColorStop(0, st.dirt); dg.addColorStop(1, st.dirt2); ctx.fillStyle = dg; ctx.fill();
  ctx.beginPath(); for (let x = x0; x <= x1; x += 0.25) ctx.lineTo(sx(x), sy(G(x)) + S * 0.1);
  ctx.lineWidth = S * 0.42; ctx.strokeStyle = st.top; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.beginPath(); for (let x = x0; x <= x1; x += 0.25) ctx.lineTo(sx(x), sy(G(x)) - S * 0.02);
  ctx.lineWidth = S * 0.12; ctx.strokeStyle = st.top2; ctx.stroke();
  for (let x = Math.floor(x0); x < x1; x++) { const h = hash(x * 3.1); if (h < 0.5) circ(ctx, sx(x + h), sy(G(x + h) - 0.9 - h * 2), S * (0.08 + h * 0.1), st.pebble); }
  if (st.deco === 'fazenda') { // tufinhos de grama
    ctx.fillStyle = st.top2;
    for (let x = Math.floor(x0 * 2) / 2; x < x1; x += 0.5) { const h = hash(x * 7.3); if (h < 0.55) continue; const px = sx(x), py = sy(G(x)) - S * 0.05, q = S * (0.12 + h * 0.12);
      ctx.beginPath(); ctx.moveTo(px - q * 0.6, py); ctx.lineTo(px - q * 0.3, py - q * 1.3); ctx.lineTo(px, py); ctx.lineTo(px + q * 0.25, py - q * 1.6); ctx.lineTo(px + q * 0.6, py); ctx.fill(); }
  }
  if (st.deco === 'lua') for (let x = Math.floor(x0 / 7) * 7; x < x1; x += 7) { if (hash(x) < 0.5) continue; ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(sx(x), sy(G(x)) + S * 0.35, S * 0.6, S * 0.15, 0, 0, TAU); ctx.fill(); }
}
function drawWater(R, x0, x1) {
  if (R.st.deco === 'lua') return;
  const col = R.st.deco === 'neve' ? '#9fd8ff' : '#2fb6e8';
  for (const b of R.bridges) {
    const ft = b.ft; if (ft.r < x0 || ft.l > x1) continue;
    const top = R.ground.line(ft, (ft.l + ft.r) / 2) - ft.depth + 1.3;
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(sx(ft.l), H + 10);
    for (let x = ft.l; x <= ft.r + 0.01; x += 0.5) ctx.lineTo(sx(x), sy(top + Math.sin(x * 2 + R.t * 3) * 0.08));
    ctx.lineTo(sx(ft.r), H + 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (let x = ft.l + 1; x < ft.r - 1; x += 2.2) ctx.fillRect(sx(x + Math.sin(R.t + x) * 0.3), sy(top) + S * 0.15, S * 0.7, S * 0.06);
  }
}
function drawRamps(R, x0, x1) {
  for (const r of R.ramps) {
    const [a, b, c] = r.pts; if (c[0] < x0 || a[0] > x1) continue;
    const moon = R.st.deco === 'lua', wood = moon ? '#a9aed6' : '#c8874a', edge = moon ? '#6e73a3' : '#8a5a2b';
    ctx.fillStyle = wood; ctx.strokeStyle = edge; ctx.lineWidth = S * 0.08; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(sx(a[0]), sy(a[1])); ctx.lineTo(sx(b[0]), sy(b[1])); ctx.lineTo(sx(c[0]), sy(c[1])); ctx.closePath(); ctx.fill(); ctx.stroke();
    // tábuas
    ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = S * 0.05;
    for (let i = 1; i < 4; i++) { const t = i / 4, px = a[0] + (b[0] - a[0]) * t; ctx.beginPath(); ctx.moveTo(sx(px), sy(a[1] + (b[1] - a[1]) * t)); ctx.lineTo(sx(px), sy(a[1] + 0.2)); ctx.stroke(); }
    // borda listrada vermelha e amarela
    const n = 8;
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      ctx.strokeStyle = i % 2 ? '#ffd23f' : '#ff5a5f'; ctx.lineWidth = S * 0.2; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(sx(a[0] + (b[0] - a[0]) * t0), sy(a[1] + (b[1] - a[1]) * t0) + S * 0.08); ctx.lineTo(sx(a[0] + (b[0] - a[0]) * t1), sy(a[1] + (b[1] - a[1]) * t1) + S * 0.08); ctx.stroke();
    }
    ctx.lineCap = 'round';
  }
}
function drawBridges(R, x0, x1) {
  for (const br of R.bridges) {
    const ft = br.ft; if (ft.r < x0 - 2 || ft.l > x1 + 2) continue;
    const L = x => R.ground.line(ft, x);
    // postes
    for (const x of [ft.l - 0.3, ft.r + 0.3]) { ctx.fillStyle = '#8a5a2b'; rr(ctx, sx(x) - S * 0.12, sy(L(x) + 1.3), S * 0.24, S * 1.4, S * 0.08); ctx.fill(); circ(ctx, sx(x), sy(L(x) + 1.3), S * 0.16, '#a0703c'); }
    // cordas
    ctx.strokeStyle = '#d9b27a'; ctx.lineWidth = S * 0.07; ctx.beginPath(); ctx.moveTo(sx(ft.l - 0.3), sy(L(ft.l) + 1.2));
    for (const pk of br.planks) { const q = pk.getPosition(); ctx.lineTo(sx(q.x), sy(q.y + 0.9)); }
    ctx.lineTo(sx(ft.r + 0.3), sy(L(ft.r) + 1.2)); ctx.stroke();
    ctx.lineWidth = S * 0.04;
    for (const pk of br.planks) { const q = pk.getPosition(); ctx.beginPath(); ctx.moveTo(sx(q.x), sy(q.y + 0.9)); ctx.lineTo(sx(q.x), sy(q.y)); ctx.stroke(); }
    for (const [i, pk] of br.planks.entries()) {
      const q = pk.getPosition(); ctx.save(); ctx.translate(sx(q.x), sy(q.y)); ctx.rotate(-pk.getAngle());
      ctx.fillStyle = i % 2 ? '#b97a45' : '#c98a52'; rr(ctx, -br.len / 2 * S, -0.1 * S, br.len * S - 1, 0.2 * S, 0.05 * S); ctx.fill();
      ctx.restore();
    }
  }
}
function drawObstacles(R, x0, x1) {
  for (const u of R.obst) {
    const q = u.body.getPosition(); if (q.x < x0 || q.x > x1) continue;
    const k = u.s * S;
    ctx.save(); ctx.translate(sx(q.x), sy(q.y)); ctx.rotate(-u.body.getAngle());
    if (u.round) {
      if (u.kind === 'snow') { circ(ctx, 0, 0, k, '#fff'); circ(ctx, -k * 0.3, -k * 0.3, k * 0.25, '#e6f1ff'); }
      else { circ(ctx, 0, 0, k, '#fff'); const cols = ['#ff5a5f', '#4f8dff', '#ffd23f'];
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, k, i * 2.094, i * 2.094 + 1.047); ctx.fillStyle = cols[i]; ctx.fill(); } circ(ctx, 0, 0, k * 0.2, '#fff'); }
    } else {
      const fill = { hay: '#f2c94c', crate: '#c8874a', ice: '#bfe6ff', bucket: ['#ff5a5f', '#4f8dff', '#3ccf5a', '#ffd23f'][u.c] }[u.kind] || '#c8874a';
      ctx.fillStyle = fill; rr(ctx, -k, -k, k * 2, k * 2, k * 0.25); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = Math.max(1.5, k * 0.12);
      if (u.kind === 'hay') { for (const y of [-0.4, 0.4]) { ctx.beginPath(); ctx.moveTo(-k, y * k); ctx.lineTo(k, y * k); ctx.stroke(); } }
      else if (u.kind === 'crate') { ctx.strokeRect(-k * 0.8, -k * 0.8, k * 1.6, k * 1.6); ctx.beginPath(); ctx.moveTo(-k * 0.8, -k * 0.8); ctx.lineTo(k * 0.8, k * 0.8); ctx.stroke(); }
      else if (u.kind === 'ice') { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-k * 0.6, -k * 0.6, k * 0.4, k * 0.9); }
      else { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-k * 0.7, -k * 0.7, k * 1.4, k * 0.3); }
    }
    ctx.restore();
  }
}
function drawHouse(R) {
  const px = sx(-9), py = sy(0), k = S;
  if (px < -6 * k) return;
  ctx.fillStyle = R.st.deco === 'lua' ? '#d9d7e6' : '#ffefd0'; ctx.fillRect(px - 2.5 * k, py - 3 * k, 3.2 * k, 3 * k);
  ctx.fillStyle = '#e8524a'; ctx.beginPath(); ctx.moveTo(px - 2.9 * k, py - 3 * k); ctx.lineTo(px - 0.9 * k, py - 4.6 * k); ctx.lineTo(px + 1.1 * k, py - 3 * k); ctx.fill();
  ctx.fillStyle = '#5aa9e6'; rr(ctx, px - 2.1 * k, py - 2.4 * k, 0.9 * k, 0.9 * k, 0.15 * k); ctx.fill();
  ctx.fillStyle = '#9b6a3c'; rr(ctx, px - 0.7 * k, py - 1.9 * k, 1.0 * k, 1.9 * k, 0.2 * k); ctx.fill();
  circ(ctx, px - 0.45 * k, py - 0.95 * k, 0.07 * k, '#ffd23f');
}
function drawArch(R, a) {
  const px = sx(a.x), py = sy(R.ground(a.x)), k = S;
  ['#ff5a5f', '#ffd23f', '#3ccf5a', '#4fb8ff', '#b57cff'].forEach((c, i) => { ctx.beginPath(); ctx.arc(px, py, k * (3.4 - i * 0.28), Math.PI, 0); ctx.lineWidth = k * 0.28; ctx.strokeStyle = c; ctx.stroke(); });
  for (const s of [-1, 1]) {
    const fx = px + s * k * 3.6; ctx.fillStyle = '#fff'; ctx.fillRect(fx - k * 0.06, py - k * 2.2, k * 0.12, k * 2.2);
    ctx.fillStyle = s < 0 ? '#ff5a5f' : '#4fb8ff'; const wv = Math.sin(R.t * 6 + s) * k * 0.12;
    ctx.beginPath(); ctx.moveTo(fx, py - k * 2.2); ctx.lineTo(fx + s * k * 0.9, py - k * 1.95 + wv); ctx.lineTo(fx, py - k * 1.7); ctx.fill();
  }
}
function drawBestFlag(R) {
  if (R.best < 20) return;
  const px = sx(R.best), py = sy(R.ground(R.best)), k = S;
  ctx.fillStyle = '#fff'; ctx.fillRect(px - k * 0.05, py - k * 2.6, k * 0.1, k * 2.6);
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(px, py - k * 2.6); ctx.lineTo(px + k * 1.1, py - k * 2.25 + Math.sin(R.t * 5) * k * 0.1); ctx.lineTo(px, py - k * 1.9); ctx.fill();
  ctx.save(); ctx.translate(px + k * 0.4, py - k * 2.25); starPath(ctx, k * 0.18); ctx.fillStyle = '#ff8a3d'; ctx.fill(); ctx.restore();
}
function drawCoin(c, t) {
  const px = sx(c.x), py = sy(c.y), r = S * (c.v >= 100 ? 0.42 : c.v >= 25 ? 0.36 : 0.3);
  const sq = Math.abs(Math.cos(t * 3 + c.x));
  const col = c.v >= 100 ? ['#ffd23f', '#e59a00'] : c.v >= 25 ? ['#e4ebf5', '#9aa8bd'] : ['#ffc04d', '#d0791d'];
  ctx.save(); ctx.translate(px, py); ctx.scale(0.35 + sq * 0.65, 1);
  circ(ctx, 0, 0, r, col[1]); circ(ctx, 0, 0, r * 0.8, col[0]);
  starPath(ctx, r * 0.45); ctx.fillStyle = col[1]; ctx.fill();
  ctx.restore();
}
function drawCan(c, t) {
  const px = sx(c.x), py = sy(c.y + Math.sin(t * 3 + c.x) * 0.1), k = S * 0.45;
  ctx.save(); ctx.translate(px, py); ctx.rotate(Math.sin(t * 2) * 0.1);
  ctx.fillStyle = '#ff5a5f'; rr(ctx, -k * 0.7, -k, k * 1.4, k * 2, k * 0.3); ctx.fill();
  ctx.fillStyle = '#c43c42'; rr(ctx, -k * 0.2, -k * 1.35, k * 0.6, k * 0.45, k * 0.1); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -k * 0.55); ctx.bezierCurveTo(k * 0.5, 0, k * 0.4, k * 0.5, 0, k * 0.5); ctx.bezierCurveTo(-k * 0.4, k * 0.5, -k * 0.5, 0, 0, -k * 0.55); ctx.fill();
  ctx.restore();
}
function drawHelper(R, t) {
  const p = R.car.getPosition(), px = sx(p.x), py = sy(p.y + R.helper.y + 1.2), k = S;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py + k * 0.7); ctx.lineTo(px, py + k * 1.5); ctx.stroke();
  circ(ctx, px, py, k * 0.75, '#ff8fd6'); circ(ctx, px - k * 0.25, py - k * 0.25, k * 0.18, 'rgba(255,255,255,.6)');
  circ(ctx, px - k * 0.2, py, k * 0.06, '#5a2050'); circ(ctx, px + k * 0.2, py, k * 0.06, '#5a2050');
  ctx.beginPath(); ctx.arc(px, py + k * 0.1, k * 0.2, 0.3, Math.PI - 0.3); ctx.strokeStyle = '#5a2050'; ctx.lineWidth = k * 0.05; ctx.stroke();
  const sv = ctx.getTransform(); drawCan({ x: p.x, y: p.y + R.helper.y - 0.2 }, t); ctx.setTransform(sv);
}
function drawCar(R) {
  const p = R.car.getPosition(), a = R.car.getAngle();
  { const gy = R.surf(p.x), hgt = Math.max(0, p.y - gy - 0.9), k = 1 / (1 + hgt * 0.35); ctx.fillStyle = `rgba(0,0,0,${0.22 * k})`; ctx.beginPath(); ctx.ellipse(sx(p.x), sy(gy) + S * 0.05, S * 1.4 * k, S * 0.16 * k, 0, 0, TAU); ctx.fill(); }
  ctx.save(); ctx.translate(sx(p.x), sy(p.y)); ctx.rotate(-a);
  drawBody(ctx, R.vid, S, R.t, ctl.gas);
  ctx.restore();
  R.wheels.forEach((w, i) => { const q = w.getPosition(); drawWheelAt(ctx, sx(q.x), sy(q.y), R.vd.wheels[i].r * S, -w.getAngle(), R.vid); });
}
function draw(R) {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawSky(R, R.t); drawSkyFx(R); drawFar(R);
  const x0 = cam.x - W * 0.38 / S - 4, x1 = cam.x + W * 0.62 / S + 4;
  drawHouse(R);
  for (const d of R.deco) if (d.x > x0 && d.x < x1) drawDeco(R, d, false);
  for (const a of R.arches) if (a.x > x0 - 4 && a.x < x1 + 4) drawArch(R, a);
  drawBestFlag(R);
  drawFinish(R);
  drawWater(R, x0, x1);
  drawGround(R);
  drawRamps(R, x0, x1);
  drawBridges(R, x0, x1);
  for (const d of R.deco) if (d.x > x0 && d.x < x1) drawDeco(R, d, true);
  for (const c of R.coins) if (!c.got && c.x > x0 && c.x < x1) drawCoin(c, R.t);
  for (const c of R.cans) if (!c.got && c.x > x0 && c.x < x1) drawCan(c, R.t);
  drawObstacles(R, x0, x1);
  drawWorldFx(R, x0, x1);
  drawCar(R);
  if (R.helper) drawHelper(R, R.t);
  for (const q of R.parts) { ctx.globalAlpha = Math.max(0, Math.min(1, q.life)); if (q.shape) drawShape(ctx, q, sx(q.x), sy(q.y), q.r * S); else if (q.star) { ctx.save(); ctx.translate(sx(q.x), sy(q.y)); ctx.rotate(q.life * 4); starPath(ctx, q.r * S * 1.6); ctx.fillStyle = q.c; ctx.fill(); ctx.restore(); } else circ(ctx, sx(q.x), sy(q.y), q.r * S, q.c); }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const q of R.pops) {
    ctx.globalAlpha = Math.min(1, q.life); const fs = S * (q.big ? 0.9 : 0.6);
    ctx.font = `900 ${fs}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
    ctx.lineWidth = fs * 0.18; ctx.strokeStyle = '#fff'; ctx.fillStyle = q.big ? '#ff8a3d' : '#e59a00';
    const txt = '+' + q.n; ctx.strokeText(txt, sx(q.x), sy(q.y)); ctx.fillText(txt, sx(q.x), sy(q.y));
  }
  ctx.globalAlpha = 1;
}

// ================= Controles =================
const ctl = { gas: false, back: false };
const touches = new Map(), keys = new Set();
function inRect(el, x, y, pad = 10) { if (!el || el.offsetParent === null) return false; const r = el.getBoundingClientRect(); return x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad; }
function recalc() {
  let g = keys.has('ArrowRight') || keys.has('d'), b = keys.has('ArrowLeft') || keys.has('a');
  for (const p of touches.values()) { if (p.ui) continue; if (p.x > innerWidth / 2) g = true; else b = true; }
  ctl.gas = g; ctl.back = b;
  $('gas').classList.toggle('on', g); $('back').classList.toggle('on', b);
}
function honk() { snd.horn(); $('horn').classList.add('on'); setTimeout(() => $('horn').classList.remove('on'), 160); }
addEventListener('pointerdown', e => {
  audio();
  if (!run || paused || run.finished) return;
  const ui = ['home', 'mute2'].some(id => inRect($(id), e.clientX, e.clientY, 6));
  const horn = !ui && inRect($('horn'), e.clientX, e.clientY, 14);
  if (horn) honk();
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY, ui: ui || horn });
  recalc();
  if (!ui) e.preventDefault();
}, { passive: false });
addEventListener('pointermove', e => { const p = touches.get(e.pointerId); if (p) { p.x = e.clientX; recalc(); } });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => { touches.delete(e.pointerId); recalc(); });
addEventListener('blur', () => { touches.clear(); keys.clear(); recalc(); });
addEventListener('keydown', e => { audio(); if (e.repeat) return; keys.add(e.key); if (run && (e.key === ' ' || e.key === 'h')) honk(); recalc(); });
addEventListener('keyup', e => { keys.delete(e.key); recalc(); });
for (const ev of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.target.closest && e.target.closest('.scroll-y,.scroll-x')) return; e.preventDefault(); }, { passive: false });
let lastTouchEnd = 0;
document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTouchEnd < 350) e.preventDefault(); lastTouchEnd = n; }, { passive: false });
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });

// ================= Placar na tela =================
function fmt(n) { return n.toLocaleString('pt-BR'); }
function updHud() {
  $('hudCoins').textContent = fmt(save.coins);
  $('menuCoins').textContent = fmt(save.coins);
}
function setMute(m) {
  save.muted = m; store();
  document.querySelectorAll('.wave').forEach(e => e.style.display = m ? 'none' : '');
  document.querySelectorAll('.xx').forEach(e => e.style.display = m ? '' : 'none');
  if (ac) ac.master.gain.value = m ? 0 : 0.9;
}
for (const id of ['mute1', 'mute2']) $(id).addEventListener('click', e => { e.stopPropagation(); audio(); setMute(!save.muted); });
setMute(save.muted);

// ================= Menu (garagem) =================
let paused = false, menuVeh = save.veh;
const ICONS = {
  motor: '<svg viewBox="0 0 48 48"><rect x="8" y="16" width="26" height="18" rx="4" fill="#ff5a5f"/><rect x="14" y="10" width="14" height="6" rx="2" fill="#c43c42"/><rect x="34" y="20" width="6" height="10" rx="2" fill="#c43c42"/><path d="M22 18l-5 8h5l-2 7 7-10h-5l3-5z" fill="#ffd23f"/></svg>',
  pneu: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#2d2d3a"/><circle cx="24" cy="24" r="10" fill="#e9e9f2"/><circle cx="24" cy="24" r="4" fill="#ff5a5f"/><g fill="#1c1c26">' + Array.from({ length: 10 }, (_, i) => `<rect x="40" y="22" width="5" height="4" transform="rotate(${i * 36} 24 24)"/>`).join('') + '</g></svg>',
  mola: '<svg viewBox="0 0 48 48"><path d="M14 8h20M14 40h20" stroke="#555" stroke-width="5" stroke-linecap="round"/><path d="M24 10l10 4-20 5 20 5-20 5 20 5-10 4" fill="none" stroke="#4f8dff" stroke-width="4" stroke-linejoin="round"/></svg>',
  tanque: '<svg viewBox="0 0 48 48"><rect x="12" y="12" width="24" height="30" rx="6" fill="#3ccf5a"/><rect x="20" y="6" width="10" height="7" rx="2" fill="#2fa84f"/><path d="M24 20c5 6 6 9 6 11a6 6 0 0 1-12 0c0-2 1-5 6-11z" fill="#fff"/></svg>',
};
const LOCK = '<svg class="lock" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="12" rx="3" fill="#555"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#555" stroke-width="3"/></svg>';
const coinSvg = '<svg viewBox="-12 -12 24 24"><circle r="11" fill="#e59a00"/><circle r="9" fill="#ffd23f"/><path d="M0,-5.5L1.6,-1.8L5.5,-1.7L2.5,0.8L3.4,4.7L0,2.5L-3.4,4.7L-2.5,0.8L-5.5,-1.7L-1.6,-1.8Z" fill="#e59a00"/></svg>';
function wipe(fn) {
  const w = $('wipe'); if (!w || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return fn();
  w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); setTimeout(fn, 260);
}
window.wipe = wipe;
function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); snd.no(); }
function fireworks(el) {
  const r = el.getBoundingClientRect();
  for (let i = 0; i < 18; i++) {
    const s = document.createElement('i'); s.className = 'spark';
    s.style.left = (r.left + r.width / 2) + 'px'; s.style.top = (r.top + r.height / 2) + 'px';
    s.style.background = ['#ff5a5f', '#ffd23f', '#3ccf5a', '#4fb8ff', '#b57cff'][i % 5];
    const a = Math.random() * TAU, d = 60 + Math.random() * 80;
    s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d + 'px');
    document.body.appendChild(s); setTimeout(() => s.remove(), 800);
  }
}
function renderMenu() {
  ensureLevelUI(); renderLevels();
  const vid = menuVeh, owned = !!save.own[vid];
  $('buyVeh').style.display = owned ? 'none' : '';
  $('buyVeh').innerHTML = LOCK + coinSvg + '<b>' + fmt(VEHICLES[vid].price) + '</b>';
  $('buyVeh').classList.toggle('can', save.coins >= VEHICLES[vid].price);
  $('ups').style.visibility = owned ? 'visible' : 'hidden';
  $('ups').innerHTML = UPS.map(u => {
    const lv = save.up[vid][u.id], max = lv >= MAX_UP, cost = max ? 0 : UP_COST[lv];
    return `<button class="up ${max ? 'max' : save.coins >= cost ? 'can' : ''}" data-up="${u.id}">${ICONS[u.icon]}<span class="pips">${Array.from({ length: MAX_UP }, (_, i) => `<i class="${i < lv ? 'f' : ''}"></i>`).join('')}</span><span class="cost">${max ? '★' : coinSvg + fmt(cost)}</span></button>`;
  }).join('');
  $('stagesRow').querySelectorAll('.stg').forEach(b => b.classList.toggle('sel', b.dataset.s === save.stage));
  $('play').classList.toggle('off', !owned);
  document.querySelectorAll('.dot').forEach((d, i) => d.classList.toggle('sel', VEH_ORDER[i] === vid));
  $('assist').classList.toggle('on', save.assist);
  updHud();
}
function drawStageThumb(canvas, sid) {
  const st = STAGES[sid], g = canvas.getContext('2d'), d = Math.min(2, devicePixelRatio || 1);
  const w = canvas.clientWidth || 120, h = canvas.clientHeight || 70;
  canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); g.setTransform(d, 0, 0, d, 0, 0);
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, st.sky[0]); gr.addColorStop(1, st.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (sid === 'lua') { for (let i = 0; i < 14; i++) circ(g, hash(i) * w, hash(i + 5) * h * 0.5, 1.2, '#fff'); circ(g, w * 0.8, h * 0.25, h * 0.14, '#3d8bff'); }
  else circ(g, w * 0.82, h * 0.25, h * 0.13, '#ffd23f');
  if (sid === 'praia') { g.fillStyle = '#2fb6e8'; g.fillRect(0, h * 0.5, w, h); }
  g.beginPath(); g.moveTo(0, h);
  for (let x = 0; x <= w; x += 4) g.lineTo(x, h * 0.66 - Math.sin(x * 0.06 * st.f + st.seed) * h * 0.1 * (st.amp / 3.4) - Math.sin(x * 0.15 + 1) * h * 0.04);
  g.lineTo(w, h); g.fillStyle = st.dirt; g.fill();
  g.lineWidth = h * 0.08; g.strokeStyle = st.top; g.beginPath();
  for (let x = 0; x <= w; x += 4) g.lineTo(x, h * 0.66 - Math.sin(x * 0.06 * st.f + st.seed) * h * 0.1 * (st.amp / 3.4) - Math.sin(x * 0.15 + 1) * h * 0.04);
  g.stroke();
  if (sid === 'neve') for (let i = 0; i < 18; i++) circ(g, hash(i + 2) * w, hash(i + 9) * h * 0.6, 1.6, '#fff');
}
function buildMenu() {
  $('stagesRow').innerHTML = STAGE_ORDER.map(s => `<button class="stg" data-s="${s}"><canvas></canvas></button>`).join('');
  $('dots').innerHTML = VEH_ORDER.map(() => '<i class="dot"></i>').join('');
  requestAnimationFrame(() => $('stagesRow').querySelectorAll('.stg').forEach(b => drawStageThumb(b.querySelector('canvas'), b.dataset.s)));
  $('stagesRow').addEventListener('click', e => { const b = e.target.closest('.stg'); if (!b) return; audio(); snd.click(); save.stage = b.dataset.s; store(); renderMenu(); });
  $('prevV').addEventListener('click', () => { audio(); snd.click(); menuVeh = VEH_ORDER[(VEH_ORDER.indexOf(menuVeh) + VEH_ORDER.length - 1) % VEH_ORDER.length]; if (save.own[menuVeh]) { save.veh = menuVeh; store(); } renderMenu(); });
  $('nextV').addEventListener('click', () => { audio(); snd.click(); menuVeh = VEH_ORDER[(VEH_ORDER.indexOf(menuVeh) + 1) % VEH_ORDER.length]; if (save.own[menuVeh]) { save.veh = menuVeh; store(); } renderMenu(); });
  $('buyVeh').addEventListener('click', () => {
    audio(); const p = VEHICLES[menuVeh].price;
    if (save.coins < p) return shake($('buyVeh'));
    save.coins -= p; save.own[menuVeh] = true; save.veh = menuVeh; store(); snd.buy(); fireworks($('preview')); renderMenu();
  });
  $('ups').addEventListener('click', e => {
    const b = e.target.closest('.up'); if (!b) return; audio();
    const u = b.dataset.up, lv = save.up[menuVeh][u];
    if (lv >= MAX_UP) return shake(b);
    if (save.coins < UP_COST[lv]) return shake(b);
    save.coins -= UP_COST[lv]; save.up[menuVeh][u] = lv + 1; store(); snd.buy(); fireworks(b); renderMenu();
  });
  $('assist').addEventListener('click', () => { audio(); snd.click(); save.assist = !save.assist; store(); renderMenu(); });
  $('play').addEventListener('click', () => {
    audio();
    if (!save.own[menuVeh]) return shake($('buyVeh'));
    save.veh = menuVeh; store(); snd.yay();
    wipe(() => { startRun(); showGame(true); });
  });
  $('home').addEventListener('click', e => { e.stopPropagation(); wipe(endRun); });
  $('toHub').addEventListener('click', () => { audio(); snd.click(); wipe(() => window.Hub?.show()); });
}
function endRun() {
  hideFim();
  if (run) {
    const key = run.sid + ':' + run.vid;
    save.best[key] = Math.max(save.best[key] || 0, Math.floor(run.dist));
    store();
  }
  run = null; touches.clear(); recalc();
  if (eng) eng.g.gain.setTargetAtTime(0, ac.currentTime, 0.05);
  showGame(false);
}
function showGame(on) {
  document.body.classList.toggle('playing', on);
  renderMenu();
}

// ================= Laço principal =================
let last = performance.now(), acc = 0, menuT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (run) tick(run, dt); else if (document.body.classList.contains('custom')) drawCustomPreview(dt); else if (document.body.classList.contains('app-colinas')) { menuT += dt; drawVehiclePreview($('preview'), menuVeh, menuT); }
  requestAnimationFrame(frame);
}
function tick(R, dt) {
  R.t += dt; acc += dt;
  let n = 0;
  while (acc >= 1 / 60 && n < 4) { physics(R, 1 / 60); acc -= 1 / 60; n++; }
  if (n === 4) acc = 0;
  const p = R.car.getPosition(), v = R.car.getLinearVelocity();
  while (R.builtTo < p.x + 70) buildChunk(R);
  R.dist = Math.max(R.dist, p.x);
  const look = Math.max(-2, Math.min(4, v.x * 0.35));
  cam.x += (p.x + look - cam.x) * Math.min(1, dt * 3);
  cam.y += (p.y - cam.y) * Math.min(1, dt * 2.5);
  for (const c of R.coins) {
    if (c.got || Math.abs(c.x - p.x) > 2.2) continue;
    if (Math.hypot(c.x - p.x, c.y - p.y) < 1.4) {
      c.got = true; if (R.t - lastCoinT < 1.5) streak++; else streak = 0; lastCoinT = R.t;
      earn(R, c.v); snd.coin(c.v); R.coinsGot++; burst(R, c.x, c.y, 5, ['#ffd23f', '#fff'], 2);
    }
  }
  for (const u of R.knocks.splice(0)) { const q = u.body.getPosition(); u.ghostT = 0.35; R.ghosts.push(u); earn(R, 5); pop(R, q.x, q.y + 0.6, 5, false); snd.pof(); burst(R, q.x, q.y, 6, u.kind === 'hay' ? ['#ffe08a', '#e6b84a'] : ['#fff', '#ffd23f'], 3); }
  // depois de derrubada, a caixa deixa de encostar no carro (nunca fica presa embaixo dele)
  R.ghosts = R.ghosts.filter(u => { u.ghostT -= dt; if (u.ghostT > 0) return true; for (let f = u.body.getFixtureList(); f; f = f.getNext()) f.setFilterData({ groupIndex: 0, categoryBits: 4, maskBits: 0xffff & ~2 }); return false; });
  if (R.obst.length && (R.cleanT = (R.cleanT || 0) + dt) > 1) {
    R.cleanT = 0;
    R.obst = R.obst.filter(u => { const q = u.body.getPosition(); if (q.x < p.x - 45 || q.y < R.surf(q.x) - 8) { R.world.destroyBody(u.body); return false; } return true; });
  }
  for (const c of R.cans) if (!c.got && Math.abs(c.x - p.x) < 1.6 && Math.abs(c.y - p.y) < 2) { c.got = true; R.fuel = R.fuelMax; snd.fuel(); burst(R, c.x, c.y, 12, ['#3ccf5a', '#fff', '#ff5a5f'], 3); }
  R.arches.forEach((a, i) => { if (!a.passed && p.x > a.x) { a.passed = true; const bonus = 50 * (Math.round(a.x / 250)); earn(R, bonus); pop(R, a.x, R.ground(a.x) + 4.2, bonus, true); snd.yay(); burst(R, a.x, R.ground(a.x) + 3.4, 40, ['#ff5a5f', '#ffd23f', '#3ccf5a', '#4fb8ff', '#b57cff'], 6); } });
  if (R.best >= 20 && !R.beatBest && p.x > R.best) { R.beatBest = true; snd.yay(); burst(R, R.best, R.ground(R.best) + 2.5, 30, ['#ffd23f', '#ff8a3d', '#fff'], 5); }
  R.dustT = (R.dustT || 0) - dt;
  if (R.dustT < 0 && (ctl.gas || ctl.back) && R.fuel > 0 && Math.abs(v.x) > 1.5) {
    R.dustT = 0.05;
    R.wheels.forEach((w, i) => { if (!touching(w)) return; const q = w.getPosition(), r = R.vd.wheels[i].r;
      R.parts.push({ x: q.x - Math.sign(v.x) * r * 0.6, y: q.y - r * 0.8, vx: -v.x * 0.15 + (Math.random() - 0.5), vy: 0.8 + Math.random(), life: 0.9, c: R.st.dust, r: 0.1 + Math.random() * 0.08, g: 0.15, grow: 1 }); });
  }
  if (R.landed) { const q = R.car.getPosition(); for (let i = 0; i < 10; i++) R.parts.push({ x: q.x + (Math.random() - 0.5) * 2, y: R.surf(q.x) + 0.1, vx: (Math.random() - 0.5) * 4, vy: Math.random() * 1.5, life: 0.9, c: R.st.dust, r: 0.12 + Math.random() * 0.1, g: 0.3, grow: 1 }); R.landed = false; }
  R.smokeT = (R.smokeT || 0) - dt;
  if (ctl.gas && R.fuel > 0 && R.smokeT < 0) {
    R.smokeT = save.look.rastro === 'arcoiris' ? 0.03 : 0.08; const a = R.car.getAngle(), back = R.vid === 'onibus' ? 1.65 : 1.3;
    spawnTrail(R, p.x - Math.cos(a) * back, p.y - Math.sin(a) * back + 0.05, v.x * 0.3, save.look.rastro);
  }
  for (const q of R.parts) { q.vy -= 9 * q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt * (q.grow ? 1.6 : 0.9); if (q.grow) q.r += dt * 0.35; }
  R.parts = R.parts.filter(q => q.life > 0);
  for (const q of R.pops) { q.life -= dt; q.y += dt * 1.2; }
  R.pops = R.pops.filter(q => q.life > 0);
  // combustível
  const f = R.fuel / R.fuelMax;
  $('fuelBar').style.width = (f * 100) + '%';
  $('fuelBar').style.background = f > 0.5 ? '#3ccf5a' : f > 0.2 ? '#ffd23f' : '#ff5a5f';
  $('fuel').classList.toggle('low', f < 0.2);
  R.lowBeep -= dt; if (f < 0.2 && f > 0 && R.lowBeep < 0) { R.lowBeep = 1.5; snd.low(); }
  $('dist').textContent = Math.max(0, Math.floor(Math.min(R.dist, R.fin))) + ' / ' + R.fin + ' m';
  tickFx(R, dt);
  { const f = Math.max(0, Math.min(1, R.dist / R.fin)), pf = $('progFill'), pc = $('progCar'); if (pf) { pf.style.width = `calc(${f * 100}% - 6px)`; pc.style.left = (f * 100) + '%'; } }
  if (!R.finished && p.x > R.fin) finishLevel(R);
  if (R.finished) { R.finT += dt; if (Math.random() < dt * 6) burst(R, R.fin + 6 + Math.random() * 10, R.ground(R.fin) + 5 + Math.random() * 2, 8, RAINBOW, 3); if (R.finT > 2.4 && !R.fimShown) { R.fimShown = true; showFim(R); } }
  // motor
  if (eng && !save.muted) {
    const w = Math.abs(R.wheels[R.wheels.length - 1].getAngularVelocity()), th = (ctl.gas || ctl.back) && R.fuel > 0 ? 1 : 0, pv = R.vd.pitch;
    const fr = (45 + w * 3.2 + th * 15) * pv;
    eng.o.frequency.setTargetAtTime(fr, ac.currentTime, 0.05); eng.o2.frequency.setTargetAtTime(fr / 2, ac.currentTime, 0.05);
    eng.f.frequency.setTargetAtTime(300 + w * 25 + th * 300, ac.currentTime, 0.08);
    eng.g.gain.setTargetAtTime(R.fuel > 0 ? (th ? 0.07 : 0.025) : 0.0, ac.currentTime, 0.1);
  }
  draw(R);
}

// ================= Personalização (oficina) =================
// Tudo é desenhado no código. Preço em moedas do jogo; os primeiros itens de cada grupo são livres.
const LOOK_CATS = [
  { id: 'veiculo' },
  { id: 'piloto', items: [['urso', 0], ['coelho', 0], ['gato', 0], ['cachorro', 150], ['panda', 200], ['porquinho', 200], ['sapo', 250], ['pinguim', 300], ['macaco', 300], ['leao', 400], ['dino', 500]] },
  { id: 'cor', items: [['padrao', 0], ['vermelho', 0], ['azul', 0], ['amarelo', 0], ['verde', 50], ['laranja', 50], ['rosa', 50], ['roxo', 80], ['celeste', 80], ['branco', 100], ['preto', 150], ['prata', 200], ['dourado', 600], ['arcoiris', 800]] },
  { id: 'adesivo', items: [['nenhum', 0], ['listras', 0], ['bolinhas', 80], ['estrelas', 120], ['coracoes', 120], ['chamas', 200], ['raio', 200], ['xadrez', 250], ['zebra', 300], ['onca', 300], ['letraA', 400]] },
  { id: 'chapeu', items: [['capacete', 0], ['nenhum', 0], ['bone', 0], ['gorro', 100], ['festa', 100], ['flores', 150], ['cowboy', 200], ['pirata', 250], ['cartola', 300], ['coroa', 500], ['unicornio', 600], ['astronauta', 800]] },
  { id: 'oculos', items: [['nenhum', 0], ['sol', 0], ['redondo', 80], ['coracao', 150], ['estrela', 200], ['piloto', 250], ['bigode', 300]] },
  { id: 'roda', items: [['padrao', 0], ['estrela', 0], ['raios', 100], ['rosquinha', 150], ['melancia', 200], ['futebol', 250], ['arcoiris', 300], ['neon', 400], ['dourada', 600]] },
  { id: 'buzina', items: [['bibi', 0], ['pato', 0], ['vaca', 100], ['gato', 150], ['cachorro', 150], ['sino', 200], ['trompete', 250], ['trem', 300], ['boing', 300]] },
  { id: 'rastro', items: [['fumaca', 0], ['nenhum', 0], ['bolhas', 100], ['coracoes', 150], ['estrelas', 200], ['notas', 250], ['flores', 250], ['arcoiris', 500]] },
];
const LOOK_DEFAULT = { piloto: 'urso', cor: 'padrao', adesivo: 'nenhum', chapeu: 'capacete', oculos: 'nenhum', roda: 'padrao', buzina: 'bibi', rastro: 'fumaca' };
save.look = Object.assign({}, LOOK_DEFAULT, save.look || {});
save.items = save.items || {};
for (const c of LOOK_CATS) if (c.items && !c.items.some(([id]) => id === save.look[c.id])) save.look[c.id] = LOOK_DEFAULT[c.id];
const PAINT = { vermelho: '#ff5a5f', azul: '#4f8dff', amarelo: '#ffd23f', verde: '#3ccf5a', laranja: '#ff8a3d', rosa: '#ff8fd6', roxo: '#9b6bff', celeste: '#5fd0f5', branco: '#f4f6fb', preto: '#34343f', prata: '#c3cad6', dourado: '#f2b92c', arcoiris: 'rainbow' };
const RAINBOW = ['#ff5a5f', '#ff8a3d', '#ffd23f', '#3ccf5a', '#4fb8ff', '#9b6bff'];
function paintOf(look, vid) { return look.cor === 'padrao' ? VEHICLES[vid].color : PAINT[look.cor]; }
function lum(hex) { if (hex === 'rainbow') return 0.5; const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; }
function bodyFill(g, k, col, y0, y1) {
  if (col !== 'rainbow') return glossFill(g, col, y0, y1);
  const gr = g.createLinearGradient(-1.5 * k, 0, 1.5 * k, 0);
  RAINBOW.forEach((c, i) => gr.addColorStop(i / (RAINBOW.length - 1), c));
  return gr;
}
function edgeOf(col) { return col === 'rainbow' ? '#6a3fc0' : shade(col, -0.35); }
function heart(g, x, y, s) {
  g.beginPath(); g.moveTo(x, y + s * 0.35);
  g.bezierCurveTo(x - s * 1.1, y - s * 0.35, x - s * 0.45, y - s * 1.05, x, y - s * 0.45);
  g.bezierCurveTo(x + s * 0.45, y - s * 1.05, x + s * 1.1, y - s * 0.35, x, y + s * 0.35); g.closePath();
}
// adesivos: desenhados dentro do contorno da carroceria
function drawSticker(g, k, id, col) {
  if (id === 'nenhum') return;
  const ink = lum(col) > 0.72 ? 'rgba(40,40,60,.75)' : 'rgba(255,255,255,.9)';
  g.save();
  if (id === 'listras') { g.fillStyle = ink; g.fillRect(-1.7 * k, -0.3 * k, 3.4 * k, 0.08 * k); g.fillRect(-1.7 * k, -0.16 * k, 3.4 * k, 0.08 * k); }
  else if (id === 'bolinhas') { g.fillStyle = ink; for (let y = -1.15, r = 0; y < 0.4; y += 0.27, r++) for (let x = -1.7 + (r % 2) * 0.17; x < 1.7; x += 0.34) circ(g, x * k, y * k, 0.07 * k, ink); }
  else if (id === 'estrelas') { for (let i = 0; i < 14; i++) { g.save(); g.translate((-1.5 + hash(i) * 3) * k, (-1.1 + hash(i + 7) * 1.4) * k); g.rotate(hash(i + 3) * 2); starPath(g, (0.08 + hash(i + 9) * 0.07) * k); g.fillStyle = i % 2 ? '#ffd23f' : ink; g.fill(); g.restore(); } }
  else if (id === 'coracoes') { for (let i = 0; i < 12; i++) { heart(g, (-1.5 + hash(i + 2) * 3) * k, (-1.0 + hash(i + 5) * 1.3) * k, (0.09 + hash(i) * 0.05) * k); g.fillStyle = i % 2 ? '#ff5a8a' : ink; g.fill(); } }
  else if (id === 'chamas') {
    for (const [c, sc] of [['#ff5a1f', 1], ['#ffd23f', 0.6]]) {
      g.fillStyle = c; g.beginPath(); g.moveTo(1.5 * k, 0.3 * k); g.lineTo(1.5 * k, -0.05 * k * sc);
      for (let i = 0; i < 4; i++) { const x0 = (1.2 - i * 0.45) * k; g.quadraticCurveTo(x0 + 0.1 * k, -0.28 * k * sc, x0 - 0.35 * k, (-0.32 - i * 0.02) * k * sc); g.quadraticCurveTo(x0 - 0.15 * k, -0.1 * k * sc, x0 - 0.2 * k, 0); }
      g.lineTo(-0.6 * k, 0.3 * k); g.closePath(); g.fill();
    }
  }
  else if (id === 'raio') { g.fillStyle = '#ffd23f'; g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 0.03 * k; g.beginPath(); [[-0.05, -0.42], [-0.55, -0.05], [-0.25, -0.05], [-0.5, 0.25], [0.15, -0.15], [-0.15, -0.15], [0.1, -0.42]].forEach(([x, y], i) => i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k)); g.closePath(); g.fill(); g.stroke(); }
  else if (id === 'xadrez') { for (let x = -1.7, i = 0; x < 1.7; x += 0.14, i++) for (let r = 0; r < 2; r++) { g.fillStyle = (i + r) % 2 ? '#fff' : '#222'; g.fillRect(x * k, (-0.24 + r * 0.14) * k, 0.14 * k + 1, 0.14 * k + 1); } }
  else if (id === 'zebra') { g.strokeStyle = lum(col) > 0.5 ? '#222' : '#fff'; g.lineWidth = 0.09 * k; for (let x = -1.6; x < 1.7; x += 0.32) { g.beginPath(); g.moveTo(x * k, -1.2 * k); g.quadraticCurveTo((x + 0.15) * k, -0.4 * k, (x - 0.05) * k, 0.4 * k); g.stroke(); } }
  else if (id === 'onca') { for (let i = 0; i < 18; i++) { const x = (-1.5 + hash(i * 3) * 3) * k, y = (-1.1 + hash(i * 5) * 1.4) * k, r = (0.07 + hash(i) * 0.05) * k; g.beginPath(); g.arc(x, y, r, 0, TAU); g.lineWidth = r * 0.6; g.strokeStyle = '#5a3210'; g.stroke(); circ(g, x, y, r * 0.55, '#c0772e'); } }
  else if (id === 'letraA') { circ(g, -0.35 * k, -0.12 * k, 0.27 * k, '#fff'); g.fillStyle = '#ff5a5f'; g.font = `900 ${0.42 * k}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A', -0.35 * k, -0.09 * k); }
  g.restore();
}
// pilotos: cabeça com raio 0,3 (vista de lado, olhando para a frente)
function eyes(g, k, dy = 0) { for (const ex of [0.02, 0.2]) { circ(g, k * ex, k * (-0.06 + dy), k * 0.055, '#2b1a0e'); circ(g, k * (ex + 0.018), k * (-0.08 + dy), k * 0.02, '#fff'); } }
function smile(g, k, x = 0.14, y = 0.09, r = 0.07) { g.beginPath(); g.arc(k * x, k * y, k * r, 0.3, Math.PI - 0.6); g.strokeStyle = '#2b1a0e'; g.lineWidth = k * 0.025; g.stroke(); }
function headBall(g, k, col, rx = 0.3, ry = 0.3) { g.beginPath(); g.ellipse(0, 0, k * rx, k * ry, 0, 0, TAU); g.fillStyle = glossFill(g, col, -k * ry, k * ry); g.fill(); g.strokeStyle = shade(col, -0.4); g.lineWidth = k * 0.035; g.stroke(); }
function drawHead(g, k, id) {
  g.lineJoin = 'round'; g.lineCap = 'round';
  const O = c => { g.strokeStyle = shade(c, -0.4); g.lineWidth = k * 0.035; g.stroke(); };
  const blush = () => circ(g, -k * 0.1, k * 0.08, k * 0.05, 'rgba(255,120,120,.45)');
  if (id === 'urso') {
    for (const ex of [-0.24, 0.24]) { circ(g, k * ex, -k * 0.2, k * 0.12, '#c98a4b'); O('#c98a4b'); circ(g, k * ex, -k * 0.2, k * 0.06, '#f3b9a0'); }
    headBall(g, k, '#d99a5b'); circ(g, k * 0.12, k * 0.07, k * 0.13, '#f6dcb8'); eyes(g, k); circ(g, k * 0.21, k * 0.03, k * 0.045, '#2b1a0e'); smile(g, k); blush();
  } else if (id === 'coelho') {
    for (const [ex, a] of [[-0.12, -0.15], [0.08, 0.15]]) { g.save(); g.translate(k * ex, -k * 0.4); g.rotate(a); g.beginPath(); g.ellipse(0, 0, k * 0.08, k * 0.22, 0, 0, TAU); g.fillStyle = '#f4f4f8'; g.fill(); O('#e0e0ea'); g.beginPath(); g.ellipse(0, 0, k * 0.04, k * 0.15, 0, 0, TAU); g.fillStyle = '#ffb3c6'; g.fill(); g.restore(); }
    headBall(g, k, '#f4f4f8'); eyes(g, k); circ(g, k * 0.22, k * 0.04, k * 0.04, '#ff8fb1'); smile(g, k, 0.16); blush();
    g.fillStyle = '#fff'; g.fillRect(k * 0.13, k * 0.12, k * 0.06, k * 0.06);
  } else if (id === 'gato') {
    for (const [ex, d] of [[-0.2, -1], [0.16, 1]]) { g.beginPath(); g.moveTo(k * (ex - 0.1), -k * 0.18); g.lineTo(k * (ex + d * 0.02), -k * 0.42); g.lineTo(k * (ex + 0.12), -k * 0.2); g.closePath(); g.fillStyle = '#ffa94d'; g.fill(); O('#ffa94d'); }
    headBall(g, k, '#ffa94d');
    g.strokeStyle = '#e07b1a'; g.lineWidth = k * 0.04; for (const x of [-0.12, -0.02]) { g.beginPath(); g.moveTo(k * x, -k * 0.28); g.lineTo(k * x, -k * 0.18); g.stroke(); }
    circ(g, k * 0.13, k * 0.08, k * 0.11, '#ffe3c2'); eyes(g, k);
    g.fillStyle = '#ff7aa2'; g.beginPath(); g.moveTo(k * 0.17, k * 0.02); g.lineTo(k * 0.25, k * 0.02); g.lineTo(k * 0.21, k * 0.07); g.fill();
    g.strokeStyle = '#7a4a1c'; g.lineWidth = k * 0.015; for (const dy of [-0.02, 0.04]) { g.beginPath(); g.moveTo(k * 0.25, k * (0.06 + dy)); g.lineTo(k * 0.42, k * (0.03 + dy * 2)); g.stroke(); }
    smile(g, k, 0.16, 0.1, 0.05);
  } else if (id === 'cachorro') {
    headBall(g, k, '#d9a066'); circ(g, k * 0.02, -k * 0.06, k * 0.1, '#fff'); circ(g, k * 0.14, k * 0.08, k * 0.14, '#f3dcc0'); eyes(g, k); circ(g, k * 0.24, k * 0.03, k * 0.06, '#2b1a0e'); smile(g, k, 0.16, 0.11);
    g.save(); g.translate(-k * 0.2, -k * 0.05); g.rotate(0.3); g.beginPath(); g.ellipse(0, 0, k * 0.1, k * 0.2, 0, 0, TAU); g.fillStyle = '#7a4a1c'; g.fill(); g.restore();
    g.fillStyle = '#ff7aa2'; g.beginPath(); g.ellipse(k * 0.16, k * 0.18, k * 0.04, k * 0.06, 0, 0, TAU); g.fill();
  } else if (id === 'panda') {
    for (const ex of [-0.24, 0.22]) circ(g, k * ex, -k * 0.22, k * 0.11, '#2b2b35');
    headBall(g, k, '#f7f7fa');
    for (const ex of [0.02, 0.2]) { g.beginPath(); g.ellipse(k * ex, -k * 0.05, k * 0.07, k * 0.09, 0.4, 0, TAU); g.fillStyle = '#2b2b35'; g.fill(); circ(g, k * (ex + 0.01), -k * 0.07, k * 0.025, '#fff'); }
    circ(g, k * 0.2, k * 0.06, k * 0.04, '#2b2b35'); smile(g, k, 0.15, 0.11, 0.05); blush();
  } else if (id === 'porquinho') {
    for (const ex of [-0.2, 0.14]) { g.beginPath(); g.moveTo(k * (ex - 0.08), -k * 0.2); g.lineTo(k * (ex + 0.02), -k * 0.38); g.lineTo(k * (ex + 0.1), -k * 0.2); g.fillStyle = '#ff9bb8'; g.fill(); }
    headBall(g, k, '#ffb3c6'); eyes(g, k, -0.02);
    g.beginPath(); g.ellipse(k * 0.25, k * 0.05, k * 0.07, k * 0.09, 0, 0, TAU); g.fillStyle = '#ff8fab'; g.fill(); O('#ff8fab');
    circ(g, k * 0.24, k * 0.02, k * 0.018, '#a0405a'); circ(g, k * 0.25, k * 0.08, k * 0.018, '#a0405a'); smile(g, k, 0.1, 0.12, 0.05);
  } else if (id === 'sapo') {
    headBall(g, k, '#6fd36a', 0.33, 0.27);
    for (const ex of [-0.04, 0.18]) { circ(g, k * ex, -k * 0.24, k * 0.1, '#6fd36a'); g.strokeStyle = '#3f9a3c'; g.lineWidth = k * 0.03; g.stroke(); circ(g, k * ex, -k * 0.24, k * 0.065, '#fff'); circ(g, k * (ex + 0.02), -k * 0.24, k * 0.035, '#222'); }
    g.beginPath(); g.arc(k * 0.08, k * 0.02, k * 0.16, 0.2, Math.PI - 0.5); g.strokeStyle = '#2d6b2a'; g.lineWidth = k * 0.03; g.stroke();
    circ(g, -k * 0.12, k * 0.06, k * 0.05, 'rgba(255,140,140,.5)');
  } else if (id === 'pinguim') {
    headBall(g, k, '#2e3140'); g.beginPath(); g.ellipse(k * 0.09, k * 0.04, k * 0.19, k * 0.2, 0, 0, TAU); g.fillStyle = '#fff'; g.fill(); eyes(g, k);
    g.fillStyle = '#ff9f1c'; g.beginPath(); g.moveTo(k * 0.18, k * 0.02); g.lineTo(k * 0.38, k * 0.06); g.lineTo(k * 0.18, k * 0.11); g.closePath(); g.fill(); blush();
  } else if (id === 'macaco') {
    for (const ex of [-0.3, 0.28]) { circ(g, k * ex, 0, k * 0.11, '#a0673a'); circ(g, k * ex, 0, k * 0.06, '#f0c8a0'); }
    headBall(g, k, '#a0673a'); g.beginPath(); g.ellipse(k * 0.1, k * 0.03, k * 0.17, k * 0.2, 0, 0, TAU); g.fillStyle = '#f0c8a0'; g.fill(); eyes(g, k); circ(g, k * 0.2, k * 0.05, k * 0.02, '#5a3210'); smile(g, k, 0.12, 0.1, 0.08);
  } else if (id === 'leao') {
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; circ(g, Math.cos(a) * k * 0.3, Math.sin(a) * k * 0.3, k * 0.11, i % 2 ? '#e8892b' : '#d9731a'); }
    headBall(g, k, '#ffc94d', 0.27, 0.27); circ(g, k * 0.12, k * 0.08, k * 0.11, '#fff0c4'); eyes(g, k); circ(g, k * 0.2, k * 0.04, k * 0.04, '#7a3a10'); smile(g, k, 0.13, 0.1, 0.06);
  } else if (id === 'dino') {
    for (let i = 0; i < 4; i++) { const x = -0.24 + i * 0.13; g.beginPath(); g.moveTo(k * (x - 0.06), -k * 0.24 + i * k * 0.02); g.lineTo(k * x, -k * (0.4 - i * 0.02)); g.lineTo(k * (x + 0.06), -k * 0.26 + i * k * 0.02); g.fillStyle = '#ff9f1c'; g.fill(); }
    headBall(g, k, '#4fc36b', 0.34, 0.28); eyes(g, k, -0.03); circ(g, k * 0.28, -k * 0.02, k * 0.02, '#2d6b2a');
    g.beginPath(); g.arc(k * 0.1, k * 0.04, k * 0.16, 0.25, Math.PI * 0.75); g.strokeStyle = '#2d6b2a'; g.lineWidth = k * 0.03; g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(k * 0.15, k * 0.17); g.lineTo(k * 0.19, k * 0.22); g.lineTo(k * 0.22, k * 0.16); g.fill();
  }
}
function drawGlasses(g, k, id) {
  if (id === 'nenhum') return;
  g.lineJoin = 'round'; g.lineCap = 'round';
  const L = [0.02, 0.2];
  if (id === 'sol') { g.fillStyle = '#1d1d28'; for (const x of L) { rr(g, k * (x - 0.08), -k * 0.12, k * 0.16, k * 0.11, k * 0.04); g.fill(); } g.strokeStyle = '#1d1d28'; g.lineWidth = k * 0.025; g.beginPath(); g.moveTo(k * 0.06, -k * 0.08); g.lineTo(k * 0.16, -k * 0.08); g.moveTo(-k * 0.06, -k * 0.09); g.lineTo(-k * 0.26, -k * 0.1); g.stroke(); g.fillStyle = 'rgba(255,255,255,.4)'; for (const x of L) g.fillRect(k * (x - 0.05), -k * 0.1, k * 0.04, k * 0.03); }
  else if (id === 'redondo') { g.strokeStyle = '#b5651d'; g.lineWidth = k * 0.025; for (const x of L) { g.beginPath(); g.arc(k * x, -k * 0.06, k * 0.08, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(k * 0.1, -k * 0.07); g.lineTo(k * 0.12, -k * 0.07); g.moveTo(-k * 0.06, -k * 0.07); g.lineTo(-k * 0.26, -k * 0.09); g.stroke(); }
  else if (id === 'coracao') { for (const x of L) { heart(g, k * x, -k * 0.05, k * 0.09); g.fillStyle = 'rgba(255,60,120,.85)'; g.fill(); g.strokeStyle = '#d61f69'; g.lineWidth = k * 0.02; g.stroke(); } }
  else if (id === 'estrela') { for (const x of L) { g.save(); g.translate(k * x, -k * 0.06); starPath(g, k * 0.11); g.fillStyle = 'rgba(255,210,63,.85)'; g.fill(); g.strokeStyle = '#e59a00'; g.lineWidth = k * 0.02; g.stroke(); g.restore(); } }
  else if (id === 'piloto') { g.strokeStyle = '#7a4a1c'; g.lineWidth = k * 0.06; g.beginPath(); g.arc(0, -k * 0.02, k * 0.31, Math.PI * 0.95, Math.PI * 1.15); g.stroke(); for (const x of L) { circ(g, k * x, -k * 0.07, k * 0.09, '#8a5a2b'); circ(g, k * x, -k * 0.07, k * 0.065, 'rgba(140,220,255,.9)'); circ(g, k * (x - 0.02), -k * 0.09, k * 0.02, '#fff'); } }
  else if (id === 'bigode') { g.fillStyle = '#5a3210'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(k * 0.2, k * 0.08); g.quadraticCurveTo(k * (0.2 + s * 0.1), k * 0.02, k * (0.2 + s * 0.16), k * 0.1); g.quadraticCurveTo(k * (0.2 + s * 0.08), k * 0.13, k * 0.2, k * 0.1); g.fill(); } }
}
function drawHat(g, k, id) {
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (id === 'capacete') {
    g.beginPath(); g.arc(0, -k * 0.02, k * 0.33, Math.PI * 1.02, Math.PI * 1.98); g.lineTo(k * 0.36, -k * 0.02); g.lineTo(-k * 0.36, -k * 0.02); g.closePath();
    g.fillStyle = glossFill(g, '#ffd23f', -k * 0.35, 0); g.fill(); g.strokeStyle = '#d99a00'; g.lineWidth = k * 0.03; g.stroke();
    g.fillStyle = '#ff5a5f'; g.fillRect(-k * 0.05, -k * 0.34, k * 0.1, k * 0.3);
  } else if (id === 'bone') {
    g.beginPath(); g.arc(0, -k * 0.12, k * 0.27, Math.PI, 0); g.closePath(); g.fillStyle = glossFill(g, '#ff5a5f', -k * 0.4, -k * 0.1); g.fill();
    g.fillStyle = '#d63a40'; rr(g, k * 0.1, -k * 0.16, k * 0.34, k * 0.07, k * 0.03); g.fill(); circ(g, 0, -k * 0.39, k * 0.04, '#d63a40');
  } else if (id === 'gorro') {
    g.beginPath(); g.arc(0, -k * 0.12, k * 0.29, Math.PI, 0); g.closePath(); g.fillStyle = glossFill(g, '#4f8dff', -k * 0.42, -k * 0.1); g.fill();
    g.fillStyle = '#fff'; rr(g, -k * 0.31, -k * 0.18, k * 0.62, k * 0.1, k * 0.05); g.fill(); circ(g, 0, -k * 0.43, k * 0.08, '#fff');
  } else if (id === 'festa') {
    g.save(); g.translate(k * 0.02, -k * 0.24); g.rotate(0.2);
    g.beginPath(); g.moveTo(-k * 0.15, 0); g.lineTo(0, -k * 0.38); g.lineTo(k * 0.15, 0); g.closePath(); g.fillStyle = '#ff8fd6'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) g.fillRect(-k * 0.2, -k * (0.08 + i * 0.12), k * 0.4, k * 0.05); g.restore();
    circ(g, 0, -k * 0.38, k * 0.05, '#4fb8ff'); g.restore();
  } else if (id === 'flores') {
    for (let i = 0; i < 6; i++) { const a = Math.PI * (1.1 + i * 0.16), x = Math.cos(a) * k * 0.3, y = Math.sin(a) * k * 0.3 - k * 0.02, c = ['#ff5a5f', '#ffd23f', '#ff8fd6', '#b57cff'][i % 4];
      for (let j = 0; j < 5; j++) circ(g, x + Math.cos(j * 1.26) * k * 0.045, y + Math.sin(j * 1.26) * k * 0.045, k * 0.04, c); circ(g, x, y, k * 0.03, '#fff3b0'); }
  } else if (id === 'cowboy') {
    g.fillStyle = '#a0673a'; g.beginPath(); g.ellipse(0, -k * 0.22, k * 0.46, k * 0.08, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(-k * 0.22, -k * 0.22); g.quadraticCurveTo(-k * 0.24, -k * 0.5, 0, -k * 0.46); g.quadraticCurveTo(k * 0.24, -k * 0.5, k * 0.22, -k * 0.22); g.fill();
    g.fillStyle = '#5a3210'; g.fillRect(-k * 0.22, -k * 0.3, k * 0.44, k * 0.05);
  } else if (id === 'pirata') {
    g.fillStyle = '#2b2b35'; g.beginPath(); g.moveTo(-k * 0.42, -k * 0.2); g.quadraticCurveTo(0, -k * 0.62, k * 0.42, -k * 0.2); g.quadraticCurveTo(0, -k * 0.3, -k * 0.42, -k * 0.2); g.fill();
    circ(g, 0, -k * 0.36, k * 0.06, '#fff'); g.fillStyle = '#2b2b35'; g.fillRect(-k * 0.03, -k * 0.35, k * 0.02, k * 0.02); g.fillRect(k * 0.01, -k * 0.35, k * 0.02, k * 0.02);
  } else if (id === 'cartola') {
    g.fillStyle = '#2b2b35'; g.beginPath(); g.ellipse(0, -k * 0.24, k * 0.36, k * 0.06, 0, 0, TAU); g.fill();
    rr(g, -k * 0.2, -k * 0.62, k * 0.4, k * 0.4, k * 0.04); g.fill(); g.fillStyle = '#ff5a5f'; g.fillRect(-k * 0.2, -k * 0.34, k * 0.4, k * 0.07);
  } else if (id === 'coroa') {
    g.beginPath(); g.moveTo(-k * 0.24, -k * 0.2); g.lineTo(-k * 0.26, -k * 0.46); g.lineTo(-k * 0.12, -k * 0.34); g.lineTo(0, -k * 0.52); g.lineTo(k * 0.12, -k * 0.34); g.lineTo(k * 0.26, -k * 0.46); g.lineTo(k * 0.24, -k * 0.2); g.closePath();
    g.fillStyle = glossFill(g, '#f2b92c', -k * 0.5, -k * 0.2); g.fill(); g.strokeStyle = '#c98a00'; g.lineWidth = k * 0.025; g.stroke();
    circ(g, 0, -k * 0.28, k * 0.045, '#ff5a5f'); circ(g, -k * 0.15, -k * 0.27, k * 0.035, '#4fb8ff'); circ(g, k * 0.15, -k * 0.27, k * 0.035, '#3ccf5a');
  } else if (id === 'unicornio') {
    g.beginPath(); g.moveTo(k * 0.02, -k * 0.24); g.lineTo(k * 0.16, -k * 0.6); g.lineTo(k * 0.16, -k * 0.2); g.closePath(); g.fillStyle = glossFill(g, '#f2b92c', -k * 0.6, -k * 0.2); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = k * 0.02; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(k * (0.04 + i * 0.03), -k * (0.24 + i * 0.09)); g.lineTo(k * (0.16), -k * (0.28 + i * 0.09)); g.stroke(); }
    RAINBOW.slice(0, 4).forEach((c, i) => circ(g, -k * (0.18 + i * 0.05), -k * (0.24 - i * 0.06), k * 0.07, c));
  } else if (id === 'astronauta') {
    circ(g, 0, 0, k * 0.43, 'rgba(190,235,255,.35)'); g.beginPath(); g.arc(0, 0, k * 0.43, 0, TAU); g.strokeStyle = '#fff'; g.lineWidth = k * 0.05; g.stroke();
    g.beginPath(); g.arc(0, 0, k * 0.34, Math.PI * 1.15, Math.PI * 1.45); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = k * 0.05; g.stroke();
    g.fillStyle = '#e6e9f2'; rr(g, -k * 0.3, k * 0.34, k * 0.6, k * 0.1, k * 0.05); g.fill();
  }
}
function drawPilot(g, k, look) { drawHead(g, k, look.piloto); drawGlasses(g, k, look.oculos); drawHat(g, k, look.chapeu); }
// rodas
function drawHub(g, r, style, vid) {
  if (style === 'padrao') {
    circ(g, 0, 0, r * 0.64, '#555a66'); circ(g, 0, 0, r * 0.58, vid === 'trator' ? '#ffd23f' : '#eef0f6');
    g.fillStyle = vid === 'trator' ? '#e59a00' : '#ffb300'; for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); g.beginPath(); g.arc(r * 0.32, 0, r * 0.12, 0, TAU); g.fill(); }
    circ(g, 0, 0, r * 0.18, '#ff5a5f');
  } else if (style === 'estrela') { circ(g, 0, 0, r * 0.62, '#4f8dff'); starPath(g, r * 0.5); g.fillStyle = '#ffd23f'; g.fill(); circ(g, 0, 0, r * 0.1, '#fff'); }
  else if (style === 'raios') { circ(g, 0, 0, r * 0.62, '#c3cad6'); circ(g, 0, 0, r * 0.52, '#eef0f6'); g.strokeStyle = '#8a93a5'; g.lineWidth = r * 0.07; for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.52, 0); g.stroke(); } circ(g, 0, 0, r * 0.14, '#8a93a5'); }
  else if (style === 'rosquinha') { circ(g, 0, 0, r * 0.62, '#e0a45c'); circ(g, 0, 0, r * 0.55, '#ff8fd6'); for (let i = 0; i < 9; i++) { g.rotate(TAU / 9); g.fillStyle = RAINBOW[i % 6]; g.fillRect(r * (0.3 + (i % 2) * 0.1), -r * 0.03, r * 0.12, r * 0.06); } circ(g, 0, 0, r * 0.2, '#2d2d3a'); }
  else if (style === 'melancia') { circ(g, 0, 0, r * 0.64, '#2fa84f'); circ(g, 0, 0, r * 0.56, '#e9ffe0'); circ(g, 0, 0, r * 0.5, '#ff5a6a'); g.fillStyle = '#2b1a0e'; for (let i = 0; i < 7; i++) { g.rotate(TAU / 7); g.beginPath(); g.ellipse(r * 0.3, 0, r * 0.05, r * 0.025, 0, 0, TAU); g.fill(); } }
  else if (style === 'futebol') { circ(g, 0, 0, r * 0.64, '#fff'); g.fillStyle = '#2b2b35'; g.beginPath(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2); } g.fill(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + Math.PI / 2; circ(g, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.1, '#2b2b35'); } }
  else if (style === 'arcoiris') { RAINBOW.forEach((c, i) => circ(g, 0, 0, r * (0.64 - i * 0.09), c)); circ(g, 0, 0, r * 0.1, '#fff'); }
  else if (style === 'neon') { circ(g, 0, 0, r * 0.64, '#13203a'); g.beginPath(); g.arc(0, 0, r * 0.45, 0, TAU); g.strokeStyle = '#34f5ff'; g.lineWidth = r * 0.12; g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.45, 0, TAU); g.strokeStyle = 'rgba(52,245,255,.35)'; g.lineWidth = r * 0.26; g.stroke(); circ(g, 0, 0, r * 0.12, '#ff4fd8'); }
  else if (style === 'dourada') { circ(g, 0, 0, r * 0.64, '#c98a00'); circ(g, 0, 0, r * 0.56, '#f2b92c'); g.fillStyle = '#fff3b0'; for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.5, -r * 0.08); g.lineTo(r * 0.5, r * 0.08); g.fill(); } circ(g, 0, 0, r * 0.14, '#c98a00'); }
}
// buzinas (sons gerados)
const HORNS = {
  bibi() { for (const t of [0, 0.22]) { tone(420, t, 0.17, 'square', 0.12); tone(530, t, 0.17, 'square', 0.1); } },
  pato() { for (const t of [0, 0.18, 0.36]) tone(620, t, 0.13, 'sawtooth', 0.12, 330); },
  vaca() { tone(170, 0, 0.9, 'sawtooth', 0.14, 115); tone(340, 0, 0.9, 'triangle', 0.05, 230); },
  gato() { tone(520, 0, 0.22, 'triangle', 0.2, 950); tone(950, 0.22, 0.38, 'triangle', 0.2, 480); },
  cachorro() { for (const t of [0, 0.22]) { tone(330, t, 0.1, 'square', 0.14, 170); tone(900, t, 0.04, 'sawtooth', 0.04); } },
  sino() { for (const t of [0, 0.35]) { tone(1320, t, 1.0, 'sine', 0.18); tone(2640, t, 0.5, 'sine', 0.07); tone(1980, t, 0.7, 'sine', 0.05); } },
  trompete() { [[523, 0, 0.12], [659, 0.13, 0.12], [784, 0.26, 0.12], [1047, 0.39, 0.45]].forEach(([n, t, d]) => { tone(n, t, d, 'square', 0.09); tone(n * 2, t, d, 'sawtooth', 0.03); }); },
  trem() { for (const t of [0, 0.5]) for (const n of [440, 554, 659]) tone(n, t, 0.42, 'sawtooth', 0.05); },
  boing() { tone(180, 0, 0.35, 'sine', 0.35, 720); tone(360, 0.05, 0.3, 'triangle', 0.12, 1200); },
};
// rastros
function spawnTrail(R, x, y, vx, id) {
  if (id === 'nenhum') return;
  const base = { x, y, vx: vx - 1 + (Math.random() - 0.5) * 0.6, vy: 0.5 + Math.random() * 0.6, life: 1, g: -0.15, r: 0.13 };
  if (id === 'fumaca') return R.parts.push({ ...base, c: 'rgba(255,255,255,.8)', r: 0.12, g: -0.2, grow: 1 });
  const shapes = { bolhas: 'bubble', coracoes: 'heart', estrelas: 'star', notas: 'note', flores: 'flower', arcoiris: 'dot' };
  const cols = { bolhas: ['rgba(200,240,255,.7)'], coracoes: ['#ff5a8a', '#ff8fd6'], estrelas: ['#ffd23f', '#fff3b0'], notas: ['#9b6bff', '#4f8dff', '#ff5a5f'], flores: ['#ff8fd6', '#ffd23f', '#fff'], arcoiris: RAINBOW };
  R.trailI = (R.trailI || 0) + 1;
  const cl = cols[id];
  R.parts.push({ ...base, shape: shapes[id], c: cl[R.trailI % cl.length], r: id === 'arcoiris' ? 0.16 : 0.14, g: id === 'arcoiris' ? 0 : -0.15, vy: id === 'arcoiris' ? 0 : base.vy, vx: id === 'arcoiris' ? vx * 0.2 : base.vx, spin: Math.random() * 6 });
}
function drawShape(g, q, px, py, r) {
  if (q.shape === 'bubble') { g.beginPath(); g.arc(px, py, r, 0, TAU); g.fillStyle = 'rgba(200,240,255,.35)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = Math.max(1, r * 0.15); g.stroke(); circ(g, px - r * 0.35, py - r * 0.35, r * 0.2, '#fff'); }
  else if (q.shape === 'heart') { heart(g, px, py, r); g.fillStyle = q.c; g.fill(); }
  else if (q.shape === 'note') { g.fillStyle = q.c; g.beginPath(); g.ellipse(px, py, r * 0.55, r * 0.4, -0.4, 0, TAU); g.fill(); g.fillRect(px + r * 0.4, py - r * 1.5, r * 0.15, r * 1.5); g.fillRect(px + r * 0.4, py - r * 1.5, r * 0.6, r * 0.2); }
  else if (q.shape === 'flower') { for (let j = 0; j < 5; j++) circ(g, px + Math.cos(j * 1.26 + q.spin) * r * 0.6, py + Math.sin(j * 1.26 + q.spin) * r * 0.6, r * 0.45, q.c); circ(g, px, py, r * 0.35, '#ffb300'); }
  else if (q.shape === 'star') { g.save(); g.translate(px, py); g.rotate(q.spin + q.life * 3); starPath(g, r * 1.2); g.fillStyle = q.c; g.fill(); g.restore(); }
  else circ(g, px, py, r, q.c);
}

// ---- tela da oficina ----
let cTab = 'veiculo', cT = 0;
function catItems(cat) { return cat === 'veiculo' ? VEH_ORDER.map(v => [v, VEHICLES[v].price]) : LOOK_CATS.find(c => c.id === cat).items; }
function owns(cat, id) { if (cat === 'veiculo') return !!save.own[id]; const it = catItems(cat).find(x => x[0] === id); return !it || it[1] === 0 || !!save.items[cat + ':' + id]; }
function equipped(cat, id) { return cat === 'veiculo' ? save.veh === id : save.look[cat] === id; }
function equip(cat, id) { if (cat === 'veiculo') { save.veh = id; menuVeh = id; } else save.look[cat] = id; store(); }
function fitCanvas(cv) { const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth || 80, h = cv.clientHeight || 80; if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; }
function drawCarAt(g, cx, cy, k, vid, look, t = 0, gasOn = false) {
  g.save(); g.translate(cx, cy);
  drawBody(g, vid, k, t, gasOn, look);
  for (const wh of VEHICLES[vid].wheels) drawWheelAt(g, wh.x * k, -wh.y * k, wh.r * k, t * 2, vid, look.roda);
  g.restore();
}
function drawItemIcon(cv, cat, id) {
  const [g, w, h] = fitCanvas(cv), look = Object.assign({}, save.look), vid = save.veh;
  if (cat === 'veiculo') { const k = Math.min(w / 3.6, h / 2.8); drawCarAt(g, w / 2, h * 0.6, k, id, look); return; }
  if (cat === 'cor' || cat === 'adesivo') { look[cat] = id; const k = Math.min(w / 3.6, h / 2.8); drawCarAt(g, w / 2, h * 0.6, k, vid, look); return; }
  if (cat === 'roda') { g.save(); g.translate(w / 2, h / 2); const r = Math.min(w, h) * 0.38; circ(g, 0, 0, r, '#2d2d3a'); g.fillStyle = '#1c1c26'; for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.fillRect(r * 0.84, -r * 0.09, r * 0.2, r * 0.18); } drawHub(g, r, id, vid); g.restore(); return; }
  if (cat === 'piloto' || cat === 'chapeu' || cat === 'oculos') { look[cat] = id; if (cat === 'piloto') { look.chapeu = 'nenhum'; look.oculos = 'nenhum'; } if (cat === 'oculos') look.chapeu = 'nenhum'; const k = Math.min(w, h) * (cat === 'chapeu' ? 0.95 : cat === 'oculos' ? 1.25 : 1.15), cy = cat === 'chapeu' ? 0.64 : cat === 'oculos' ? 0.62 : 0.56; g.save(); g.translate(w / 2 - k * (cat === 'oculos' ? 0.1 : 0.04), h * cy); drawPilot(g, k, look); g.restore(); return; }
  if (cat === 'buzina') {
    g.save(); g.translate(w / 2, h / 2); const k = Math.min(w, h);
    const heads = { gato: 'gato', cachorro: 'cachorro' };
    if (heads[id]) { drawHead(g, k * 1.05, heads[id]); }
    else if (id === 'pato') { circ(g, 0, 0, k * 0.3, '#ffd23f'); g.fillStyle = '#ff9f1c'; g.beginPath(); g.ellipse(k * 0.3, k * 0.05, k * 0.16, k * 0.07, 0, 0, TAU); g.fill(); eyes(g, k * 1.1, -0.02); }
    else if (id === 'vaca') { circ(g, 0, 0, k * 0.3, '#fff'); circ(g, -k * 0.12, -k * 0.12, k * 0.09, '#2b2b35'); circ(g, k * 0.15, -k * 0.16, k * 0.06, '#2b2b35'); g.fillStyle = '#ffb3c6'; g.beginPath(); g.ellipse(k * 0.1, k * 0.14, k * 0.18, k * 0.11, 0, 0, TAU); g.fill(); eyes(g, k, -0.02); }
    else if (id === 'sino') { g.fillStyle = '#f2b92c'; g.beginPath(); g.moveTo(-k * 0.28, k * 0.18); g.quadraticCurveTo(-k * 0.22, -k * 0.3, 0, -k * 0.3); g.quadraticCurveTo(k * 0.22, -k * 0.3, k * 0.28, k * 0.18); g.closePath(); g.fill(); circ(g, 0, k * 0.24, k * 0.07, '#c98a00'); }
    else if (id === 'trompete') { g.fillStyle = '#f2b92c'; g.fillRect(-k * 0.3, -k * 0.05, k * 0.4, k * 0.1); g.beginPath(); g.moveTo(k * 0.1, -k * 0.05); g.lineTo(k * 0.32, -k * 0.2); g.lineTo(k * 0.32, k * 0.2); g.lineTo(k * 0.1, k * 0.05); g.fill(); for (let i = 0; i < 3; i++) g.fillRect(-k * (0.18 - i * 0.08), -k * 0.15, k * 0.04, k * 0.1); }
    else if (id === 'trem') { g.fillStyle = '#ff5a5f'; rr(g, -k * 0.28, -k * 0.2, k * 0.56, k * 0.4, k * 0.08); g.fill(); g.fillStyle = '#bfeaff'; rr(g, -k * 0.18, -k * 0.13, k * 0.36, k * 0.14, k * 0.04); g.fill(); circ(g, -k * 0.15, k * 0.1, k * 0.05, '#fff7a8'); circ(g, k * 0.15, k * 0.1, k * 0.05, '#fff7a8'); g.fillStyle = '#555'; g.fillRect(-k * 0.05, -k * 0.34, k * 0.1, k * 0.14); }
    else if (id === 'boing') { g.strokeStyle = '#4f8dff'; g.lineWidth = k * 0.06; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo((i % 2 ? 1 : -1) * k * 0.16, k * (0.24 - i * 0.08)); g.stroke(); circ(g, 0, -k * 0.3, k * 0.1, '#ff5a5f'); }
    else { g.fillStyle = '#ff5a5f'; g.beginPath(); g.moveTo(-k * 0.3, -k * 0.08); g.lineTo(-k * 0.12, -k * 0.08); g.lineTo(k * 0.18, -k * 0.26); g.lineTo(k * 0.18, k * 0.26); g.lineTo(-k * 0.12, k * 0.08); g.lineTo(-k * 0.3, k * 0.08); g.closePath(); g.fill(); g.strokeStyle = '#ff5a5f'; g.lineWidth = k * 0.05; g.beginPath(); g.arc(k * 0.2, 0, k * 0.16, -0.8, 0.8); g.stroke(); }
    g.restore(); return;
  }
  if (cat === 'rastro') {
    if (id === 'nenhum') { g.strokeStyle = '#ccc'; g.lineWidth = 4; g.beginPath(); g.arc(w / 2, h / 2, Math.min(w, h) * 0.28, 0, TAU); g.moveTo(w * 0.32, h * 0.68); g.lineTo(w * 0.68, h * 0.32); g.stroke(); return; }
    for (let i = 0; i < 4; i++) {
      const fake = { parts: [], trailI: i }; spawnTrail(fake, 0, 0, 0, id); const q = fake.parts[0]; q.spin = i; q.life = 1;
      const px = w * (0.2 + i * 0.2), py = h * (0.6 - Math.sin(i * 1.3) * 0.15), r = Math.min(w, h) * (0.08 + i * 0.015);
      if (id === 'fumaca') circ(g, px, py, r, 'rgba(200,210,225,.9)'); else drawShape(g, q, px, py, r);
    }
  }
}
function lookIcon(cat) { return { veiculo: ['veiculo', save.veh], piloto: ['piloto', save.look.piloto], cor: ['cor', 'arcoiris'], adesivo: ['adesivo', 'estrelas'], chapeu: ['chapeu', 'coroa'], oculos: ['oculos', 'sol'], roda: ['roda', 'estrela'], buzina: ['buzina', 'bibi'], rastro: ['rastro', 'coracoes'] }[cat]; }
function renderCustom() {
  $('custCoins').textContent = fmt(save.coins);
  $('ctabs').innerHTML = LOOK_CATS.map(c => `<button class="ctab ${c.id === cTab ? 'sel' : ''}" data-c="${c.id}" aria-label="${c.id}"><canvas></canvas></button>`).join('');
  $('ctabs').querySelectorAll('.ctab').forEach(b => { const [cat, id] = lookIcon(b.dataset.c); drawItemIcon(b.querySelector('canvas'), cat, id); });
  $('cgrid').innerHTML = catItems(cTab).map(([id, p]) => {
    const own = owns(cTab, id), eq = equipped(cTab, id);
    return `<button class="citem ${eq ? 'eq' : ''} ${own ? '' : save.coins >= p ? 'can' : 'lock'}" data-i="${id}" aria-label="${id}"><canvas></canvas>${own ? '' : `<span class="price">${coinSvg}${fmt(p)}</span>`}</button>`;
  }).join('');
  $('cgrid').querySelectorAll('.citem').forEach(b => drawItemIcon(b.querySelector('canvas'), cTab, b.dataset.i));
}
function openCustom() { cTab = cTab || 'veiculo'; document.body.classList.add('custom'); renderCustom(); }
function closeCustom() { document.body.classList.remove('custom'); menuVeh = save.veh; renderMenu(); }
function buildCustom() {
  $('ctabs').addEventListener('click', e => { const b = e.target.closest('.ctab'); if (!b) return; audio(); snd.click(); cTab = b.dataset.c; renderCustom(); $('cgrid').scrollTop = 0; });
  $('cgrid').addEventListener('click', e => {
    const b = e.target.closest('.citem'); if (!b) return; audio();
    const id = b.dataset.i, it = catItems(cTab).find(x => x[0] === id);
    if (!owns(cTab, id)) {
      if (save.coins < it[1]) return shake(b);
      save.coins -= it[1]; if (cTab === 'veiculo') save.own[id] = true; else save.items[cTab + ':' + id] = true; snd.buy(); fireworks(b);
    } else snd.click();
    equip(cTab, id);
    if (cTab === 'buzina') HORNS[id]();
    if (cTab === 'piloto') tone(880, 0.05, 0.12, 'sine', 0.15, 1320);
    cT = 0; renderCustom();
  });
  $('cprev').addEventListener('click', () => { audio(); HORNS[save.look.buzina]?.(); cT = 0.001; });
  $('cdice').addEventListener('click', () => {
    audio();
    for (const c of LOOK_CATS) { const own = catItems(c.id).filter(([id]) => owns(c.id, id)); const pick = own[(Math.random() * own.length) | 0][0]; equip(c.id, pick); }
    snd.yay(); fireworks($('cprev')); cT = 0; renderCustom();
  });
  $('cback').addEventListener('click', () => { audio(); snd.click(); wipe(closeCustom); });
  $('toCustom').addEventListener('click', () => { audio(); snd.click(); wipe(openCustom); });
  $('preview').addEventListener('click', () => { audio(); snd.click(); wipe(openCustom); });
}
function drawCustomPreview(dt) {
  cT += dt;
  const cv = $('cprev'), [g, w, h] = fitCanvas(cv), k = Math.min(w / 3.9, h / 3.0);
  // chão com holofote
  const sp = g.createRadialGradient(w / 2, h * 0.78, 0, w / 2, h * 0.78, w * 0.5); sp.addColorStop(0, 'rgba(255,255,255,.75)'); sp.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sp; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(w / 2, h * 0.62 + k * 0.95, k * 1.5, k * 0.13, 0, 0, TAU); g.fill();
  const jump = cT < 0.6 ? Math.sin(cT / 0.6 * Math.PI) * k * 0.35 : Math.abs(Math.sin(cT * 2.5)) * k * 0.03;
  drawCarAt(g, w / 2, h * 0.62 - jump, k, save.veh, save.look, cT, true);
  // rastro de exemplo
  const fake = { parts: [] };
  for (let i = 0; i < 5; i++) { spawnTrail(fake, 0, 0, 0, save.look.rastro); const q = fake.parts[fake.parts.length - 1]; if (!q) break; q.spin = i + cT; const px = w / 2 - k * (1.5 + i * 0.35) , py = h * 0.62 - k * (0.1 + Math.sin(cT * 3 + i) * 0.12) - jump * 0.5; if (save.look.rastro === 'fumaca') circ(g, px, py, k * (0.1 + i * 0.03), 'rgba(255,255,255,.85)'); else drawShape(g, q, px, py, k * 0.12); }
}

// ================= Fases: chegada, tela de fim e seleção =================
function drawFinish(R) {
  const x = R.fin, px = sx(x), gy = R.ground(x), py = sy(gy), k = S;
  if (px < -6 * k || px > W + 6 * k) return;
  // postes
  for (const s of [-1, 1]) { ctx.fillStyle = '#fff'; rr(ctx, px + s * 2.4 * k - 0.12 * k, py - 3.6 * k, 0.24 * k, 3.6 * k, 0.08 * k); ctx.fill(); ctx.strokeStyle = '#ccd'; ctx.lineWidth = 2; ctx.stroke(); }
  // faixa xadrez que balança
  const wv = Math.sin(R.t * 4) * 0.08 * k;
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) {
    ctx.fillStyle = (i + j) % 2 ? '#222' : '#fff';
    const xx = px - 2.4 * k + i * 0.4 * k, yy = py - 3.6 * k + j * 0.35 * k + Math.sin(R.t * 4 + i * 0.6) * 0.08 * k;
    ctx.fillRect(xx, yy, 0.4 * k + 1, 0.35 * k + 1);
  }
  // bandeirinhas e balões
  for (const s of [-1, 1]) {
    const fx = px + s * 2.4 * k; ctx.fillStyle = s < 0 ? '#ff5a5f' : '#3ccf5a';
    ctx.beginPath(); ctx.moveTo(fx, py - 4.4 * k); ctx.lineTo(fx + 0.9 * k, py - 4.15 * k + wv); ctx.lineTo(fx, py - 3.9 * k); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(fx - 0.04 * k, py - 4.4 * k, 0.08 * k, 0.8 * k);
    for (let b = 0; b < 3; b++) { const bx = fx + s * (0.5 + b * 0.35) * k, by = py - (4.6 + b * 0.3) * k + Math.sin(R.t * 2 + b + s) * 0.15 * k; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(fx, py - 3.6 * k); ctx.lineTo(bx, by + 0.35 * k); ctx.stroke(); ctx.beginPath(); ctx.ellipse(bx, by, 0.28 * k, 0.35 * k, 0, 0, TAU); ctx.fillStyle = RAINBOW[(b * 2 + (s > 0 ? 1 : 0)) % 6]; ctx.fill(); circ(ctx, bx - 0.08 * k, by - 0.12 * k, 0.06 * k, 'rgba(255,255,255,.6)'); }
  }
  // torcida de bichinhos
  const fans = ['coelho', 'gato', 'panda', 'porquinho', 'sapo', 'leao'];
  fans.forEach((f, i) => {
    const fx2 = x + 3.2 + i * 1.1, hop = R.finished ? Math.abs(Math.sin(R.t * 8 + i)) * 0.6 : Math.abs(Math.sin(R.t * 3 + i)) * 0.15;
    ctx.save(); ctx.translate(sx(fx2), sy(R.ground(fx2) + 0.55 + hop)); ctx.scale(-1, 1); drawHead(ctx, k * 1.3, f); ctx.restore();
  });
}
// coisas animadas no céu e na água
function tickFx(R, dt) {
  const F = R.fx, moon = R.st.deco === 'lua';
  F.nextBird -= dt; F.nextBal -= dt; F.nextUfo -= dt; F.nextShoot -= dt; F.nextFish -= dt;
  if (!moon && F.nextBird < 0) { F.nextBird = 7 + Math.random() * 8; const n = 3 + ((Math.random() * 3) | 0), y = H * (0.12 + Math.random() * 0.25), dir = Math.random() < 0.7 ? -1 : 1; for (let i = 0; i < n; i++) F.birds.push({ x: dir < 0 ? W + 40 + i * 30 : -40 - i * 30, y: y + (i % 2) * 14 + i * 6, v: dir * (60 + Math.random() * 20), ph: Math.random() * 6 }); }
  if (!moon && R.st.deco !== 'neve' && !F.balloon && F.nextBal < 0) F.balloon = { x: W + 80, y: H * (0.18 + Math.random() * 0.15), c: ['#ff5a5f', '#ff8a3d', '#ffd23f', '#3ccf5a', '#9b6bff', '#ff8fd6'][(Math.random() * 6) | 0] };
  if (moon && !F.ufo && F.nextUfo < 0) F.ufo = { x: -80, y: H * (0.15 + Math.random() * 0.15), t: 0 };
  if (moon && F.nextShoot < 0) { F.nextShoot = 1.5 + Math.random() * 3; F.shoot.push({ x: Math.random() * W, y: Math.random() * H * 0.3, life: 1 }); }
  if (F.nextFish < 0 && R.st.deco !== 'lua') { F.nextFish = 1.6 + Math.random() * 2; for (const b of R.bridges) { const p = R.car.getPosition(); if (Math.abs((b.ft.l + b.ft.r) / 2 - p.x) < 25) { const x = b.ft.l + 1.5 + Math.random() * (b.ft.r - b.ft.l - 3); F.fish.push({ x, y0: R.ground.line(b.ft, x) - b.ft.depth + 1.3, t: 0, c: ['#ff8a3d', '#ffd23f', '#ff5a8a'][(Math.random() * 3) | 0], dir: Math.random() < 0.5 ? -1 : 1 }); } } }
  for (const b of F.birds) { b.x += b.v * dt; b.ph += dt * 10; }
  F.birds = F.birds.filter(b => b.x > -80 && b.x < W + 200);
  if (F.balloon) { F.balloon.x -= dt * 18; if (F.balloon.x < -100) { F.balloon = null; F.nextBal = 15 + Math.random() * 15; } }
  if (F.ufo) { F.ufo.t += dt; F.ufo.x += dt * 70; if (F.ufo.x > W + 100) { F.ufo = null; F.nextUfo = 10 + Math.random() * 10; } }
  for (const s of F.shoot) s.life -= dt * 1.5; F.shoot = F.shoot.filter(s => s.life > 0);
  for (const f of F.fish) f.t += dt; F.fish = F.fish.filter(f => f.t < 1.1);
}
function drawSkyFx(R) {
  const F = R.fx;
  for (const s of F.shoot) { const L = 80 * (1 - s.life), x = s.x + L, y = s.y + L * 0.5; const g = ctx.createLinearGradient(x, y, x - 60, y - 30); g.addColorStop(0, `rgba(255,255,255,${s.life})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 60, y - 30); ctx.stroke(); }
  if (F.ufo) { const u = F.ufo, x = u.x, y = u.y + Math.sin(u.t * 3) * 8;
    ctx.fillStyle = 'rgba(160,255,200,.18)'; ctx.beginPath(); ctx.moveTo(x - 14, y + 8); ctx.lineTo(x + 14, y + 8); ctx.lineTo(x + 40, y + 120); ctx.lineTo(x - 40, y + 120); ctx.fill();
    ctx.fillStyle = 'rgba(190,235,255,.85)'; ctx.beginPath(); ctx.arc(x, y - 4, 16, Math.PI, 0); ctx.fill(); ctx.save(); ctx.translate(x, y - 6); drawHead(ctx, 22, 'sapo'); ctx.restore();
    ctx.fillStyle = '#c3cad6'; ctx.beginPath(); ctx.ellipse(x, y + 2, 38, 11, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 5; i++) circ(ctx, x - 28 + i * 14, y + 4, 3.5, Math.floor(u.t * 6 + i) % 2 ? '#ffd23f' : '#ff5a8a'); }
  if (F.balloon) { const b = F.balloon, y = b.y + Math.sin(R.t) * 6, r = Math.min(W, H) * 0.06;
    ctx.beginPath(); ctx.ellipse(b.x, y, r, r * 1.15, 0, 0, TAU); ctx.fillStyle = b.c; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.ellipse(b.x, y, r, r * 1.15, 0, 0, TAU); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(b.x - r * 0.3, y - r * 1.2, r * 0.6, r * 2.4); ctx.restore();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(b.x - r * 0.6, y + r * 0.9); ctx.lineTo(b.x - r * 0.25, y + r * 1.6); ctx.moveTo(b.x + r * 0.6, y + r * 0.9); ctx.lineTo(b.x + r * 0.25, y + r * 1.6); ctx.stroke();
    ctx.fillStyle = '#a0673a'; rr(ctx, b.x - r * 0.28, y + r * 1.55, r * 0.56, r * 0.4, r * 0.08); ctx.fill(); ctx.save(); ctx.translate(b.x, y + r * 1.45); drawHead(ctx, r * 0.9, 'macaco'); ctx.restore(); }
  for (const b of F.birds) { const w = Math.sin(b.ph) * 7, s = R.st.deco === 'praia' ? '#fff' : '#2b2b35'; ctx.strokeStyle = s; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(b.x - 11, b.y - w); ctx.quadraticCurveTo(b.x - 5, b.y - 6 - w * 0.3, b.x, b.y); ctx.quadraticCurveTo(b.x + 5, b.y - 6 - w * 0.3, b.x + 11, b.y - w); ctx.stroke(); }
}
function drawWorldFx(R, x0, x1) {
  const F = R.fx;
  for (const b of F.bfly) { if (b.x < x0 || b.x > x1) continue; const t = R.t + b.ph, x = b.x + Math.sin(t * 0.7) * 1.5, y = R.ground(b.x) + 1.0 + Math.sin(t * 1.3) * 0.4, px = sx(x), py = sy(y), fl = Math.abs(Math.sin(t * 14)), k = S * 0.18;
    ctx.fillStyle = b.c; ctx.beginPath(); ctx.ellipse(px - k * 0.5 * fl, py, k * 0.6 * fl + 1, k * 0.8, -0.3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(px + k * 0.5 * fl, py, k * 0.6 * fl + 1, k * 0.8, 0.3, 0, TAU); ctx.fill(); ctx.fillStyle = '#2b2b35'; ctx.fillRect(px - 1, py - k * 0.6, 2, k * 1.2); }
  for (const f of F.fish) { const t = f.t / 1.1, x = f.x + f.dir * t * 1.5, y = f.y0 + Math.sin(t * Math.PI) * 2.2, px = sx(x), py = sy(y), k = S * 0.3;
    ctx.save(); ctx.translate(px, py); ctx.rotate(f.dir * (t - 0.5) * 2.2); ctx.scale(f.dir, 1); ctx.fillStyle = f.c; ctx.beginPath(); ctx.ellipse(0, 0, k, k * 0.55, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-k * 0.8, 0); ctx.lineTo(-k * 1.4, -k * 0.5); ctx.lineTo(-k * 1.4, k * 0.5); ctx.fill(); circ(ctx, k * 0.45, -k * 0.12, k * 0.12, '#fff'); circ(ctx, k * 0.5, -k * 0.12, k * 0.06, '#222'); ctx.restore();
    if (f.t < 0.08 || f.t > 1.0) for (let i = 0; i < 3; i++) R.parts.push({ x, y: f.y0 + 0.1, vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 2, life: 0.6, c: 'rgba(255,255,255,.9)', r: 0.08, g: 0.6 }); }
}

// ---- tela de fim de fase (criada aqui para não mexer no index.html) ----
function ensureLevelUI() {
  if ($('fim')) return;
  const css = document.createElement('style');
  css.textContent = `
#fim{position:fixed;inset:0;z-index:12;display:none;place-items:center;background:rgba(20,40,90,.35);backdrop-filter:blur(2px)}
#fim.show{display:grid;animation:fadein .3s}
#fimBox{background:#fff;border-radius:34px;padding:18px 26px 22px;display:grid;justify-items:center;gap:12px;box-shadow:0 10px 0 rgba(0,0,0,.18);border:6px solid #ffd23f;animation:popin .45s cubic-bezier(.3,1.6,.5,1) both;max-width:92vw}
#fimStars{display:flex;gap:8px}
#fimStars svg{width:clamp(54px,15vmin,84px);height:clamp(54px,15vmin,84px);opacity:.25;transform:scale(.6);transition:transform .35s cubic-bezier(.3,1.8,.5,1),opacity .2s}
#fimStars svg.on{opacity:1;transform:scale(1)}
#fimCoins{display:flex;align-items:center;gap:8px;font-weight:900;font-size:clamp(24px,7vmin,40px);color:#c46a00}
#fimCoins svg{width:1.2em;height:1.2em}
#fimBtns{display:flex;gap:clamp(12px,4vmin,26px);align-items:end}
.fb{display:grid;justify-items:center;gap:4px;font-weight:900;font-size:clamp(14px,3.6vmin,19px);color:#444}
.fb i{width:clamp(74px,20vmin,112px);height:clamp(74px,20vmin,112px);border-radius:50%;display:grid;place-items:center;border:5px solid #fff;box-shadow:0 7px 0 rgba(0,0,0,.2)}
.fb svg{width:56%;height:56%}
.fb:active i{transform:translateY(5px);box-shadow:0 2px 0 rgba(0,0,0,.2)}
#fbNext i{background:#3ccf5a;animation:beat 1.1s infinite;width:clamp(90px,25vmin,136px);height:clamp(90px,25vmin,136px)}
#fbAgain i{background:#4fb8ff}
#fbHome i{background:#ffb3c6;width:clamp(58px,15vmin,80px);height:clamp(58px,15vmin,80px)}
#lvlRow{display:flex;gap:clamp(6px,2vmin,12px);justify-content:center;flex-wrap:wrap}
.lv{width:clamp(46px,12vmin,64px);height:clamp(46px,12vmin,64px);border-radius:50%;background:#fff;border:4px solid #fff;box-shadow:0 4px 0 rgba(0,0,0,.15);display:grid;place-items:center;position:relative;font-weight:900;font-size:clamp(18px,5vmin,28px);color:#2a6bd1}
.lv.sel{background:#ffd23f;color:#7a4a00;transform:scale(1.12)}
.lv.lock{background:#e6e6ee;color:#aaa}
.lv svg.lock{width:50%;height:50%}
.lv .st{position:absolute;bottom:-10px;left:50%;transform:translateX(-50%);display:flex;gap:1px}
.lv .st svg{width:13px;height:13px}
#mright{grid-template-rows:minmax(0,1fr) auto auto !important}
#prog{position:relative;width:clamp(110px,30vmin,200px);height:16px;border-radius:10px;background:rgba(255,255,255,.88);margin-top:2px}
#progFill{position:absolute;left:3px;top:3px;bottom:3px;border-radius:7px;background:linear-gradient(90deg,#ffd23f,#3ccf5a);width:0}
#progCar{position:absolute;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:#ff5a5f;border:3px solid #fff;left:0}
#progFlag{position:absolute;right:-6px;top:-10px;width:22px;height:30px}
@media (prefers-reduced-motion:reduce){#fbNext i,#fimBox{animation:none}}`;
  document.head.appendChild(css);
  const star = '<svg viewBox="-12 -12 24 24"><path d="M0,-11L3.2,-3.6L11,-3.4L4.9,1.6L6.8,9.4L0,5L-6.8,9.4L-4.9,1.6L-11,-3.4L-3.2,-3.6Z" fill="#ffd23f" stroke="#e59a00" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  const fim = document.createElement('div'); fim.id = 'fim';
  fim.innerHTML = `<div id="fimBox"><div id="fimStars">${star}${star}${star}</div><div id="fimCoins">${coinSvg}<span id="fimN">0</span></div>
  <div id="fimBtns"><button class="fb" id="fbHome" aria-label="Garagem"><i><svg viewBox="0 0 32 32"><path d="M4 15L16 5l12 10" fill="none" stroke="#e8524a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 14v13h16V14" fill="#ffefd0" stroke="#e8524a" stroke-width="3" stroke-linejoin="round"/></svg></i>Garagem</button>
  <button class="fb" id="fbAgain" aria-label="Jogar novamente"><i><svg viewBox="0 0 32 32"><path d="M25 16a9 9 0 1 1-3-6.7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M24 4v7h-7" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></i>Jogar novamente</button>
  <button class="fb" id="fbNext" aria-label="Próxima"><i><svg viewBox="0 0 32 32"><path d="M10 6l13 10-13 10z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg></i>Próxima</button></div></div>`;
  document.body.appendChild(fim);
  const lv = document.createElement('div'); lv.id = 'lvlRow';
  $('mright').insertBefore(lv, $('play'));
  const pg = document.createElement('div'); pg.id = 'prog';
  pg.innerHTML = '<div id="progFill"></div><svg id="progFlag" viewBox="0 0 22 30"><rect x="2" y="2" width="2.5" height="27" fill="#555"/><path d="M4.5 3h15v10h-15z" fill="#fff"/><path d="M4.5 3h4v5h-4zM12.5 3h4v5h-4zM8.5 8h4v5h-4zM16.5 8h3v5h-3z" fill="#222"/></svg><div id="progCar"></div>';
  $('hud').appendChild(pg);
  lv.addEventListener('click', e => { const b = e.target.closest('.lv'); if (!b) return; audio(); const n = +b.dataset.n; if (n > save.lv[save.stage]) return shake(b); snd.click(); save.curLv[save.stage] = n; store(); renderLevels(); });
  $('fbAgain').addEventListener('click', () => { audio(); snd.click(); hideFim(); wipe(() => { startRun(); showGame(true); }); });
  $('fbNext').addEventListener('click', () => { audio(); snd.yay(); hideFim(); wipe(() => { goNext(); startRun(); showGame(true); }); });
  $('fbHome').addEventListener('click', () => { audio(); snd.click(); hideFim(); wipe(endRun); });
}
function renderLevels() {
  const row = $('lvlRow'); if (!row) return;
  const sid = save.stage, open = save.lv[sid], cur = save.curLv[sid];
  const mini = on => `<svg viewBox="-12 -12 24 24"><path d="M0,-11L3.2,-3.6L11,-3.4L4.9,1.6L6.8,9.4L0,5L-6.8,9.4L-4.9,1.6L-11,-3.4L-3.2,-3.6Z" fill="${on ? '#ffd23f' : '#ddd'}" stroke="${on ? '#e59a00' : '#bbb'}" stroke-width="2"/></svg>`;
  row.innerHTML = LEVELS.map((_, i) => { const n = i + 1, st = save.stars[sid + ':' + n] || 0, lock = n > open;
    return `<button class="lv ${n === cur ? 'sel' : ''} ${lock ? 'lock' : ''}" data-n="${n}" aria-label="Fase ${n}">${lock ? LOCK : n}${st ? `<span class="st">${mini(st >= 1)}${mini(st >= 2)}${mini(st >= 3)}</span>` : ''}</button>`; }).join('');
}
function goNext() {
  const sid = save.stage, n = save.curLv[sid];
  if (n < NLV) { save.curLv[sid] = n + 1; }
  else { const i = STAGE_ORDER.indexOf(sid), ns = STAGE_ORDER[(i + 1) % STAGE_ORDER.length]; save.stage = ns; save.curLv[ns] = 1; }
  store();
}
function finishLevel(R) {
  R.finished = true; R.finT = 0; touches.clear(); recalc();
  const bonus = 50 + 25 * R.lvl; earn(R, bonus); pop(R, R.fin, R.ground(R.fin) + 4.5, bonus, true);
  const frac = R.coinsTotal ? R.coinsGot / R.coinsTotal : 1, stars = frac >= 0.7 ? 3 : frac >= 0.35 ? 2 : 1;
  R.stars = stars;
  const key = R.sid + ':' + R.lvl; save.stars[key] = Math.max(save.stars[key] || 0, stars);
  if (R.lvl < NLV) save.lv[R.sid] = Math.max(save.lv[R.sid], R.lvl + 1);
  store(); snd.yay(); setTimeout(() => snd.yay(), 350);
  for (let i = 0; i < 3; i++) burst(R, R.fin + (i - 1) * 2, R.ground(R.fin) + 4, 30, RAINBOW, 7);
}
function showFim(R) {
  ensureLevelUI();
  $('fimN').textContent = '+' + fmt(R.earned);
  const svgs = $('fimStars').querySelectorAll('svg'); svgs.forEach(s => s.classList.remove('on'));
  $('fim').classList.add('show');
  svgs.forEach((s, i) => { if (i < R.stars) setTimeout(() => { s.classList.add('on'); tone(660 + i * 220, 0, 0.25, 'triangle', 0.25); tone(990 + i * 330, 0.08, 0.3, 'sine', 0.15); }, 350 + i * 380); });
}
function hideFim() { $('fim')?.classList.remove('show'); }

// ================= Início =================
buildMenu();
buildCustom();
renderMenu();
window.Colinas = { open() { menuVeh = save.veh; document.body.classList.add('app-colinas'); renderMenu(); requestAnimationFrame(() => $('stagesRow').querySelectorAll('.stg').forEach(b => drawStageThumb(b.querySelector('canvas'), b.dataset.s))); }, close() { endRun(); document.body.classList.remove('app-colinas', 'custom'); }, audio, tone, click: () => snd.click(), no: () => snd.no(), yay: () => snd.yay() };
window.__vrum = { get run() { return run; }, save, ctl, startRun, endRun, VEHICLES, STAGES, drawItemIcon, drawCarAt, LOOK_CATS, catItems, openCustom, renderCustom, drawCustomPreview };
function start() { const l = $('load'); if (l) l.remove(); requestAnimationFrame(t => { last = t; frame(t); }); }
window.claude?.hot?.snapshot?.(() => ({}));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start();

}
