// Aventura do Arthas: Bolhas.
// Bolhas coloridas sobem pela tela com bichinhos, frutas e formas dentro.
// Tocar estoura a bolha: som de "pop", confete, e o que estava dentro faz algo engraçado.
// Sem pontos, sem tempo, sem perder. Tudo desenhado em código, som gerado no aparelho.
(function () {
'use strict';
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ================= Cores (com nome falado) =================
const COLORS = [
  { c: '#ff4d4d', m: 'vermelho', f: 'vermelha' },
  { c: '#4f8dff', m: 'azul', f: 'azul' },
  { c: '#ffd23f', m: 'amarelo', f: 'amarela' },
  { c: '#3ccf5a', m: 'verde', f: 'verde' },
  { c: '#b57cff', m: 'roxo', f: 'roxa' },
  { c: '#ff9f1c', m: 'laranja', f: 'laranja' },
  { c: '#ff7eb6', m: 'rosa', f: 'rosa' },
];
const RIMS = ['#7fd0ff', '#ff9ad5', '#ffe37a', '#9ef0a8', '#c9a6ff', '#ffc38a', '#8fe8ff'];
function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgba(hex, a) { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; }

// ================= Desenhos (unidade: cabe num círculo de raio 1) =================
let g = null; // contexto atual
function C(x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); }
function E(x, y, rx, ry, fill, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fillStyle = fill; g.fill(); }
function P(pts, fill) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = fill; g.fill(); }
function L(w, col) { g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function eye(x, y, s, blink) {
  if (blink) { g.beginPath(); g.moveTo(x - s, y); g.quadraticCurveTo(x, y + s * 0.7, x + s, y); L(s * 0.45, '#2d2d3a'); return; }
  C(x, y, s, '#fff'); C(x + s * 0.12, y + s * 0.12, s * 0.62, '#2d2d3a'); C(x + s * 0.32, y - s * 0.12, s * 0.22, '#fff');
}
function eyes(y, dx, s, blink) { eye(-dx, y, s, blink); eye(dx, y, s, blink); }
function smile(x, y, w, col = '#2d2d3a', open) {
  g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y + w * 1.1, x + w, y);
  if (open) { g.closePath(); g.fillStyle = col; g.fill(); E(x, y + w * 0.45, w * 0.45, w * 0.22, '#ff6f8a'); }
  else L(w * 0.32, col);
}
function cheeks(y, dx, s) { C(-dx, y, s, 'rgba(255,110,150,.45)'); C(dx, y, s, 'rgba(255,110,150,.45)'); }
function face(y, s, blink, open) { eyes(y, s * 1.3, s * 0.55, blink); smile(0, y + s * 0.9, s * 0.6, '#2d2d3a', open); cheeks(y + s * 0.75, s * 1.9, s * 0.35); }

const ANIMALS = {
  vaca(b, o) {
    E(-0.74, -0.34, 0.3, 0.15, '#f1f1f4', -0.5); E(0.74, -0.34, 0.3, 0.15, '#f1f1f4', 0.5);
    E(-0.74, -0.34, 0.17, 0.07, '#ffb3c6', -0.5); E(0.74, -0.34, 0.17, 0.07, '#ffb3c6', 0.5);
    E(-0.34, -0.74, 0.09, 0.2, '#f3d9a4', -0.45); E(0.34, -0.74, 0.09, 0.2, '#f3d9a4', 0.45);
    E(0, -0.04, 0.6, 0.7, '#ffffff'); g.lineWidth = 0.05; g.strokeStyle = '#d6d6e0'; g.stroke();
    E(-0.3, -0.4, 0.18, 0.13, '#34343e', 0.3); E(0.36, -0.08, 0.12, 0.18, '#34343e', -0.2);
    E(0, 0.38, 0.5, 0.31, '#ffb3c6'); E(-0.18, 0.34, 0.06, 0.09, '#d4628a'); E(0.18, 0.34, 0.06, 0.09, '#d4628a');
    if (o) E(0, 0.55, 0.16, 0.08, '#8a2e4a');
    eyes(-0.12, 0.22, 0.13, b);
  },
  porco(b, o) {
    P([-0.62, -0.38, -0.6, -0.9, -0.2, -0.6], '#ff8fb0'); P([0.62, -0.38, 0.6, -0.9, 0.2, -0.6], '#ff8fb0');
    C(0, 0.02, 0.72, '#ffb3c6');
    E(0, 0.24, 0.3, 0.21, '#ff8fb0'); E(-0.1, 0.24, 0.05, 0.08, '#c4507a'); E(0.1, 0.24, 0.05, 0.08, '#c4507a');
    eyes(-0.18, 0.28, 0.12, b); cheeks(0.12, 0.48, 0.1);
    smile(0, 0.52, o ? 0.16 : 0.12, '#c4507a', o);
  },
  pato(b, o) {
    C(0, -0.06, 0.68, '#ffd93f');
    E(-0.06, -0.78, 0.08, 0.16, '#ffd93f', -0.4); E(0.08, -0.8, 0.07, 0.14, '#ffd93f', 0.3);
    E(0, o ? 0.42 : 0.38, 0.36, 0.11, '#f07a10'); E(0, 0.28, 0.42, 0.13, '#ff9a2e');
    eyes(-0.22, 0.26, 0.13, b); cheeks(0.08, 0.46, 0.09);
  },
  gato(b, o) {
    P([-0.66, -0.2, -0.6, -0.86, -0.16, -0.56], '#ff9a3d'); P([0.66, -0.2, 0.6, -0.86, 0.16, -0.56], '#ff9a3d');
    P([-0.55, -0.3, -0.52, -0.7, -0.27, -0.52], '#ffb3c6'); P([0.55, -0.3, 0.52, -0.7, 0.27, -0.52], '#ffb3c6');
    E(0, 0.06, 0.72, 0.6, '#ffa94d');
    g.beginPath(); g.moveTo(-0.14, -0.5); g.lineTo(-0.1, -0.3); g.moveTo(0, -0.54); g.lineTo(0, -0.32); g.moveTo(0.14, -0.5); g.lineTo(0.1, -0.3); L(0.06, '#e07a1f');
    eyes(-0.06, 0.28, 0.14, b);
    P([-0.08, 0.16, 0.08, 0.16, 0, 0.25], '#ff6f8a');
    if (o) { E(0, 0.38, 0.1, 0.1, '#8a2e4a'); }
    else { g.beginPath(); g.moveTo(-0.16, 0.3); g.quadraticCurveTo(-0.08, 0.4, 0, 0.27); g.quadraticCurveTo(0.08, 0.4, 0.16, 0.3); L(0.045, '#2d2d3a'); }
    g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * 0.24, 0.2); g.lineTo(s * 0.7, 0.12); g.moveTo(s * 0.24, 0.27); g.lineTo(s * 0.7, 0.32); } L(0.03, '#7a4a20');
  },
  cachorro(b, o) {
    E(0, 0, 0.6, 0.66, '#d39a5c');
    E(-0.62, 0.05, 0.2, 0.44, '#8a5a2e', 0.35); E(0.62, 0.05, 0.2, 0.44, '#8a5a2e', -0.35);
    E(0.28, -0.3, 0.2, 0.17, '#b07a40');
    E(0, 0.34, 0.34, 0.26, '#f3dcb5');
    if (o) E(0, 0.6, 0.1, 0.15, '#ff6f8a');
    E(0, 0.2, 0.13, 0.09, '#2d2d3a');
    smile(0, 0.36, 0.12);
    eyes(-0.14, 0.24, 0.13, b);
  },
  ovelha(b, o) {
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; C(Math.cos(a) * 0.6, Math.sin(a) * 0.56 - 0.02, 0.26, '#f6f4ee'); }
    C(0, 0, 0.6, '#ffffff');
    E(-0.46, 0.04, 0.18, 0.08, '#5a4a4a', 0.35); E(0.46, 0.04, 0.18, 0.08, '#5a4a4a', -0.35);
    E(0, 0.12, 0.34, 0.44, '#5a4a4a');
    C(-0.12, -0.3, 0.13, '#fff'); C(0.1, -0.33, 0.14, '#fff'); C(0, -0.22, 0.12, '#fff');
    eyes(0.04, 0.15, 0.1, b);
    E(0, o ? 0.36 : 0.34, 0.09, o ? 0.08 : 0.04, o ? '#2d2020' : '#3a2a2a');
  },
  sapo(b, o) {
    C(-0.38, -0.44, 0.27, '#4fc351'); C(0.38, -0.44, 0.27, '#4fc351');
    E(0, 0.08, 0.8, 0.56, '#5bd35d');
    E(0, 0.3, 0.5, 0.24, '#a8ee8c');
    eye(-0.38, -0.46, 0.17, b); eye(0.38, -0.46, 0.17, b);
    C(-0.1, -0.08, 0.03, '#2a7a2e'); C(0.1, -0.08, 0.03, '#2a7a2e');
    smile(0, 0.08, 0.42, '#2a7a2e', o); cheeks(0.12, 0.55, 0.1);
  },
  pintinho(b, o) {
    E(-0.66, 0.2, 0.2, 0.12, '#ffd21f', 0.5); E(0.66, 0.2, 0.2, 0.12, '#ffd21f', -0.5);
    C(0, 0.04, 0.68, '#ffe45c');
    E(-0.06, -0.72, 0.07, 0.15, '#ffd21f', -0.5); E(0.07, -0.74, 0.06, 0.13, '#ffd21f', 0.5);
    eyes(-0.12, 0.24, 0.12, b); cheeks(0.12, 0.44, 0.09);
    if (o) { P([-0.13, 0.12, 0.13, 0.12, 0, 0.24], '#ff9a2e'); P([-0.11, 0.3, 0.11, 0.3, 0, 0.4], '#f07a10'); }
    else P([-0.13, 0.13, 0.13, 0.13, 0, 0.33], '#ff9a2e');
  },
};

const FRUITS = {
  maca(b, o) {
    g.beginPath(); g.moveTo(0, -0.42); g.bezierCurveTo(-0.5, -0.78, -1, -0.3, -0.78, 0.22); g.bezierCurveTo(-0.6, 0.72, -0.2, 0.86, 0, 0.72);
    g.bezierCurveTo(0.2, 0.86, 0.6, 0.72, 0.78, 0.22); g.bezierCurveTo(1, -0.3, 0.5, -0.78, 0, -0.42); g.fillStyle = '#ff4747'; g.fill();
    E(-0.42, -0.2, 0.12, 0.22, 'rgba(255,255,255,.45)', 0.4);
    g.beginPath(); g.moveTo(0, -0.42); g.quadraticCurveTo(0.04, -0.7, 0.14, -0.86); L(0.08, '#7a4a20');
    E(0.32, -0.7, 0.2, 0.09, '#3ccf5a', -0.5);
    face(0.04, 0.2, b, o);
  },
  banana(b, o) {
    g.beginPath(); g.moveTo(-0.86, -0.5); g.quadraticCurveTo(-0.35, 1.15, 0.86, -0.12); g.quadraticCurveTo(0.92, 0.0, 0.84, 0.08);
    g.quadraticCurveTo(-0.12, -0.2, -0.64, -0.58); g.closePath(); g.fillStyle = '#ffe14d'; g.fill();
    g.beginPath(); g.moveTo(-0.72, -0.4); g.quadraticCurveTo(-0.28, 0.9, 0.8, -0.06); L(0.06, '#f0c020');
    C(-0.78, -0.56, 0.08, '#7a5a20'); C(0.88, -0.06, 0.06, '#7a5a20');
    eyes(0.06, 0.17, 0.1, b); smile(0.02, 0.2, 0.1, '#2d2d3a', o);
  },
  morango(b, o) {
    g.beginPath(); g.moveTo(0, 0.86); g.bezierCurveTo(-0.95, 0.35, -0.82, -0.56, 0, -0.44); g.bezierCurveTo(0.82, -0.56, 0.95, 0.35, 0, 0.86); g.fillStyle = '#ff3b5c'; g.fill();
    for (const [x, y] of [[-0.45, -0.18], [0.45, -0.18], [-0.52, 0.18], [0.52, 0.18], [-0.28, 0.5], [0.28, 0.5], [0, 0.66], [-0.15, -0.3], [0.15, -0.3]]) E(x, y, 0.035, 0.055, '#ffe37a');
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.55; E(Math.cos(a) * 0.2, -0.5 + Math.sin(a) * 0.12 + 0.06, 0.2, 0.08, '#3ccf5a', a); }
    C(0, -0.56, 0.08, '#2fa84f');
    face(0.04, 0.18, b, o);
  },
  laranja(b, o) {
    C(0, 0.08, 0.72, '#ff9f1c');
    for (const [x, y] of [[-0.4, -0.2], [0.42, -0.1], [-0.3, 0.45], [0.36, 0.42], [0.1, -0.4]]) C(x, y, 0.03, '#e07f00');
    E(-0.36, -0.2, 0.12, 0.2, 'rgba(255,255,255,.35)', 0.5);
    E(0.2, -0.68, 0.22, 0.1, '#3ccf5a', -0.4); C(0, -0.62, 0.06, '#7a4a20');
    face(0.08, 0.2, b, o);
  },
  uva(b, o) {
    g.beginPath(); g.moveTo(0, -0.58); g.quadraticCurveTo(0.05, -0.8, 0.2, -0.88); L(0.08, '#7a4a20');
    E(0.3, -0.7, 0.2, 0.09, '#3ccf5a', -0.4);
    const pts = [[-0.44, -0.34], [0, -0.38], [0.44, -0.34], [-0.24, 0.02], [0.24, 0.02], [-0.5, 0.02], [0.5, 0.02], [0, 0.36], [-0.3, 0.38], [0.3, 0.38], [0, 0.0], [0, 0.7], [-0.2, 0.66], [0.2, 0.66]];
    for (const [x, y] of pts) { C(x, y, 0.24, '#8e44d8'); C(x - 0.07, y - 0.08, 0.06, 'rgba(255,255,255,.5)'); }
    face(0.02, 0.16, b, o);
  },
  melancia(b, o) {
    g.beginPath(); g.moveTo(-0.9, -0.2); g.arc(0, -0.2, 0.9, Math.PI, 0, true); g.closePath(); g.fillStyle = '#2fa84f'; g.fill();
    g.beginPath(); g.moveTo(-0.8, -0.2); g.arc(0, -0.2, 0.8, Math.PI, 0, true); g.closePath(); g.fillStyle = '#c8f59a'; g.fill();
    g.beginPath(); g.moveTo(-0.72, -0.2); g.arc(0, -0.2, 0.72, Math.PI, 0, true); g.closePath(); g.fillStyle = '#ff4d6d'; g.fill();
    for (const [x, y] of [[-0.45, 0.02], [0.45, 0.02], [-0.22, 0.3], [0.22, 0.3], [0, 0.42]]) E(x, y, 0.04, 0.07, '#2d2d3a', x * 0.6);
    eyes(-0.06, 0.2, 0.1, b); smile(0, 0.08, 0.1, '#2d2d3a', o);
  },
};

function starPath(R, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r : R; g.lineTo(Math.cos(a) * k, Math.sin(a) * k + 0.06); } g.closePath(); }
function heartPath() { g.beginPath(); g.moveTo(0, 0.8); g.bezierCurveTo(-1.1, 0.05, -0.62, -0.9, 0, -0.38); g.bezierCurveTo(0.62, -0.9, 1.1, 0.05, 0, 0.8); }
function rrect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const SHAPES = {
  estrela(col, b, o) { starPath(0.92, 0.42); g.fillStyle = col; g.fill(); g.lineWidth = 0.1; g.strokeStyle = col; g.lineJoin = 'round'; g.stroke(); face(0.08, 0.17, b, o); },
  coracao(col, b, o) { heartPath(); g.fillStyle = col; g.fill(); face(-0.02, 0.2, b, o); },
  circulo(col, b, o) { C(0, 0, 0.76, col); face(-0.02, 0.22, b, o); },
  triangulo(col, b, o) { g.beginPath(); g.moveTo(0, -0.7); g.lineTo(0.74, 0.58); g.lineTo(-0.74, 0.58); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = 0.2; g.strokeStyle = col; g.lineJoin = 'round'; g.stroke(); face(0.18, 0.18, b, o); },
  quadrado(col, b, o) { rrect(-0.66, -0.66, 1.32, 1.32, 0.22); g.fillStyle = col; g.fill(); face(-0.02, 0.22, b, o); },
};
const SHAPE_NAME = { estrela: ['estrela', 'f'], coracao: ['coração', 'm'], circulo: ['bola', 'f'], triangulo: ['triângulo', 'm'], quadrado: ['quadrado', 'm'] };
const ANIMAL_NAME = { vaca: 'vaca', porco: 'porquinho', pato: 'patinho', gato: 'gatinho', cachorro: 'cachorrinho', ovelha: 'ovelha', sapo: 'sapinho', pintinho: 'pintinho' };
const FRUIT_NAME = { maca: 'maçã', banana: 'banana', morango: 'morango', laranja: 'laranja', uva: 'uva', melancia: 'melancia' };

function drawItem(ctx, it, size, blink, open) {
  g = ctx; g.save(); g.scale(size, size);
  if (it.kind === 'animal') ANIMALS[it.id](blink, open);
  else if (it.kind === 'fruit') FRUITS[it.id](blink, open);
  else if (it.kind === 'shape') SHAPES[it.id](it.color.c, blink, open);
  else if (it.kind === 'rainbow') { starPath(0.92, 0.42); const gr = g.createLinearGradient(0, -0.9, 0, 0.9); ['#ff4d4d', '#ff9f1c', '#ffd23f', '#3ccf5a', '#4f8dff', '#b57cff'].forEach((c, i) => gr.addColorStop(i / 5, c)); g.fillStyle = gr; g.fill(); g.lineWidth = 0.1; g.strokeStyle = '#fff'; g.stroke(); face(0.08, 0.17, blink, open); }
  g.restore();
}

// ================= Som =================
let ac = null, master = null, noiseBuf = null;
const MUTE_KEY = 'arthas-colinas-v1';
function muted() { try { return !!JSON.parse(localStorage.getItem(MUTE_KEY) || '{}').muted; } catch (e) { return false; } }
function audio() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(master); s.start(0);
  } catch (e) { ac = null; }
}
const live = () => ac && !muted();
// Uma voz: oscilador com curva de altura, filtro, vibrato e tremor opcionais.
function voice(o) {
  if (!live()) return;
  const t = ac.currentTime + (o.t || 0), dur = o.dur;
  const osc = ac.createOscillator(); osc.type = o.type || 'sine';
  const pts = o.f; osc.frequency.setValueAtTime(pts[0][1], t);
  for (let i = 1; i < pts.length; i++) osc.frequency.linearRampToValueAtTime(pts[i][1], t + pts[i][0]);
  let node = osc;
  if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + 0.1); }
  if (o.filt) {
    const f = ac.createBiquadFilter(); f.type = o.filt[0]; f.Q.value = o.filt[2] || 1;
    const fp = Array.isArray(o.filt[1]) ? o.filt[1] : [[0, o.filt[1]]];
    f.frequency.setValueAtTime(fp[0][1], t); for (let i = 1; i < fp.length; i++) f.frequency.linearRampToValueAtTime(fp[i][1], t + fp[i][0]);
    node.connect(f); node = f;
  }
  const env = ac.createGain(), vol = o.vol || 0.3, at = o.at || 0.02;
  env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(vol, t + at);
  env.gain.setValueAtTime(vol, t + Math.max(at, dur - (o.rel || 0.08))); env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  node.connect(env); node = env;
  if (o.am) { const a = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); a.gain.value = 1 - o.am[1] / 2; l.frequency.value = o.am[0]; lg.gain.value = o.am[1] / 2; l.connect(lg); lg.connect(a.gain); node.connect(a); node = a; l.start(t); l.stop(t + dur + 0.1); }
  node.connect(master); osc.start(t); osc.stop(t + dur + 0.1);
}
function noise(t0, dur, freq, q, vol, type = 'bandpass') {
  if (!live()) return;
  const t = ac.currentTime + t0, s = ac.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = rnd(0.8, 1.2);
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const e = ac.createGain(); e.gain.setValueAtTime(vol, t); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(e); e.connect(master); s.start(t, rnd(0, 0.5)); s.stop(t + dur + 0.05);
}
const note = (f, t, d, type = 'triangle', vol = 0.2, f2) => voice({ type, f: f2 ? [[0, f], [d, f2]] : [[0, f]], dur: d, vol, t, at: 0.01, rel: d * 0.7 });
const SND = {
  pop(k = 1) {
    noise(0, 0.06, rnd(1400, 2400) / k, 1.2, 0.6);
    voice({ type: 'sine', f: [[0, rnd(420, 560) / k], [0.07, rnd(1100, 1500) / k]], dur: 0.09, vol: 0.32, at: 0.004, rel: 0.06 });
    noise(0, 0.02, 5000, 0.8, 0.25, 'highpass');
  },
  bloop() { voice({ type: 'sine', f: [[0, 260], [0.12, 700]], dur: 0.14, vol: 0.16, at: 0.01, rel: 0.1 }); },
  vaca() { voice({ type: 'sawtooth', f: [[0, 150], [0.25, 165], [1.0, 112]], dur: 1.1, vol: 0.5, at: 0.12, rel: 0.3, filt: ['lowpass', [[0, 350], [0.3, 950], [1.0, 450]], 6], vib: [5, 3] }); },
  porco() { for (const t of [0, 0.26, 0.5]) voice({ t, type: 'square', f: [[0, 290], [0.17, 190]], dur: 0.19, vol: 0.3, filt: ['bandpass', 850, 3], am: [38, 0.9] }); },
  pato() { for (const [i, t] of [0, 0.2, 0.4].entries()) voice({ t, type: 'sawtooth', f: [[0, 520 - i * 20], [0.14, 400]], dur: 0.16, vol: 0.4, filt: ['bandpass', 1300, 5], at: 0.01 }); },
  gato() { voice({ type: 'sawtooth', f: [[0, 430], [0.22, 760], [0.75, 470]], dur: 0.8, vol: 0.32, at: 0.06, rel: 0.25, filt: ['bandpass', [[0, 800], [0.25, 1900], [0.8, 900]], 3], vib: [6, 9] }); },
  cachorro() { for (const t of [0, 0.32]) { noise(t, 0.12, 600, 1, 0.35); voice({ t, type: 'sawtooth', f: [[0, 340], [0.13, 170]], dur: 0.16, vol: 0.5, filt: ['lowpass', 900, 2], at: 0.005 }); } },
  ovelha() { voice({ type: 'sawtooth', f: [[0, 350], [0.8, 315]], dur: 0.9, vol: 0.4, at: 0.05, rel: 0.2, filt: ['bandpass', 1100, 2], am: [22, 0.8] }); },
  sapo() { for (const t of [0, 0.22]) voice({ t, type: 'square', f: [[0, 170], [0.05, 270], [0.13, 150]], dur: 0.15, vol: 0.3, filt: ['lowpass', 1300, 2], am: [60, 0.9], at: 0.01 }); },
  pintinho() { for (const t of [0, 0.17, 0.34]) voice({ t, type: 'sine', f: [[0, 2300], [0.07, 3300], [0.12, 2600]], dur: 0.13, vol: 0.2, at: 0.01, rel: 0.05 }); },
  fruit() { for (const t of [0, 0.16, 0.32]) noise(t, 0.05, 2200, 0.7, 0.35); note(784, 0.45, 0.16); note(1047, 0.58, 0.28); },
  shape(i) { const base = [523, 587, 659, 698, 784, 880, 988][i % 7]; [1, 1.25, 1.5, 2].forEach((m, k) => note(base * m, k * 0.08, 0.22, 'triangle', 0.18)); },
  rainbow() { [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((n, i) => note(n, i * 0.08, 0.28, i % 2 ? 'sine' : 'triangle', 0.2)); },
  click() { note(880, 0, 0.06, 'sine', 0.15); },
};

// Fala o nome (cor, bicho, fruta) em português, com voz alegre. Só se o aparelho tiver voz em português.
const SS = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
let ptVoice = null, sayT = 0, speechOk = false;
function findVoice() {
  if (!SS) return;
  const vs = SS.getVoices() || [];
  ptVoice = vs.find(v => /^pt[-_]BR/i.test(v.lang)) || vs.find(v => /^pt/i.test(v.lang)) || null;
  speechOk = vs.length === 0 || !!ptVoice; // lista vazia: deixa o aparelho escolher pela língua
}
if (SS) { findVoice(); try { SS.addEventListener('voiceschanged', findVoice); } catch (e) {} }
let speechUnlocked = false;
function unlockSpeech() {
  if (!SS || speechUnlocked) return; speechUnlocked = true;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'pt-BR'; SS.speak(u); } catch (e) {}
}
function say(text, delay) {
  if (!SS) return;
  clearTimeout(sayT);
  sayT = setTimeout(() => {
    if (muted() || !open_) return; findVoice(); if (!speechOk) return;
    try {
      SS.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'pt-BR'; if (ptVoice) u.voice = ptVoice;
      u.rate = 0.92; u.pitch = 1.35; u.volume = 1; SS.speak(u);
    } catch (e) {}
  }, delay);
}

// ================= Tela =================
const ID = 'bolhas';
let root, cv, ctx, bg, W = 0, H = 0, DPR = 1, S = 100;
let open_ = false, raf = 0, last = 0, T = 0;
let bubbles = [], pets = [], parts = [], rings = [], floaters = [];
let deck = [], spawnT = 0, pops = 0, rainbowDue = false, lastTouch = 0, nextRainbowAt = 10;

const CSS = `
#${ID}{position:fixed;inset:0;z-index:12;display:none;touch-action:none;overflow:hidden;background:#8fd8ff}
#${ID}.on{display:block;animation:bolhasIn .35s}
@keyframes bolhasIn{from{opacity:0;transform:scale(1.03)}}
#${ID} canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#${ID} .bbtn{position:absolute;top:calc(12px + env(safe-area-inset-top));width:clamp(58px,15vmin,84px);height:clamp(58px,15vmin,84px);border-radius:50%;background:rgba(255,255,255,.92);border:4px solid #fff;display:grid;place-items:center;box-shadow:0 6px 0 rgba(0,0,0,.16);z-index:2;touch-action:manipulation;cursor:pointer;padding:0}
#${ID} .bbtn svg{width:62%;height:62%;pointer-events:none}
#${ID} .bbtn:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.16)}
#${ID}Home{left:calc(14px + env(safe-area-inset-left))}
#${ID}Mute{right:calc(14px + env(safe-area-inset-right))}
`;
const HOME_SVG = '<svg viewBox="0 0 32 32"><path d="M4 15L16 5l12 10" fill="none" stroke="#e8524a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 14v13h16V14" fill="#ffefd0" stroke="#e8524a" stroke-width="3" stroke-linejoin="round"/><rect x="13" y="19" width="6" height="8" fill="#9b6a3c"/></svg>';
const MUTE_SVG = '<svg viewBox="0 0 32 32"><path d="M4 12h6l8-6v20l-8-6H4z" fill="#333"/><path class="bw" d="M22 11c2 1.5 3 3 3 5s-1 3.5-3 5" fill="none" stroke="#333" stroke-width="3" stroke-linecap="round"/><path class="bx" d="M21 12l8 8M29 12l-8 8" stroke="#333" stroke-width="3" stroke-linecap="round"/></svg>';

function build() {
  if (root) return;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  root = document.createElement('div'); root.id = ID;
  cv = document.createElement('canvas'); root.appendChild(cv);
  const home = document.createElement('button'); home.className = 'bbtn'; home.id = ID + 'Home'; home.setAttribute('aria-label', 'Casinha'); home.innerHTML = HOME_SVG;
  const mute = document.createElement('button'); mute.className = 'bbtn'; mute.id = ID + 'Mute'; mute.setAttribute('aria-label', 'Som'); mute.innerHTML = MUTE_SVG;
  root.appendChild(home); root.appendChild(mute);
  document.body.appendChild(root);
  ctx = cv.getContext('2d');
  bg = document.createElement('canvas');
  home.addEventListener('pointerdown', e => e.stopPropagation());
  mute.addEventListener('pointerdown', e => e.stopPropagation());
  home.addEventListener('click', e => {
    e.stopPropagation(); audio(); SND.click();
    const go = () => (window.Hub ? window.Hub.show() : close());
    (window.wipe || (f => f()))(go);
  });
  mute.addEventListener('click', e => {
    e.stopPropagation(); audio();
    const m1 = document.getElementById('mute1');
    if (m1) m1.click();
    else { let s = {}; try { s = JSON.parse(localStorage.getItem(MUTE_KEY) || '{}'); } catch (x) {} s.muted = !s.muted; try { localStorage.setItem(MUTE_KEY, JSON.stringify(s)); } catch (x) {} }
    if (muted() && SS) SS.cancel();
    muteIcon(); SND.click();
  });
  cv.addEventListener('pointerdown', onDown, { passive: false });
  addEventListener('resize', () => { if (open_) resize(); });
}
function muteIcon() {
  if (!root) return; const m = muted();
  root.querySelector('.bw').style.display = m ? 'none' : '';
  root.querySelector('.bx').style.display = m ? '' : 'none';
}

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = window.innerWidth; H = window.innerHeight; S = Math.min(W, H);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  bg.width = cv.width; bg.height = cv.height;
  drawBg();
}

// Fundo: céu claro, raios de sol, morrinhos com flores. Desenhado uma vez por tamanho de tela.
function drawBg() {
  const b = bg.getContext('2d'); b.setTransform(DPR, 0, 0, DPR, 0, 0);
  const gr = b.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#6cc8ff'); gr.addColorStop(0.6, '#bdeaff'); gr.addColorStop(1, '#e6f8ff');
  b.fillStyle = gr; b.fillRect(0, 0, W, H);
  const sx = W * 0.82, sy = H * 0.14;
  b.save(); b.translate(sx, sy); b.globalAlpha = 0.18; b.fillStyle = '#fff';
  for (let i = 0; i < 12; i++) { b.rotate(TAU / 12); b.beginPath(); b.moveTo(0, 0); b.lineTo(Math.max(W, H), -S * 0.08); b.lineTo(Math.max(W, H), S * 0.08); b.closePath(); b.fill(); }
  b.restore();
  const sg = b.createRadialGradient(sx, sy, 0, sx, sy, S * 0.2); sg.addColorStop(0, 'rgba(255,240,170,.9)'); sg.addColorStop(1, 'rgba(255,240,170,0)');
  b.fillStyle = sg; b.beginPath(); b.arc(sx, sy, S * 0.2, 0, TAU); b.fill();
  b.fillStyle = '#ffe14d'; b.beginPath(); b.arc(sx, sy, S * 0.07, 0, TAU); b.fill();
  for (const [cx, cy, k] of [[0.18, 0.16, 1], [0.5, 0.1, 0.7], [0.62, 0.3, 0.55]]) cloud(b, W * cx, H * cy, S * 0.09 * k);
  hill(b, H * 0.86, '#8fe07a', 0.9, 1.3); hill(b, H * 0.92, '#5fcf5a', 1.6, 0.4);
  const n = Math.round(W / 60);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * W / n + Math.sin(i * 7.3) * 20, y = H * (0.955 + 0.03 * Math.sin(i * 3.1)), r = S * 0.018;
    const col = ['#ff7eb6', '#ffd23f', '#fff', '#b57cff', '#ff9f1c'][i % 5];
    b.strokeStyle = '#3fa843'; b.lineWidth = 2; b.beginPath(); b.moveTo(x, y + r * 3); b.lineTo(x, y); b.stroke();
    b.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k * TAU / 5; b.beginPath(); b.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.7, 0, TAU); b.fill(); }
    b.fillStyle = '#ffb000'; b.beginPath(); b.arc(x, y, r * 0.55, 0, TAU); b.fill();
  }
}
function cloud(b, x, y, r) {
  b.fillStyle = 'rgba(255,255,255,.95)';
  for (const [dx, dy, k] of [[-1.2, 0.2, 0.7], [0, 0, 1], [1.1, 0.15, 0.8], [0.5, -0.5, 0.75], [-0.6, -0.35, 0.6]]) { b.beginPath(); b.arc(x + dx * r, y + dy * r, r * k, 0, TAU); b.fill(); }
}
function hill(b, y, col, f, ph) {
  b.fillStyle = col; b.beginPath(); b.moveTo(0, H);
  for (let x = 0; x <= W + 10; x += 10) b.lineTo(x, y + Math.sin(x / W * Math.PI * f * 2 + ph) * H * 0.03);
  b.lineTo(W, H); b.closePath(); b.fill();
}

// ================= Bolhas =================
function newItem() {
  if (!deck.length) {
    const all = [];
    for (const id in ANIMALS) all.push({ kind: 'animal', id }, { kind: 'animal', id });
    for (const id in FRUITS) all.push({ kind: 'fruit', id });
    for (const id in SHAPES) all.push({ kind: 'shape', id }, { kind: 'shape', id });
    for (let i = all.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [all[i], all[j]] = [all[j], all[i]]; }
    deck = all;
  }
  const it = Object.assign({}, deck.pop());
  if (it.kind === 'shape') it.color = pick(COLORS);
  return it;
}
function baseR() { return clamp(S * 0.13, 38, 110); }
function spawn(opt = {}) {
  const r = opt.r || baseR() * rnd(0.88, 1.12);
  const item = opt.empty ? null : (opt.item || newItem());
  const rim = item && item.kind === 'shape' ? item.color.c : opt.rainbow ? '#ffffff' : pick(RIMS);
  bubbles.push({
    x: opt.x ?? rnd(r + 10, W - r - 10), y: opt.y ?? H + r + 4, r, item, rim, rainbow: !!opt.rainbow,
    vy: -(opt.vy ?? rnd(0.09, 0.13) * H / (opt.rainbow ? 1.4 : 1)), vx: opt.vx || 0,
    ph: rnd(0, TAU), sw: rnd(0.6, 1.1), born: T, grow: opt.grow ?? 0.35, blinkAt: T + rnd(1, 4),
  });
}
function maxBubbles() { return clamp(Math.round(W * H / 55000), 5, 9); }

function onDown(e) {
  e.preventDefault(); audio(); unlockSpeech(); lastTouch = T;
  const rect = cv.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
  let best = -1, bd = Infinity;
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i], d = Math.hypot(b.x - x, b.y - y) - b.r * 1.15 - 14;
    if (d < 0 && d < bd) { bd = d; best = i; }
  }
  if (best >= 0) { popBubble(best); return; }
  // toque no vazio: nasce uma bolhinha no dedo
  rings.push({ x, y, t: 0, r: S * 0.05, col: '#ffffff' });
  SND.bloop();
  if (bubbles.length < maxBubbles() + 5) spawn({ x, y, r: baseR() * rnd(0.42, 0.55), empty: true, vy: rnd(0.12, 0.16) * H, grow: 0.25 });
}

function popBubble(i) {
  const b = bubbles[i]; bubbles.splice(i, 1); pops++;
  SND.pop(b.r > baseR() * 1.3 ? 1.5 : b.r < baseR() * 0.7 ? 0.7 : 1);
  rings.push({ x: b.x, y: b.y, t: 0, r: b.r, col: b.rim });
  const n = b.item ? 26 : 10;
  for (let k = 0; k < n; k++) {
    const a = rnd(0, TAU), v = rnd(0.5, 1.2) * S * (b.item ? 0.9 : 0.5);
    const confetti = b.item && k % 2 === 0;
    parts.push({
      x: b.x + Math.cos(a) * b.r * 0.8, y: b.y + Math.sin(a) * b.r * 0.8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - S * 0.3,
      life: rnd(0.9, 1.5), t: 0, rot: rnd(0, TAU), vr: rnd(-10, 10),
      col: confetti ? (b.rainbow ? pick(COLORS).c : pick([b.rim, pick(COLORS).c, '#fff'])) : '#ffffff',
      type: confetti ? 'c' : 'd', s: confetti ? rnd(0.5, 1) * S * 0.022 : rnd(0.4, 1) * S * 0.012,
    });
  }
  if (b.rainbow) {
    SND.rainbow(); say('Ebaaa!', 250);
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.45; spawn({ x: b.x, y: b.y, r: baseR() * 0.7, vx: Math.cos(a) * S * 0.9, vy: S * 0.2, grow: 0.2 }); }
    pets.push({ it: b.item, x: b.x, y: b.y, r: b.r * 0.75, t: 0 });
    for (let k = 0; k < 30; k++) { const a = rnd(0, TAU), v = rnd(0.6, 1.6) * S; parts.push({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - S * 0.4, life: rnd(1.2, 2), t: 0, rot: rnd(0, TAU), vr: rnd(-12, 12), col: pick(COLORS).c, type: 'c', s: rnd(0.6, 1.1) * S * 0.024 }); }
    return;
  }
  if (!b.item) return;
  const it = b.item;
  const pr = b.r * 0.78, m = pr * 1.4;
  pets.push({ it, x: clamp(b.x, m, W - m), y: clamp(b.y, m * 1.2, H - m * 0.9), r: pr, t: 0 });
  if (it.kind === 'animal') { setTimeout(() => open_ && SND[it.id](), 120); say(ANIMAL_NAME[it.id], it.id === 'vaca' ? 1350 : 1000); }
  else if (it.kind === 'fruit') { SND.fruit(); say(FRUIT_NAME[it.id], 950); }
  else if (it.kind === 'shape') {
    SND.shape(COLORS.indexOf(it.color)); const [nm, gen] = SHAPE_NAME[it.id];
    say(nm + ' ' + (gen === 'f' ? it.color.f : it.color.m), 450);
  }
  if (pops >= nextRainbowAt) { rainbowDue = true; nextRainbowAt = pops + Math.round(rnd(9, 13)); }
}

// ================= Laço principal =================
function step(now) {
  if (!open_) return;
  raf = requestAnimationFrame(step);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; T += dt;
  update(dt); draw();
}
function update(dt) {
  spawnT -= dt;
  const normal = bubbles.filter(b => b.item && !b.rainbow).length;
  if (spawnT <= 0 && normal < maxBubbles()) {
    if (rainbowDue) { rainbowDue = false; spawn({ rainbow: true, r: baseR() * 1.6, item: { kind: 'rainbow' } }); }
    else spawn();
    spawnT = rnd(0.7, 1.4);
  }
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.vx *= Math.pow(0.12, dt);
    const targetVy = b.rainbow ? -0.07 * H : b.item ? -0.11 * H : -0.14 * H;
    b.vy += (targetVy - b.vy) * Math.min(1, dt * 2.5);
    b.x += (b.vx + Math.sin(T * b.sw + b.ph) * S * 0.08) * dt; b.y += b.vy * dt;
    if (b.x < b.r * 0.6) b.x = b.r * 0.6; if (b.x > W - b.r * 0.6) b.x = W - b.r * 0.6;
    if (b.y < -b.r * 1.3) bubbles.splice(i, 1);
  }
  // bolhas se afastam um pouco umas das outras, para não ficarem em cima
  for (let i = 0; i < bubbles.length; i++) for (let j = i + 1; j < bubbles.length; j++) {
    const a = bubbles[i], c = bubbles[j], dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy) || 1, m = a.r + c.r;
    if (d < m) { const p = (m - d) / m * S * 0.6 * dt; a.x -= dx / d * p; c.x += dx / d * p; a.y -= dy / d * p * 0.3; c.y += dy / d * p * 0.3; }
  }
  for (let i = pets.length - 1; i >= 0; i--) { pets[i].t += dt; if (pets[i].t > 2.1) pets.splice(i, 1); else if (Math.random() < dt * 3 && pets[i].t < 1.6) petFloater(pets[i]); }
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt; if (p.t > p.life) { parts.splice(i, 1); continue; }
    const drag = p.type === 'c' ? 0.15 : 0.02; p.vx *= Math.pow(drag, dt); p.vy *= Math.pow(drag, dt);
    p.vy += (p.type === 'c' ? 0.9 : 1.4) * S * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
  }
  for (let i = rings.length - 1; i >= 0; i--) { rings[i].t += dt; if (rings[i].t > 0.45) rings.splice(i, 1); }
  for (let i = floaters.length - 1; i >= 0; i--) { const f = floaters[i]; f.t += dt; f.y -= S * 0.25 * dt; f.x += Math.sin(f.t * 5 + f.ph) * S * 0.05 * dt; if (f.t > 1.2) floaters.splice(i, 1); }
}
function petFloater(p) {
  const type = p.it.kind === 'animal' ? 'note' : p.it.kind === 'fruit' ? 'heart' : 'spark';
  floaters.push({ x: p.x + rnd(-p.r, p.r) * 0.8, y: p.y - p.r * 0.6, t: 0, ph: rnd(0, TAU), type, col: p.it.kind === 'shape' ? p.it.color.c : pick(['#ff5a8a', '#ff7eb6', '#b57cff', '#4f8dff', '#ff9f1c']) });
}

function drawBubble(b) {
  const age = T - b.born, k = b.grow > 0 ? Math.min(1, age / b.grow) : 1;
  const s = k < 1 ? 1 - Math.pow(1 - k, 3) * 1 + Math.sin(k * Math.PI) * 0.12 : 1;
  const r = b.r * s; if (r <= 1) return;
  const w = Math.sin(T * 3 + b.ph) * 0.045;
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(1 + w, 1 - w);
  if (b.item) {
    ctx.save(); ctx.rotate(Math.sin(T * 1.6 + b.ph) * 0.15); ctx.translate(0, Math.sin(T * 2.2 + b.ph) * r * 0.04);
    const blink = T > b.blinkAt && T < b.blinkAt + 0.14; if (T > b.blinkAt + 0.14) b.blinkAt = T + rnd(2, 5);
    drawItem(ctx, b.item, r * 0.64, blink, false); ctx.restore();
  }
  const gr = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.05, 0, 0, r);
  if (b.rainbow) { gr.addColorStop(0, 'rgba(255,255,255,.2)'); gr.addColorStop(0.75, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(255,255,255,.5)'); }
  else { gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(0.72, rgba(b.rim, 0.12)); gr.addColorStop(1, rgba(b.rim, 0.6)); }
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  // borda com brilho de sabão
  const hues = b.rainbow ? ['#ff4d4d', '#ff9f1c', '#ffd23f', '#3ccf5a', '#4f8dff', '#b57cff'] : [b.rim, '#ffffff', '#ff9ad5', '#8fe8ff'];
  ctx.lineWidth = r * (b.rainbow ? 0.09 : 0.055); ctx.lineCap = 'round';
  const rot = T * 0.6 + b.ph, seg = TAU / hues.length;
  for (let i = 0; i < hues.length; i++) { ctx.strokeStyle = b.rainbow ? hues[i] : rgba(hues[i], 0.75); ctx.beginPath(); ctx.arc(0, 0, r * 0.97, rot + i * seg, rot + (i + 1) * seg + 0.05); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.44, r * 0.22, r * 0.1, -0.75, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(-r * 0.12, -r * 0.62, r * 0.05, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(r * 0.45, r * 0.5, r * 0.12, r * 0.05, -0.75, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawPet(p) {
  const t = p.t; let sc, a = 1, dy = 0, rot = 0, sx = 1, sy = 1;
  if (t < 0.25) { const k = t / 0.25; sc = 0.6 + 0.75 * (1 - Math.pow(1 - k, 2)) + Math.sin(k * Math.PI) * 0.2; }
  else sc = 1.35;
  if (t > 1.6) { const k = (t - 1.6) / 0.5; sc *= 1 - k * 0.9; a = 1 - k; dy -= k * p.r * 1.5; }
  const it = p.it;
  if (it.kind === 'animal' || it.kind === 'rainbow') { // pulinhos
    const h = Math.abs(Math.sin(Math.max(0, t - 0.2) * Math.PI * 2.4)); dy -= h * p.r * 0.5;
    const sq = t > 0.2 && t < 1.6 ? (1 - h) * 0.14 : 0; sx = 1 + sq; sy = 1 - sq; rot = Math.sin(t * 9) * 0.08;
  } else if (it.kind === 'fruit') { rot = Math.sin(t * 14) * 0.25 * Math.max(0, 1 - t / 1.6); dy -= Math.sin(Math.min(t, 1.6) / 1.6 * Math.PI) * p.r * 0.3; }
  else { rot = Math.min(t, 1.2) / 1.2 * TAU; sc *= 1 + Math.sin(t * 10) * 0.05; }
  ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y + dy); ctx.rotate(rot); ctx.scale(sc * sx, sc * sy);
  const open = it.kind === 'animal' ? (t > 0.15 && t < 1.2 && Math.sin(t * 18) > -0.3) : t > 0.1 && t < 1.5;
  drawItem(ctx, it, p.r, false, open);
  ctx.restore();
}
function drawFloater(f) {
  const a = 1 - f.t / 1.2, s = S * 0.035 * (0.6 + f.t * 0.5);
  ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(f.x, f.y); ctx.fillStyle = f.col; ctx.strokeStyle = f.col;
  if (f.type === 'note') {
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.45, s * 0.34, -0.4, 0, TAU); ctx.fill();
    ctx.lineWidth = s * 0.16; ctx.beginPath(); ctx.moveTo(s * 0.38, -0.1 * s); ctx.lineTo(s * 0.38, -s * 1.3); ctx.quadraticCurveTo(s * 0.8, -s * 1.1, s * 0.9, -s * 0.7); ctx.stroke();
  } else if (f.type === 'heart') {
    ctx.scale(s * 0.6, s * 0.6); g = ctx; heartPath(); ctx.fill();
  } else {
    ctx.rotate(f.t * 4); ctx.scale(s * 0.6, s * 0.6); g = ctx; starPath(1, 0.45); ctx.fill();
  }
  ctx.restore();
}
function drawHint() {
  if (T - lastTouch < 5 || !bubbles.length) return;
  let b = null, bd = Infinity;
  for (const x of bubbles) { if (!x.item || x.y < H * 0.2 || x.y > H * 0.85) continue; const d = Math.hypot(x.x - W / 2, x.y - H / 2); if (d < bd) { bd = d; b = x; } }
  if (!b) return;
  const k = (T * 1.4) % 1, press = k < 0.25 ? k / 0.25 : k < 0.5 ? 1 - (k - 0.25) / 0.25 : 0;
  const s = S * 0.09, x = b.x + b.r * 0.35, y = b.y + b.r * 0.35 + s * 0.6 * (1 - press);
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.35);
  if (press > 0.6) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -s * 0.85, s * 0.35 * press, 0, TAU); ctx.stroke(); }
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#8a8aa0'; ctx.lineWidth = Math.max(2, s * 0.06);
  g = ctx; rrect(-s * 0.13, -s * 0.9, s * 0.26, s * 0.75, s * 0.13); ctx.fill(); ctx.stroke();
  rrect(-s * 0.42, -s * 0.3, s * 0.84, s * 0.72, s * 0.26); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillRect(-s * 0.1, -s * 0.34, s * 0.2, s * 0.1);
  ctx.restore();
}
function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  for (const b of bubbles) drawBubble(b);
  for (const p of pets) drawPet(p);
  for (const r of rings) { const k = r.t / 0.45; ctx.strokeStyle = rgba(r.col, 0.8 * (1 - k)); ctx.lineWidth = r.r * 0.12 * (1 - k) + 1; ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (1 + k * 0.6), 0, TAU); ctx.stroke(); }
  for (const p of parts) {
    const a = 1 - Math.max(0, (p.t - p.life * 0.6) / (p.life * 0.4));
    ctx.globalAlpha = a; ctx.fillStyle = p.col;
    if (p.type === 'c') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.rot * 1.7)); ctx.fillRect(-p.s / 2, -p.s * 0.3, p.s, p.s * 0.6); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, TAU); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  for (const f of floaters) drawFloater(f);
  drawHint();
}

function open() {
  build(); document.body.classList.add('app-bolhas');
  root.classList.add('on'); open_ = true; resize(); muteIcon();
  bubbles = []; pets = []; parts = []; rings = []; floaters = []; T = 0; lastTouch = 0; spawnT = 0.3; pops = 0; nextRainbowAt = Math.round(rnd(8, 11)); rainbowDue = false;
  // já começa com algumas bolhas na tela
  for (let i = 0; i < 4; i++) spawn({ x: W * (0.15 + i * 0.23) + rnd(-20, 20), y: H * rnd(0.45, 0.85), grow: 0.5 + i * 0.1 });
  audio();
  cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(step);
}
function close() {
  open_ = false; cancelAnimationFrame(raf); clearTimeout(sayT);
  try { if (SS) SS.cancel(); } catch (e) {}
  if (root) root.classList.remove('on');
  document.body.classList.remove('app-bolhas');
}

window.Bolhas = { open, close };
})();
