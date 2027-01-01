// Aventura do Arthas > Quebra-cabeça: peças grandes que a criança arrasta até o lugar.
// A peça encaixa sozinha ("ímã") quando chega perto. Ao completar, a figura ganha vida, faz som e solta confete.
// Sem textos, sem anúncios, sem compras. Arte e sons são desenhados e gerados aqui no código.
{
const TAU = Math.PI * 2;
const KEY = 'arthas-quebracabeca-v1';
let save = { done: 0, idx: 0, stars: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
if (!save.stars || typeof save.stars !== 'object') save.stars = {};
function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ================= Som (usa o mesmo som e o mesmo mudo da corrida) =================
let ac0 = null;
function mutedLocal() { try { return !!JSON.parse(localStorage.getItem('arthas-colinas-v1') || '{}').muted; } catch (e) { return false; } }
function audio() {
  if (window.Colinas?.audio) return window.Colinas.audio();
  try {
    if (!ac0) { ac0 = new (window.AudioContext || window.webkitAudioContext)(); }
    if (ac0.state !== 'running') ac0.resume().catch(() => {});
  } catch (e) { ac0 = null; }
}
function tone(freq, t0, dur, type = 'sine', vol = 0.25, f2) {
  if (window.Colinas?.tone) return window.Colinas.tone(freq, t0, dur, type, vol, f2);
  if (!ac0 || mutedLocal()) return;
  const t = ac0.currentTime + t0, o = ac0.createOscillator(), g = ac0.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(ac0.destination); o.start(t); o.stop(t + dur + 0.05);
}
const SCALE = [523, 659, 784, 1047, 1319];
const snd = {
  pick() { tone(600, 0, 0.08, 'sine', 0.16, 900); },
  snap(k) { const n = SCALE[Math.min(k, SCALE.length - 1)]; tone(180, 0, 0.08, 'triangle', 0.25, 90); tone(n, 0.03, 0.18, 'triangle', 0.22); tone(n * 1.5, 0.09, 0.22, 'sine', 0.14); },
  back() { tone(330, 0, 0.12, 'sine', 0.12, 260); tone(260, 0.12, 0.16, 'sine', 0.1, 300); },
  tada() { [523, 659, 784, 1047, 1319, 1568].forEach((n, i) => tone(n, i * 0.08, 0.32, 'triangle', 0.2)); tone(2093, 0.5, 0.5, 'sine', 0.1); },
  click() { tone(880, 0, 0.06, 'sine', 0.15); },
  next() { [659, 880, 1175].forEach((n, i) => tone(n, i * 0.06, 0.18, 'square', 0.08)); },
  hint() { tone(1319, 0, 0.12, 'sine', 0.08); tone(1568, 0.12, 0.16, 'sine', 0.08); },
};

// ================= Ajudantes de desenho =================
const OUT = '#3b2a24';
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else { const q = Math.min(r, w / 2, h / 2); g.moveTo(x + q, y); g.arcTo(x + w, y, x + w, y + h, q); g.arcTo(x + w, y + h, x, y + h, q); g.arcTo(x, y + h, x, y, q); g.arcTo(x, y, x + w, y, q); g.closePath(); } }
function line(g, lw = 3, col = OUT) { g.lineWidth = lw; g.strokeStyle = col; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
function fillOut(g, fill, lw = 3) { g.fillStyle = fill; g.fill(); if (lw) line(g, lw); }
function E(g, x, y, rx, ry, fill, rot = 0, lw = 3) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); fillOut(g, fill, lw); }
function C(g, x, y, r, fill, lw = 3) { g.beginPath(); g.arc(x, y, r, 0, TAU); fillOut(g, fill, lw); }
function R(g, x, y, w, h, r, fill, lw = 3) { rr(g, x, y, w, h, r); fillOut(g, fill, lw); }
function P(g, pts, fill, lw = 3) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); fillOut(g, fill, lw); }
function eye(g, x, y, r, blink, lx = 0, ly = 0) {
  if (blink) { g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x, y + r * 0.7, x + r, y); line(g, 3); return; }
  C(g, x, y, r, '#fff', 2.5); C(g, x + lx * r * 0.3, y + ly * r * 0.3, r * 0.58, '#2b1d18', 0); C(g, x + lx * r * 0.3 - r * 0.2, y + ly * r * 0.3 - r * 0.22, r * 0.2, '#fff', 0);
}
function cheek(g, x, y, r = 9) { g.beginPath(); g.ellipse(x, y, r, r * 0.65, 0, 0, TAU); g.fillStyle = 'rgba(255,110,130,.45)'; g.fill(); }
function smile(g, x, y, w, open) {
  if (open > 0.05) { g.beginPath(); g.ellipse(x, y + w * 0.15, w * 0.55, w * 0.55 * open, 0, 0, TAU); fillOut(g, '#8a2a3a', 2.5); g.beginPath(); g.ellipse(x, y + w * 0.15 + w * 0.3 * open, w * 0.3, w * 0.18 * open, 0, 0, TAU); g.fillStyle = '#ff7a8a'; g.fill(); return; }
  g.beginPath(); g.moveTo(x - w * 0.5, y); g.quadraticCurveTo(x, y + w * 0.5, x + w * 0.5, y); line(g, 3);
}
function grad(g, y0, y1, cols) { const gr = g.createLinearGradient(0, y0, 0, y1); cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c)); return gr; }
function sky(g, cols = ['#46b3ff', '#9bdcff', '#e4f7ff']) { g.fillStyle = grad(g, 0, 300, cols); g.fillRect(0, 0, 400, 300); }
function sun(g, x, y, r, spin) {
  g.save(); g.translate(x, y); g.rotate(spin); g.fillStyle = '#ffe37a';
  for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); g.beginPath(); g.moveTo(r * 1.15, -6); g.lineTo(r * 1.65, 0); g.lineTo(r * 1.15, 6); g.fill(); }
  g.restore(); C(g, x, y, r, '#ffd23f', 0); C(g, x - r * 0.3, y - r * 0.3, r * 0.33, 'rgba(255,255,255,.55)', 0);
}
function cloud(g, x, y, s) { g.fillStyle = '#fff'; for (const [dx, dy, r] of [[0, 0, 18], [20, -8, 22], [42, 0, 17], [20, 6, 18]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, TAU); g.fill(); } }
function farm(g, t, opt = {}) {
  sky(g);
  sun(g, opt.sunX ?? 52, 50, 24, t * 0.6);
  cloud(g, 120 + (t * 8) % 60, 46, 0.9); cloud(g, 270 - (t * 6) % 50, 30, 0.7);
  g.beginPath(); g.moveTo(0, 170); g.quadraticCurveTo(90, 120, 190, 160); g.quadraticCurveTo(300, 110, 400, 150); g.lineTo(400, 300); g.lineTo(0, 300); g.fillStyle = '#9fdc8a'; g.fill();
  g.beginPath(); g.moveTo(0, 205); g.quadraticCurveTo(120, 180, 250, 200); g.quadraticCurveTo(340, 212, 400, 196); g.lineTo(400, 300); g.lineTo(0, 300); g.fillStyle = grad(g, 190, 300, ['#6fd35a', '#46b43f']); g.fill();
  if (opt.fence !== false) {
    g.fillStyle = '#fff2dc'; g.strokeStyle = '#c9a070'; g.lineWidth = 2;
    for (let x = 14; x < 400; x += 34) { rr(g, x, 160 + Math.sin(x * 0.02) * 4, 9, 40, 3); g.fill(); g.stroke(); }
    R(g, 0, 170, 400, 7, 3, '#fff2dc', 0); R(g, 0, 186, 400, 7, 3, '#fff2dc', 0);
  }
  for (let i = 0; i < 9; i++) { const x = hash(i + (opt.seed || 0)) * 400, y = 228 + hash(i + 40) * 62; flower(g, x, y, ['#ff5a8a', '#ffd23f', '#fff', '#b57cff'][i % 4]); }
}
function flower(g, x, y, c) { g.fillStyle = c; for (let k = 0; k < 5; k++) { const a = k * TAU / 5; g.beginPath(); g.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.4, 0, TAU); g.fill(); } C(g, x, y, 2.6, '#ffb300', 0); }
function pond(g, t) {
  sky(g, ['#56c0ff', '#b3e6ff', '#eafaff']);
  sun(g, 340, 48, 22, t * 0.6); cloud(g, 60 + (t * 7) % 50, 40, 0.8);
  g.beginPath(); g.moveTo(0, 150); g.quadraticCurveTo(100, 110, 200, 140); g.quadraticCurveTo(310, 115, 400, 140); g.lineTo(400, 300); g.lineTo(0, 300); g.fillStyle = '#8fd67a'; g.fill();
  g.beginPath(); g.ellipse(200, 235, 230, 80, 0, 0, TAU); g.fillStyle = grad(g, 160, 300, ['#62c8ff', '#2b8fe0']); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { const x = 40 + i * 62 + Math.sin(t * 2 + i) * 6, y = 200 + (i % 3) * 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 24, y); g.stroke(); }
  for (const x of [20, 34, 370, 384]) { g.beginPath(); g.moveTo(x, 200); g.quadraticCurveTo(x + 4 + Math.sin(t * 2 + x) * 3, 150, x + 2, 120); line(g, 4, '#3f9c3a'); E(g, x + 2, 128, 4, 12, '#8a5a2b', 0, 0); }
}
const live = a => a >= 0;
const blinkAt = (a, off = 0) => a >= 0 && ((a + off) % 2.7) < 0.13;
const talk = a => a >= 0 && a < 1.1 ? Math.abs(Math.sin(a * 9)) : 0;

// ================= Figuras =================
// draw(g, t, a): g já está em coordenadas 400x300. t = tempo da animação do fundo, a = tempo desde o último som (-1 = figura parada, usada nas peças).
const PICS = [
  { id: 'vaca', bg: '#9bdcff',
    sound() { tone(150, 0, 0.95, 'sawtooth', 0.22, 105); tone(75, 0, 0.95, 'square', 0.07, 55); tone(300, 0.05, 0.8, 'sine', 0.05, 210); },
    draw(g, t, a) {
      farm(g, t);
      const L = live(a), bob = L ? Math.sin(a * 5) * 4 : 0;
      g.save(); g.translate(112, 178); g.rotate(L ? Math.sin(a * 7) * 0.5 : 0.25);
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-18, 30, -8, 60); line(g, 5); E(g, -8, 64, 7, 11, '#3b2a24', 0, 0); g.restore();
      for (const x of [140, 170, 240, 268]) { R(g, x, 210, 20, 52, 8, '#fff'); R(g, x, 252, 20, 12, 4, '#4a3a3a', 2); }
      E(g, 210, 190, 100, 52, '#fff');
      g.save(); g.beginPath(); g.ellipse(210, 190, 98, 50, 0, 0, TAU); g.clip();
      E(g, 165, 172, 28, 19, '#3b3333', 0.3, 0); E(g, 245, 208, 24, 17, '#3b3333', -0.2, 0); E(g, 208, 152, 15, 10, '#3b3333', 0, 0); E(g, 120, 210, 14, 18, '#3b3333', 0, 0); g.restore();
      E(g, 214, 240, 18, 10, '#ffb3c6', 0, 2.5);
      g.save(); g.translate(300, 148 + bob); g.rotate(L ? Math.sin(a * 4) * 0.08 : 0);
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 18, -36); g.quadraticCurveTo(s * 30, -58, s * 40, -50); g.quadraticCurveTo(s * 30, -44, s * 26, -30); fillOut(g, '#fff0c4', 2.5); }
      for (const s of [-1, 1]) { E(g, s * 44, -16, 17, 9, '#fff', s * 0.5); E(g, s * 44, -16, 9, 4, '#ffb3c6', s * 0.5, 0); }
      E(g, 0, 0, 40, 44, '#fff'); E(g, -16, -24, 12, 9, '#3b3333', 0.3, 0);
      eye(g, -15, -6, 8, blinkAt(a)); eye(g, 15, -6, 8, blinkAt(a));
      E(g, 0, 26, 31, 20, '#ffb3c6'); E(g, -11, 22, 4, 6, '#c46a7a', 0, 0); E(g, 11, 22, 4, 6, '#c46a7a', 0, 0);
      smile(g, 0, 34, 20, talk(a));
      g.beginPath(); g.moveTo(-22, 44); g.quadraticCurveTo(0, 54, 22, 44); line(g, 4, '#ff5a5f'); C(g, 0, 54, 8, '#ffd23f', 2.5);
      g.restore();
    } },
  { id: 'carro', bg: '#ffd6a5',
    sound() { tone(440, 0, 0.16, 'square', 0.12); tone(554, 0, 0.16, 'square', 0.08); tone(440, 0.24, 0.24, 'square', 0.12); tone(554, 0.24, 0.24, 'square', 0.08); },
    draw(g, t, a) {
      sky(g, ['#4fb8ff', '#a8e2ff', '#fff2d6']); sun(g, 330, 52, 24, t * 0.6); cloud(g, 70 + (t * 9) % 60, 42, 0.8);
      g.fillStyle = '#9fdc8a'; g.beginPath(); g.moveTo(0, 190); g.quadraticCurveTo(100, 140, 210, 180); g.quadraticCurveTo(320, 150, 400, 175); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
      for (const [x, s] of [[40, 1], [110, 0.8], [360, 1.1]]) { R(g, x - 5 * s, 150, 10 * s, 40, 3, '#9b6a3c', 2); C(g, x, 140, 26 * s, '#4cc34f', 2.5); C(g, x - 8 * s, 132, 8 * s, '#7ee06a', 0); }
      g.fillStyle = '#5a5a6a'; g.fillRect(0, 222, 400, 60); g.fillStyle = '#4cc34f'; g.fillRect(0, 282, 400, 18);
      g.fillStyle = '#ffd23f'; for (let x = -((L => L ? a * 120 : 0)(live(a)) % 60); x < 400; x += 60) g.fillRect(x, 250, 32, 6);
      const L = live(a), cx = 200 + (L ? Math.sin(a * 1.4) * 28 : 0), by = L ? Math.abs(Math.sin(a * 12)) * -3 : 0, spin = L ? a * 9 : 0.4;
      g.save(); g.translate(cx, 200 + by);
      g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 46 - by, 110, 8, 0, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(-105, 30); g.lineTo(-108, -4); g.quadraticCurveTo(-104, -22, -80, -24); g.lineTo(-55, -26); g.quadraticCurveTo(-35, -70, 10, -70); g.quadraticCurveTo(48, -70, 62, -28); g.quadraticCurveTo(104, -24, 108, 4); g.lineTo(106, 30); g.closePath();
      g.fillStyle = grad(g, -70, 30, ['#ff8a8e', '#ff5a5f', '#d9383e']); g.fill(); line(g, 3.5);
      g.beginPath(); g.moveTo(-42, -28); g.quadraticCurveTo(-28, -60, 4, -60); g.lineTo(4, -28); g.closePath(); fillOut(g, '#bfeaff', 2.5);
      g.beginPath(); g.moveTo(12, -28); g.lineTo(12, -60); g.quadraticCurveTo(40, -60, 52, -28); g.closePath(); fillOut(g, '#bfeaff', 2.5);
      // motorista ursinho
      C(g, -18, -40, 12, '#d99a5b', 2.5); C(g, -27, -50, 5, '#d99a5b', 2); C(g, -9, -50, 5, '#d99a5b', 2); eye(g, -14, -42, 3, blinkAt(a)); C(g, -11, -36, 2.4, '#3b2a24', 0);
      g.fillStyle = 'rgba(255,255,255,.45)'; rr(g, -90, -16, 150, 7, 4); g.fill();
      C(g, 98, 0, 8, '#fff7a8', 2.5); R(g, -112, 4, 12, 12, 4, '#ff3b3b', 2);
      for (const wx of [-62, 64]) { C(g, wx, 30, 22, '#2d2d3a', 3); C(g, wx, 30, 11, '#e9e9f2', 2); g.save(); g.translate(wx, 30); g.rotate(spin); for (let k = 0; k < 3; k++) { g.rotate(TAU / 3); R(g, -2, -10, 4, 9, 2, '#9a9aae', 0); } g.restore(); C(g, wx, 30, 3.5, '#ff5a5f', 0); }
      g.restore();
    } },
  { id: 'pintinho', bg: '#ffe37a',
    sound() { for (let i = 0; i < 3; i++) { tone(2200, i * 0.2, 0.1, 'sine', 0.2, 3000); tone(2700, i * 0.2 + 0.06, 0.07, 'sine', 0.1, 2000); } },
    draw(g, t, a) {
      g.fillStyle = grad(g, 0, 200, ['#e8584b', '#d9483b']); g.fillRect(0, 0, 400, 200);
      g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(20, 20, 160, 160); g.strokeRect(220, 20, 160, 160);
      g.beginPath(); g.moveTo(20, 20); g.lineTo(180, 180); g.moveTo(180, 20); g.lineTo(20, 180); g.moveTo(220, 20); g.lineTo(380, 180); g.moveTo(380, 20); g.lineTo(220, 180); g.stroke();
      g.fillStyle = grad(g, 190, 300, ['#ffd86b', '#f2b640']); g.fillRect(0, 190, 400, 110);
      g.strokeStyle = '#e0a02a'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = hash(i) * 400, y = 200 + hash(i + 7) * 95; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14 * (hash(i + 3) - 0.5) * 2, y - 8); g.stroke(); }
      // casca de ovo
      g.beginPath(); g.moveTo(70, 240); g.lineTo(80, 222); g.lineTo(90, 236); g.lineTo(100, 220); g.lineTo(110, 236); g.lineTo(120, 222); g.lineTo(130, 240); g.quadraticCurveTo(128, 272, 100, 274); g.quadraticCurveTo(72, 272, 70, 240); fillOut(g, '#fffaf0');
      g.save(); g.translate(330, 258); g.rotate(0.6); g.beginPath(); g.moveTo(-26, 0); g.lineTo(-16, -14); g.lineTo(-6, -2); g.lineTo(4, -16); g.lineTo(14, -2); g.lineTo(26, -12); g.quadraticCurveTo(28, 24, 0, 24); g.quadraticCurveTo(-28, 24, -26, 0); fillOut(g, '#fffaf0'); g.restore();
      const L = live(a), hop = L ? -Math.abs(Math.sin(a * 6)) * 26 : 0, flap = L ? Math.sin(a * 24) * 0.5 : 0;
      g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(215, 272, 60 + hop * 0.6, 9, 0, 0, TAU); g.fill();
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(215 + s * 20, 250 + hop); g.lineTo(215 + s * 22, 268); line(g, 5, '#ff8a3d'); P(g, [[215 + s * 22 - 10, 272], [215 + s * 22 + 10, 272], [215 + s * 22, 262]], '#ff8a3d', 2); }
      g.save(); g.translate(215, 185 + hop);
      for (const s of [-1, 1]) { g.save(); g.translate(s * 58, 0); g.rotate(s * (0.3 + flap)); E(g, s * 10, 8, 20, 30, '#ffc21a', 0, 3); g.restore(); }
      C(g, 0, 0, 68, '#ffd23f', 3.5); C(g, -22, -26, 18, 'rgba(255,255,255,.35)', 0);
      for (const [x, r] of [[-10, 0.3], [0, 0], [10, -0.3]]) { g.save(); g.translate(x, -66); g.rotate(r); E(g, 0, -8, 6, 12, '#ffd23f', 0, 2.5); g.restore(); }
      eye(g, -22, -14, 11, blinkAt(a)); eye(g, 22, -14, 11, blinkAt(a));
      cheek(g, -38, 8); cheek(g, 38, 8);
      const op = talk(a) * 10;
      P(g, [[-14, 4], [14, 4], [0, 18]], '#ff8a3d', 2.5); if (op > 1) P(g, [[-12, 8 + op], [12, 8 + op], [0, 20 + op]], '#ff8a3d', 2.5);
      g.restore();
    } },
  { id: 'peixe', bg: '#7fd0ff',
    sound() { for (let i = 0; i < 4; i++) tone(300 + i * 90, i * 0.14, 0.1, 'sine', 0.25, 900 + i * 120); },
    draw(g, t, a) {
      g.fillStyle = grad(g, 0, 300, ['#52d0ff', '#1f8fe0', '#0f5fb8']); g.fillRect(0, 0, 400, 300);
      g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(60 + i * 90, 0); g.lineTo(100 + i * 90, 0); g.lineTo(40 + i * 90, 260); g.lineTo(20 + i * 90, 260); g.fill(); }
      g.fillStyle = grad(g, 250, 300, ['#ffe2a0', '#f0c27a']); g.beginPath(); g.moveTo(0, 262); g.quadraticCurveTo(120, 245, 220, 262); g.quadraticCurveTo(320, 275, 400, 255); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
      for (const [x, h, c] of [[40, 110, '#3ccf5a'], [70, 80, '#2fa84f'], [340, 120, '#3ccf5a'], [368, 85, '#2fa84f']]) { g.beginPath(); g.moveTo(x, 265); for (let y = 0; y <= h; y += 10) g.lineTo(x + Math.sin(y * 0.08 + t * 2) * 8, 265 - y); line(g, 9, c); }
      E(g, 300, 268, 22, 10, '#ff8fd6', 0, 2.5); for (let k = 0; k < 5; k++) { g.save(); g.translate(120, 262); g.rotate(-Math.PI / 2 + (k - 2) * 0.45); E(g, 0, -14, 5, 14, '#ff6f91', 0, 2); g.restore(); }
      for (let i = 0; i < 6; i++) { const bx = 150 + hash(i) * 200, by = (260 - ((t * 40 + hash(i + 5) * 260) % 260)); C(g, bx + Math.sin(t * 3 + i) * 4, by, 4 + hash(i + 2) * 6, 'rgba(255,255,255,.35)', 2); }
      const L = live(a), fx = 200 + (L ? Math.sin(a * 1.3) * 60 : 0), fy = 150 + (L ? Math.sin(a * 2.6) * 18 : 0), dir = L && Math.cos(a * 1.3) < 0 ? -1 : 1, wag = L ? Math.sin(a * 14) * 0.35 : 0.1;
      g.save(); g.translate(fx, fy); g.scale(dir, 1);
      g.save(); g.translate(-62, 0); g.rotate(wag); P(g, [[6, 0], [-40, -36], [-30, 0], [-40, 36]], '#ff6f3d', 3); g.restore();
      P(g, [[-20, -40], [10, -68], [30, -38]], '#ff6f3d', 3);
      E(g, 0, 0, 70, 48, '#ff9a3d', 0, 3.5);
      g.save(); g.beginPath(); g.ellipse(0, 0, 68, 46, 0, 0, TAU); g.clip(); g.fillStyle = '#fff'; for (const x of [-30, 0]) { g.beginPath(); g.ellipse(x, 0, 9, 50, 0, 0, TAU); g.fill(); } g.fillStyle = '#ffc06b'; g.beginPath(); g.ellipse(10, 30, 50, 18, 0, 0, TAU); g.fill(); g.restore();
      E(g, -4, 18, 16, 9, '#ff6f3d', 0.4, 2.5);
      eye(g, 34, -12, 14, blinkAt(a), 0.6, 0);
      const op = talk(a); if (op > 0.1) E(g, 62, 10, 6, 8 * op, '#8a2a3a', 0, 2.5); else { g.beginPath(); g.arc(56, 10, 8, 0.2, 1.6); line(g, 3); }
      g.restore();
    } },
  { id: 'porco', bg: '#ffc2d4',
    sound() { for (const d of [0, 0.3]) { tone(340, d, 0.18, 'sawtooth', 0.15, 200); tone(170, d, 0.18, 'square', 0.07, 110); } },
    draw(g, t, a) {
      farm(g, t, { seed: 3, sunX: 340 });
      E(g, 190, 262, 150, 26, '#8e5a33', 0, 0); E(g, 190, 258, 130, 18, '#a36a3e', 0, 0); C(g, 90, 256, 6, 'rgba(255,255,255,.3)', 0); C(g, 290, 262, 4, 'rgba(255,255,255,.3)', 0);
      const L = live(a), wig = L ? Math.sin(a * 8) * 0.05 : 0;
      g.save(); g.translate(200, 196); g.rotate(wig);
      g.beginPath(); g.moveTo(-90, -14); g.lineTo(-106, -18); line(g, 5, '#ff85a8');
      g.save(); g.translate(-114, -20); g.rotate(L ? a * 8 : 0); g.beginPath(); for (let k = 0; k <= 30; k++) { const q = k / 30 * TAU * 1.5, r = 3 + k * 0.38; g.lineTo(Math.cos(q) * r, Math.sin(q) * r); } line(g, 5, '#ff85a8'); g.restore();
      for (const x of [-60, -30, 36, 64]) { R(g, x - 10, 20, 22, 44, 8, '#ffa6c0'); R(g, x - 10, 56, 22, 10, 4, '#d9667f', 2); }
      E(g, 0, 0, 96, 60, '#ffa6c0', 0, 3.5);
      E(g, -40, -10, 14, 9, '#8e5a33', 0.4, 0); E(g, 20, 28, 10, 7, '#8e5a33', 0, 0); E(g, -20, 20, 6, 4, '#8e5a33', 0, 0);
      g.restore();
      g.save(); g.translate(292, 160 + (L ? Math.sin(a * 6) * 4 : 0)); g.rotate(L ? Math.sin(a * 5) * 0.1 : 0);
      P(g, [[-34, -28], [-44, -62], [-10, -40]], '#ff8fb0'); P(g, [[34, -28], [44, -62], [10, -40]], '#ff8fb0');
      E(g, 0, 0, 50, 44, '#ffa6c0', 0, 3.5);
      eye(g, -18, -10, 8, blinkAt(a, 0.7)); eye(g, 18, -10, 8, blinkAt(a, 0.7)); cheek(g, -32, 10); cheek(g, 32, 10);
      E(g, 0, 16, 22, 15, '#ff85a8', 0, 3); E(g, -7, 15, 4, 6, '#b0455f', 0, 0); E(g, 7, 15, 4, 6, '#b0455f', 0, 0);
      smile(g, 0, 34, 18, talk(a));
      g.restore();
    } },
  { id: 'foguete', bg: '#2b2f7a',
    sound() { tone(90, 0, 1.4, 'sawtooth', 0.16, 900); tone(60, 0, 1.4, 'square', 0.05, 400); [1319, 1568, 2093].forEach((n, i) => tone(n, 1 + i * 0.1, 0.2, 'sine', 0.08)); },
    draw(g, t, a) {
      g.fillStyle = grad(g, 0, 300, ['#0b1040', '#1c2270', '#3a3f96']); g.fillRect(0, 0, 400, 300);
      for (let i = 0; i < 40; i++) { const tw = live(a) ? 0.5 + 0.5 * Math.sin(t * 4 + i) : 1; g.fillStyle = `rgba(255,255,220,${0.5 + 0.5 * tw})`; const x = hash(i) * 400, y = hash(i + 9) * 230, r = 1 + hash(i + 3) * 2.2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
      C(g, 70, 74, 34, '#b57cff', 3); g.save(); g.beginPath(); g.arc(70, 74, 33, 0, TAU); g.clip(); g.fillStyle = '#9b5ef0'; g.fillRect(36, 70, 70, 12); g.fillRect(36, 88, 70, 7); g.restore();
      g.beginPath(); g.ellipse(70, 76, 58, 12, -0.3, 0, Math.PI); line(g, 5, '#ffd23f');
      C(g, 330, 60, 16, '#ff8a3d', 2.5); C(g, 325, 55, 5, '#ffb070', 0);
      g.fillStyle = grad(g, 240, 300, ['#cfccdf', '#a9a6c0']); g.beginPath(); g.moveTo(0, 262); g.quadraticCurveTo(200, 236, 400, 262); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
      for (const [x, y, r] of [[60, 278, 14], [300, 272, 10], [360, 288, 8]]) E(g, x, y, r, r * 0.4, '#8d8aa3', 0, 0);
      const L = live(a), lift = L ? Math.max(0, Math.sin(a * 1.6)) * 60 : 0, shake = L ? Math.sin(a * 50) * 1.6 : 0, fl = L ? 34 + Math.sin(a * 30) * 8 + lift * 0.3 : 10;
      if (L && lift < 12) for (let k = 0; k < 5; k++) C(g, 200 + (k - 2) * 26 + Math.sin(a * 3 + k) * 4, 250 + Math.abs(k - 2) * 2, 14 + (2 - Math.abs(k - 2)) * 4, 'rgba(255,255,255,.85)', 0);
      g.save(); g.translate(200 + shake, 150 - lift);
      P(g, [[-10, 70], [10, 70], [0, 70 + fl]], '#ffd23f', 0); P(g, [[-16, 66], [16, 66], [0, 66 + fl * 1.5]], 'rgba(255,138,61,.85)', 0);
      P(g, [[-30, 24], [-58, 66], [-30, 60]], '#ff5a5f'); P(g, [[30, 24], [58, 66], [30, 60]], '#ff5a5f');
      g.beginPath(); g.moveTo(-32, 66); g.lineTo(-32, -30); g.quadraticCurveTo(-30, -70, 0, -96); g.quadraticCurveTo(30, -70, 32, -30); g.lineTo(32, 66); g.closePath(); fillOut(g, grad(g, -96, 66, ['#ffffff', '#e6e9f5']), 3.5);
      g.save(); g.clip(); g.beginPath(); g.moveTo(-40, -50); g.quadraticCurveTo(0, -40, 40, -50); g.lineTo(40, -110); g.lineTo(-40, -110); g.fillStyle = '#ff5a5f'; g.fill(); g.restore();
      g.beginPath(); g.moveTo(-32, -30); g.quadraticCurveTo(-30, -70, 0, -96); g.quadraticCurveTo(30, -70, 32, -30); line(g, 3.5);
      C(g, 0, -4, 17, '#4f8dff', 3.5); C(g, 0, -4, 12, '#bfeaff', 0);
      C(g, 0, -2, 8, '#d99a5b', 2); eye(g, -3, -4, 2.4, blinkAt(a)); eye(g, 3, -4, 2.4, blinkAt(a));
      R(g, -8, 66, 16, 8, 3, '#888', 2.5); R(g, -20, 40, 40, 8, 3, '#ffd23f', 0);
      g.restore();
    } },
  { id: 'cachorro', bg: '#c5f0a4',
    sound() { for (const d of [0, 0.3]) { tone(520, d, 0.12, 'sawtooth', 0.17, 260); tone(260, d, 0.12, 'square', 0.07, 160); } },
    draw(g, t, a) {
      farm(g, t, { seed: 6, fence: false, sunX: 340 });
      // casinha
      R(g, 30, 150, 120, 100, 6, '#ffcf7a', 3.5); P(g, [[18, 156], [90, 96], [162, 156]], '#e8403a', 3.5);
      g.beginPath(); g.moveTo(66, 250); g.lineTo(66, 206); g.arc(90, 206, 24, Math.PI, 0); g.lineTo(114, 250); fillOut(g, '#5a3a26', 3);
      g.fillStyle = '#e59a3a'; for (let y = 170; y < 250; y += 18) g.fillRect(34, y, 112, 3);
      // osso
      g.save(); g.translate(170, 270); g.rotate(-0.2); R(g, -20, -5, 40, 10, 5, '#fff7e6', 2.5); for (const s of [-1, 1]) { C(g, s * 21, -5, 6.5, '#fff7e6', 2.5); C(g, s * 21, 5, 6.5, '#fff7e6', 2.5); } R(g, -18, -4, 36, 8, 4, '#fff7e6', 0); g.restore();
      const L = live(a), wag = L ? Math.sin(a * 14) * 0.6 : 0.2;
      g.save(); g.translate(255, 240); g.rotate(-0.9 + wag); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(50, -10, 62, -40); line(g, 11, OUT); line(g, 6, '#c98a4b'); g.restore();
      g.save(); g.translate(285, 0);
      E(g, 0, 212, 52, 48, '#c98a4b', 0, 3.5); E(g, 0, 224, 30, 30, '#f2d4a8', 0, 0);
      for (const s of [-1, 1]) { E(g, s * 30, 256, 20, 12, '#c98a4b', 0, 3); }
      R(g, -30, 158, 60, 10, 5, '#4f8dff', 2.5); C(g, 0, 172, 7, '#ffd23f', 2.5);
      g.save(); g.translate(0, 118 + (L ? Math.sin(a * 6) * 3 : 0)); g.rotate(L ? Math.sin(a * 3) * 0.08 : 0);
      for (const s of [-1, 1]) { g.save(); g.translate(s * 40, -20); g.rotate(s * (0.25 + (L ? Math.sin(a * 10) * 0.12 : 0))); E(g, 0, 22, 14, 30, '#7a4a28', 0, 3); g.restore(); }
      E(g, 0, 0, 46, 42, '#c98a4b', 0, 3.5); E(g, 16, -14, 16, 14, '#f2d4a8', 0, 0);
      eye(g, -16, -8, 8, blinkAt(a, 1.1)); eye(g, 16, -8, 8, blinkAt(a, 1.1));
      E(g, 0, 16, 22, 15, '#f2d4a8', 0, 2.5); E(g, 0, 8, 9, 6, '#3b2a24', 0, 0); C(g, -3, 6, 2, '#fff', 0);
      const op = talk(a); smile(g, 0, 20, 18, op); if (op < 0.1) { g.beginPath(); g.ellipse(4, 30, 7, 10, 0, 0, Math.PI); fillOut(g, '#ff7a8a', 2.5); }
      g.restore(); g.restore();
    } },
  { id: 'sapo', bg: '#a6f0c6',
    sound() { tone(140, 0, 0.18, 'square', 0.14, 90); tone(150, 0.24, 0.22, 'square', 0.14, 85); tone(1200, 0.55, 0.15, 'sine', 0.13, 300); },
    draw(g, t, a) {
      pond(g, t);
      E(g, 80, 250, 40, 12, '#3ccf5a', 0, 2.5); C(g, 80, 244, 8, '#ff8fd6', 2); C(g, 80, 244, 3, '#ffd23f', 0);
      g.beginPath(); g.ellipse(210, 250, 95, 24, 0, 0.3, TAU - 0.2); g.lineTo(210, 250); g.closePath(); fillOut(g, '#2fa84f', 3);
      const L = live(a), jump = L ? Math.max(0, Math.sin(a * 3.5)) * 50 : 0, sq = L && jump < 2 ? 1.05 : 1;
      const fly = [300 + Math.sin(t * 3) * 20, 90 + Math.cos(t * 4) * 12];
      g.save(); g.translate(fly[0], fly[1]); E(g, -6, -8, 7, 5, 'rgba(255,255,255,.8)', -0.5, 1.5); E(g, 6, -8, 7, 5, 'rgba(255,255,255,.8)', 0.5, 1.5); C(g, 0, 0, 6, '#3b3333', 0); eye(g, 3, -1, 2.2, false); g.restore();
      g.save(); g.translate(210, 236 - jump); g.scale(sq, 2 - sq);
      for (const s of [-1, 1]) E(g, s * 52, -6, 26, 16, '#5ccf4a', s * 0.3, 3);
      E(g, 0, -34, 68, 44, '#5ccf4a', 0, 3.5); E(g, 0, -20, 44, 26, '#c8f5a8', 0, 0);
      const tong = L && a < 0.9 ? Math.sin(a / 0.9 * Math.PI) : 0;
      if (tong > 0.05) { g.beginPath(); g.moveTo(0, -44); g.quadraticCurveTo(60 * tong, -40, 95 * tong, -125 * tong); line(g, 7, '#ff5a8a'); C(g, 95 * tong, -125 * tong, 6, '#ff5a8a', 0); }
      for (const s of [-1, 1]) { C(g, s * 30, -74, 20, '#5ccf4a', 3.5); eye(g, s * 30, -76, 13, blinkAt(a, 0.4)); }
      cheek(g, -44, -40); cheek(g, 44, -40);
      for (const s of [-1, 1]) { R(g, s * 22 - 8, -4, 16, 14, 6, '#5ccf4a', 2.5); }
      g.beginPath(); g.moveTo(-40, -48); g.quadraticCurveTo(0, -20, 40, -48); line(g, 3.5);
      g.restore();
    } },
  { id: 'trator', bg: '#d9f0a4',
    sound() { tone(70, 0, 1, 'sawtooth', 0.14, 95); for (let i = 0; i < 6; i++) tone(95, i * 0.15, 0.08, 'square', 0.09, 70); },
    draw(g, t, a) {
      sky(g); sun(g, 56, 52, 24, t * 0.6); cloud(g, 250 + (t * 6) % 50, 40, 0.9);
      g.fillStyle = '#9fdc8a'; g.beginPath(); g.moveTo(0, 165); g.quadraticCurveTo(200, 130, 400, 165); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
      R(g, 310, 100, 60, 70, 4, '#e8403a', 3); P(g, [[302, 104], [340, 76], [378, 104]], '#fff', 3); R(g, 330, 135, 20, 35, 2, '#fff', 2.5);
      g.fillStyle = grad(g, 175, 300, ['#c98a4b', '#9b6a3c']); g.fillRect(0, 175, 400, 125);
      g.strokeStyle = '#8e5a33'; g.lineWidth = 4; for (let i = -6; i < 12; i++) { g.beginPath(); g.moveTo(200 + i * 14, 175); g.lineTo(200 + i * 60, 300); g.stroke(); }
      g.fillStyle = '#4cc34f'; for (let i = 0; i < 10; i++) { const x = 20 + i * 40, y = 186 + (i % 2) * 8; g.beginPath(); g.ellipse(x, y, 6, 4, 0, 0, TAU); g.fill(); }
      const L = live(a), cx = 200 + (L ? Math.sin(a * 1.1) * 24 : 0), spin = L ? a * 4 : 0.3, by = L ? Math.abs(Math.sin(a * 10)) * -2 : 0;
      g.save(); g.translate(cx, by);
      g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 270, 120, 9, 0, 0, TAU); g.fill();
      if (L) for (let k = 0; k < 4; k++) { const q = ((a * 0.9 + k * 0.25) % 1); C(g, 52 + q * 20, 80 - q * 60, 8 + q * 14, `rgba(235,235,245,${0.9 - q * 0.8})`, 0); }
      R(g, 46, 86, 12, 60, 4, '#555', 2.5);
      R(g, -20, 60, 80, 90, 10, '#bfeaff', 0); g.beginPath(); rr(g, -26, 52, 92, 100, 12); line(g, 9, '#2f8f3f'); line(g, 3);
      R(g, -36, 44, 112, 16, 8, '#ffd23f', 3);
      C(g, 18, 104, 12, '#d99a5b', 2.5); C(g, 9, 94, 5, '#d99a5b', 2); C(g, 27, 94, 5, '#d99a5b', 2); eye(g, 22, 102, 3, blinkAt(a)); smile(g, 20, 110, 8, 0);
      R(g, -70, 146, 190, 56, 14, '#3ccf5a', 3.5); R(g, 50, 122, 76, 30, 10, '#3ccf5a', 3);
      g.fillStyle = 'rgba(255,255,255,.4)'; rr(g, -60, 152, 160, 7, 3); g.fill(); C(g, 118, 168, 8, '#fff7a8', 2.5);
      for (const [wx, wy, r] of [[-38, 214, 52], [92, 232, 34]]) { C(g, wx, wy, r, '#2d2d3a', 3.5); g.save(); g.translate(wx, wy); g.rotate(spin); g.fillStyle = '#1c1c26'; for (let k = 0; k < 10; k++) { g.rotate(TAU / 10); g.fillRect(r - 6, -5, 9, 10); } g.restore(); C(g, wx, wy, r * 0.5, '#ffd23f', 3); C(g, wx, wy, r * 0.16, '#d99a00', 0); }
      g.restore();
    } },
  { id: 'pato', bg: '#bfe9ff',
    sound() { for (let i = 0; i < 3; i++) { tone(700, i * 0.2, 0.12, 'sawtooth', 0.13, 420); tone(350, i * 0.2, 0.12, 'square', 0.05, 210); } },
    draw(g, t, a) {
      pond(g, t);
      const L = live(a), bob = L ? Math.sin(a * 3) * 5 : 0, dx = L ? Math.sin(a * 0.9) * 30 : 0;
      // patinho
      g.save(); g.translate(300 + dx * 0.8, 232 + (L ? Math.sin(a * 3 + 1) * 4 : 0));
      E(g, 0, 0, 26, 16, '#ffd23f', 0, 3); C(g, 18, -20, 14, '#ffd23f', 3); P(g, [[28, -22], [42, -18], [28, -14]], '#ff8a3d', 2.5); eye(g, 20, -24, 4, blinkAt(a, 0.5));
      g.restore();
      g.save(); g.translate(170 + dx, 214 + bob);
      g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(0, 40, 92, 10, 0, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(-80, 0); g.quadraticCurveTo(-86, -38, -60, -30); g.quadraticCurveTo(-20, -30, 20, -20); g.quadraticCurveTo(80, -18, 70, 16); g.quadraticCurveTo(50, 44, -20, 40); g.quadraticCurveTo(-74, 36, -80, 0); fillOut(g, '#fff', 3.5);
      g.save(); g.translate(-10, 2); g.rotate(L ? Math.sin(a * 16) * 0.25 - 0.1 : -0.1); g.beginPath(); g.moveTo(-34, -6); g.quadraticCurveTo(0, -22, 36, 0); g.quadraticCurveTo(0, 24, -34, -6); fillOut(g, '#eef3ff', 3); g.restore();
      g.save(); g.translate(48, -48); g.rotate(L ? Math.sin(a * 4) * 0.1 : 0);
      g.beginPath(); g.moveTo(-14, 30); g.lineTo(-12, 8); g.lineTo(12, 8); g.lineTo(16, 34); fillOut(g, '#fff', 0);
      C(g, 0, 0, 30, '#fff', 3.5); R(g, -16, 22, 34, 16, 6, '#fff', 0);
      eye(g, 8, -8, 8, blinkAt(a, 0.2), 0.5, 0); cheek(g, -10, 8, 7);
      const op = talk(a);
      P(g, [[20, 0], [54, 2 - op * 4], [52, 8], [22, 12]], '#ff8a3d', 3); P(g, [[22, 12], [50, 12 + op * 10], [20, 18 + op * 6]], '#ff7a2a', 3);
      g.restore(); g.restore();
    } },
  { id: 'gato', bg: '#ffe0c2',
    sound() { tone(520, 0, 0.3, 'triangle', 0.2, 950); tone(260, 0, 0.3, 'sawtooth', 0.04, 475); tone(950, 0.28, 0.5, 'triangle', 0.2, 480); tone(475, 0.28, 0.5, 'sawtooth', 0.04, 240); },
    draw(g, t, a) {
      g.fillStyle = grad(g, 0, 200, ['#ffe9d2', '#ffd9b3']); g.fillRect(0, 0, 400, 200);
      g.fillStyle = 'rgba(255,255,255,.35)'; for (let x = 0; x < 400; x += 40) g.fillRect(x, 0, 16, 200);
      R(g, 250, 30, 110, 96, 8, '#8fd3ff', 5); C(g, 325, 62, 14, '#ffd23f', 0); cloud(g, 262, 80, 0.55); g.beginPath(); g.moveTo(305, 30); g.lineTo(305, 126); g.moveTo(250, 78); g.lineTo(360, 78); line(g, 5, '#fff'); g.beginPath(); rr(g, 250, 30, 110, 96, 8); line(g, 3);
      R(g, 240, 124, 130, 10, 4, '#fff', 2.5);
      g.fillStyle = grad(g, 200, 300, ['#d99a5b', '#b57a3f']); g.fillRect(0, 200, 400, 100); g.fillStyle = '#c4884b'; for (let y = 214; y < 300; y += 24) g.fillRect(0, y, 400, 3);
      E(g, 180, 250, 120, 30, '#ff5a8a', 0, 3.5); E(g, 180, 242, 104, 18, '#ff85a8', 0, 0);
      const L = live(a), yx = L ? 330 + Math.sin(a * 2) * 30 : 330, yr = L ? Math.sin(a * 2) * 3 : 0;
      g.beginPath(); g.moveTo(yx - 20, 262); g.quadraticCurveTo(yx - 80, 290, yx - 140, 270); line(g, 3, '#4f8dff');
      C(g, yx, 250, 22, '#4f8dff', 3); g.save(); g.translate(yx, 250); g.rotate(yr); g.beginPath(); for (let k = -2; k <= 2; k++) { g.moveTo(-18, k * 7); g.quadraticCurveTo(0, k * 7 + 8, 18, k * 7); } line(g, 2, '#2a6bd1'); g.restore();
      g.save(); g.translate(120, 200); g.rotate(L ? Math.sin(a * 2.5) * 0.3 : 0); g.beginPath(); g.moveTo(0, 30); g.quadraticCurveTo(-60, 20, -56, -40); line(g, 18, OUT); line(g, 12, '#ff9f43'); g.restore();
      g.save(); g.translate(180, 0);
      E(g, 0, 200, 56, 52, '#ff9f43', 0, 3.5); E(g, 0, 214, 30, 34, '#ffe0b8', 0, 0);
      g.strokeStyle = '#e07a1f'; g.lineWidth = 5; g.lineCap = 'round'; for (const y of [170, 186]) { g.beginPath(); g.moveTo(-50, y); g.lineTo(-34, y + 4); g.stroke(); g.beginPath(); g.moveTo(50, y); g.lineTo(34, y + 4); g.stroke(); }
      for (const s of [-1, 1]) E(g, s * 24, 246, 18, 10, '#ff9f43', 0, 3);
      g.save(); g.translate(0, 116); g.rotate(L ? Math.sin(a * 3) * 0.1 : 0);
      for (const s of [-1, 1]) { P(g, [[s * 44, -16], [s * 40, -64], [s * 10, -38]], '#ff9f43', 3.5); P(g, [[s * 36, -24], [s * 35, -52], [s * 18, -36]], '#ffb3c6', 0); }
      E(g, 0, 0, 54, 46, '#ff9f43', 0, 3.5);
      g.strokeStyle = '#e07a1f'; g.lineWidth = 5; for (const dx of [-10, 0, 10]) { g.beginPath(); g.moveTo(dx, -44); g.lineTo(dx, -30); g.stroke(); }
      eye(g, -20, -6, 11, blinkAt(a, 0.9), 0, 0.3); eye(g, 20, -6, 11, blinkAt(a, 0.9), 0, 0.3); cheek(g, -34, 14); cheek(g, 34, 14);
      P(g, [[-6, 10], [6, 10], [0, 17]], '#ff6f91', 2);
      const op = talk(a); if (op > 0.1) smile(g, 0, 20, 14, op); else { g.beginPath(); g.moveTo(-10, 22); g.quadraticCurveTo(-5, 27, 0, 20); g.quadraticCurveTo(5, 27, 10, 22); line(g, 2.5); }
      g.strokeStyle = OUT; g.lineWidth = 2; for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(s * 20, 16 + k * 4); g.lineTo(s * 58, 12 + k * 9); g.stroke(); }
      g.restore(); g.restore();
    } },
  { id: 'trem', bg: '#bfe0ff',
    sound() { tone(880, 0, 0.45, 'triangle', 0.18, 990); tone(1320, 0, 0.45, 'sine', 0.08, 1480); tone(990, 0.5, 0.6, 'triangle', 0.18, 880); tone(1480, 0.5, 0.6, 'sine', 0.08, 1320); for (let i = 0; i < 4; i++) tone(120, 1.15 + i * 0.16, 0.08, 'square', 0.08, 80); },
    draw(g, t, a) {
      farm(g, t, { seed: 9, fence: false, sunX: 340 });
      g.fillStyle = '#c9a070'; g.fillRect(0, 252, 400, 10);
      const L = live(a), cx = L ? Math.sin(a * 0.9) * 26 : 0, spin = L ? a * 6 : 0.2;
      g.fillStyle = '#8e5a33'; for (let x = (-(cx * 2) % 24) - 24; x < 400; x += 24) g.fillRect(x, 256, 12, 14);
      g.fillStyle = '#777'; g.fillRect(0, 254, 400, 4);
      g.save(); g.translate(cx, 0);
      for (let k = 0; k < 4; k++) { const q = L ? ((a * 0.7 + k * 0.25) % 1) : k * 0.22 + 0.1, show = L || k < 2; if (show) C(g, 276 - q * 40 - (L ? 0 : k * 10), 94 - q * 70, 12 + q * 16, `rgba(255,255,255,${L ? 0.95 - q * 0.7 : 0.9})`, 2); }
      // vagão
      R(g, 16, 170, 110, 60, 8, '#4f8dff', 3.5); R(g, 26, 158, 90, 16, 6, '#ffd23f', 3); C(g, 48, 158, 10, '#ff5a5f', 2.5); C(g, 72, 154, 12, '#3ccf5a', 2.5); C(g, 96, 158, 10, '#b57cff', 2.5);
      R(g, 122, 204, 22, 8, 3, '#555', 2);
      // locomotiva
      R(g, 140, 110, 80, 120, 10, '#ff5a5f', 3.5); R(g, 152, 124, 56, 40, 8, '#bfeaff', 3);
      C(g, 180, 150, 12, '#d99a5b', 2.5); C(g, 171, 140, 5, '#d99a5b', 2); C(g, 189, 140, 5, '#d99a5b', 2); eye(g, 176, 148, 3, blinkAt(a)); eye(g, 186, 148, 3, blinkAt(a));
      R(g, 130, 98, 100, 16, 6, '#3b3b48', 3);
      R(g, 218, 160, 100, 70, 14, '#ff5a5f', 3.5); g.fillStyle = 'rgba(255,255,255,.35)'; rr(g, 226, 166, 84, 8, 4); g.fill();
      R(g, 228, 176, 80, 6, 3, '#ffd23f', 0); R(g, 228, 200, 80, 6, 3, '#ffd23f', 0);
      g.beginPath(); g.moveTo(262, 160); g.lineTo(258, 118); g.lineTo(294, 118); g.lineTo(288, 160); fillOut(g, '#3b3b48', 3); R(g, 252, 110, 48, 12, 4, '#3b3b48', 3);
      C(g, 304, 150, 9, '#ffd23f', 3); C(g, 318, 196, 10, '#fff7a8', 3);
      P(g, [[318, 214], [344, 232], [318, 232]], '#ffd23f', 3);
      for (const [wx, r] of [[44, 18], [98, 18], [170, 24], [232, 18], [284, 18]]) { C(g, wx, 238, r, '#2d2d3a', 3); g.save(); g.translate(wx, 238); g.rotate(spin); R(g, -2, -r + 4, 4, r * 2 - 8, 2, '#9a9aae', 0); R(g, -r + 4, -2, r * 2 - 8, 4, 2, '#9a9aae', 0); g.restore(); C(g, wx, 238, 4, '#ff5a5f', 0); }
      g.restore();
    } },
  { id: 'ovelha', bg: '#e6f7d6',
    sound() { for (let i = 0; i < 8; i++) tone(i % 2 ? 390 : 440, 0.05 + i * 0.08, 0.1, 'sawtooth', 0.12, i % 2 ? 380 : 430); },
    draw(g, t, a) {
      farm(g, t, { seed: 12 });
      const L = live(a), hop = L ? -Math.abs(Math.sin(a * 4)) * 22 : 0;
      g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(200, 268, 100 + hop, 10, 0, 0, TAU); g.fill();
      g.save(); g.translate(0, hop);
      for (const x of [140, 170, 230, 260]) { R(g, x - 8, 210, 16, 50, 7, '#4a3a3a', 3); }
      const puff = [[-70, 0, 34], [-40, -28, 36], [0, -38, 38], [40, -28, 36], [70, 0, 34], [40, 24, 34], [0, 30, 36], [-40, 24, 34], [0, -2, 46]];
      g.save(); g.translate(200, 190); for (const [x, y, r] of puff) C(g, x, y, r + 2, OUT, 0); for (const [x, y, r] of puff) C(g, x, y, r - 1, '#ffffff', 0); for (const [x, y, r] of puff.slice(0, 5)) C(g, x - 6, y - 8, r * 0.35, 'rgba(230,235,245,.9)', 0); g.restore();
      g.save(); g.translate(290, 160); g.rotate(L ? Math.sin(a * 4) * 0.12 : 0);
      for (const s of [-1, 1]) E(g, s * 34, -8, 18, 8, '#4a3a3a', s * 0.4, 3);
      E(g, 0, 6, 30, 38, '#4a3a3a', 0, 3.5);
      for (const [x, y, r] of [[-16, -30, 14], [0, -38, 15], [16, -30, 14]]) C(g, x, y, r, '#fff', 2.5);
      eye(g, -11, 0, 8, blinkAt(a, 0.3)); eye(g, 11, 0, 8, blinkAt(a, 0.3)); cheek(g, -20, 18, 7); cheek(g, 20, 18, 7);
      E(g, 0, 22, 6, 4, '#2b1d18', 0, 0); smile(g, 0, 30, 14, talk(a));
      g.restore(); g.restore();
    } },
];

// ================= DOM e estilo =================
const css = `
#qc{position:fixed;inset:0;display:none;z-index:4;background:radial-gradient(circle at 20% 20%,#fff6c9 0 14%,transparent 40%),linear-gradient(135deg,#c8b6ff,#a9dcff 55%,#c9f5b0);touch-action:none;overflow:hidden}
body.app-quebracabeca #qc{display:block;animation:qcIn .35s}
body.app-quebracabeca #hub{display:none}
@keyframes qcIn{from{opacity:0;transform:scale(1.03)}}
#qc canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#qcBar{position:absolute;display:flex;gap:10px;z-index:2;top:calc(10px + env(safe-area-inset-top));left:calc(12px + env(safe-area-inset-left))}
#qc.land #qcBar{flex-direction:column}
#qc .qb{width:60px;height:60px;border-radius:50%;background:#fff;display:grid;place-items:center;box-shadow:0 5px 0 rgba(0,0,0,.18);border:0;padding:0;cursor:pointer;touch-action:manipulation}
#qc .qb svg{width:36px;height:36px}
#qc .qb:active{transform:translateY(4px);box-shadow:0 1px 0 rgba(0,0,0,.18)}
#qcNext{position:absolute;z-index:3;width:clamp(96px,26vmin,150px);height:clamp(96px,26vmin,150px);border-radius:50%;background:#3ccf5a;border:7px solid #fff;display:none;place-items:center;box-shadow:0 9px 0 rgba(0,0,0,.2);transform:translate(-50%,-50%);cursor:pointer;touch-action:manipulation;padding:0}
#qcNext svg{width:58%;height:58%;margin-left:8%}
#qcNext.on{display:grid;animation:qcPop .5s cubic-bezier(.3,1.6,.5,1) both,qcBeat 1.1s .5s infinite}
@keyframes qcPop{from{transform:translate(-50%,-50%) scale(.2)}}
@keyframes qcBeat{50%{transform:translate(-50%,-50%) scale(1.08)}}
#qcPick{position:absolute;inset:0;z-index:5;display:none;background:rgba(80,60,160,.55);padding:calc(86px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) calc(16px + env(safe-area-inset-left));overflow-y:auto;touch-action:pan-y;-webkit-overflow-scrolling:touch}
#qc.land #qcPick{padding-left:calc(90px + env(safe-area-inset-left));padding-top:calc(16px + env(safe-area-inset-top))}
#qcPick.on{display:block;animation:qcIn .3s}
#qcGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(110px,26vmin,170px),1fr));gap:14px}
.qcT{position:relative;aspect-ratio:4/3;border-radius:18px;border:5px solid #fff;overflow:hidden;box-shadow:0 6px 0 rgba(0,0,0,.2);padding:0;cursor:pointer;touch-action:manipulation;animation:qcPopT .4s cubic-bezier(.3,1.6,.5,1) both}
.qcT canvas{width:100%;height:100%;display:block}
.qcT.cur{border-color:#ffd23f;transform:scale(1.04)}
.qcT .st{position:absolute;right:4px;top:4px;width:34%;height:auto;filter:drop-shadow(0 2px 0 rgba(0,0,0,.25))}
.qcT:active{transform:translateY(4px)}
@keyframes qcPopT{from{transform:scale(.4);opacity:0}}
@media (prefers-reduced-motion:reduce){body.app-quebracabeca #qc,#qcNext.on,#qcPick.on,.qcT{animation:none}}
`;
const SV = {
  home: '<svg viewBox="0 0 32 32"><path d="M4 15L16 5l12 10" fill="none" stroke="#e8524a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 14v13h16V14" fill="#ffefd0" stroke="#e8524a" stroke-width="3" stroke-linejoin="round"/><rect x="13" y="19" width="6" height="8" fill="#9b6a3c"/></svg>',
  pics: '<svg viewBox="0 0 32 32"><rect x="3" y="6" width="26" height="20" rx="4" fill="#bfeaff" stroke="#4f8dff" stroke-width="2.5"/><circle cx="22" cy="12" r="3" fill="#ffd23f"/><path d="M4 24l8-9 6 6 4-4 7 7z" fill="#3ccf5a"/></svg>',
  snd: '<svg viewBox="0 0 32 32"><path d="M4 12h6l8-6v20l-8-6H4z" fill="#333"/><path class="wave" d="M22 11c2 1.5 3 3 3 5s-1 3.5-3 5" fill="none" stroke="#333" stroke-width="3" stroke-linecap="round"/><path class="xx" d="M21 12l8 8M29 12l-8 8" stroke="#333" stroke-width="3" stroke-linecap="round" style="display:none"/></svg>',
  next: '<svg viewBox="0 0 64 64"><path d="M18 10l34 22-34 22z" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/></svg>',
  star: '<svg class="st" viewBox="-12 -12 24 24"><path d="M0,-11L3.2,-3.6L11,-3.4L5,1.6L6.8,9.4L0,5L-6.8,9.4L-5,1.6L-11,-3.4L-3.2,-3.6Z" fill="#ffd23f" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>',
};
let root, cv, ctx, nextBtn, pickEl, built = false;
function build() {
  if (built) return; built = true;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  root = document.createElement('div'); root.id = 'qc';
  root.innerHTML = `<canvas></canvas><div id="qcBar"><button class="qb" id="qcHome" aria-label="Início">${SV.home}</button><button class="qb" id="qcPics" aria-label="Figuras">${SV.pics}</button><button class="qb" id="qcMute" aria-label="Som">${SV.snd}</button></div><button id="qcNext" aria-label="Próxima">${SV.next}</button><div id="qcPick"><div id="qcGrid"></div></div><i id="qcSafe" style="position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)"></i>`;
  document.body.appendChild(root);
  cv = root.querySelector('canvas'); ctx = cv.getContext('2d');
  nextBtn = root.querySelector('#qcNext'); pickEl = root.querySelector('#qcPick');
  root.querySelector('#qcHome').addEventListener('click', () => { audio(); snd.click(); (window.wipe || (f => f()))(() => window.Hub ? window.Hub.show() : close()); });
  root.querySelector('#qcPics').addEventListener('click', () => { audio(); snd.click(); if (pickEl.classList.contains('on')) pickEl.classList.remove('on'); else openPicker(); });
  root.querySelector('#qcMute').addEventListener('click', e => { e.stopPropagation(); audio(); const m = document.getElementById('mute1'); if (m) m.click(); else syncMute(); syncMute(); });
  nextBtn.addEventListener('click', () => { audio(); snd.next(); nextPuzzle(); });
  pickEl.addEventListener('click', e => {
    const b = e.target.closest('.qcT'); audio();
    if (!b) { pickEl.classList.remove('on'); return; }
    snd.click(); pickEl.classList.remove('on'); save.idx = +b.dataset.i; store(); (window.wipe || (f => f()))(() => startPuzzle(save.idx));
  });
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  addEventListener('resize', () => { if (isOpen) layout(true); });
  addEventListener('orientationchange', () => setTimeout(() => { if (isOpen) layout(true); }, 250));
}
function syncMute() {
  const src = document.querySelector('#mute1 .wave');
  const m = src ? src.style.display === 'none' : mutedLocal();
  root.querySelectorAll('#qcMute .wave').forEach(e => e.style.display = m ? 'none' : '');
  root.querySelectorAll('#qcMute .xx').forEach(e => e.style.display = m ? '' : 'none');
}
function openPicker() {
  const grid = pickEl.querySelector('#qcGrid');
  grid.innerHTML = PICS.map((p, i) => `<button class="qcT${i === cur ? ' cur' : ''}" data-i="${i}" aria-label="${p.id}" style="background:${p.bg};animation-delay:${i * 0.03}s"><canvas width="240" height="180"></canvas>${save.stars[p.id] ? SV.star : ''}</button>`).join('');
  grid.querySelectorAll('.qcT').forEach(b => { const c = b.querySelector('canvas'), g = c.getContext('2d'); g.scale(240 / 400, 180 / 300); PICS[+b.dataset.i].draw(g, 0, -1); });
  pickEl.classList.add('on');
}

// ================= Estado do jogo =================
let isOpen = false, raf = 0, last = 0, T = 0;
let W = 0, H = 0, DPR = 1, land = true;
let B = { x: 0, y: 0, w: 400, h: 300 }, TR = { x: 0, y: 0, w: 100, h: 100 };
let cur = 0, pieces = [], pic = null, state = 'play', doneT = 0, aT = -1, ghostA = 0.4, lastProg = 0, wrongDrops = 0;
const drags = new Map();
let parts = [];

function piecesFor(level, idx) {
  const n = level < 3 ? 2 : level < 8 ? 3 : 4, v = idx % 2;
  if (n === 2) return v ? [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]] : [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]];
  if (n === 3) return v ? [[0.5, 0, 0.5, 1], [0, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5]] : [[0, 0, 0.5, 1], [0.5, 0, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]];
  return [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]];
}
function startPuzzle(i) {
  cur = ((i % PICS.length) + PICS.length) % PICS.length; save.idx = cur; store();
  const lv = save.done;
  const shapes = piecesFor(lv, cur);
  ghostA = shapes.length === 2 ? 0.45 : shapes.length === 3 ? 0.36 : Math.max(0.2, 0.3 - (lv - 8) * 0.01);
  const order = shapes.map((_, k) => k).sort(() => Math.random() - 0.5);
  pieces = shapes.map(([sx, sy, sw, sh], k) => ({ k, sx, sy, sw, sh, placed: false, slot: order.indexOf(k), x: 0, y: 0, s: 0.5, tilt: (Math.random() - 0.5) * 0.16, drag: null, fly: 0, pop: 0, wig: 0, hx: 0, hy: 0, hs: 0.5, ht: 0 }));
  state = 'play'; doneT = 0; aT = -1; parts = []; drags.clear(); wrongDrops = 0; lastProg = T;
  nextBtn.classList.remove('on');
  layout(true);
  for (const p of pieces) { p.x = p.hx; p.y = p.hy + H * 0.15; p.s = p.hs * 0.3; p.ht = T + p.slot * 0.08; }
}
function nextPuzzle() { nextBtn.classList.remove('on'); (window.wipe || (f => f()))(() => startPuzzle(cur + 1)); }

function layout(resetTray) {
  DPR = Math.min(2.5, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  land = W >= H * 1.05; root.classList.toggle('land', land);
  let st = { paddingTop: 0, paddingRight: 0, paddingBottom: 0, paddingLeft: 0 };
  try { st = getComputedStyle(root.querySelector('#qcSafe')); } catch (e) {}
  const [sT, sR, sB, sL] = [st.paddingTop, st.paddingRight, st.paddingBottom, st.paddingLeft].map(v => parseFloat(v) || 0);
  const pad = 14;
  let ax, ay, aw, ah;
  if (land) { ax = 86 + sL; ay = pad + sT; aw = W - ax - pad - sR; ah = H - ay - pad - sB; }
  else { ax = pad + sL; ay = 84 + sT; aw = W - ax - pad - sR; ah = H - ay - pad - sB; }
  let bw, bh;
  if (land) {
    bw = Math.min(aw * 0.6, ah * 4 / 3); bh = bw * 0.75;
    B = { x: ax, y: ay + (ah - bh) / 2, w: bw, h: bh };
    TR = { x: B.x + bw + 16, y: ay, w: aw - bw - 16, h: ah };
  } else {
    bw = Math.min(aw, ah * 0.52 * 4 / 3); bh = bw * 0.75;
    B = { x: ax + (aw - bw) / 2, y: ay, w: bw, h: bh };
    TR = { x: ax, y: B.y + bh + 16, w: aw, h: ah - bh - 16 };
  }
  // imagem da figura no tamanho do tabuleiro
  pic = document.createElement('canvas'); pic.width = Math.max(1, Math.round(B.w * DPR)); pic.height = Math.max(1, Math.round(B.h * DPR));
  const pg = pic.getContext('2d'); pg.scale(pic.width / 400, pic.height / 300); PICS[cur].draw(pg, 0, -1);
  // lugares no cesto
  const n = pieces.length;
  // escolhe a grade do cesto que deixa as peças maiores
  let cols = 1, best = -1;
  for (let c = 1; c <= n; c++) {
    const rws = Math.ceil(n / c), cw0 = TR.w / c, ch0 = TR.h / rws;
    const sc = Math.min(...pieces.map(p => Math.min(1, cw0 * 0.86 / (p.sw * B.w), ch0 * 0.86 / (p.sh * B.h))));
    if (sc > best + 0.01) { best = sc; cols = c; }
  }
  const rows = Math.ceil(n / cols), cw = TR.w / cols, ch = TR.h / rows;
  for (const p of pieces) {
    const k = p.slot, c = k % cols, r = Math.floor(k / cols);
    const pw = p.sw * B.w, ph = p.sh * B.h;
    p.hs = Math.min(1, (cw * 0.86) / pw, (ch * 0.86) / ph);
    p.hx = TR.x + cw * (c + 0.5) + (hash(k + cur * 3) - 0.5) * cw * 0.08;
    p.hy = TR.y + ch * (r + 0.5) + (hash(k + 11 + cur) - 0.5) * ch * 0.08;
    if (p.placed) { const s = slotOf(p); p.x = s.x; p.y = s.y; p.s = 1; }
    else if (resetTray && !p.drag) { p.x = p.hx; p.y = p.hy; p.s = p.hs; }
  }
  if (nextBtn) { nextBtn.style.left = (TR.x + TR.w / 2) + 'px'; nextBtn.style.top = (TR.y + TR.h / 2) + 'px'; }
}
function slotOf(p) { return { x: B.x + (p.sx + p.sw / 2) * B.w, y: B.y + (p.sy + p.sh / 2) * B.h, w: p.sw * B.w, h: p.sh * B.h }; }
function snapR(p) { const s = slotOf(p); return Math.max(70, Math.min(s.w, s.h) * 0.42); }

// ================= Toque =================
function pt(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function hitPiece(x, y) {
  const list = pieces.filter(p => !p.placed && !p.drag).sort((a, b) => (b.z || 0) - (a.z || 0));
  for (const p of list) { const w = p.sw * B.w * p.s / 2 + 16, h = p.sh * B.h * p.s / 2 + 16; if (Math.abs(x - p.x) < w && Math.abs(y - p.y) < h) return p; }
  return null;
}
let zc = 1;
function down(e) {
  audio();
  const q = pt(e);
  if (state === 'done') {
    if (q.x > B.x && q.x < B.x + B.w && q.y > B.y && q.y < B.y + B.h) { aT = 0; PICS[cur].sound(); burst(q.x, q.y, 14); }
    return;
  }
  const p = hitPiece(q.x, q.y); if (!p) return;
  try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  p.drag = { id: e.pointerId, ox: (q.x - p.x) / p.s, oy: (q.y - p.y) / p.s, tx: q.x, ty: q.y };
  p.z = ++zc; drags.set(e.pointerId, p); snd.pick(); lastProg = T; hintOff();
}
function move(e) {
  const p = drags.get(e.pointerId); if (!p) return;
  const q = pt(e); p.drag.tx = q.x; p.drag.ty = q.y;
}
function up(e) {
  const p = drags.get(e.pointerId); if (!p) return;
  drags.delete(e.pointerId);
  p.drag = null;
  if (p.placed) return;
  const s = slotOf(p), dist = Math.hypot(p.x - s.x, p.y - s.y);
  if (dist < snapR(p) * 1.6) return place(p);
  const onBoard = p.x > B.x && p.x < B.x + B.w && p.y > B.y && p.y < B.y + B.h;
  if (onBoard) { p.fly = 1; snd.back(); wrongDrops++; if (wrongDrops >= 2) lastProg = T - 20; }
  else { p.hx = Math.min(W - 40, Math.max(40, p.x)); p.hy = Math.min(H - 40, Math.max(40, p.y)); }
}
function place(p) {
  if (p.placed) return;
  if (p.drag) { drags.delete(p.drag.id); p.drag = null; }
  p.placed = true; p.pop = 1; p.tilt = 0; lastProg = T; hintOff();
  const k = pieces.filter(q => q.placed).length - 1;
  snd.snap(k);
  const s = slotOf(p); burst(s.x, s.y, 12, true);
  if (pieces.every(q => q.placed)) finish();
}
function finish() {
  state = 'done'; doneT = 0;
  const p = PICS[cur];
  if (!save.stars[p.id]) save.stars[p.id] = true;
  save.done++; store();
  setTimeout(() => { if (state === 'done' && isOpen) { snd.tada(); confetti(); } }, 250);
  setTimeout(() => { if (state === 'done' && isOpen) { aT = 0; p.sound(); } }, 900);
  setTimeout(() => { if (state === 'done' && isOpen) nextBtn.classList.add('on'); }, 1700);
}
let hint = null;
function hintOff() { hint = null; }

// ================= Partículas =================
const CONF = ['#ff5a5f', '#ffd23f', '#3ccf5a', '#4f8dff', '#ff8fd6', '#b57cff', '#ff8a3d'];
function burst(x, y, n, star) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 120 + Math.random() * 220; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 300, life: 0.7 + Math.random() * 0.4, t: 0, r: 5 + Math.random() * 5, c: CONF[i % CONF.length], kind: star ? 2 : 0, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 10 }); } }
function confetti() {
  for (let i = 0; i < 90; i++) parts.push({ x: Math.random() * W, y: -20 - Math.random() * H * 0.4, vx: (Math.random() - 0.5) * 120, vy: 80 + Math.random() * 160, g: 140, life: 3.2 + Math.random(), t: 0, r: 6 + Math.random() * 6, c: CONF[i % CONF.length], kind: i % 3, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 8, sway: Math.random() * TAU });
  for (const [x, y] of [[B.x, B.y], [B.x + B.w, B.y], [B.x + B.w / 2, B.y + B.h]]) burst(x, y, 16, true);
}
function starPath(g, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); }

// ================= Laço =================
function step(dt) {
  T += dt;
  if (state === 'done') { doneT += dt; if (aT >= 0) aT += dt; }
  for (const p of pieces) {
    if (p.placed) { const s = slotOf(p); p.x += (s.x - p.x) * Math.min(1, dt * 18); p.y += (s.y - p.y) * Math.min(1, dt * 18); p.s += (1 - p.s) * Math.min(1, dt * 14); p.tilt *= 0.8; p.pop = Math.max(0, p.pop - dt * 3); continue; }
    if (T < p.ht) continue;
    if (p.drag) {
      p.s += (1 - p.s) * Math.min(1, dt * 12);
      const tx = p.drag.tx - p.drag.ox * p.s, ty = p.drag.ty - p.drag.oy * p.s;
      p.x += (tx - p.x) * Math.min(1, dt * 30); p.y += (ty - p.y) * Math.min(1, dt * 30);
      p.x = Math.max(10, Math.min(W - 10, p.x)); p.y = Math.max(10, Math.min(H - 10, p.y));
      p.tilt *= 0.85;
      const s = slotOf(p); if (Math.hypot(p.x - s.x, p.y - s.y) < snapR(p)) place(p);
    } else {
      const k = p.fly ? 7 : 10;
      p.x += (p.hx - p.x) * Math.min(1, dt * k); p.y += (p.hy - p.y) * Math.min(1, dt * k); p.s += (p.hs - p.s) * Math.min(1, dt * 10);
      if (Math.hypot(p.hx - p.x, p.hy - p.y) < 2) p.fly = 0;
    }
  }
  // ajuda: depois de um tempo sem encaixar, mostra qual peça vai onde
  if (state === 'play' && !drags.size) {
    const idle = T - lastProg;
    if (idle > 9 && !hint) { const un = pieces.filter(p => !p.placed); if (un.length) { hint = { p: un[Math.floor(Math.random() * un.length)], t0: T }; snd.hint(); } }
    if (hint && (hint.p.placed || hint.p.drag)) hint = null;
  }
  for (const q of parts) { q.t += dt; q.vy += q.g * dt; q.x += q.vx * dt + (q.sway !== undefined ? Math.sin(q.t * 3 + q.sway) * 40 * dt : 0); q.y += q.vy * dt; q.rot += q.vr * dt; }
  parts = parts.filter(q => q.t < q.life && q.y < H + 40);
}
function drawPieceAt(g, p, x, y, s, tilt, shadow) {
  const pw = p.sw * B.w, ph = p.sh * B.h, r = Math.min(pw, ph) * 0.06;
  g.save(); g.translate(x, y); g.rotate(tilt); g.scale(s, s);
  if (shadow) { g.shadowColor = 'rgba(40,20,80,.35)'; g.shadowBlur = shadow; g.shadowOffsetY = shadow * 0.5; }
  rr(g, -pw / 2, -ph / 2, pw, ph, r); g.fillStyle = '#fff'; g.fill();
  g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.save(); rr(g, -pw / 2, -ph / 2, pw, ph, r); g.clip();
  g.drawImage(pic, p.sx * pic.width, p.sy * pic.height, p.sw * pic.width, p.sh * pic.height, -pw / 2, -ph / 2, pw, ph);
  g.restore();
  rr(g, -pw / 2, -ph / 2, pw, ph, r); g.lineWidth = 4 / s; g.strokeStyle = '#fff'; g.stroke();
  g.restore();
}
function render() {
  const g = ctx; g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H);
  // cesto
  g.fillStyle = 'rgba(255,255,255,.28)'; rr(g, TR.x, TR.y, TR.w, TR.h, 26); g.fill();
  g.setLineDash([12, 10]); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.7)'; rr(g, TR.x + 4, TR.y + 4, TR.w - 8, TR.h - 8, 22); g.stroke(); g.setLineDash([]);
  // tabuleiro
  const pop = state === 'done' ? 1 + Math.max(0, Math.sin(Math.min(1, doneT * 2.5) * Math.PI)) * 0.04 : 1;
  g.save(); g.translate(B.x + B.w / 2, B.y + B.h / 2); g.scale(pop, pop); g.translate(-B.x - B.w / 2, -B.y - B.h / 2);
  const fr = 10;
  g.shadowColor = 'rgba(40,20,80,.3)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
  g.fillStyle = state === 'done' ? '#ffd23f' : '#fff'; rr(g, B.x - fr, B.y - fr, B.w + fr * 2, B.h + fr * 2, 22); g.fill();
  g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
  g.save(); rr(g, B.x, B.y, B.w, B.h, 14); g.clip();
  if (state === 'done') {
    g.translate(B.x, B.y); g.scale(B.w / 400, B.h / 300); PICS[cur].draw(g, T, aT);
  } else {
    g.fillStyle = '#fff'; g.fillRect(B.x, B.y, B.w, B.h);
    g.globalAlpha = ghostA; g.drawImage(pic, B.x, B.y, B.w, B.h); g.globalAlpha = 1;
    for (const p of pieces) {
      if (p.placed) continue;
      const s = slotOf(p), hot = hint && hint.p === p, near = p.drag && Math.hypot(p.x - s.x, p.y - s.y) < snapR(p) * 2.2;
      const glow = hot ? 0.5 + 0.5 * Math.sin((T - hint.t0) * 7) : near ? 0.8 : 0;
      if (glow) { g.fillStyle = `rgba(255,210,63,${0.25 + glow * 0.3})`; rr(g, s.x - s.w / 2 + 6, s.y - s.h / 2 + 6, s.w - 12, s.h - 12, 12); g.fill(); }
      g.setLineDash([14, 10]); g.lineDashOffset = -T * 30; g.lineWidth = glow ? 6 : 4; g.strokeStyle = glow ? '#ffb300' : 'rgba(120,100,200,.55)';
      rr(g, s.x - s.w / 2 + 6, s.y - s.h / 2 + 6, s.w - 12, s.h - 12, 12); g.stroke(); g.setLineDash([]);
    }
  }
  g.restore();
  if (state !== 'done') for (const p of pieces) if (p.placed) { const sc = 1 + p.pop * 0.08; drawPieceAt(g, p, p.x, p.y, p.s * sc, 0, 0); }
  if (state === 'done' && doneT < 0.6) { g.globalAlpha = 1 - doneT / 0.6; g.save(); rr(g, B.x, B.y, B.w, B.h, 14); g.clip(); g.fillStyle = '#fff'; g.fillRect(B.x, B.y, B.w, B.h); g.restore(); g.globalAlpha = 1; }
  g.restore();
  // peças soltas
  const loose = pieces.filter(p => !p.placed && T >= p.ht).sort((a, b) => (a.drag ? 1 : 0) - (b.drag ? 1 : 0) || (a.z || 0) - (b.z || 0));
  for (const p of loose) {
    const hot = hint && hint.p === p ? Math.sin((T - hint.t0) * 9) * 0.06 : 0;
    const bob = !p.drag && !p.fly ? Math.sin(T * 2 + p.k) * 3 : 0;
    drawPieceAt(g, p, p.x, p.y + bob, p.s * (1 + Math.abs(hot)), p.tilt + hot, p.drag ? 22 : 10);
  }
  // mãozinha de ajuda
  if (hint && T - hint.t0 > 2.5) {
    const s = slotOf(hint.p), q = ((T - hint.t0 - 2.5) % 2.2) / 2.2, e = q < 0.15 ? 0 : q > 0.85 ? 1 : (q - 0.15) / 0.7, ee = e * e * (3 - 2 * e);
    const hx = hint.p.x + (s.x - hint.p.x) * ee, hy = hint.p.y + (s.y - hint.p.y) * ee;
    g.globalAlpha = q > 0.9 ? (1 - q) * 10 : 1; drawHand(g, hx + 10, hy + 14, q < 0.15 || q > 0.85 ? 0.9 : 1); g.globalAlpha = 1;
  }
  for (const q of parts) {
    const al = Math.min(1, (q.life - q.t) * 3); g.globalAlpha = al; g.fillStyle = q.c;
    g.save(); g.translate(q.x, q.y); g.rotate(q.rot);
    if (q.kind === 2) { starPath(g, q.r); g.fill(); } else if (q.kind === 1) { g.beginPath(); g.arc(0, 0, q.r * 0.6, 0, TAU); g.fill(); } else g.fillRect(-q.r / 2, -q.r / 4, q.r, q.r / 2);
    g.restore();
  }
  g.globalAlpha = 1;
}
function drawHand(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s * 1.2, s * 1.2); g.rotate(-0.3);
  g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(-4, -26, 16, 0, TAU); g.fill();
  g.beginPath(); rr(g, -8, -30, 12, 30, 6); g.fillStyle = '#ffe0b8'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = OUT; g.stroke();
  g.beginPath(); rr(g, -12, -6, 30, 30, 10); g.fill(); g.stroke();
  g.restore();
}
function frame(ts) {
  if (!isOpen) return;
  const dt = Math.min(0.05, last ? (ts - last) / 1000 : 0.016); last = ts;
  step(dt); render();
  raf = requestAnimationFrame(frame);
}

function open() {
  build(); isOpen = true; document.body.classList.add('app-quebracabeca');
  pickEl.classList.remove('on'); syncMute();
  startPuzzle(save.idx || 0);
  last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}
function close() {
  isOpen = false; cancelAnimationFrame(raf);
  document.body.classList.remove('app-quebracabeca');
  if (built) { drags.clear(); nextBtn.classList.remove('on'); pickEl.classList.remove('on'); }
}
window.QuebraCabeca = { open, close, PICS, _state: () => ({ cur, state, pieces, B, TR, save }) };
}
