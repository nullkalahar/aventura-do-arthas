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

// ================= Mais figuras (cenários, ajudantes, sons) =================
function shade(hex, f) {
  let h = hex.slice(1); if (h.length === 3) h = h.split('').map(ch => ch + ch).join('');
  const n = parseInt(h, 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)));
  return '#' + c.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
}
function face(g, x, y, s, a, o = {}) {
  const b = blinkAt(a, o.off || 0), er = s * (o.eye || 0.16);
  eye(g, x - s * 0.36, y, er, b); eye(g, x + s * 0.36, y, er, b);
  if (o.cheek !== false) { cheek(g, x - s * 0.58, y + s * 0.3, s * 0.13); cheek(g, x + s * 0.58, y + s * 0.3, s * 0.13); }
  if (o.mouth !== false) smile(g, x, y + s * (o.my ?? 0.3), s * 0.32, talk(a));
}
function ground(g, y, cols) { g.fillStyle = grad(g, y, 300, cols); g.fillRect(0, y, 400, 300 - y); }
function hill(g, y0, y1, y2, col) { g.beginPath(); g.moveTo(0, y0); g.quadraticCurveTo(110, y1, 210, (y0 + y2) / 2); g.quadraticCurveTo(320, y1 + 10, 400, y2); g.lineTo(400, 300); g.lineTo(0, 300); g.fillStyle = col; g.fill(); }
function tree(g, x, y, s, col = '#4cc34f') { R(g, x - 5 * s, y - 34 * s, 10 * s, 36 * s, 3, '#9b6a3c', 2); C(g, x, y - 44 * s, 24 * s, col, 2.5); C(g, x - 8 * s, y - 52 * s, 7 * s, shade(col, 0.3), 0); }
const SCENES = {
  farm: (g, t) => farm(g, t, { seed: 20 }),
  farm2: (g, t) => farm(g, t, { seed: 31, fence: false, sunX: 340 }),
  pond: (g, t) => pond(g, t),
  under(g, t) {
    g.fillStyle = grad(g, 0, 300, ['#52d0ff', '#1f8fe0', '#0f5fb8']); g.fillRect(0, 0, 400, 300);
    g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(60 + i * 90, 0); g.lineTo(100 + i * 90, 0); g.lineTo(40 + i * 90, 260); g.lineTo(20 + i * 90, 260); g.fill(); }
    g.fillStyle = grad(g, 250, 300, ['#ffe2a0', '#f0c27a']); g.beginPath(); g.moveTo(0, 262); g.quadraticCurveTo(120, 245, 220, 262); g.quadraticCurveTo(320, 275, 400, 255); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
    for (const [x, h, c] of [[30, 100, '#3ccf5a'], [56, 70, '#2fa84f'], [350, 110, '#3ccf5a'], [376, 76, '#2fa84f']]) { g.beginPath(); g.moveTo(x, 265); for (let y = 0; y <= h; y += 10) g.lineTo(x + Math.sin(y * 0.08 + t * 2) * 8, 265 - y); line(g, 9, c); }
    for (let i = 0; i < 5; i++) { const bx = 100 + hash(i + 50) * 220, by = 250 - ((t * 40 + hash(i + 55) * 250) % 250); C(g, bx, by, 3 + hash(i + 52) * 5, 'rgba(255,255,255,.35)', 2); }
  },
  ocean(g, t) {
    sky(g, ['#4fb8ff', '#a8e2ff', '#e6f7ff']); sun(g, 60, 50, 22, t * 0.6); cloud(g, 250 + (t * 7) % 50, 40, 0.8);
    g.fillStyle = grad(g, 150, 300, ['#3ab4ff', '#1f7fd6', '#125fb0']); g.fillRect(0, 150, 400, 150);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; g.lineCap = 'round';
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const x = ((i * 80 + r * 40 + t * 20 * (r % 2 ? 1 : -1)) % 440) - 20, y = 170 + r * 34; g.beginPath(); g.arc(x, y, 10, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  },
  space(g, t, a) {
    g.fillStyle = grad(g, 0, 300, ['#0b1040', '#1c2270', '#3a3f96']); g.fillRect(0, 0, 400, 300);
    for (let i = 0; i < 40; i++) { const tw = live(a) ? 0.5 + 0.5 * Math.sin(t * 4 + i) : 1; g.fillStyle = `rgba(255,255,220,${0.5 + 0.5 * tw})`; g.beginPath(); g.arc(hash(i) * 400, hash(i + 9) * 230, 1 + hash(i + 3) * 2.2, 0, TAU); g.fill(); }
    C(g, 340, 70, 20, '#ff8a3d', 2.5);
    g.fillStyle = grad(g, 240, 300, ['#cfccdf', '#a9a6c0']); g.beginPath(); g.moveTo(0, 262); g.quadraticCurveTo(200, 236, 400, 262); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
  },
  road(g, t, a) {
    sky(g, ['#4fb8ff', '#a8e2ff', '#fff2d6']); sun(g, 340, 50, 22, t * 0.6); cloud(g, 80 + (t * 9) % 60, 40, 0.8);
    hill(g, 190, 140, 175, '#9fdc8a');
    for (const [x, s] of [[40, 1], [120, 0.8], [370, 1.1]]) tree(g, x, 190, s);
    g.fillStyle = '#5a5a6a'; g.fillRect(0, 222, 400, 60); g.fillStyle = '#4cc34f'; g.fillRect(0, 282, 400, 18);
    g.fillStyle = '#ffd23f'; for (let x = -((live(a) ? a * 120 : 0) % 60); x < 400; x += 60) g.fillRect(x, 250, 32, 6);
  },
  savanna(g, t) {
    sky(g, ['#ffb347', '#ffd98a', '#fff2c4']); sun(g, 320, 70, 30, t * 0.4);
    hill(g, 180, 150, 170, '#f0c878');
    for (const [x, s] of [[60, 1], [360, 0.7]]) { R(g, x - 4 * s, 120, 8 * s, 70, 2, '#8e5a33', 0); g.fillStyle = '#5aa845'; g.beginPath(); g.ellipse(x, 118, 46 * s, 14 * s, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x + 10 * s, 108, 30 * s, 10 * s, 0, 0, TAU); g.fill(); }
    ground(g, 200, ['#e8c36a', '#d9a84a']);
    g.strokeStyle = '#b9893a'; g.lineWidth = 3; for (let i = 0; i < 16; i++) { const x = hash(i + 70) * 400, y = 215 + hash(i + 71) * 80; g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x, y - 10); g.lineTo(x + 5, y); g.stroke(); }
  },
  jungle(g, t) {
    sky(g, ['#8fe0c8', '#c8f5dc', '#eafff2']);
    for (let i = 0; i < 9; i++) { const x = i * 50 + hash(i) * 20; g.fillStyle = i % 2 ? '#2f8f3f' : '#3fae4a'; g.beginPath(); g.ellipse(x, 40 + hash(i + 3) * 30, 50, 40, 0, 0, TAU); g.fill(); }
    for (const x of [40, 110, 300, 370]) { g.beginPath(); g.moveTo(x, 40); g.quadraticCurveTo(x + Math.sin(t * 1.5 + x) * 10, 110, x + 4, 170); line(g, 4, '#2f8f3f'); for (let y = 70; y < 170; y += 30) E(g, x + 8, y, 9, 5, '#4cc34f', 0.5, 0); }
    ground(g, 230, ['#5aa845', '#3f8f35']);
    for (const [x, s] of [[30, 1], [380, 1.2]]) for (let k = 0; k < 5; k++) { g.save(); g.translate(x, 240); g.rotate(-Math.PI / 2 + (k - 2) * 0.45); E(g, 0, -30 * s, 10 * s, 32 * s, '#2fa84f', 0, 0); g.restore(); }
  },
  snow(g, t) {
    sky(g, ['#7aa6ff', '#b9d3ff', '#eef5ff']);
    g.fillStyle = '#c7d7ee'; g.beginPath(); g.moveTo(0, 190); g.lineTo(90, 100); g.lineTo(170, 180); g.lineTo(260, 90); g.lineTo(400, 190); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
    g.fillStyle = '#fff'; for (const [x, y] of [[90, 100], [260, 90]]) { g.beginPath(); g.moveTo(x - 24, y + 24); g.lineTo(x, y); g.lineTo(x + 24, y + 24); g.lineTo(x + 8, y + 18); g.lineTo(x, y + 26); g.closePath(); g.fill(); }
    ground(g, 210, ['#ffffff', '#e6f1ff']);
    g.fillStyle = '#fff'; for (let i = 0; i < 30; i++) { const x = (hash(i + 90) * 400 + Math.sin(t + i) * 10), y = (hash(i + 91) * 300 + t * 30) % 300; g.beginPath(); g.arc(x, y, 2 + hash(i) * 2, 0, TAU); g.fill(); }
  },
  air(g, t) {
    sky(g, ['#3aa8ff', '#8fd3ff', '#d8f2ff']); sun(g, 60, 50, 22, t * 0.6);
    for (let i = 0; i < 5; i++) cloud(g, ((hash(i + 30) * 460 - t * (10 + i * 4)) % 460 + 460) % 460 - 60, 30 + i * 45, 0.6 + hash(i) * 0.5);
    hill(g, 270, 255, 265, '#8fd67a');
  },
  skyonly(g, t) {
    sky(g, ['#3aa8ff', '#8fd3ff', '#d8f2ff']);
    for (let i = 0; i < 3; i++) cloud(g, ((hash(i + 60) * 460 - t * (8 + i * 4)) % 460 + 460) % 460 - 60, 200 + i * 20, 0.6);
    hill(g, 250, 225, 245, '#9fdc8a'); ground(g, 280, ['#6fd35a', '#46b43f']);
  },
  table(g) {
    g.fillStyle = grad(g, 0, 170, ['#fff0dc', '#ffe0c2']); g.fillRect(0, 0, 400, 170);
    g.fillStyle = 'rgba(255,255,255,.5)'; for (let x = 10; x < 400; x += 44) g.fillRect(x, 0, 18, 170);
    g.fillStyle = '#fff'; g.fillRect(0, 160, 400, 140);
    g.fillStyle = '#ff7a7a'; for (let r = 0; r < 6; r++) for (let c = 0; c < 10; c++) if ((r + c) % 2) g.fillRect(c * 40, 160 + r * 24, 40, 24);
    g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(200, 252, 150, 40, 0, 0, TAU); g.fill();
    E(g, 200, 244, 150, 40, '#fff', 0, 3); E(g, 200, 244, 112, 28, '#f3f6ff', 0, 0);
  },
  room(g) {
    g.fillStyle = grad(g, 0, 200, ['#d6ecff', '#c3e2ff']); g.fillRect(0, 0, 400, 200);
    g.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { g.save(); g.translate(hash(i + 5) * 400, hash(i + 6) * 170); g.beginPath(); for (let k = 0; k < 10; k++) { const q = k % 2 ? 3 : 7, an = -Math.PI / 2 + k * Math.PI / 5; g.lineTo(Math.cos(an) * q, Math.sin(an) * q); } g.fill(); g.restore(); }
    g.fillStyle = grad(g, 200, 300, ['#d99a5b', '#b57a3f']); g.fillRect(0, 200, 400, 100); g.fillStyle = '#c4884b'; for (let y = 214; y < 300; y += 24) g.fillRect(0, y, 400, 3);
    E(g, 200, 262, 160, 30, '#b57cff', 0, 0); E(g, 200, 262, 130, 22, '#d2b0ff', 0, 0);
  },
  garden(g, t) {
    sky(g, ['#56c0ff', '#b3e6ff', '#eafaff']); sun(g, 340, 48, 22, t * 0.6);
    ground(g, 190, ['#7ee06a', '#46b43f']);
    for (const [x, c, h] of [[30, '#ff5a8a', 120], [70, '#ffd23f', 90], [350, '#b57cff', 110], [385, '#ff8a3d', 80]]) { g.beginPath(); g.moveTo(x, 300); g.quadraticCurveTo(x + 6, 300 - h / 2, x, 300 - h); line(g, 5, '#2fa84f'); E(g, x + 10, 300 - h / 2, 12, 6, '#4cc34f', -0.5, 0); for (let k = 0; k < 6; k++) C(g, x + Math.cos(k) * 12, 300 - h + Math.sin(k) * 12, 9, c, 0); C(g, x, 300 - h, 7, '#ffb300', 0); }
    g.strokeStyle = '#3f9c3a'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { const x = hash(i + 80) * 400; g.beginPath(); g.moveTo(x, 300); g.lineTo(x + 4, 270 - hash(i) * 20); g.stroke(); }
  },
  night(g, t, a) {
    g.fillStyle = grad(g, 0, 300, ['#121a4d', '#2b3a8a', '#4b5fb0']); g.fillRect(0, 0, 400, 300);
    for (let i = 0; i < 36; i++) { const tw = live(a) ? 0.5 + 0.5 * Math.sin(t * 3 + i) : 1; g.fillStyle = `rgba(255,250,200,${0.4 + 0.6 * tw})`; g.beginPath(); g.arc(hash(i + 100) * 400, hash(i + 101) * 200, 1 + hash(i + 102) * 2, 0, TAU); g.fill(); }
    hill(g, 230, 200, 225, '#2f6b4a'); ground(g, 265, ['#24573b', '#1b4430']);
    for (const x of [60, 330]) { R(g, x - 4, 220, 8, 30, 2, '#3b2a24', 0); C(g, x, 212, 20, '#1f4a33', 0); }
  },
  beach(g, t) {
    sky(g, ['#4fb8ff', '#a8e2ff', '#e6f7ff']); sun(g, 340, 50, 22, t * 0.6);
    g.fillStyle = grad(g, 140, 200, ['#3ab4ff', '#1f7fd6']); g.fillRect(0, 140, 400, 70);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { const x = (i * 80 + t * 15) % 420 - 10; g.beginPath(); g.arc(x, 165, 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 205); for (let x = 0; x <= 400; x += 20) g.quadraticCurveTo(x + 10, 198 + Math.sin(t * 2 + x) * 2, x + 20, 205); g.lineTo(400, 214); g.lineTo(0, 214); g.fill();
    ground(g, 210, ['#ffe2a0', '#f0c27a']);
    for (let i = 0; i < 5; i++) { const x = hash(i + 120) * 400, y = 240 + hash(i + 121) * 50; E(g, x, y, 6, 4, ['#fff', '#ffb3c6', '#ffd23f'][i % 3], 0, 1.5); }
  },
  desert(g, t) {
    sky(g, ['#ff9f5a', '#ffd08a', '#fff0c4']); sun(g, 320, 64, 28, t * 0.4);
    g.fillStyle = '#f0b860'; g.beginPath(); g.moveTo(0, 200); g.quadraticCurveTo(100, 150, 200, 190); g.quadraticCurveTo(300, 160, 400, 190); g.lineTo(400, 300); g.lineTo(0, 300); g.fill();
    ground(g, 215, ['#f7cf7a', '#e8b35a']);
    for (const [x, s] of [[50, 0.6], [360, 0.5]]) { R(g, x - 8 * s, 190 - 60 * s, 16 * s, 64 * s, 8 * s, '#4cb050', 2); }
  },
  dino(g, t, a) {
    sky(g, ['#ffb07a', '#ffd9a8', '#fff2dc']);
    g.fillStyle = '#9b7a6a'; g.beginPath(); g.moveTo(230, 180); g.lineTo(290, 70); g.lineTo(320, 70); g.lineTo(380, 180); g.fill(); g.fillStyle = '#ff6a3d'; g.beginPath(); g.moveTo(290, 70); g.lineTo(320, 70); g.lineTo(312, 90); g.lineTo(300, 84); g.closePath(); g.fill();
    for (let k = 0; k < 3; k++) { const q = ((t * 0.3 + k / 3) % 1); C(g, 305 + Math.sin(q * 6) * 6, 60 - q * 60, 8 + q * 14, `rgba(220,210,220,${0.8 - q * 0.6})`, 0); }
    hill(g, 190, 160, 185, '#8fc46a'); ground(g, 220, ['#8bbf5a', '#6a9f44']);
    for (const [x, s] of [[30, 1], [380, 0.9]]) for (let k = 0; k < 5; k++) { g.save(); g.translate(x, 240); g.rotate(-Math.PI / 2 + (k - 2) * 0.4); E(g, 0, -28 * s, 8 * s, 30 * s, '#3f8f35', 0, 0); g.restore(); }
  },
  site(g, t) {
    sky(g, ['#4fb8ff', '#a8e2ff', '#fff2d6']); sun(g, 60, 50, 22, t * 0.6);
    hill(g, 200, 160, 190, '#9fdc8a');
    ground(g, 215, ['#c98a4b', '#a36a3e']);
    E(g, 340, 230, 60, 30, '#b57a3f', 0, 0); E(g, 330, 214, 34, 18, '#c98a4b', 0, 0);
    for (const x of [40, 80]) { P(g, [[x - 10, 270], [x + 10, 270], [x, 238]], '#ff8a3d', 2.5); R(g, x - 5, 252, 10, 5, 0, '#fff', 0); }
  },
  rain(g, t) {
    sky(g, ['#8aa0c8', '#b9c9e6', '#dde6f5']);
    for (let i = 0; i < 3; i++) cloud(g, 40 + i * 120, 30 + (i % 2) * 14, 1.1);
    hill(g, 210, 180, 205, '#8fc47a'); ground(g, 240, ['#6fbf5a', '#4fa845']);
    E(g, 90, 270, 50, 10, '#8fb8e8', 0, 0); E(g, 320, 262, 40, 8, '#8fb8e8', 0, 0);
    g.strokeStyle = 'rgba(80,130,220,.7)'; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 30; i++) { const x = hash(i + 140) * 400, y = (hash(i + 141) * 300 + t * 160) % 300; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y + 10); g.stroke(); }
  },
  bath(g, t) {
    g.fillStyle = '#d6f4ff'; g.fillRect(0, 0, 400, 300); g.strokeStyle = '#b8e4f5'; g.lineWidth = 3; for (let x = 0; x <= 400; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 170); g.stroke(); } for (let y = 0; y <= 170; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(400, y); g.stroke(); }
    R(g, 10, 150, 380, 150, 40, '#fff', 3.5); g.fillStyle = grad(g, 170, 300, ['#7fd0ff', '#4fb8ff']); rr(g, 24, 170, 352, 120, 30); g.fill();
    for (let i = 0; i < 14; i++) C(g, 30 + i * 26 + Math.sin(t * 2 + i) * 3, 172 + (i % 2) * 6, 14 + (i % 3) * 3, '#fff', 0);
    for (let i = 0; i < 4; i++) { const y = 150 - ((t * 30 + i * 40) % 150); C(g, 60 + i * 90, y, 8, 'rgba(255,255,255,.7)', 2); }
  },
};
const SCENE_BG = { farm: '#9bdcff', farm2: '#9bdcff', pond: '#b3e6ff', under: '#52d0ff', ocean: '#4fb8ff', space: '#1c2270', road: '#a8e2ff', savanna: '#ffd98a', jungle: '#8fe0c8', snow: '#b9d3ff', air: '#8fd3ff', skyonly: '#8fd3ff', table: '#ffe0c2', room: '#d6ecff', garden: '#b3e6ff', night: '#2b3a8a', beach: '#a8e2ff', desert: '#ffd08a', dino: '#ffd9a8', site: '#a8e2ff', rain: '#b9c9e6', bath: '#d6f4ff' };
function animT(g, k, x, y, a) {
  if (!live(a) || !k) return;
  g.translate(x, y);
  if (k === 'hop') g.translate(0, -Math.abs(Math.sin(a * 6)) * 20);
  else if (k === 'sway') g.rotate(Math.sin(a * 4) * 0.1);
  else if (k === 'wiggle') { const s = Math.sin(a * 10) * 0.05; g.scale(1 + s, 1 - s); }
  else if (k === 'drive') g.translate(Math.sin(a * 1.4) * 26, -Math.abs(Math.sin(a * 12)) * 3);
  else if (k === 'fly') g.translate(Math.sin(a * 1.5) * 24, Math.sin(a * 3) * 12);
  else if (k === 'swim') g.translate(Math.sin(a * 1.3) * 34, Math.sin(a * 2.6) * 10);
  else if (k === 'spin') g.rotate(a * 2.5);
  else if (k === 'pulse') { const s = 1 + Math.sin(a * 8) * 0.06; g.scale(s, s); }
  else if (k === 'float') g.translate(0, Math.sin(a * 2) * 10);
  else if (k === 'jiggle') g.rotate(Math.sin(a * 12) * 0.06);
  g.translate(-x, -y);
}
const SND = {
  bark(p = 1) { for (const d of [0, 0.28]) { tone(520 * p, d, 0.12, 'sawtooth', 0.17, 260 * p); tone(260 * p, d, 0.12, 'square', 0.07, 160 * p); } },
  roar(p = 1) { tone(220 * p, 0, 0.9, 'sawtooth', 0.2, 80 * p); tone(110 * p, 0, 0.9, 'square', 0.08, 50 * p); tone(330 * p, 0.05, 0.7, 'sawtooth', 0.05, 120 * p); },
  growl(p = 1) { tone(120 * p, 0, 0.7, 'sawtooth', 0.18, 90 * p); tone(60 * p, 0, 0.7, 'square', 0.07, 45 * p); },
  squeak() { for (let i = 0; i < 3; i++) tone(2400, i * 0.15, 0.08, 'sine', 0.18, 3200); },
  hop() { for (let i = 0; i < 3; i++) tone(500 + i * 200, i * 0.18, 0.12, 'sine', 0.2, 1000 + i * 200); },
  monkey() { for (let i = 0; i < 5; i++) tone(450 + i * 110, i * 0.12, 0.1, 'sine', 0.22, 800 + i * 140); },
  yip() { for (let i = 0; i < 3; i++) tone(800, i * 0.16, 0.09, 'triangle', 0.18, 1300); },
  chitter() { for (let i = 0; i < 8; i++) tone(1400 + (i % 3) * 200, i * 0.06, 0.04, 'square', 0.07); },
  honk(p = 1) { for (const d of [0, 0.25]) { tone(500 * p, d, 0.16, 'square', 0.11, 400 * p); tone(250 * p, d, 0.16, 'sawtooth', 0.06, 200 * p); } },
  hoot() { tone(420, 0, 0.25, 'sine', 0.25, 380); tone(400, 0.35, 0.45, 'sine', 0.25, 360); },
  neigh() { for (let i = 0; i < 7; i++) tone(900 - i * 50 + (i % 2) * 90, i * 0.07, 0.09, 'triangle', 0.18); tone(300, 0, 0.55, 'sawtooth', 0.05, 200); },
  trumpet() { tone(300, 0, 0.8, 'sawtooth', 0.18, 700); tone(600, 0, 0.8, 'square', 0.06, 1400); },
  grunt(p = 1) { for (const d of [0, 0.3]) tone(90 * p, d, 0.22, 'sawtooth', 0.2, 60 * p); },
  snort() { for (let i = 0; i < 4; i++) tone(200 + hash(i) * 300, i * 0.05, 0.05, 'square', 0.08, 120); tone(140, 0.25, 0.4, 'sawtooth', 0.15, 80); },
  bleat() { for (let i = 0; i < 6; i++) tone(i % 2 ? 620 : 680, i * 0.07, 0.09, 'triangle', 0.14); },
  whistle() { tone(1200, 0, 0.2, 'sine', 0.2, 2200); tone(1000, 0.3, 0.4, 'sine', 0.2, 2000); tone(2000, 0.4, 0.3, 'sine', 0.1, 900); },
  cluck() { for (let i = 0; i < 4; i++) tone(520, i * 0.14, 0.08, 'sawtooth', 0.12, 420); tone(700, 0.62, 0.35, 'sawtooth', 0.12, 520); },
  croak() { for (let i = 0; i < 3; i++) tone(300, i * 0.18, 0.12, 'square', 0.1, 200); },
  bubbles() { for (let i = 0; i < 4; i++) tone(300 + i * 90, i * 0.14, 0.1, 'sine', 0.25, 900 + i * 120); },
  whale() { tone(300, 0, 1.2, 'sine', 0.22, 600); tone(600, 1.0, 1.0, 'sine', 0.18, 350); },
  click() { for (let i = 0; i < 7; i++) tone(2000 + (i % 2) * 300, i * 0.07, 0.03, 'square', 0.08); },
  dolphin() { tone(1500, 0, 0.3, 'sine', 0.2, 3000); tone(2600, 0.35, 0.3, 'sine', 0.18, 1400); SND.click(); },
  buzz() { for (let i = 0; i < 14; i++) tone(210 + (i % 2) * 25, i * 0.06, 0.07, 'sawtooth', 0.1); },
  twinkle() { [1568, 2093, 2637, 3136].forEach((n, i) => tone(n, i * 0.09, 0.25, 'sine', 0.12)); },
  chime() { [784, 988, 1175, 1568].forEach((n, i) => tone(n, i * 0.1, 0.35, 'triangle', 0.16)); },
  slide() { tone(300, 0, 1, 'sine', 0.2, 900); },
  munch() { for (let i = 0; i < 5; i++) tone(700, i * 0.12, 0.05, 'square', 0.08, 300); },
  horn(p = 1) { for (const d of [0, 0.24]) { tone(440 * p, d, 0.18, 'square', 0.12); tone(554 * p, d, 0.18, 'square', 0.08); } },
  siren() { for (let i = 0; i < 6; i++) tone(i % 2 ? 950 : 700, i * 0.28, 0.28, 'square', 0.1); },
  wail() { for (let i = 0; i < 2; i++) { tone(600, i * 0.8, 0.4, 'sawtooth', 0.1, 1100); tone(1100, i * 0.8 + 0.4, 0.4, 'sawtooth', 0.1, 600); } },
  engine(p = 1) { tone(70 * p, 0, 1, 'sawtooth', 0.14, 110 * p); for (let i = 0; i < 6; i++) tone(95 * p, i * 0.15, 0.08, 'square', 0.09, 70 * p); },
  beepback() { for (let i = 0; i < 4; i++) tone(1000, i * 0.3, 0.15, 'square', 0.1); tone(70, 0, 1.2, 'sawtooth', 0.1, 100); },
  vroom() { tone(90, 0, 1, 'sawtooth', 0.18, 420); tone(45, 0, 1, 'square', 0.07, 210); },
  bell() { for (const d of [0, 0.35]) { tone(1800, d, 0.4, 'triangle', 0.2); tone(2400, d, 0.4, 'sine', 0.08); } },
  plane() { tone(500, 0, 1.4, 'sawtooth', 0.07, 300); tone(1000, 0, 1.4, 'sine', 0.08, 600); },
  heli() { for (let i = 0; i < 12; i++) tone(90, i * 0.09, 0.06, 'square', 0.14, 60); },
  burner() { tone(120, 0, 0.9, 'sawtooth', 0.09, 90); for (let i = 0; i < 10; i++) tone(1500 + hash(i + 7) * 1500, i * 0.08, 0.04, 'sine', 0.04); },
  gull() { for (const d of [0, 0.35]) tone(1500, d, 0.28, 'triangle', 0.15, 900); },
  sonar() { tone(1200, 0, 1.2, 'sine', 0.2); tone(1200, 1.3, 0.8, 'sine', 0.08); },
  nham(p = 1) { for (let i = 0; i < 3; i++) { tone(180 * p, i * 0.2, 0.07, 'square', 0.12, 70 * p); tone(600 * p, i * 0.2 + 0.02, 0.05, 'triangle', 0.06, 300 * p); } tone(500 * p, 0.7, 0.35, 'sine', 0.18, 900 * p); },
  boing() { tone(160, 0, 0.45, 'sine', 0.3, 640); tone(320, 0.05, 0.35, 'triangle', 0.1, 1200); },
  pop() { tone(700, 0, 0.3, 'sine', 0.15, 1400); tone(200, 0.32, 0.08, 'square', 0.2, 60); SND.twinkle(); },
  rain() { for (let i = 0; i < 16; i++) tone(2000 + hash(i) * 2000, i * 0.05, 0.03, 'sine', 0.08); },
  thunder() { tone(70, 0, 1.3, 'sawtooth', 0.15, 40); tone(50, 0.1, 1.2, 'square', 0.06, 35); SND.rain(); },
  dingdong() { tone(880, 0, 0.5, 'triangle', 0.2); tone(698, 0.45, 0.8, 'triangle', 0.2); },
  fanfare() { [523, 523, 659, 784].forEach((n, i) => { tone(n, i * 0.15, i === 3 ? 0.5 : 0.13, 'square', 0.1); tone(n / 2, i * 0.15, i === 3 ? 0.5 : 0.13, 'sawtooth', 0.05); }); },
  drum() { for (let i = 0; i < 4; i++) { tone(110, i * 0.18, 0.15, 'sine', 0.35, 50); tone(300, i * 0.18, 0.05, 'square', 0.04, 100); } },
  strum() { [196, 247, 294, 392, 494].forEach((n, i) => tone(n, i * 0.03, 0.9, 'triangle', 0.12)); [220, 262, 330, 440].forEach((n, i) => tone(n, 0.6 + i * 0.03, 0.9, 'triangle', 0.12)); },
  jingle() { for (let i = 0; i < 8; i++) tone(2637 + (i % 2) * 500, i * 0.06, 0.15, 'triangle', 0.08); },
  duck() { tone(900, 0, 0.12, 'square', 0.1, 1400); tone(1400, 0.13, 0.15, 'square', 0.1, 900); },
  gliss() { [523, 587, 659, 698, 784, 880, 988, 1047].forEach((n, i) => tone(n, i * 0.07, 0.25, 'triangle', 0.15)); },
  lullaby() { [659, 587, 523, 587, 659].forEach((n, i) => tone(n, i * 0.35, 0.45, 'sine', 0.16)); },
  sunny() { [523, 659, 784, 1047].forEach((n, i) => tone(n, i * 0.12, 0.4, 'sine', 0.16)); SND.twinkle(); },
};

// ----- Bichos sentados de frente -----
function sitter(g, a, o) {
  const x = 200, c = o.col, L = live(a), ed = shade(c, -0.15);
  if (o.tail === 'ring') { g.save(); g.translate(x + 46, 250); g.rotate(-0.7 + (L ? Math.sin(a * 5) * 0.2 : 0)); E(g, 0, -50, 20, 55, c); g.save(); g.beginPath(); g.ellipse(0, -50, 19, 54, 0, 0, TAU); g.clip(); g.fillStyle = '#3b3333'; for (let k = 0; k < 4; k++) g.fillRect(-25, -100 + k * 26, 50, 11); g.restore(); g.restore(); }
  if (o.tail === 'bushy') { g.save(); g.translate(x + 46, 252); g.rotate(-0.9 + (L ? Math.sin(a * 5) * 0.25 : 0)); E(g, 0, -46, 24, 52, c); E(g, 0, -88, 14, 14, '#fff', 0, 0); g.restore(); }
  if (o.tail === 'curl') { g.save(); g.translate(x + 50, 250); g.rotate(L ? Math.sin(a * 4) * 0.2 : 0); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(60, 0, 70, -70, 40, -80); g.bezierCurveTo(20, -86, 18, -60, 34, -60); line(g, 11, OUT); line(g, 6, c); g.restore(); }
  if (o.tail === 'tuft') { g.save(); g.translate(x + 50, 256); g.rotate(L ? Math.sin(a * 5) * 0.3 : 0); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(50, 0, 60, -40); line(g, 9, OUT); line(g, 5, c); E(g, 60, -46, 9, 12, o.mane || ed, 0, 2.5); g.restore(); }
  for (const s of [-1, 1]) E(g, x + s * 34, 266, 24, 13, o.foot || c, 0, 3);
  E(g, x, 212, 62, 56, c, 0, 3.5); if (o.belly) E(g, x, 222, 38, 40, o.belly, 0, 0);
  if (o.stripes) { g.save(); g.beginPath(); g.ellipse(x, 212, 61, 55, 0, 0, TAU); g.clip(); for (const s of [-1, 1]) for (const y of [180, 205, 230]) { g.beginPath(); g.moveTo(x + s * 64, y); g.quadraticCurveTo(x + s * 46, y + 6, x + s * 40, y + 16); line(g, 6, o.stripes); } g.restore(); }
  for (const s of [-1, 1]) E(g, x + s * 52, 210, 15, 30, o.arm || c, s * -0.35, 3);
  g.save(); g.translate(x, 118); if (L) g.rotate(Math.sin(a * 3) * 0.06);
  if (o.mane) { for (let k = 0; k < 14; k++) { const q = k / 14 * TAU; C(g, Math.cos(q) * 62, Math.sin(q) * 56, 20, o.mane, 3); } C(g, 0, 0, 62, o.mane, 0); }
  const ear = o.ear;
  for (const s of [-1, 1]) {
    if (ear === 'round') { C(g, s * 40, -38, 17, c, 3); C(g, s * 40, -38, 9, o.earIn || shade(c, 0.35), 0); }
    if (ear === 'big') { C(g, s * 46, -36, 30, c, 3); C(g, s * 46, -36, 20, '#ffb3c6', 0); }
    if (ear === 'long') { g.save(); g.translate(s * 20, -44); g.rotate(s * 0.15 + (L ? Math.sin(a * 6 + s) * 0.12 : 0)); E(g, 0, -36, 14, 42, c, 0, 3); E(g, 0, -34, 7, 32, '#ffb3c6', 0, 0); g.restore(); }
    if (ear === 'point') { P(g, [[s * 18, -42], [s * 46, -84], [s * 50, -18]], c, 3); P(g, [[s * 26, -40], [s * 43, -70], [s * 44, -30]], o.earIn || '#fff', 0); }
    if (ear === 'fluffy') { C(g, s * 50, -26, 28, c, 3); C(g, s * 50, -26, 18, '#f4eef0', 0); }
    if (ear === 'side') { C(g, s * 56, 2, 16, c, 3); C(g, s * 56, 2, 9, o.earIn || '#f2d4a8', 0); }
  }
  E(g, 0, 0, 54, 50, c, 0, 3.5);
  if (o.stripes) for (const dx of [-14, 0, 14]) { g.beginPath(); g.moveTo(dx, -48); g.lineTo(dx, -32); line(g, 5, o.stripes); }
  if (o.patch) o.patch(g);
  if (o.mask === 'panda') { E(g, -20, -4, 15, 18, '#3b3333', -0.5, 0); E(g, 20, -4, 15, 18, '#3b3333', 0.5, 0); }
  if (o.mask === 'raccoon') { E(g, -19, -4, 21, 12, '#3b3333', 0.2, 0); E(g, 19, -4, 21, 12, '#3b3333', -0.2, 0); }
  if (o.muzzle) E(g, 0, 20, 24, 17, o.muzzle, 0, o.muzzleLine ?? 2.5);
  const b = blinkAt(a, o.off || 0);
  eye(g, -20, -6, 9, b); eye(g, 20, -6, 9, b);
  if (!o.mask) { cheek(g, -34, 14); cheek(g, 34, 14); }
  if (o.nose !== false) E(g, 0, o.noseY ?? 12, o.noseW ?? 8, 6, o.noseCol || '#3b2a24', 0, 0);
  smile(g, 0, 24, 18, talk(a));
  if (o.teeth) { R(g, -6, 26, 12, 9, 2, '#fff', 2); }
  g.restore();
}
function penguin(g, a) {
  const L = live(a), x = 200, flap = L ? Math.sin(a * 14) * 0.4 : 0;
  for (const s of [-1, 1]) P(g, [[x + s * 10, 262], [x + s * 44, 262], [x + s * 28, 248]], '#ff8a3d', 2.5);
  for (const s of [-1, 1]) { g.save(); g.translate(x + s * 52, 170); g.rotate(s * (0.25 + flap)); E(g, 0, 34, 14, 40, '#2d3142', 0, 3); g.restore(); }
  E(g, x, 178, 64, 86, '#2d3142', 0, 3.5); E(g, x, 196, 46, 66, '#fff', 0, 0); E(g, x, 118, 38, 30, '#fff', 0, 0);
  face(g, x, 116, 56, a, { mouth: false }); P(g, [[x - 12, 128], [x + 12, 128], [x, 142]], '#ff8a3d', 2.5);
  if (talk(a) > 0.2) P(g, [[x - 10, 134], [x + 10, 134], [x, 146 + talk(a) * 6]], '#ff7a2a', 2);
}
function owl(g, a) {
  const L = live(a), x = 200;
  g.beginPath(); g.moveTo(40, 250); g.quadraticCurveTo(200, 236, 380, 252); line(g, 16, OUT); line(g, 11, '#9b6a3c');
  for (const s of [-1, 1]) { P(g, [[x + s * 20, 250], [x + s * 30, 262], [x + s * 10, 262]], '#ff8a3d', 2); }
  for (const s of [-1, 1]) { g.save(); g.translate(x + s * 56, 170); g.rotate(s * (0.15 + (L ? Math.abs(Math.sin(a * 8)) * 0.5 : 0))); E(g, 0, 30, 18, 44, '#8e5a33', 0, 3); g.restore(); }
  E(g, x, 178, 66, 76, '#b57a3f', 0, 3.5); E(g, x, 196, 44, 50, '#f2d4a8', 0, 0);
  g.strokeStyle = '#c98a4b'; g.lineWidth = 3; for (let r = 0; r < 3; r++) for (let k = -1; k <= 1; k++) { g.beginPath(); g.arc(x + k * 20, 184 + r * 18, 7, 0.2, Math.PI - 0.2); g.stroke(); }
  P(g, [[x - 50, 126], [x - 60, 86], [x - 24, 112]], '#b57a3f', 3); P(g, [[x + 50, 126], [x + 60, 86], [x + 24, 112]], '#b57a3f', 3);
  const b = blinkAt(a, 0.5) || (L && (a % 3) > 2.6);
  for (const s of [-1, 1]) { C(g, x + s * 24, 134, 24, '#fff7e0', 3); eye(g, x + s * 24, 134, 14, b); }
  P(g, [[x - 8, 152], [x + 8, 152], [x, 168 + talk(a) * 6]], '#ff8a3d', 2.5);
}
// ----- Bichos de lado (quatro patas) -----
function quad(g, a, o) {
  const L = live(a), cx = o.cx ?? 180, by = o.by ?? 190, rx = o.rx ?? 82, ry = o.ry ?? 44, c = o.col, dk = shade(c, -0.18);
  g.save(); g.translate(cx - rx + 6, by - 12); g.rotate((L ? Math.sin(a * 7) * 0.45 : 0) + 0.35); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-14, 24, -8, o.tl ?? 46); line(g, (o.tw ?? 5) + 4, OUT); line(g, o.tw ?? 5, o.tailCol || c); if (o.tuft) E(g, -8, (o.tl ?? 46) + 4, 6, 11, o.tuft, 0, 2); g.restore();
  const lh = o.lh ?? 58, lw = o.lw ?? 18, wk = L ? a * 8 : 0;
  for (const [dx, far, ph] of [[-0.5, 1, 0], [0.5, 1, Math.PI], [-0.7, 0, Math.PI], [0.62, 0, 0]]) {
    const sw = L ? Math.sin(wk + ph) * 0.15 : 0;
    g.save(); g.translate(cx + dx * rx, by + ry * 0.35); g.rotate(sw); R(g, -lw / 2, 0, lw, lh, lw * 0.45, far ? dk : c, 3); if (o.hoof) R(g, -lw / 2, lh - 10, lw, 10, 3, o.hoof, 2.5); g.restore();
  }
  if (o.hump) for (const hx of o.hump) E(g, cx + hx, by - ry + 4, 28, 30, c, 0, 3.5);
  E(g, cx, by, rx, ry, c, 0, 3.5);
  if (o.belly) { g.save(); g.beginPath(); g.ellipse(cx, by, rx - 1, ry - 1, 0, 0, TAU); g.clip(); E(g, cx, by + ry * 0.7, rx * 0.8, ry * 0.5, o.belly, 0, 0); g.restore(); }
  if (o.pattern) { g.save(); g.beginPath(); g.ellipse(cx, by, rx - 1, ry - 1, 0, 0, TAU); g.clip(); o.pattern(g, cx, by, rx, ry); g.restore(); }
  if (o.neck) { const [nx, ny] = o.neck; g.beginPath(); g.moveTo(cx + rx * 0.45, by - ry * 0.55); g.lineTo(nx - 14, ny + 4); g.lineTo(nx + 18, ny + 12); g.lineTo(cx + rx * 0.95, by + ry * 0.05); g.closePath(); fillOut(g, c, 3.5); if (o.neckPattern) { g.save(); g.clip(); o.neckPattern(g); g.restore(); } if (o.mane) { for (let k = 0; k < 7; k++) { const q = k / 6, mx = cx + rx * 0.45 + (nx - 14 - cx - rx * 0.45) * q, my = by - ry * 0.55 + (ny + 4 - by + ry * 0.55) * q; E(g, mx - 6, my - 2, 10, 14, o.mane, -0.6, 2.5); } } }
  g.save(); if (L && o.nod !== false) { g.translate(o.head[0], o.head[1]); g.rotate(Math.sin(a * 4) * 0.08); g.translate(-o.head[0], -o.head[1]); } o.drawHead(g, a, o.head[0], o.head[1]); g.restore();
}
function longHead(g, a, x, y, o) {
  g.save(); g.translate(x, y); g.rotate(o.rot ?? -0.6);
  for (const s of [-1, 1]) if (o.ears !== false) P(g, [[s * 8 - 6, -30], [s * 12 - 10, -58], [s * 16 + 4, -30]], o.col, 3);
  if (o.horns) o.horns(g);
  E(g, 0, 0, 24, 36, o.col, 0, 3.5); E(g, 0, 24, 20, 18, o.snout || shade(o.col, -0.12), 0, 3);
  if (o.pattern) { g.save(); g.beginPath(); g.ellipse(0, 0, 23, 35, 0, 0, TAU); g.clip(); o.pattern(g); g.restore(); }
  E(g, 6, 30, 3, 4, OUT, 0, 0);
  g.beginPath(); g.moveTo(-6, 36); g.quadraticCurveTo(4, 40 + talk(a) * 8, 14, 34); line(g, 2.5);
  eye(g, 9, -6, 8, blinkAt(a, o.off || 0)); cheek(g, 14, 12, 7);
  g.restore();
}
const strip = (col, n, w) => (g, cx, by, rx, ry) => { for (let k = 0; k < n; k++) { const x = cx - rx + (k + 0.6) * rx * 2 / n; g.beginPath(); g.moveTo(x - 6, by - ry); g.quadraticCurveTo(x + 8, by, x - 4, by + ry); line(g, w, col); } };
const dots = (col, n, r, seed) => (g, cx, by, rx, ry) => { for (let k = 0; k < n; k++) { g.beginPath(); g.ellipse(cx + (hash(k + seed) - 0.5) * rx * 1.8, by + (hash(k + seed + 5) - 0.5) * ry * 1.6, r, r * 0.8, hash(k) * 3, 0, TAU); g.fillStyle = col; g.fill(); } };
const patches = (col) => (g, cx, by, rx, ry) => { for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) { g.fillStyle = col; rr(g, cx + i * 26 - 10 + (j % 2) * 12, by + j * 22 - 9, 20, 16, 6); g.fill(); } };

// ----- Passarinhos -----
function branch(g) { g.beginPath(); g.moveTo(0, 230); g.quadraticCurveTo(200, 214, 400, 236); line(g, 18, OUT); line(g, 13, '#9b6a3c'); for (const x of [60, 330]) { E(g, x, 218, 16, 8, '#4cc34f', -0.4, 2); } }

// ----- Figuras novas -----
const NEW = [
  // Bichos de frente
  { id: 'urso', scene: 'jungle', anim: 'sway', snd: () => SND.growl(), draw: (g, a) => sitter(g, a, { col: '#a86b3c', belly: '#e8c49a', ear: 'round', earIn: '#e8c49a', muzzle: '#e8c49a' }) },
  { id: 'panda', scene: 'jungle', anim: 'wiggle', snd: () => SND.growl(1.6), draw: (g, a) => { sitter(g, a, { col: '#fff', arm: '#3b3333', foot: '#3b3333', ear: 'round', earIn: '#3b3333', mask: 'panda', muzzle: '#fff', off: 0.4 }); g.beginPath(); g.moveTo(330, 280); g.lineTo(300, 160); line(g, 10, '#6fbf4a'); E(g, 300, 170, 16, 6, '#4cc34f', -0.8, 2); } },
  { id: 'coala', scene: 'jungle', anim: 'sway', snd: () => SND.grunt(2.5), draw: (g, a) => sitter(g, a, { col: '#a9a6b8', belly: '#e6e4ee', ear: 'fluffy', noseW: 14, noseY: 10, noseCol: '#3b3333' }) },
  { id: 'macaco', scene: 'jungle', anim: 'hop', snd: () => SND.monkey(), draw: (g, a) => sitter(g, a, { col: '#8e5a33', belly: '#f2d4a8', ear: 'side', tail: 'curl', patch: g => { E(g, -16, -4, 20, 22, '#f2d4a8', 0, 0); E(g, 16, -4, 20, 22, '#f2d4a8', 0, 0); E(g, 0, 20, 30, 20, '#f2d4a8', 0, 0); } }) },
  { id: 'coelho', scene: 'garden', anim: 'hop', snd: () => SND.hop(), draw: (g, a) => { sitter(g, a, { col: '#f4f0f6', belly: '#fff', ear: 'long', teeth: true, noseCol: '#ff85a8', off: 0.2 }); g.save(); g.translate(300, 262); g.rotate(-0.4); P(g, [[0, 0], [-10, -40], [10, -40]], '#ff8a3d', 2.5); E(g, 0, -44, 8, 10, '#4cc34f', 0, 2); g.restore(); } },
  { id: 'rato', scene: 'room', anim: 'wiggle', snd: () => SND.squeak(), draw: (g, a) => { sitter(g, a, { col: '#b8b8c8', belly: '#e6e6f0', ear: 'big', noseCol: '#ff85a8', off: 0.7 }); P(g, [[280, 270], [340, 270], [340, 230]], '#ffd23f', 3); for (const [x, y] of [[320, 258], [332, 244]]) C(g, x, y, 4, '#e0b020', 0); } },
  { id: 'leao', scene: 'savanna', anim: 'sway', snd: () => SND.roar(), draw: (g, a) => sitter(g, a, { col: '#ffc94a', belly: '#ffe9a8', ear: 'round', earIn: '#e0a030', mane: '#d9822b', tail: 'tuft', muzzle: '#fff2cc' }) },
  { id: 'tigre', scene: 'jungle', anim: 'sway', snd: () => SND.roar(1.2), draw: (g, a) => sitter(g, a, { col: '#ff9a3d', belly: '#fff', ear: 'round', earIn: '#fff', stripes: '#3b2a24', muzzle: '#fff', tail: 'tuft', mane: undefined }) },
  { id: 'raposa', scene: 'farm2', anim: 'sway', snd: () => SND.yip(), draw: (g, a) => sitter(g, a, { col: '#ff7a2a', belly: '#fff', ear: 'point', earIn: '#3b2a24', tail: 'bushy', foot: '#3b2a24', patch: g => { E(g, -22, 16, 20, 14, '#fff', 0.3, 0); E(g, 22, 16, 20, 14, '#fff', -0.3, 0); } }) },
  { id: 'guaxinim', scene: 'night', anim: 'wiggle', snd: () => SND.chitter(), draw: (g, a) => sitter(g, a, { col: '#9a9aae', belly: '#d8d8e6', ear: 'point', earIn: '#fff', mask: 'raccoon', tail: 'ring', muzzle: '#fff' }) },
  { id: 'pinguim', scene: 'snow', anim: 'wiggle', snd: () => SND.honk(), draw: penguin },
  { id: 'coruja', scene: 'night', anim: 'sway', at: [200, 250], snd: () => SND.hoot(), draw: owl },
  // Bichos de lado
  { id: 'cavalo', scene: 'farm', anim: 'hop', snd: () => SND.neigh(), draw: (g, a) => quad(g, a, { col: '#b5733e', hoof: '#4a3a3a', tailCol: '#5a3a26', tw: 9, lh: 64, neck: [290, 110], mane: '#5a3a26', head: [300, 110], drawHead: (g, a, x, y) => longHead(g, a, x, y, { col: '#b5733e', snout: '#d9a070' }) }) },
  { id: 'zebra', scene: 'savanna', anim: 'hop', snd: () => SND.neigh(), draw: (g, a) => quad(g, a, { col: '#fff', hoof: '#333', tailCol: '#fff', tuft: '#333', lh: 60, pattern: strip('#333', 7, 8), neck: [290, 112], mane: '#333', neckPattern: g => { for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(240 + k * 14, 100); g.lineTo(262 + k * 14, 200); line(g, 7, '#333'); } }, head: [300, 112], drawHead: (g, a, x, y) => longHead(g, a, x, y, { col: '#fff', snout: '#555', pattern: g => { for (const yy of [-26, -12]) { g.beginPath(); g.moveTo(-30, yy); g.lineTo(30, yy); line(g, 6, '#333'); } } }) }) },
  { id: 'girafa', scene: 'savanna', anim: 'sway', at: [180, 270], snd: () => SND.chime(), draw: (g, a) => quad(g, a, { col: '#ffc94a', by: 185, rx: 70, ry: 38, lh: 76, lw: 16, hoof: '#8e5a33', tuft: '#8e5a33', pattern: patches('#c97a2a'), neck: [290, 74], neckPattern: g => { for (let k = 0; k < 5; k++) { g.fillStyle = '#c97a2a'; rr(g, 246 + k * 8, 160 - k * 24, 16, 14, 5); g.fill(); } }, head: [298, 76], drawHead: (g, a, x, y) => longHead(g, a, x, y, { col: '#ffc94a', snout: '#ffe08a', rot: -0.45, horns: g => { for (const s of [-1, 1]) { R(g, s * 10 - 3, -56, 6, 22, 3, '#c97a2a', 2); C(g, s * 10, -56, 6, '#8e5a33', 2); } } }) }) },
  { id: 'elefante', scene: 'savanna', anim: 'sway', snd: () => SND.trumpet(), draw: (g, a) => quad(g, a, { col: '#a9b2c4', cx: 170, by: 180, rx: 90, ry: 56, lh: 50, lw: 30, tw: 4, tuft: '#6a7388', head: [280, 150], nod: true, drawHead: (g, a, x, y) => {
      const L = live(a), tr = L ? Math.sin(a * 3) : 0;
      E(g, x - 14, y + 6, 40, 52, '#97a0b6', -0.2, 3.5); E(g, x - 14, y + 6, 28, 38, '#ffb3c6', -0.2, 0);
      g.beginPath(); g.moveTo(x + 30, y + 10); g.quadraticCurveTo(x + 64, y + 40 - tr * 20, x + 54 + tr * 10, y + 90 - tr * 50); line(g, 26, OUT); line(g, 20, '#a9b2c4');
      C(g, x + 20, y - 6, 42, '#a9b2c4', 3.5); P(g, [[x + 26, y + 28], [x + 46, y + 40], [x + 30, y + 40]], '#fff', 2.5);
      eye(g, x + 28, y - 12, 8, blinkAt(a)); cheek(g, x + 36, y + 8, 8);
      if (talk(a) > 0.1) E(g, x + 40, y + 28, 7, 9 * talk(a), '#8a2a3a', 0, 2);
    } }) },
  { id: 'hipopotamo', scene: 'pond', anim: 'wiggle', snd: () => SND.grunt(), draw: (g, a) => quad(g, a, { col: '#9a8ec2', cx: 170, by: 200, rx: 96, ry: 54, lh: 36, lw: 30, tl: 18, head: [284, 178], drawHead: (g, a, x, y) => {
      for (const s of [-10, 14]) C(g, x + s, y - 50, 10, '#9a8ec2', 3);
      E(g, x, y - 10, 46, 42, '#9a8ec2', 0, 3.5); E(g, x + 20, y + 24, 44, 30, '#b3a8d8', 0, 3.5);
      E(g, x + 10, y + 16, 4, 6, OUT, 0, 0); E(g, x + 34, y + 16, 4, 6, OUT, 0, 0);
      eye(g, x - 8, y - 22, 8, blinkAt(a)); eye(g, x + 16, y - 24, 8, blinkAt(a));
      const op = talk(a); g.beginPath(); g.moveTo(x - 2, y + 38); g.quadraticCurveTo(x + 22, y + 46 + op * 14, x + 56, y + 34); line(g, 3);
      R(g, x + 10, y + 38, 8, 8, 2, '#fff', 2); R(g, x + 34, y + 38, 8, 8, 2, '#fff', 2);
    } }) },
  { id: 'rinoceronte', scene: 'savanna', anim: 'hop', snd: () => SND.snort(), draw: (g, a) => quad(g, a, { col: '#a8a4a0', cx: 170, by: 190, rx: 92, ry: 52, lh: 44, lw: 28, tl: 24, tuft: '#777', head: [280, 170], drawHead: (g, a, x, y) => {
      P(g, [[x - 20, y - 30], [x - 24, y - 60], [x - 4, y - 36]], '#a8a4a0', 3);
      E(g, x, y, 50, 36, '#a8a4a0', 0.15, 3.5);
      P(g, [[x + 30, y - 10], [x + 56, y - 60], [x + 50, y - 4]], '#fff2dc', 3); P(g, [[x + 10, y - 26], [x + 22, y - 48], [x + 26, y - 24]], '#fff2dc', 2.5);
      eye(g, x - 6, y - 8, 7, blinkAt(a)); cheek(g, x + 6, y + 10, 8); E(g, x + 40, y + 10, 3, 4, OUT, 0, 0);
      smile(g, x + 26, y + 20, 18, talk(a));
    } }) },
  { id: 'camelo', scene: 'desert', anim: 'sway', snd: () => SND.grunt(1.5), draw: (g, a) => quad(g, a, { col: '#d9a45b', rx: 72, ry: 36, lh: 76, lw: 16, tuft: '#8e5a33', hump: [-24, 24], neck: [288, 100], head: [300, 100], drawHead: (g, a, x, y) => longHead(g, a, x, y, { col: '#d9a45b', snout: '#e8c08a', rot: -1.15 }) }) },
  { id: 'veado', scene: 'farm2', anim: 'hop', snd: () => SND.bleat(), draw: (g, a) => quad(g, a, { col: '#c98a4b', belly: '#f2d4a8', rx: 74, ry: 38, lh: 64, lw: 14, tl: 14, tailCol: '#fff', pattern: dots('#fff', 9, 5, 3), neck: [284, 112], head: [294, 112], drawHead: (g, a, x, y) => longHead(g, a, x, y, { col: '#c98a4b', snout: '#f2d4a8', horns: g => { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 8, -30); g.lineTo(s * 20, -70); g.moveTo(s * 14, -50); g.lineTo(s * 30, -58); g.moveTo(s * 18, -64); g.lineTo(s * 8, -80); line(g, 9, OUT); line(g, 5, '#8e5a33'); } } }) }) },
  { id: 'dalmata', scene: 'farm', anim: 'hop', snd: () => SND.bark(1.2), draw: (g, a) => quad(g, a, { col: '#fff', rx: 76, ry: 40, lh: 52, lw: 18, tl: 40, tw: 6, pattern: dots('#333', 9, 8, 11), head: [280, 140], drawHead: (g, a, x, y) => {
      const L = live(a);
      E(g, x, y, 42, 38, '#fff', 0, 3.5); C(g, x - 14, y - 16, 8, '#333', 0); C(g, x + 18, y + 14, 6, '#333', 0);
      for (const s of [-1, 1]) { g.save(); g.translate(x + s * 36, y - 20); g.rotate(s * (0.3 + (L ? Math.sin(a * 10) * 0.15 : 0))); E(g, 0, 20, 12, 26, '#333', 0, 3); g.restore(); }
      face(g, x, y - 4, 44, a, { mouth: false }); E(g, x, y + 12, 8, 6, OUT, 0, 0); smile(g, x, y + 18, 14, talk(a));
      if (talk(a) < 0.1) { g.beginPath(); g.ellipse(x + 3, y + 26, 6, 9, 0, 0, Math.PI); fillOut(g, '#ff7a8a', 2.5); }
    } }) },
  // Aves
  { id: 'papagaio', scene: 'jungle', anim: 'sway', at: [200, 230], snd: () => SND.whistle(), draw: (g, a) => { branch(g); const L = live(a), x = 200;
      for (const [c, r] of [['#4f8dff', 0.08], ['#ffd23f', -0.05], ['#ff5a5f', 0]]) { g.save(); g.translate(x - 10, 220); g.rotate(r + (L ? Math.sin(a * 5) * 0.08 : 0)); R(g, -8, 0, 16, 80, 8, c, 3); g.restore(); }
      E(g, x, 170, 44, 62, '#ff5a5f', 0, 3.5);
      g.save(); g.translate(x - 26, 170); g.rotate(0.3 + (L ? Math.sin(a * 16) * 0.3 : 0)); E(g, 0, 10, 18, 42, '#3ccf5a', 0, 3); E(g, 0, 34, 12, 18, '#4f8dff', 0, 0); g.restore();
      C(g, x + 10, 110, 34, '#ff5a5f', 3.5); E(g, x + 18, 104, 14, 14, '#fff', 0, 0); eye(g, x + 20, 104, 8, blinkAt(a));
      g.beginPath(); g.moveTo(x + 36, 100); g.quadraticCurveTo(x + 66, 102, x + 56, 134); g.quadraticCurveTo(x + 48, 120, x + 36, 122); fillOut(g, '#ffe0a0', 3); if (talk(a) > 0.2) P(g, [[x + 36, 124], [x + 50, 126 + talk(a) * 8], [x + 36, 132]], '#3b2a24', 2);
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 10, 226); g.lineTo(x + s * 14, 236); line(g, 6, '#888'); } } },
  { id: 'galinha', scene: 'farm', anim: 'wiggle', at: [200, 260], snd: () => SND.cluck(), draw: (g, a) => { const L = live(a), x = 200, peck = L ? Math.max(0, Math.sin(a * 5)) * 0.4 : 0;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 16, 240); g.lineTo(x + s * 18, 264); line(g, 6, '#ff8a3d'); }
      for (let k = 0; k < 4; k++) { g.save(); g.translate(x - 60, 180); g.rotate(-0.6 - k * 0.25); E(g, 0, -30, 14, 30, ['#fff', '#eee', '#fff', '#f4f4f4'][k], 0, 3); g.restore(); }
      E(g, x, 196, 70, 52, '#fff', 0, 3.5); g.save(); g.translate(x - 10, 196); g.rotate(L ? Math.sin(a * 14) * 0.2 : 0); E(g, 0, 0, 34, 22, '#f0f0f0', 0.2, 3); g.restore();
      g.save(); g.translate(x + 50, 160); g.rotate(peck);
      for (const k of [-1, 0, 1]) C(g, k * 12 + 4, -40, 10, '#ff3b3b', 2.5);
      C(g, 0, -12, 34, '#fff', 3.5); eye(g, 8, -18, 7, blinkAt(a, 0.3)); cheek(g, 4, -2, 7);
      P(g, [[24, -14], [46, -6 - talk(a) * 4], [24, 2]], '#ffb300', 2.5); E(g, 24, 10, 6, 10, '#ff3b3b', 0, 2.5); g.restore(); } },
  { id: 'flamingo', scene: 'pond', anim: 'sway', at: [200, 270], snd: () => SND.honk(1.4), draw: (g, a) => { const L = live(a), x = 200;
      g.beginPath(); g.moveTo(x, 190); g.lineTo(x + 4, 262); line(g, 6, '#ff6f91'); g.beginPath(); g.moveTo(x + 4, 200); g.lineTo(x + 30, 230); g.lineTo(x + 6, 238); line(g, 5, '#ff6f91');
      g.save(); g.translate(x, 170); g.rotate(L ? Math.sin(a * 12) * 0.05 : 0); E(g, 0, 0, 56, 36, '#ff8fb0', -0.2, 3.5); E(g, -14, -4, 30, 18, '#ff6f91', -0.3, 0); g.restore();
      g.beginPath(); g.moveTo(x + 40, 160); g.bezierCurveTo(x + 80, 120, x + 20, 90, x + 40, 60); line(g, 16, OUT); line(g, 10, '#ff8fb0');
      C(g, x + 46, 54, 20, '#ff8fb0', 3); eye(g, x + 50, 50, 6, blinkAt(a)); P(g, [[x + 60, 52], [x + 86, 60], [x + 78, 80], [x + 62, 64]], '#fff', 2.5); P(g, [[x + 80, 64], [x + 86, 60], [x + 78, 80]], '#333', 0); } },
  { id: 'tucano', scene: 'jungle', anim: 'sway', at: [200, 230], snd: () => SND.croak(), draw: (g, a) => { branch(g); const x = 190;
      R(g, x - 16, 200, 24, 50, 10, '#2d2d3a', 3); E(g, x, 160, 44, 64, '#2d2d3a', 0, 3.5); E(g, x + 12, 130, 26, 36, '#fff', 0, 0);
      g.save(); g.translate(x - 24, 170); g.rotate(0.2 + (live(a) ? Math.sin(a * 14) * 0.25 : 0)); E(g, 0, 10, 16, 40, '#3b3b48', 0, 3); g.restore();
      C(g, x + 10, 100, 32, '#2d2d3a', 3.5); E(g, x + 14, 104, 20, 18, '#fff', 0, 0); C(g, x + 18, 96, 10, '#7ee0ff', 0); eye(g, x + 18, 96, 6, blinkAt(a));
      const op = talk(a) * 0.2; g.save(); g.translate(x + 34, 96); g.rotate(-op); g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(70, -20, 90, 6); g.quadraticCurveTo(50, 4, 0, 4); fillOut(g, '#ff8a3d', 3); E(g, 70, -4, 8, 6, '#ffd23f', 0, 0); g.restore();
      g.save(); g.translate(x + 34, 104); g.rotate(op); g.beginPath(); g.moveTo(0, -4); g.quadraticCurveTo(50, 2, 88, 8); g.quadraticCurveTo(40, 16, 0, 10); fillOut(g, '#ffb300', 3); g.restore(); } },
];

// ----- Mar, bichinhos do jardim e dinossauros -----
function dinoBody(g, a, o) {
  const L = live(a), c = o.col, dk = shade(c, -0.2), wk = L ? a * 7 : 0;
  g.save(); g.translate(o.tx, o.ty); g.rotate(L ? Math.sin(a * 4) * 0.1 : 0); g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(-70, -10, -110, o.tailY ?? 30); g.quadraticCurveTo(-60, 10, 0, 20); g.closePath(); fillOut(g, c, 3.5); g.restore();
  for (const [dx, far, ph] of o.legs) { g.save(); g.translate(o.cx + dx, o.cy + 10); g.rotate(L ? Math.sin(wk + ph) * 0.12 : 0); R(g, -o.lw / 2, 0, o.lw, o.lh, o.lw * 0.4, far ? dk : c, 3); g.restore(); }
  E(g, o.cx, o.cy, o.rx, o.ry, c, o.tilt || 0, 3.5);
  if (o.belly) { g.save(); g.beginPath(); g.ellipse(o.cx, o.cy, o.rx - 1, o.ry - 1, o.tilt || 0, 0, TAU); g.clip(); E(g, o.cx + 10, o.cy + o.ry * 0.7, o.rx * 0.8, o.ry * 0.5, o.belly, 0, 0); g.restore(); }
  if (o.spots) for (let k = 0; k < 5; k++) C(g, o.cx - o.rx * 0.6 + k * o.rx * 0.3, o.cy - o.ry * 0.4 + (k % 2) * 10, 6, shade(c, -0.12), 0);
}
function leaf(g, x, y, s, r) { g.save(); g.translate(x, y); g.rotate(r); g.beginPath(); g.moveTo(-90 * s, 0); g.quadraticCurveTo(0, -60 * s, 90 * s, 0); g.quadraticCurveTo(0, 60 * s, -90 * s, 0); fillOut(g, '#4cc34f', 3); g.beginPath(); g.moveTo(-80 * s, 0); g.lineTo(80 * s, 0); line(g, 3, '#2fa84f'); g.restore(); }
const NEW2 = [
  { id: 'baleia', scene: 'ocean', anim: 'float', snd: () => SND.whale(), draw: (g, a) => { const L = live(a);
      if (L) for (let k = 0; k < 3; k++) { const q = ((a * 1.2 + k / 3) % 1); g.fillStyle = `rgba(255,255,255,${0.9 - q * 0.7})`; g.beginPath(); g.arc(250 + (k - 1) * 14 * q * 2, 110 - q * 70, 6 + q * 10, 0, TAU); g.fill(); }
      g.beginPath(); g.moveTo(250, 112); g.lineTo(250, 130); line(g, 5, '#bfeaff');
      g.save(); g.translate(86, 170); g.rotate(L ? Math.sin(a * 4) * 0.2 : 0); P(g, [[20, 0], [-30, -34], [-20, 0], [-30, 30]], '#4f8dff', 3); g.restore();
      g.beginPath(); g.moveTo(90, 180); g.quadraticCurveTo(110, 120, 220, 122); g.quadraticCurveTo(320, 124, 330, 190); g.quadraticCurveTo(320, 236, 200, 236); g.quadraticCurveTo(110, 236, 90, 180); fillOut(g, '#4f8dff', 3.5);
      g.save(); g.clip(); g.fillStyle = '#bfe0ff'; g.beginPath(); g.ellipse(230, 240, 110, 40, 0, 0, TAU); g.fill(); g.strokeStyle = '#8fc4ff'; g.lineWidth = 3; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(150 + k * 26, 206); g.lineTo(160 + k * 26, 240); g.stroke(); } g.restore();
      E(g, 210, 210, 30, 12, '#3f7de8', 0.5, 3); eye(g, 280, 168, 11, blinkAt(a)); cheek(g, 296, 190, 10); smile(g, 300, 200, 26, talk(a));
      g.fillStyle = 'rgba(31,127,214,.85)'; g.fillRect(0, 222, 400, 80); } },
  { id: 'polvo', scene: 'under', anim: 'float', snd: () => SND.bubbles(), draw: (g, a) => { const L = live(a), x = 200;
      for (let k = 0; k < 8; k++) { const bx = x - 56 + k * 16; g.beginPath(); g.moveTo(bx, 180); for (let y = 0; y <= 80; y += 8) g.lineTo(bx + Math.sin(y * 0.08 + k + (L ? a * 5 : 0)) * 10 + (k - 3.5) * y * 0.25, 180 + y); line(g, 20, OUT); line(g, 14, '#b57cff'); }
      E(g, x, 140, 66, 70, '#b57cff', 0, 3.5); C(g, x - 26, 108, 12, 'rgba(255,255,255,.35)', 0); for (const [dx, dy] of [[30, 100], [40, 140], [-44, 150]]) C(g, x + dx, dy, 6, '#9a5ef0', 0);
      face(g, x, 150, 70, a); } },
  { id: 'caranguejo', scene: 'beach', anim: 'wiggle', at: [200, 260], snd: () => SND.click(), draw: (g, a) => { const L = live(a), x = 200, sn = L ? Math.abs(Math.sin(a * 8)) * 0.4 : 0;
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + s * 50, 230 + k * 10); g.lineTo(x + s * (86 + k * 6), 226 + k * 16); g.lineTo(x + s * (94 + k * 6), 262); line(g, 9, OUT); line(g, 5, '#ff5a3d'); }
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 40, 210); g.lineTo(x + s * 80, 160); line(g, 11, OUT); line(g, 7, '#ff5a3d'); g.save(); g.translate(x + s * 84, 150); g.rotate(s * 0.3); E(g, 0, 0, 24, 20, '#ff5a3d', 0, 3); g.save(); g.rotate(s * -sn); P(g, [[-s * 4, -4], [s * 22, -30], [s * 26, -8]], '#ff5a3d', 3); g.restore(); g.restore(); }
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 16, 200); g.lineTo(x + s * 20, 170); line(g, 5); C(g, x + s * 20, 164, 12, '#fff', 3); C(g, x + s * 20, 166, 6, OUT, 0); C(g, x + s * 18, 163, 2, '#fff', 0); }
      E(g, x, 228, 70, 42, '#ff5a3d', 0, 3.5); C(g, x - 30, 214, 10, 'rgba(255,255,255,.3)', 0); cheek(g, x - 40, 236, 10); cheek(g, x + 40, 236, 10); smile(g, x, 236, 28, talk(a)); } },
  { id: 'tartaruga', scene: 'under', anim: 'swim', snd: () => SND.bubbles(), draw: (g, a) => { const L = live(a), x = 190, fl = L ? Math.sin(a * 5) * 0.4 : 0;
      for (const [fx, fy, r] of [[-54, -26, -0.6], [40, -34, 0.6], [-50, 30, -2.4], [40, 34, 2.4]]) { g.save(); g.translate(x + fx, 160 + fy); g.rotate(r + (fx > 0 ? fl : -fl)); E(g, 0, -20, 14, 28, '#7ee06a', 0, 3); g.restore(); }
      P(g, [[x - 80, 160], [x - 100, 150], [x - 100, 170]], '#7ee06a', 3);
      C(g, x + 98, 150, 30, '#7ee06a', 3.5); face(g, x + 104, 146, 40, a);
      E(g, x, 160, 86, 58, '#3fae4a', 0, 3.5); E(g, x, 160, 74, 48, '#5cc34f', 0, 0);
      g.strokeStyle = '#2f8f3f'; g.lineWidth = 4; for (const [px, py] of [[0, 0], [-40, -14], [40, -14], [-40, 20], [40, 20]]) { g.beginPath(); for (let k = 0; k < 6; k++) { const q = k / 6 * TAU; g.lineTo(x + px + Math.cos(q) * 16, 160 + py + Math.sin(q) * 14); } g.closePath(); g.stroke(); } } },
  { id: 'estrela', scene: 'under', anim: 'spin', at: [200, 180], snd: () => SND.twinkle(), draw: (g, a) => { g.save(); g.translate(200, 180); starPath(g, 90); fillOut(g, '#ff9a3d', 4); g.fillStyle = '#ffc06b'; for (let k = 0; k < 5; k++) { const q = -Math.PI / 2 + k * TAU / 5; for (let d = 30; d < 80; d += 14) { g.beginPath(); g.arc(Math.cos(q) * d, Math.sin(q) * d, 4, 0, TAU); g.fill(); } } g.restore(); face(g, 200, 180, 56, a); } },
  { id: 'aguaviva', scene: 'under', anim: 'float', snd: () => SND.chime(), draw: (g, a) => { const L = live(a), x = 200, sq = L ? Math.sin(a * 4) * 0.06 : 0;
      for (let k = 0; k < 6; k++) { const bx = x - 50 + k * 20; g.beginPath(); g.moveTo(bx, 150); for (let y = 0; y <= 100; y += 8) g.lineTo(bx + Math.sin(y * 0.1 + k + (L ? a * 4 : 0)) * 8, 150 + y); line(g, 5, k % 2 ? '#ff8fd6' : '#ffb3e6'); }
      g.save(); g.translate(x, 150); g.scale(1 + sq, 1 - sq); g.beginPath(); g.moveTo(-80, 0); g.quadraticCurveTo(-80, -100, 0, -100); g.quadraticCurveTo(80, -100, 80, 0); for (let k = 4; k >= -4; k--) g.quadraticCurveTo(k * 20 + 10, 14, k * 20 - 0, 0); g.closePath(); fillOut(g, 'rgba(255,143,214,.9)', 3.5); C(g, -40, -60, 14, 'rgba(255,255,255,.45)', 0); g.restore();
      face(g, x, 110, 66, a); } },
  { id: 'golfinho', scene: 'ocean', anim: 'hop', snd: () => SND.dolphin(), draw: (g, a) => { const x = 200;
      g.save(); g.translate(x, 160); g.rotate(-0.25);
      P(g, [[-110, 10], [-150, -20], [-140, 20], [-150, 50]], '#5a9cf0', 3);
      g.beginPath(); g.moveTo(-120, 14); g.quadraticCurveTo(-40, -60, 60, -30); g.quadraticCurveTo(110, -20, 130, 0); g.quadraticCurveTo(100, 12, 70, 14); g.quadraticCurveTo(0, 60, -120, 14); fillOut(g, '#5a9cf0', 3.5);
      g.save(); g.clip(); g.fillStyle = '#d6ecff'; g.beginPath(); g.ellipse(20, 40, 110, 30, 0, 0, TAU); g.fill(); g.restore();
      P(g, [[-10, -40], [10, -76], [30, -36]], '#5a9cf0', 3); P(g, [[20, 16], [0, 44], [40, 20]], '#4a8ce0', 3);
      eye(g, 60, -14, 9, blinkAt(a)); cheek(g, 72, 2, 8); g.beginPath(); g.moveTo(90, 6); g.quadraticCurveTo(110, 12 + talk(a) * 8, 126, 2); line(g, 3);
      g.restore(); g.fillStyle = 'rgba(31,127,214,.85)'; g.fillRect(0, 236, 400, 70); for (const dx of [-40, 0, 40]) C(g, x + dx, 236, 10, '#fff', 0); } },
  { id: 'tubarao', scene: 'under', anim: 'swim', snd: () => SND.bubbles(), draw: (g, a) => { const L = live(a), x = 200, wag = L ? Math.sin(a * 12) * 0.3 : 0;
      g.save(); g.translate(x - 110, 150); g.rotate(wag); P(g, [[10, 0], [-40, -50], [-24, 0], [-40, 44]], '#7a9ab8', 3); g.restore();
      P(g, [[x - 20, 110], [x + 10, 50], [x + 30, 110]], '#7a9ab8', 3.5);
      g.beginPath(); g.moveTo(x - 110, 150); g.quadraticCurveTo(x - 20, 90, x + 90, 120); g.quadraticCurveTo(x + 140, 140, x + 130, 160); g.quadraticCurveTo(x + 100, 200, x - 20, 196); g.quadraticCurveTo(x - 90, 190, x - 110, 150); fillOut(g, '#7a9ab8', 3.5);
      g.save(); g.clip(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + 20, 200, 140, 34, 0, 0, TAU); g.fill(); g.restore();
      P(g, [[x - 10, 180], [x - 30, 224], [x + 20, 186]], '#6a8aa8', 3);
      for (const dx of [40, 52, 64]) { g.beginPath(); g.moveTo(x + dx, 136); g.lineTo(x + dx - 4, 156); line(g, 3, '#5a7a98'); }
      eye(g, x + 92, 134, 10, blinkAt(a)); cheek(g, x + 104, 154, 9);
      const op = talk(a); g.beginPath(); g.moveTo(x + 80, 170); g.quadraticCurveTo(x + 105, 182 + op * 10, x + 126, 164); line(g, 3);
      for (const dx of [92, 104]) P(g, [[x + dx - 4, 173 + (dx - 92) * 0.2], [x + dx + 4, 173 + (dx - 92) * 0.2], [x + dx, 180]], '#fff', 1.5); } },
  // Jardim
  { id: 'borboleta', scene: 'garden', anim: 'fly', at: [200, 160], snd: () => SND.twinkle(), draw: (g, a) => { const L = live(a), x = 200, fl = L ? 0.55 + 0.45 * Math.cos(a * 14) : 1;
      for (const s of [-1, 1]) { g.save(); g.translate(x, 160); g.scale(fl * s, 1); E(g, 56, -40, 60, 50, '#ff8fd6', -0.4, 3.5); E(g, 44, 40, 42, 36, '#b57cff', 0.4, 3.5); C(g, 64, -46, 18, '#ffd23f', 0); C(g, 48, 40, 12, '#fff', 0); g.restore(); }
      E(g, x, 170, 14, 60, '#3b3b48', 0, 3); C(g, x, 104, 20, '#3b3b48', 3);
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 6, 88); g.quadraticCurveTo(x + s * 20, 60, x + s * 28, 58); line(g, 3); C(g, x + s * 28, 58, 5, '#ffd23f', 2); }
      eye(g, x - 8, 102, 5, blinkAt(a)); eye(g, x + 8, 102, 5, blinkAt(a)); smile(g, x, 112, 10, talk(a)); } },
  { id: 'abelha', scene: 'garden', anim: 'fly', at: [200, 150], snd: () => SND.buzz(), draw: (g, a) => { const L = live(a), x = 200, fl = L ? Math.sin(a * 40) * 0.3 : 0;
      for (const s of [-1, 1]) { g.save(); g.translate(x + s * 10, 110); g.rotate(s * (-0.5 + fl)); E(g, 0, -30, 22, 36, 'rgba(220,240,255,.85)', 0, 3); g.restore(); }
      P(g, [[x - 86, 150], [x - 110, 144], [x - 86, 160]], '#3b3b48', 2.5);
      E(g, x, 150, 90, 60, '#ffd23f', 0, 3.5); g.save(); g.beginPath(); g.ellipse(x, 150, 89, 59, 0, 0, TAU); g.clip(); for (const dx of [-50, -10, 30]) { g.fillStyle = '#3b3b48'; g.fillRect(x + dx - 10, 80, 20, 140); } g.restore();
      C(g, x + 80, 140, 40, '#ffd23f', 3.5); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + 78 + s * 10, 104); g.lineTo(x + 88 + s * 16, 76); line(g, 3); C(g, x + 88 + s * 16, 74, 5, '#3b3b48', 0); }
      face(g, x + 86, 136, 48, a); } },
  { id: 'joaninha', scene: 'garden', anim: 'wiggle', at: [200, 200], snd: () => SND.chime(), draw: (g, a) => { const L = live(a), x = 200;
      leaf(g, 200, 220, 1.5, -0.08);
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x + s * 60, 170 + k * 26); g.lineTo(x + s * (104 + (L ? Math.sin(a * 10 + k) * 6 : 0)), 178 + k * 30); line(g, 5); }
      E(g, x, 196, 76, 80, '#ff3b3b', 0, 3.5); C(g, x - 30, 160, 14, 'rgba(255,255,255,.35)', 0);
      g.beginPath(); g.moveTo(x, 118); g.lineTo(x, 274); line(g, 4);
      for (const [dx, dy, r] of [[-36, 180, 13], [36, 180, 13], [-44, 226, 11], [44, 226, 11], [-18, 252, 9], [18, 252, 9], [-20, 142, 8], [20, 142, 8]]) C(g, x + dx, dy, r, '#3b3b48', 0);
      C(g, x, 110, 36, '#3b3b48', 3.5); face(g, x, 112, 44, a, { cheek: false }); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 12, 80); g.lineTo(x + s * 24, 56); line(g, 3); C(g, x + s * 24, 54, 5, '#3b3b48', 0); }
} },
  { id: 'caracol', scene: 'garden', anim: 'wiggle', at: [200, 260], snd: () => SND.slide(), draw: (g, a) => { const L = live(a), x = 180;
      g.beginPath(); g.moveTo(x - 90, 260); g.lineTo(x + 100, 260); g.quadraticCurveTo(x + 120, 250, x + 118, 190); g.quadraticCurveTo(x + 116, 160, x + 96, 160); g.quadraticCurveTo(x + 76, 160, x + 76, 200); g.lineTo(x + 70, 236); g.lineTo(x - 90, 240); g.closePath(); fillOut(g, '#ffd08a', 3.5);
      for (const s of [0, 1]) { g.beginPath(); g.moveTo(x + 90 + s * 18, 166); g.lineTo(x + 84 + s * 30 + (L ? Math.sin(a * 5 + s) * 4 : 0), 126); line(g, 5, OUT); C(g, x + 84 + s * 30 + (L ? Math.sin(a * 5 + s) * 4 : 0), 122, 10, '#fff', 3); C(g, x + 86 + s * 30, 124, 5, OUT, 0); }
      cheek(g, x + 108, 196, 8); smile(g, x + 100, 202, 14, talk(a));
      C(g, x - 10, 180, 66, '#ff8fb0', 3.5); g.beginPath(); for (let k = 0; k < 60; k++) { const q = k / 60 * TAU * 2.6, r = 58 - k * 0.92; g.lineTo(x - 10 + Math.cos(q) * r, 180 + Math.sin(q) * r); } line(g, 6, '#e0507a'); } },
  { id: 'lagarta', scene: 'garden', anim: 'wiggle', at: [200, 230], snd: () => SND.munch(), draw: (g, a) => { const L = live(a);
      leaf(g, 200, 240, 1.7, 0.05);
      for (let k = 5; k >= 0; k--) { const x = 100 + k * 36, y = 210 - (L ? Math.abs(Math.sin(a * 5 - k * 0.7)) * 18 : Math.abs(Math.sin(k * 0.9)) * 10); C(g, x, y, k === 5 ? 36 : 28, k % 2 ? '#7ee06a' : '#5ccf4a', 3.5); if (k < 5) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 8, y + 26); g.lineTo(x + s * 10, y + 36); line(g, 5); } }
      const hx = 280, hy = 210 - (L ? Math.abs(Math.sin(a * 5 - 3.5)) * 18 : Math.abs(Math.sin(4.5)) * 10);
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(hx + s * 10, hy - 30); g.lineTo(hx + s * 20, hy - 56); line(g, 3); C(g, hx + s * 20, hy - 58, 6, '#ff5a8a', 2); }
      face(g, hx, hy - 4, 50, a); } },
  // Dinossauros
  { id: 'tiranossauro', scene: 'dino', anim: 'hop', at: [190, 260], snd: () => SND.roar(0.8), draw: (g, a) => { const L = live(a);
      dinoBody(g, a, { col: '#5ccf4a', belly: '#c8f5a8', cx: 170, cy: 190, rx: 60, ry: 50, tilt: -0.5, tx: 130, ty: 210, tailY: 40, lw: 26, lh: 56, legs: [[-20, 1, 0], [16, 0, Math.PI]], spots: true });
      for (const s of [0, 1]) { g.save(); g.translate(210 + s * 6, 180); g.rotate(0.8 + (L ? Math.sin(a * 8 + s) * 0.3 : 0)); R(g, -5, 0, 10, 24, 5, s ? '#4cb03f' : '#5ccf4a', 2.5); g.restore(); }
      g.save(); g.translate(230, 110); g.rotate(L ? Math.sin(a * 3) * 0.08 : 0);
      R(g, -50, -40, 120, 70, 30, '#5ccf4a', 3.5); const op = talk(a); g.save(); g.translate(0, 30); g.rotate(op * 0.3); R(g, -30, -12, 96, 30, 14, '#5ccf4a', 3.5); for (let k = 0; k < 5; k++) P(g, [[k * 16 - 6, -12], [k * 16 + 2, -12], [k * 16 - 2, -4]], '#fff', 1.5); g.restore();
      for (let k = 0; k < 5; k++) P(g, [[k * 16 - 6, 30], [k * 16 + 2, 30], [k * 16 - 2, 22]], '#fff', 1.5);
      eye(g, 14, -14, 12, blinkAt(a)); cheek(g, 30, 8, 9); E(g, 58, -20, 3, 4, OUT, 0, 0); g.restore(); } },
  { id: 'pescocudo', scene: 'dino', anim: 'sway', at: [180, 270], snd: () => SND.honk(0.5), draw: (g, a) => { const L = live(a);
      dinoBody(g, a, { col: '#b57cff', belly: '#e0c8ff', cx: 160, cy: 196, rx: 86, ry: 50, tx: 90, ty: 200, tailY: 30, lw: 26, lh: 50, legs: [[-50, 1, 0], [40, 1, Math.PI], [-64, 0, Math.PI], [52, 0, 0]], spots: true });
      const nx = 300 + (L ? Math.sin(a * 2) * 8 : 0), ny = 66;
      g.beginPath(); g.moveTo(206, 170); g.quadraticCurveTo(290, 150, nx - 6, ny + 20); g.lineTo(nx + 18, ny + 24); g.quadraticCurveTo(300, 170, 236, 210); g.closePath(); fillOut(g, '#b57cff', 3.5);
      E(g, nx + 10, ny, 34, 24, '#b57cff', 0.1, 3.5); face(g, nx + 16, ny - 4, 34, a, { eye: 0.22 }); } },
  { id: 'triceratope', scene: 'dino', anim: 'hop', at: [190, 260], snd: () => SND.growl(0.9), draw: (g, a) => {
      dinoBody(g, a, { col: '#ff9a3d', belly: '#ffd6a0', cx: 160, cy: 196, rx: 80, ry: 48, tx: 100, ty: 200, tailY: 24, lw: 26, lh: 46, legs: [[-46, 1, 0], [40, 1, Math.PI], [-60, 0, Math.PI], [50, 0, 0]], spots: true });
      g.save(); g.translate(270, 170); g.rotate(live(a) ? Math.sin(a * 4) * 0.08 : 0);
      g.beginPath(); g.arc(-10, -20, 58, Math.PI * 0.9, Math.PI * 2.05); g.closePath(); fillOut(g, '#ffd23f', 3.5); for (let k = 0; k < 7; k++) { const q = Math.PI * (0.95 + k * 0.18); C(g, -10 + Math.cos(q) * 50, -20 + Math.sin(q) * 50, 6, '#ff8a3d', 0); }
      E(g, 10, 6, 44, 36, '#ff9a3d', 0, 3.5);
      for (const [x, y, l] of [[-4, -22, 40], [24, -24, 40]]) P(g, [[x - 6, y + 4], [x + l * 0.5, y - l], [x + 8, y + 4]], '#fff2dc', 2.5); P(g, [[40, 0], [58, -18], [50, 6]], '#fff2dc', 2.5);
      eye(g, 8, -2, 9, blinkAt(a)); cheek(g, 24, 16, 8); smile(g, 34, 24, 20, talk(a)); g.restore(); } },
  { id: 'estegossauro', scene: 'dino', anim: 'sway', at: [190, 270], snd: () => SND.grunt(1.2), draw: (g, a) => {
      for (let k = 0; k < 6; k++) { const q = k / 5, x = 90 + q * 150, y = 160 - Math.sin(q * Math.PI) * 40; P(g, [[x - 16, y + 20], [x, y - 30], [x + 16, y + 20]], '#ff8fb0', 3); }
      dinoBody(g, a, { col: '#3fc7a8', belly: '#b8f0e0', cx: 170, cy: 196, rx: 88, ry: 50, tx: 100, ty: 204, tailY: 20, lw: 24, lh: 44, legs: [[-50, 1, 0], [44, 1, Math.PI], [-64, 0, Math.PI], [56, 0, 0]], spots: true });
      for (let k = 0; k < 3; k++) P(g, [[20 + k * 8, 226], [4 + k * 10, 206 - k * 4], [28 + k * 8, 222]], '#fff2dc', 2);
      E(g, 284, 206, 34, 24, '#3fc7a8', 0.2, 3.5); face(g, 290, 202, 34, a, { eye: 0.22 }); } },
];

// ----- Veículos, comidas, brinquedos e natureza -----
function wheel(g, x, y, r, a, spin = 9) {
  C(g, x, y, r, '#2d2d3a', 3); C(g, x, y, r * 0.5, '#e9e9f2', 2);
  g.save(); g.translate(x, y); g.rotate(live(a) ? a * spin : 0.4); for (let k = 0; k < 3; k++) { g.rotate(TAU / 3); R(g, -1.6, -r * 0.46, 3.2, r * 0.42, 1.5, '#9a9aae', 0); } g.restore(); C(g, x, y, r * 0.16, '#ff5a5f', 0);
}
function bear(g, x, y, s, a, helmet) {
  C(g, x - 10 * s, y - 10 * s, 5 * s, '#d99a5b', 2); C(g, x + 10 * s, y - 10 * s, 5 * s, '#d99a5b', 2); C(g, x, y, 13 * s, '#d99a5b', 2.5);
  if (helmet) { g.beginPath(); g.arc(x, y - 2 * s, 15 * s, Math.PI, 0); g.closePath(); fillOut(g, helmet, 2.5); }
  eye(g, x - 5 * s, y, 2.8 * s, blinkAt(a)); eye(g, x + 5 * s, y, 2.8 * s, blinkAt(a)); C(g, x, y + 6 * s, 2.4 * s, OUT, 0);
}
function box(g, x, y, w, h, c, r = 10) { R(g, x, y, w, h, r, c, 3.5); g.fillStyle = 'rgba(255,255,255,.35)'; rr(g, x + 8, y + 6, w - 16, 7, 3); g.fill(); }
function win(g, x, y, w, h) { R(g, x, y, w, h, 6, '#bfeaff', 2.5); }
function beacon(g, x, y, a, c1, c2) { const on = live(a) ? Math.floor(a * 6) % 2 : 0; R(g, x - 16, y - 12, 14, 12, 4, on ? c1 : shade(c1, -0.3), 2); R(g, x + 2, y - 12, 14, 12, 4, on ? shade(c2, -0.3) : c2, 2); if (live(a)) { g.fillStyle = on ? 'rgba(255,80,80,.3)' : 'rgba(80,120,255,.3)'; g.beginPath(); g.arc(x, y - 6, 30, 0, TAU); g.fill(); } }
function carShape(g, c) { g.beginPath(); g.moveTo(-105, 30); g.lineTo(-108, -4); g.quadraticCurveTo(-104, -22, -80, -24); g.lineTo(-55, -26); g.quadraticCurveTo(-35, -70, 10, -70); g.quadraticCurveTo(48, -70, 62, -28); g.quadraticCurveTo(104, -24, 108, 4); g.lineTo(106, 30); g.closePath(); g.fillStyle = grad(g, -70, 30, [shade(c, 0.3), c, shade(c, -0.15)]); g.fill(); line(g, 3.5); }
function car(g, a, c, extra) {
  g.save(); g.translate(200, 200);
  g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 46, 110, 8, 0, 0, TAU); g.fill();
  carShape(g, c); if (extra?.paint) extra.paint(g);
  g.beginPath(); g.moveTo(-42, -28); g.quadraticCurveTo(-28, -60, 4, -60); g.lineTo(4, -28); g.closePath(); fillOut(g, '#bfeaff', 2.5);
  g.beginPath(); g.moveTo(12, -28); g.lineTo(12, -60); g.quadraticCurveTo(40, -60, 52, -28); g.closePath(); fillOut(g, '#bfeaff', 2.5);
  bear(g, -18, -42, 1, a); C(g, 98, 0, 8, '#fff7a8', 2.5);
  if (extra?.top) extra.top(g);
  wheel(g, -62, 30, 22, a); wheel(g, 64, 30, 22, a);
  g.restore();
}
function food(g, a, f) { f(g); }
function kawaii(g, x, y, s, a) { face(g, x, y, s, a, { eye: 0.14 }); }
const NEW3 = [
  // Veículos
  { id: 'taxi', scene: 'road', anim: 'drive', snd: () => SND.horn(1.1), draw: (g, a) => car(g, a, '#ffd23f', { paint: g => { for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? '#333' : '#fff'; g.fillRect(-96 + k * 18, 0, 18, 9); } }, top: g => { R(g, -14, -84, 36, 14, 4, '#ff8a3d', 2.5); } }) },
  { id: 'policia', scene: 'road', anim: 'drive', snd: () => SND.siren(), draw: (g, a) => car(g, a, '#3f6fe8', { paint: g => { g.save(); carShape(g, '#fff'); g.clip(); g.fillStyle = '#fff'; g.fillRect(-120, -20, 240, 26); g.restore(); C(g, 0, -4, 10, '#ffd23f', 2.5); }, top: g => beacon(g, 0, -70, a, '#ff3b3b', '#4f8dff') }) },
  { id: 'ambulancia', scene: 'road', anim: 'drive', snd: () => SND.wail(), draw: (g, a) => { g.save(); g.translate(200, 200); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 46, 116, 8, 0, 0, TAU); g.fill();
      box(g, -110, -80, 150, 110, '#fff', 12); g.beginPath(); g.moveTo(40, -60); g.lineTo(80, -60); g.quadraticCurveTo(110, -30, 112, 0); g.lineTo(112, 30); g.lineTo(40, 30); g.closePath(); fillOut(g, '#fff', 3.5); win(g, 50, -50, 40, 34); bear(g, 70, -30, 0.9, a);
      R(g, -110, 0, 222, 10, 0, '#ff5a5f', 0); g.fillStyle = '#ff3b3b'; g.fillRect(-56, -62, 16, 48); g.fillRect(-72, -46, 48, 16); beacon(g, -30, -80, a, '#ff3b3b', '#4f8dff'); C(g, 104, 10, 7, '#fff7a8', 2.5);
      wheel(g, -70, 30, 22, a); wheel(g, 70, 30, 22, a); g.restore(); } },
  { id: 'bombeiro', scene: 'road', anim: 'drive', snd: () => SND.siren(), draw: (g, a) => { g.save(); g.translate(200, 200); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 46, 130, 8, 0, 0, TAU); g.fill();
      box(g, -130, -50, 180, 80, '#e8403a'); g.beginPath(); g.moveTo(50, -80); g.lineTo(96, -80); g.quadraticCurveTo(124, -50, 126, 0); g.lineTo(126, 30); g.lineTo(50, 30); g.closePath(); fillOut(g, '#e8403a', 3.5); win(g, 62, -70, 44, 38); bear(g, 84, -48, 0.9, a, '#ffd23f');
      g.strokeStyle = OUT; g.lineWidth = 3; g.fillStyle = '#d9d9e6'; const tilt = live(a) ? -0.15 - Math.abs(Math.sin(a)) * 0.2 : -0.12; g.save(); g.translate(-110, -54); g.rotate(tilt); R(g, 0, -12, 170, 6, 2, '#d9d9e6', 2); R(g, 0, 4, 170, 6, 2, '#d9d9e6', 2); for (let k = 0; k < 9; k++) R(g, 8 + k * 19, -8, 4, 14, 1, '#d9d9e6', 1.5); g.restore();
      for (let k = 0; k < 4; k++) R(g, -120 + k * 40, -30, 30, 14, 3, '#ffd23f', 2); beacon(g, 74, -80, a, '#ff3b3b', '#ffd23f'); C(g, 118, 8, 7, '#fff7a8', 2.5);
      wheel(g, -90, 30, 22, a); wheel(g, -40, 30, 22, a); wheel(g, 80, 30, 22, a); g.restore(); } },
  { id: 'onibus', scene: 'road', anim: 'drive', snd: () => SND.horn(0.8), draw: (g, a) => { g.save(); g.translate(200, 196); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 50, 150, 8, 0, 0, TAU); g.fill();
      box(g, -150, -90, 296, 124, '#ffd23f', 18); R(g, -150, 4, 296, 8, 0, '#2b2b35', 0);
      const who = ['#d99a5b', '#ffa6c0', '#b8b8c8', '#ffc94a']; for (let k = 0; k < 4; k++) { win(g, -136 + k * 62, -72, 50, 44); C(g, -111 + k * 62, -40, 12, who[k], 2); eye(g, -115 + k * 62, -42, 2.5, blinkAt(a, k * 0.3)); eye(g, -107 + k * 62, -42, 2.5, blinkAt(a, k * 0.3)); }
      win(g, 116, -72, 24, 60); C(g, 140, 16, 7, '#fff7a8', 2.5); R(g, -156, 10, 8, 14, 3, '#ff3b3b', 2);
      wheel(g, -96, 36, 24, a); wheel(g, 90, 36, 24, a); g.restore(); } },
  { id: 'caminhao', scene: 'road', anim: 'drive', snd: () => SND.horn(0.55), draw: (g, a) => { g.save(); g.translate(200, 196); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 50, 150, 8, 0, 0, TAU); g.fill();
      box(g, -150, -96, 200, 124, '#ff8a3d', 10); for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(-100 + k * 50, -86); g.lineTo(-100 + k * 50, 18); line(g, 3, '#e06a20'); }
      g.beginPath(); g.moveTo(56, -64); g.lineTo(110, -64); g.quadraticCurveTo(140, -30, 142, 4); g.lineTo(142, 36); g.lineTo(56, 36); g.closePath(); fillOut(g, '#4f8dff', 3.5); win(g, 70, -54, 46, 36); bear(g, 92, -34, 0.9, a);
      C(g, 136, 14, 7, '#fff7a8', 2.5); R(g, 50, 20, 10, 16, 2, '#555', 2);
      wheel(g, -110, 36, 24, a); wheel(g, -60, 36, 24, a); wheel(g, 100, 36, 24, a); g.restore(); } },
  { id: 'escavadeira', scene: 'site', anim: null, snd: () => SND.beepback(), draw: (g, a) => { const L = live(a), dig = L ? Math.sin(a * 2) * 0.35 : 0;
      g.save(); g.translate(170, 230);
      R(g, -90, 0, 180, 36, 18, '#3b3b48', 3.5); for (let k = 0; k < 6; k++) C(g, -68 + k * 27, 18, 9, '#777', 2);
      box(g, -70, -70, 120, 66, '#ffd23f'); g.beginPath(); g.moveTo(-60, -70); g.lineTo(-60, -130); g.lineTo(10, -130); g.lineTo(20, -70); fillOut(g, '#ffd23f', 3.5); win(g, -50, -120, 52, 42); bear(g, -26, -98, 1, a, '#ff8a3d');
      R(g, -64, -60, 20, 50, 4, '#555', 0);
      g.save(); g.translate(40, -60); g.rotate(-0.7 + dig); R(g, 0, -10, 110, 22, 8, '#ffb300', 3); g.translate(110, 0); g.rotate(1.6 - dig * 2); R(g, 0, -8, 80, 18, 6, '#ffb300', 3); g.translate(80, 0); g.rotate(0.5); g.beginPath(); g.moveTo(0, -12); g.lineTo(40, -20); g.lineTo(44, 24); g.quadraticCurveTo(10, 26, 0, 12); g.closePath(); fillOut(g, '#888', 3); g.restore();
      g.restore(); } },
  { id: 'moto', scene: 'road', anim: 'drive', snd: () => SND.vroom(), draw: (g, a) => { g.save(); g.translate(200, 196);
      g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 50, 100, 7, 0, 0, TAU); g.fill();
      wheel(g, -66, 30, 28, a, 12); wheel(g, 70, 30, 28, a, 12);
      g.beginPath(); g.moveTo(-66, 30); g.lineTo(-20, -6); g.lineTo(40, -6); g.lineTo(70, 30); line(g, 9, OUT); line(g, 5, '#888');
      g.beginPath(); g.moveTo(-50, -6); g.quadraticCurveTo(0, -40, 50, -10); g.lineTo(30, 10); g.lineTo(-40, 10); g.closePath(); fillOut(g, '#ff3b3b', 3.5);
      R(g, -44, -20, 50, 12, 6, '#3b3b48', 2.5); g.beginPath(); g.moveTo(40, -8); g.lineTo(54, -46); line(g, 6); R(g, 44, -52, 24, 8, 3, '#3b3b48', 2); C(g, 64, -30, 8, '#fff7a8', 2.5);
      R(g, -30, -64, 34, 46, 14, '#4f8dff', 3); g.beginPath(); g.moveTo(0, -50); g.lineTo(48, -48); line(g, 9, OUT); line(g, 5, '#4f8dff'); bear(g, -12, -82, 1.2, a, '#ff3b3b');
      g.restore(); } },
  { id: 'bicicleta', scene: 'farm2', anim: 'drive', snd: () => SND.bell(), draw: (g, a) => { g.save(); g.translate(200, 200);
      for (const wx of [-70, 70]) { C(g, wx, 30, 36, 'rgba(0,0,0,0)', 0); g.beginPath(); g.arc(wx, 30, 36, 0, TAU); line(g, 7, OUT); g.save(); g.translate(wx, 30); g.rotate(live(a) ? a * 8 : 0); for (let k = 0; k < 8; k++) { g.rotate(TAU / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 34); line(g, 1.5, '#888'); } g.restore(); C(g, wx, 30, 5, '#555', 0); }
      g.beginPath(); g.moveTo(-70, 30); g.lineTo(-20, -30); g.lineTo(40, -30); g.lineTo(70, 30); g.moveTo(-20, -30); g.lineTo(0, 30); g.lineTo(40, -30); g.moveTo(-70, 30); g.lineTo(0, 30); line(g, 9, OUT); line(g, 5, '#3ccf5a');
      g.beginPath(); g.moveTo(40, -30); g.lineTo(50, -60); line(g, 6); R(g, 40, -66, 26, 8, 3, '#3b3b48', 2); R(g, -34, -42, 30, 10, 5, '#3b3b48', 2);
      R(g, -30, -100, 40, 56, 16, '#ffd23f', 3); g.beginPath(); g.moveTo(0, -84); g.lineTo(50, -62); line(g, 9, OUT); line(g, 5, '#ffd23f'); bear(g, -10, -118, 1.3, a, '#4f8dff');
      g.restore(); } },
  { id: 'aviao', scene: 'air', anim: 'fly', at: [200, 150], snd: () => SND.plane(), draw: (g, a) => { g.save(); g.translate(200, 150); g.rotate(-0.08);
      P(g, [[-100, -10], [-130, -70], [-100, -70], [-70, -10]], '#ff5a5f', 3); P(g, [[-10, 0], [-50, 70], [-10, 70], [40, 0]], '#4f8dff', 3);
      g.beginPath(); g.moveTo(-130, -10); g.quadraticCurveTo(-120, -34, -60, -34); g.lineTo(90, -34); g.quadraticCurveTo(140, -30, 150, 0); g.quadraticCurveTo(140, 30, 90, 30); g.lineTo(-60, 30); g.quadraticCurveTo(-120, 24, -130, -10); fillOut(g, '#fff', 3.5);
      for (let k = 0; k < 5; k++) C(g, -60 + k * 28, -8, 8, '#bfeaff', 2); win(g, 100, -24, 30, 20); bear(g, 112, -16, 0.6, a);
      P(g, [[-10, -4], [-40, -70], [-6, -70], [40, -4]], '#4f8dff', 3);
      g.save(); g.translate(152, 0); g.scale(0.3, 1); g.rotate(live(a) ? a * 30 : 0); R(g, -4, -34, 8, 68, 4, '#888', 2); g.restore(); C(g, 152, 0, 6, '#ffd23f', 2);
      g.restore(); } },
  { id: 'helicoptero', scene: 'air', anim: 'float', at: [200, 150], snd: () => SND.heli(), draw: (g, a) => { const L = live(a); g.save(); g.translate(200, 160);
      g.beginPath(); g.moveTo(-50, 0); g.lineTo(-150, -14); g.lineTo(-150, 6); g.lineTo(-50, 20); fillOut(g, '#3ccf5a', 3); g.save(); g.translate(-150, -4); g.rotate(L ? a * 20 : 0); R(g, -3, -26, 6, 52, 3, '#555', 2); g.restore();
      g.beginPath(); g.moveTo(-40, 54); g.lineTo(60, 54); g.moveTo(-20, 40); g.lineTo(-24, 54); g.moveTo(40, 40); g.lineTo(44, 54); line(g, 7, OUT); line(g, 3, '#888');
      E(g, 0, 0, 80, 50, '#3ccf5a', 0, 3.5); g.beginPath(); g.moveTo(20, -40); g.quadraticCurveTo(76, -40, 78, 6); g.lineTo(20, 6); g.closePath(); fillOut(g, '#bfeaff', 3); bear(g, 44, -12, 1, a, '#ffd23f');
      R(g, -6, -64, 12, 18, 4, '#555', 2); const sp = L ? Math.cos(a * 25) : 1; R(g, -130 * Math.abs(sp) - 4, -70, 260 * Math.abs(sp) + 8, 8, 4, '#555', 2.5);
      g.restore(); } },
  { id: 'balao', scene: 'air', anim: 'float', at: [200, 150], snd: () => SND.burner(), draw: (g, a) => { const x = 200;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 40, 170); g.lineTo(x + s * 22, 220); line(g, 3); }
      g.beginPath(); g.moveTo(x, 190); g.bezierCurveTo(x - 130, 100, x - 90, -10, x, 10); g.bezierCurveTo(x + 90, -10, x + 130, 100, x, 190); fillOut(g, '#ff5a5f', 3.5);
      g.save(); g.clip(); const cs = ['#ffd23f', '#4f8dff', '#3ccf5a']; for (let k = -2; k <= 2; k++) { g.beginPath(); g.ellipse(x + k * 44, 100, 16, 100, 0, 0, TAU); g.fillStyle = cs[(k + 3) % 3]; g.fill(); } g.restore();
      g.beginPath(); g.moveTo(x, 190); g.bezierCurveTo(x - 130, 100, x - 90, -10, x, 10); g.bezierCurveTo(x + 90, -10, x + 130, 100, x, 190); line(g, 3.5);
      if (live(a) && a % 2 < 0.8) P(g, [[x - 8, 204], [x + 8, 204], [x, 178]], '#ffb300', 0);
      R(g, x - 30, 216, 60, 40, 8, '#c98a4b', 3.5); g.strokeStyle = '#9b6a3c'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x - 30 + k * 15, 218); g.lineTo(x - 30 + k * 15, 254); g.stroke(); }
      bear(g, x - 8, 206, 1, a); } },
  { id: 'veleiro', scene: 'ocean', anim: 'sway', at: [200, 230], snd: () => SND.gull(), draw: (g, a) => { const x = 200;
      g.beginPath(); g.moveTo(x, 60); g.lineTo(x, 200); line(g, 7);
      P(g, [[x + 6, 66], [x + 100, 190], [x + 6, 190]], '#fff', 3.5); P(g, [[x - 6, 80], [x - 80, 190], [x - 6, 190]], '#ffd23f', 3.5); P(g, [[x, 52], [x + 30, 60], [x, 68]], '#ff5a5f', 2.5);
      g.beginPath(); g.moveTo(x - 120, 196); g.lineTo(x + 130, 196); g.quadraticCurveTo(x + 110, 246, x + 80, 246); g.lineTo(x - 90, 246); g.quadraticCurveTo(x - 110, 236, x - 120, 196); fillOut(g, '#ff5a5f', 3.5);
      R(g, x - 110, 206, 228, 8, 0, '#fff', 0); for (let k = 0; k < 3; k++) C(g, x - 50 + k * 50, 226, 8, '#bfeaff', 2.5);
      g.fillStyle = 'rgba(31,127,214,.8)'; g.fillRect(0, 238, 400, 70);
      for (const [gx, gy] of [[80, 80], [110, 60]]) { g.beginPath(); g.moveTo(gx - 12, gy); g.quadraticCurveTo(gx - 6, gy - 8, gx, gy); g.quadraticCurveTo(gx + 6, gy - 8, gx + 12, gy); line(g, 3); } } },
  { id: 'submarino', scene: 'under', anim: 'swim', snd: () => SND.sonar(), draw: (g, a) => { const x = 200;
      g.beginPath(); g.moveTo(x + 20, 96); g.lineTo(x + 20, 60); g.lineTo(x + 44, 60); line(g, 8, OUT); line(g, 4, '#888');
      R(g, x - 30, 88, 70, 40, 14, '#ff8a3d', 3.5); E(g, x, 150, 130, 56, '#ff8a3d', 0, 3.5); C(g, x - 50, 130, 14, 'rgba(255,255,255,.3)', 0);
      for (let k = 0; k < 3; k++) { C(g, x - 56 + k * 52, 152, 16, '#bfeaff', 3.5); } bear(g, x - 4, 154, 0.8, a);
      P(g, [[x - 126, 150], [x - 156, 116], [x - 156, 184]], '#ff6a2a', 3); g.save(); g.translate(x - 160, 150); g.rotate(live(a) ? a * 12 : 0); R(g, -3, -20, 6, 40, 3, '#888', 2); g.restore();
      if (live(a)) for (let k = 0; k < 4; k++) { const q = (a * 0.8 + k / 4) % 1; C(g, x - 170 - q * 40, 150 - q * 60, 4 + q * 6, 'rgba(255,255,255,.6)', 2); } } },
  // Comidas (na mesa)
  { id: 'maca', scene: 'table', anim: 'hop', snd: () => SND.nham(1.1), draw: (g, a) => { const x = 200; g.beginPath(); g.moveTo(x, 110); g.quadraticCurveTo(x - 4, 90, x + 6, 74); line(g, 7, '#8e5a33'); E(g, x + 30, 92, 26, 12, '#4cc34f', -0.5, 3);
      g.beginPath(); g.moveTo(x, 116); g.bezierCurveTo(x - 40, 90, x - 110, 110, x - 96, 180); g.bezierCurveTo(x - 86, 240, x - 30, 252, x, 236); g.bezierCurveTo(x + 30, 252, x + 86, 240, x + 96, 180); g.bezierCurveTo(x + 110, 110, x + 40, 90, x, 116); fillOut(g, '#ff3b3b', 3.5); E(g, x - 50, 150, 14, 24, 'rgba(255,255,255,.45)', 0.4, 0); kawaii(g, x, 180, 80, a); } },
  { id: 'banana', scene: 'table', anim: 'sway', at: [200, 240], snd: () => SND.nham(1.2), draw: (g, a) => { const x = 200; g.beginPath(); g.moveTo(x - 110, 110); g.quadraticCurveTo(x - 90, 250, x + 110, 200); g.quadraticCurveTo(x + 130, 186, x + 120, 180); g.quadraticCurveTo(x - 50, 200, x - 86, 104); g.closePath(); fillOut(g, '#ffd23f', 3.5);
      R(g, x - 114, 92, 26, 22, 6, '#8e5a33', 3); g.beginPath(); g.moveTo(x - 80, 130); g.quadraticCurveTo(x - 50, 204, x + 60, 196); line(g, 3, '#e0b020'); kawaii(g, x - 10, 188, 60, a); } },
  { id: 'melancia', scene: 'table', anim: 'wiggle', at: [200, 240], snd: () => SND.nham(0.9), draw: (g, a) => { const x = 200; g.beginPath(); g.moveTo(x - 130, 110); g.quadraticCurveTo(x, 330, x + 130, 110); g.closePath(); fillOut(g, '#3ccf5a', 3.5); g.beginPath(); g.moveTo(x - 114, 110); g.quadraticCurveTo(x, 300, x + 114, 110); g.closePath(); fillOut(g, '#fff2dc', 0); g.beginPath(); g.moveTo(x - 104, 110); g.quadraticCurveTo(x, 282, x + 104, 110); g.closePath(); fillOut(g, '#ff5a6a', 0);
      for (const [dx, dy] of [[-70, 124], [-30, 130], [30, 130], [70, 124], [-46, 186], [46, 186], [0, 210]]) E(g, x + dx, dy, 4, 7, '#3b2a24', 0, 0); kawaii(g, x, 150, 70, a); } },
  { id: 'morango', scene: 'table', anim: 'hop', snd: () => SND.nham(1.3), draw: (g, a) => { const x = 200; g.beginPath(); g.moveTo(x, 246); g.bezierCurveTo(x - 60, 210, x - 110, 120, x - 60, 100); g.quadraticCurveTo(x, 86, x + 60, 100); g.bezierCurveTo(x + 110, 120, x + 60, 210, x, 246); fillOut(g, '#ff3b5a', 3.5);
      g.fillStyle = '#ffe37a'; for (let k = 0; k < 14; k++) { g.beginPath(); g.ellipse(x - 50 + (k % 5) * 25 + (Math.floor(k / 5) % 2) * 12, 130 + Math.floor(k / 5) * 34, 3, 5, 0, 0, TAU); g.fill(); }
      for (let k = 0; k < 5; k++) { g.save(); g.translate(x, 100); g.rotate(-Math.PI / 2 + (k - 2) * 0.55); E(g, 0, -22, 10, 24, '#4cc34f', 0, 2.5); g.restore(); } kawaii(g, x, 160, 66, a); } },
  { id: 'uva', scene: 'table', anim: 'wiggle', at: [200, 240], snd: () => SND.nham(1.4), draw: (g, a) => { const x = 200; g.beginPath(); g.moveTo(x, 70); g.quadraticCurveTo(x + 6, 50, x + 20, 44); line(g, 7, '#8e5a33'); E(g, x + 40, 60, 24, 12, '#4cc34f', 0.3, 3);
      for (const [dx, dy] of [[-60, 100], [-20, 96], [20, 96], [60, 100], [-40, 136], [0, 136], [40, 136], [-20, 174], [20, 174], [0, 210]]) C(g, x + dx, dy, 24, '#9b5ef0', 3); for (const [dx, dy] of [[-66, 92], [-26, 88], [14, 88], [54, 92]]) C(g, x + dx, dy, 6, 'rgba(255,255,255,.4)', 0); kawaii(g, x, 140, 60, a); } },
  { id: 'abacaxi', scene: 'table', anim: 'hop', snd: () => SND.nham(1), draw: (g, a) => { const x = 200; for (let k = 0; k < 7; k++) { g.save(); g.translate(x, 110); g.rotate(-Math.PI / 2 + (k - 3) * 0.32); E(g, 0, -34, 10, 38, k % 2 ? '#3fae4a' : '#5ccf4a', 0, 2.5); g.restore(); }
      E(g, x, 180, 66, 80, '#ffc21a', 0, 3.5); g.save(); g.beginPath(); g.ellipse(x, 180, 65, 79, 0, 0, TAU); g.clip(); g.strokeStyle = '#e09a10'; g.lineWidth = 3; for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(x + k * 24 - 80, 100); g.lineTo(x + k * 24 + 80, 260); g.stroke(); g.beginPath(); g.moveTo(x + k * 24 + 80, 100); g.lineTo(x + k * 24 - 80, 260); g.stroke(); } g.restore(); kawaii(g, x, 180, 66, a); } },
  { id: 'cenoura', scene: 'table', anim: 'sway', at: [200, 240], snd: () => SND.nham(0.8), draw: (g, a) => { const x = 200; for (let k = 0; k < 3; k++) { g.save(); g.translate(x - 40, 110); g.rotate(-2.2 + k * 0.4); E(g, 0, -30, 10, 32, '#4cc34f', 0, 2.5); g.restore(); }
      g.beginPath(); g.moveTo(x - 60, 90); g.quadraticCurveTo(x - 20, 80, x - 10, 110); g.lineTo(x + 130, 240); g.lineTo(x - 80, 130); g.quadraticCurveTo(x - 90, 100, x - 60, 90); fillOut(g, '#ff8a3d', 3.5); for (const [dx, dy] of [[-20, 140], [20, 170], [60, 200]]) { g.beginPath(); g.moveTo(x + dx, dy); g.lineTo(x + dx + 14, dy - 10); line(g, 3, '#e06a20'); } kawaii(g, x - 36, 118, 50, a); } },
  { id: 'pizza', scene: 'table', anim: 'wiggle', at: [200, 240], snd: () => SND.nham(0.95), draw: (g, a) => { const x = 200; g.beginPath(); g.moveTo(x - 110, 100); g.quadraticCurveTo(x, 70, x + 110, 100); g.lineTo(x, 250); g.closePath(); fillOut(g, '#ffd23f', 3.5); g.beginPath(); g.moveTo(x - 116, 98); g.quadraticCurveTo(x, 66, x + 116, 98); line(g, 20, '#d9943a'); g.beginPath(); g.moveTo(x - 116, 98); g.quadraticCurveTo(x, 66, x + 116, 98); line(g, 3);
      for (const [dx, dy] of [[-50, 110], [40, 112], [0, 190], [-20, 146], [36, 150]]) C(g, x + dx, dy, 12, '#ff3b3b', 2.5); for (const [dx, dy] of [[-70, 106], [60, 120]]) E(g, x + dx, dy, 8, 4, '#4cc34f', 0.4, 0); kawaii(g, x, 140, 56, a); } },
  { id: 'bolo', scene: 'table', anim: 'pulse', at: [200, 240], snd: () => SND.sunny(), draw: (g, a) => { const x = 200, L = live(a);
      R(g, x - 100, 150, 200, 90, 18, '#ffb3d1', 3.5); R(g, x - 100, 180, 200, 18, 0, '#fff', 0); g.beginPath(); rr(g, x - 100, 150, 200, 90, 18); line(g, 3.5);
      g.beginPath(); g.moveTo(x - 104, 154); for (let k = 0; k <= 8; k++) g.quadraticCurveTo(x - 104 + k * 26 - 13, 176, x - 104 + k * 26, 154); g.lineTo(x + 104, 142); g.lineTo(x - 104, 142); g.closePath(); fillOut(g, '#fff', 3);
      for (let k = -1; k <= 1; k++) { R(g, x + k * 50 - 6, 100, 12, 44, 4, ['#4f8dff', '#ffd23f', '#3ccf5a'][k + 1], 2.5); const f = L ? 1 + Math.sin(a * 20 + k) * 0.2 : 1; E(g, x + k * 50, 90, 7 * f, 12 * f, '#ffb300', 0, 2); E(g, x + k * 50, 92, 3, 6, '#fff7a8', 0, 0); }
      C(g, x + 80, 146, 10, '#ff3b3b', 2.5); kawaii(g, x, 206, 60, a); } },
  { id: 'sorvete', scene: 'table', anim: 'wiggle', at: [200, 250], snd: () => SND.nham(1.5), draw: (g, a) => { const x = 200; g.beginPath(); g.moveTo(x - 50, 150); g.lineTo(x, 270); g.lineTo(x + 50, 150); g.closePath(); fillOut(g, '#e0a45c', 3.5); g.save(); g.clip(); g.strokeStyle = '#c98a4b'; g.lineWidth = 3; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(x + k * 18 - 60, 140); g.lineTo(x + k * 18 + 60, 280); g.stroke(); g.beginPath(); g.moveTo(x + k * 18 + 60, 140); g.lineTo(x + k * 18 - 60, 280); g.stroke(); } g.restore();
      C(g, x, 96, 48, '#ff8fd6', 3.5); C(g, x, 138, 56, '#fff3d6', 3.5); C(g, x, 42, 12, '#ff3b3b', 2.5); for (let k = 0; k < 6; k++) R(g, x - 30 + k * 12, 80 + (k % 2) * 16, 8, 3, 1, ['#4f8dff', '#ffd23f', '#3ccf5a'][k % 3], 0); kawaii(g, x, 136, 56, a); } },
  { id: 'cupcake', scene: 'table', anim: 'hop', snd: () => SND.nham(1.25), draw: (g, a) => { const x = 200; g.beginPath(); g.moveTo(x - 70, 160); g.lineTo(x + 70, 160); g.lineTo(x + 54, 250); g.lineTo(x - 54, 250); g.closePath(); fillOut(g, '#4fb8ff', 3.5); g.strokeStyle = '#2a8fe0'; g.lineWidth = 3; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(x + k * 18, 162); g.lineTo(x + k * 15, 248); g.stroke(); }
      g.beginPath(); g.moveTo(x - 80, 166); g.quadraticCurveTo(x - 90, 120, x - 40, 118); g.quadraticCurveTo(x - 30, 70, x + 10, 80); g.quadraticCurveTo(x + 60, 80, x + 50, 118); g.quadraticCurveTo(x + 92, 122, x + 80, 166); g.closePath(); fillOut(g, '#ffb3d1', 3.5); C(g, x + 6, 66, 14, '#ff3b3b', 2.5); kawaii(g, x, 200, 56, a); } },
  { id: 'rosquinha', scene: 'table', anim: 'spin', at: [200, 170], snd: () => SND.nham(1.1), draw: (g, a) => { const x = 200; C(g, x, 170, 96, '#e0a45c', 3.5); g.beginPath(); for (let k = 0; k <= 24; k++) { const q = k / 24 * TAU, r = 84 + Math.sin(k * 2.3) * 6; g.lineTo(x + Math.cos(q) * r, 170 + Math.sin(q) * r); } g.closePath(); fillOut(g, '#ff8fd6', 3);
      C(g, x, 170, 30, '#ffe0c2', 3.5); for (let k = 0; k < 16; k++) { const q = hash(k + 3) * TAU, r = 42 + hash(k + 8) * 34; g.save(); g.translate(x + Math.cos(q) * r, 170 + Math.sin(q) * r); g.rotate(hash(k) * 3); R(g, -6, -2, 12, 4, 2, ['#4f8dff', '#ffd23f', '#3ccf5a', '#fff'][k % 4], 0); g.restore(); } kawaii(g, x, 118, 44, a); } },
  { id: 'pirulito', scene: 'table', anim: 'sway', at: [200, 250], snd: () => SND.twinkle(), draw: (g, a) => { const x = 200; R(g, x - 6, 160, 12, 100, 5, '#fff', 3); C(g, x, 120, 76, '#ff5a8a', 3.5);
      g.save(); g.translate(x, 120); g.rotate(live(a) ? a * 3 : 0); g.beginPath(); for (let k = 0; k < 80; k++) { const q = k / 80 * TAU * 3, r = k * 0.9; g.lineTo(Math.cos(q) * r, Math.sin(q) * r); } line(g, 12, '#fff'); g.restore(); C(g, x, 120, 76, 'rgba(0,0,0,0)', 3.5);
      R(g, x - 30, 176, 60, 18, 8, '#4f8dff', 2.5); kawaii(g, x, 124, 56, a); } },
  // Brinquedos e coisas
  { id: 'bola', scene: 'room', anim: 'hop', at: [200, 250], snd: () => SND.boing(), draw: (g, a) => { const x = 200, y = 170; g.save(); g.translate(x, y); g.rotate(live(a) ? a * 3 : 0); const cs = ['#ff5a5f', '#fff', '#4f8dff', '#fff', '#ffd23f', '#fff']; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 80, k * TAU / 6, (k + 1) * TAU / 6); g.closePath(); g.fillStyle = cs[k]; g.fill(); } C(g, 0, 0, 80, 'rgba(0,0,0,0)', 4); C(g, 0, 0, 14, '#fff', 3); g.restore(); C(g, x - 36, y - 40, 14, 'rgba(255,255,255,.5)', 0); face(g, x, y + 10, 64, a); } },
  { id: 'baloes', scene: 'air', anim: 'float', at: [200, 150], snd: () => SND.pop(), draw: (g, a) => { const L = live(a);
      for (const [x, y, c, ph] of [[140, 110, '#ff5a5f', 0], [260, 100, '#4f8dff', 1], [200, 70, '#ffd23f', 2]]) { const dx = L ? Math.sin(a * 2 + ph) * 8 : 0; g.beginPath(); g.moveTo(x + dx, y + 66); g.quadraticCurveTo(x + 10, y + 120, 200, 260); line(g, 2.5); E(g, x + dx, y, 46, 58, c, 0, 3.5); P(g, [[x + dx - 8, y + 66], [x + dx + 8, y + 66], [x + dx, y + 56]], c, 2.5); E(g, x + dx - 18, y - 22, 9, 16, 'rgba(255,255,255,.5)', 0.4, 0); face(g, x + dx, y + 4, 40, a, { off: ph }); } } },
  { id: 'guardachuva', scene: 'rain', anim: 'sway', at: [200, 260], snd: () => SND.rain(), draw: (g, a) => { const x = 200;
      g.beginPath(); g.moveTo(x, 110); g.lineTo(x, 240); g.quadraticCurveTo(x, 262, x + 20, 262); g.quadraticCurveTo(x + 36, 262, x + 36, 246); line(g, 10, OUT); line(g, 6, '#9b6a3c');
      g.beginPath(); g.moveTo(x - 140, 120); g.quadraticCurveTo(x - 130, 30, x, 30); g.quadraticCurveTo(x + 130, 30, x + 140, 120); for (let k = 4; k > 0; k--) g.quadraticCurveTo(x - 140 + k * 70 - 35, 100, x - 140 + (k - 1) * 70, 120); fillOut(g, '#ff5a8a', 3.5);
      g.save(); g.clip(); for (let k = 0; k < 4; k++) if (k % 2) { g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(x, 30); g.lineTo(x - 140 + k * 70, 130); g.lineTo(x - 140 + (k + 1) * 70, 130); g.fill(); } g.restore();
      g.beginPath(); g.moveTo(x - 140, 120); g.quadraticCurveTo(x - 130, 30, x, 30); g.quadraticCurveTo(x + 130, 30, x + 140, 120); for (let k = 4; k > 0; k--) g.quadraticCurveTo(x - 140 + k * 70 - 35, 100, x - 140 + (k - 1) * 70, 120); line(g, 3.5); C(g, x, 28, 7, '#ffd23f', 2.5); face(g, x, 80, 56, a); } },
  { id: 'casa', scene: 'farm2', anim: 'pulse', at: [200, 260], snd: () => SND.dingdong(), draw: (g, a) => { const x = 200;
      R(g, x + 40, 70, 24, 50, 3, '#c4884b', 3); if (live(a)) for (let k = 0; k < 3; k++) { const q = (a * 0.8 + k / 3) % 1; C(g, x + 52 + q * 20, 60 - q * 50, 8 + q * 10, `rgba(255,255,255,${0.9 - q * 0.8})`, 0); }
      R(g, x - 100, 140, 200, 120, 6, '#ffe37a', 3.5); P(g, [[x - 124, 146], [x, 50], [x + 124, 146]], '#ff5a5f', 3.5);
      g.beginPath(); g.moveTo(x - 24, 260); g.lineTo(x - 24, 200); g.arc(x, 200, 24, Math.PI, 0); g.lineTo(x + 24, 260); fillOut(g, '#4f8dff', 3); C(g, x + 14, 228, 4, '#ffd23f', 0);
      for (const dx of [-70, 46]) { R(g, x + dx, 166, 30, 30, 4, '#bfeaff', 3); g.beginPath(); g.moveTo(x + dx + 15, 166); g.lineTo(x + dx + 15, 196); g.moveTo(x + dx, 181); g.lineTo(x + dx + 30, 181); line(g, 2.5); }
      face(g, x, 110, 50, a, { mouth: false }); for (const dx of [-90, 90]) { C(g, x + dx, 266, 10, '#4cc34f', 2); } } },
  { id: 'castelo', scene: 'farm2', anim: null, snd: () => SND.fanfare(), draw: (g, a) => { const x = 200, L = live(a);
      const flag = (fx, fy, c, ph) => { g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - 30); line(g, 3); const w = L ? Math.sin(a * 8 + ph) * 5 : 0; g.beginPath(); g.moveTo(fx, fy - 30); g.quadraticCurveTo(fx + 12, fy - 34 + w, fx + 26, fy - 24); g.lineTo(fx, fy - 18); g.closePath(); fillOut(g, c, 2); };
      for (const dx of [-110, 70]) { R(g, x + dx, 100, 40, 160, 4, '#c8c8dc', 3.5); P(g, [[x + dx - 8, 104], [x + dx + 20, 50], [x + dx + 48, 104]], '#4f8dff', 3.5); flag(x + dx + 20, 52, '#ff5a5f', dx); win(g, x + dx + 12, 130, 16, 24); }
      R(g, x - 74, 140, 148, 120, 4, '#dcdcec', 3.5); for (let k = 0; k < 5; k++) R(g, x - 74 + k * 32, 126, 20, 18, 2, '#dcdcec', 3);
      R(g, x - 30, 60, 60, 90, 4, '#c8c8dc', 3.5); P(g, [[x - 40, 64], [x, 10], [x + 40, 64]], '#ff8fd6', 3.5); flag(x, 12, '#ffd23f', 2);
      g.beginPath(); g.moveTo(x - 30, 260); g.lineTo(x - 30, 214); g.arc(x, 214, 30, Math.PI, 0); g.lineTo(x + 30, 260); fillOut(g, '#9b6a3c', 3); face(g, x, 100, 40, a, { mouth: false }); smile(g, x, 116, 14, talk(a)); } },
  { id: 'pipa', scene: 'air', anim: 'fly', at: [220, 110], snd: () => SND.plane(), draw: (g, a) => { const x = 220, y = 110, L = live(a);
      g.beginPath(); g.moveTo(x, y + 70); for (let k = 1; k <= 6; k++) g.lineTo(x - k * 14 + Math.sin(k + (L ? a * 6 : 0)) * 10, y + 70 + k * 22); line(g, 2.5); for (let k = 1; k <= 5; k++) { const bx = x - k * 14 + Math.sin(k + (L ? a * 6 : 0)) * 10, by = y + 70 + k * 22; P(g, [[bx - 10, by - 6], [bx + 10, by + 6], [bx + 10, by - 6], [bx - 10, by + 6]], ['#ff5a5f', '#ffd23f', '#3ccf5a', '#4f8dff', '#ff8fd6'][k - 1], 2); }
      g.beginPath(); g.moveTo(x + 10, y + 20); g.quadraticCurveTo(x + 100, y + 100, 330, 300); line(g, 2, '#fff');
      P(g, [[x, y - 80], [x + 60, y], [x, y + 70], [x - 60, y]], '#ff5a5f', 3.5); P(g, [[x, y - 80], [x + 60, y], [x, y]], '#ffd23f', 0); P(g, [[x, y + 70], [x - 60, y], [x, y]], '#ffd23f', 0); P(g, [[x, y - 80], [x + 60, y], [x, y + 70], [x - 60, y]], 'rgba(0,0,0,0)', 3.5);
      face(g, x, y - 4, 44, a); } },
  { id: 'tambor', scene: 'room', anim: null, snd: () => SND.drum(), draw: (g, a) => { const x = 200, L = live(a), hit = L ? Math.abs(Math.sin(a * 8)) : 0;
      R(g, x - 90, 150, 180, 100, 10, '#ff5a5f', 3.5); g.strokeStyle = '#ffd23f'; g.lineWidth = 5; g.beginPath(); for (let k = 0; k <= 6; k++) g.lineTo(x - 90 + k * 30, k % 2 ? 240 : 160); g.stroke();
      E(g, x, 250, 90, 16, '#e8403a', 0, 3.5); E(g, x, 150, 90, 22 - hit * 3, '#fff7e6', 0, 3.5);
      for (const s of [-1, 1]) { g.save(); g.translate(x + s * 60, 90); g.rotate(s * (0.5 - hit * 0.4)); R(g, -4, -60, 8, 90, 4, '#c98a4b', 2.5); C(g, 0, 30, 10, '#fff', 2.5); g.restore(); }
      face(g, x, 196, 60, a); } },
  { id: 'violao', scene: 'room', anim: 'sway', at: [200, 250], snd: () => SND.strum(), draw: (g, a) => { const x = 200, L = live(a);
      g.save(); g.translate(x, 160); g.rotate(-0.5); R(g, -10, -160, 20, 120, 4, '#8e5a33', 3); R(g, -16, -190, 32, 36, 8, '#5a3a26', 3);
      g.beginPath(); g.moveTo(0, -40); g.bezierCurveTo(-60, -50, -60, 10, -30, 20); g.bezierCurveTo(-90, 40, -80, 110, 0, 110); g.bezierCurveTo(80, 110, 90, 40, 30, 20); g.bezierCurveTo(60, 10, 60, -50, 0, -40); fillOut(g, '#ff9a3d', 3.5);
      C(g, 0, 20, 18, '#5a3a26', 3); R(g, -22, 70, 44, 10, 3, '#5a3a26', 2.5);
      for (let k = -2; k <= 2; k++) { const v = L ? Math.sin(a * 60 + k) * 1.5 : 0; g.beginPath(); g.moveTo(k * 3, -180); g.quadraticCurveTo(k * 3 + v, 0, k * 3, 74); line(g, 1.2, '#fff'); }
      g.restore(); face(g, 212, 196, 50, a); } },
  { id: 'presente', scene: 'room', anim: 'jiggle', at: [200, 250], snd: () => SND.jingle(), draw: (g, a) => { const x = 200, L = live(a), lift = L ? Math.max(0, Math.sin(a * 2)) * 40 : 0;
      if (lift > 5) for (let k = 0; k < 6; k++) { g.save(); g.translate(x - 60 + k * 24, 140 - lift * (0.6 + hash(k) * 0.8)); g.fillStyle = ['#ffd23f', '#ff8fd6', '#7ee0ff'][k % 3]; starPath(g, 10); g.fill(); g.restore(); }
      box(g, x - 90, 140, 180, 120, '#4f8dff', 8); R(g, x - 14, 140, 28, 120, 0, '#ffd23f', 0); g.beginPath(); rr(g, x - 90, 140, 180, 120, 8); line(g, 3.5);
      g.save(); g.translate(0, -lift); R(g, x - 104, 112, 208, 34, 8, '#5a9cf0', 3.5); R(g, x - 14, 112, 28, 34, 0, '#ffd23f', 3); for (const s of [-1, 1]) E(g, x + s * 30, 100, 30, 16, '#ffd23f', s * 0.4, 3); C(g, x, 104, 12, '#ffb300', 3); g.restore();
      face(g, x, 200, 60, a); } },
  { id: 'patinho', scene: 'bath', anim: 'float', at: [200, 190], snd: () => SND.duck(), draw: (g, a) => { const x = 200;
      g.beginPath(); g.moveTo(x - 100, 170); g.quadraticCurveTo(x - 110, 120, x - 80, 130); g.quadraticCurveTo(x - 20, 150, x + 20, 150); g.quadraticCurveTo(x + 100, 150, x + 90, 200); g.quadraticCurveTo(x + 60, 240, x - 20, 236); g.quadraticCurveTo(x - 90, 230, x - 100, 170); fillOut(g, '#ffd23f', 3.5);
      g.save(); g.translate(x - 10, 190); g.rotate(live(a) ? Math.sin(a * 10) * 0.15 : 0); g.beginPath(); g.moveTo(-34, -6); g.quadraticCurveTo(0, -24, 36, 0); g.quadraticCurveTo(0, 22, -34, -6); fillOut(g, '#ffc21a', 3); g.restore();
      C(g, x + 50, 110, 42, '#ffd23f', 3.5); eye(g, x + 60, 98, 9, blinkAt(a)); cheek(g, x + 44, 122, 9);
      const op = talk(a); P(g, [[x + 84, 104], [x + 126, 110 - op * 6], [x + 86, 122]], '#ff8a3d', 3); P(g, [[x + 86, 122], [x + 120, 122 + op * 10], [x + 86, 130]], '#ff7a2a', 3);
      g.fillStyle = 'rgba(79,184,255,.75)'; g.fillRect(24, 220, 352, 70); for (let k = 0; k < 8; k++) C(g, 60 + k * 40, 222, 12, '#fff', 0); } },
  // Natureza
  { id: 'sol', scene: 'skyonly', anim: 'spin', at: [200, 140], snd: () => SND.sunny(), draw: (g, a) => { const x = 200, y = 140; g.save(); g.translate(x, y); g.fillStyle = '#ffb300'; for (let k = 0; k < 12; k++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(84, -14); g.lineTo(124, 0); g.lineTo(84, 14); g.closePath(); g.fill(); line(g, 3); } g.restore(); C(g, x, y, 86, '#ffd23f', 4); C(g, x - 30, y - 34, 18, 'rgba(255,255,255,.45)', 0); face(g, x, y + 4, 80, a); } },
  { id: 'arcoiris', scene: 'skyonly', anim: 'pulse', at: [200, 220], snd: () => SND.gliss(), draw: (g, a) => { const cs = ['#ff5a5f', '#ff9a3d', '#ffd23f', '#3ccf5a', '#4f8dff', '#9b6bff']; for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(200, 240, 170 - k * 18, Math.PI, 0); line(g, 18, cs[k]); }
      for (const x of [50, 350]) { for (const [dx, dy, r] of [[-30, 0, 26], [0, -14, 32], [30, 0, 26], [0, 10, 28]]) C(g, x + dx, 236 + dy, r, '#fff', 0); } face(g, 50, 236, 40, a); face(g, 350, 236, 40, a, { off: 0.6 }); } },
  { id: 'nuvem', scene: 'skyonly', anim: 'float', at: [200, 120], snd: () => SND.thunder(), draw: (g, a, t) => { const x = 200, L = live(a);
      g.strokeStyle = '#4f8dff'; g.lineWidth = 5; g.lineCap = 'round'; for (let k = 0; k < 8; k++) { const dx = x - 90 + k * 26, y = 170 + ((L ? a * 120 : 0) + k * 17) % 90; g.beginPath(); g.moveTo(dx, y); g.lineTo(dx - 4, y + 14); g.stroke(); }
      if (L && a % 1.5 < 0.25) P(g, [[x + 60, 150], [x + 40, 200], [x + 60, 200], [x + 40, 250], [x + 90, 190], [x + 66, 190], [x + 84, 150]], '#ffd23f', 3);
      for (const [dx, dy, r] of [[-70, 20, 44], [-20, -14, 56], [40, -4, 50], [80, 24, 40], [0, 30, 50]]) C(g, x + dx, 120 + dy, r + 3, OUT, 0); for (const [dx, dy, r] of [[-70, 20, 44], [-20, -14, 56], [40, -4, 50], [80, 24, 40], [0, 30, 50]]) C(g, x + dx, 120 + dy, r, '#eef3ff', 0);
      face(g, x, 124, 60, a); } },
  { id: 'bonecodeneve', scene: 'snow', anim: 'sway', at: [200, 270], snd: () => SND.jingle(), draw: (g, a) => { const x = 200, L = live(a);
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 40, 170); g.lineTo(x + s * 96, 130 - (L ? Math.abs(Math.sin(a * 6)) * 20 * (s > 0 ? 1 : 0) : 0)); line(g, 6, '#8e5a33'); }
      C(g, x, 220, 62, '#fff', 3.5); C(g, x, 140, 46, '#fff', 3.5); for (const dy of [196, 222, 248]) C(g, x, dy, 6, '#3b3b48', 0);
      R(g, x - 50, 166, 100, 16, 8, '#ff5a5f', 3); R(g, x + 16, 170, 18, 46, 6, '#ff5a5f', 3);
      R(g, x - 36, 90, 72, 10, 4, '#3b3b48', 2.5); R(g, x - 24, 46, 48, 48, 6, '#3b3b48', 2.5); R(g, x - 24, 80, 48, 8, 0, '#ff5a5f', 0);
      eye(g, x - 16, 130, 7, blinkAt(a)); eye(g, x + 16, 130, 7, blinkAt(a)); cheek(g, x - 28, 146, 8); cheek(g, x + 28, 146, 8);
      P(g, [[x - 4, 138], [x + 36, 146], [x - 4, 150]], '#ff8a3d', 2.5); smile(g, x, 158, 18, talk(a)); } },
  { id: 'lua', scene: 'night', anim: 'float', at: [200, 140], snd: () => SND.lullaby(), draw: (g, a) => { const x = 200, y = 130;
      { const r1 = 90, x2 = x + 50, y2 = y - 10, r2 = 76, d = Math.hypot(x2 - x, y2 - y), aa = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(r1 * r1 - aa * aa), px = x + aa * (x2 - x) / d, py = y + aa * (y2 - y) / d, ux = -(y2 - y) / d, uy = (x2 - x) / d;
        const A = [px - ux * h, py - uy * h], B = [px + ux * h, py + uy * h], up = A[1] < B[1] ? A : B, dn = A[1] < B[1] ? B : A;
        g.beginPath(); g.arc(x, y, r1, Math.atan2(up[1] - y, up[0] - x), Math.atan2(dn[1] - y, dn[0] - x), true); g.arc(x2, y2, r2, Math.atan2(dn[1] - y2, dn[0] - x2), Math.atan2(up[1] - y2, up[0] - x2), false); g.closePath(); fillOut(g, '#ffe37a', 4); }
      for (const [dx, dy, r] of [[-50, -30, 8], [-60, 30, 6], [-30, 60, 7]]) C(g, x + dx, y + dy, r, '#f5cf50', 0);
      const b = blinkAt(a) || !live(a) || (a % 4) > 2.5; g.beginPath(); g.moveTo(x - 46, y - 10); g.quadraticCurveTo(x - 38, y + (b ? 0 : -8), x - 30, y - 10); line(g, 3.5); cheek(g, x - 56, y + 16, 10); smile(g, x - 46, y + 24, 20, talk(a));
      if (live(a)) for (let k = 0; k < 3; k++) { const q = (a * 0.5 + k / 3) % 1; g.fillStyle = `rgba(255,255,255,${1 - q})`; g.save(); g.translate(x + 30 + q * 40, y - 60 - q * 50); starPath(g, 6 + q * 6); g.fill(); g.restore(); } } },
  { id: 'arvore', scene: 'farm', anim: 'sway', at: [200, 270], snd: () => SND.whistle(), draw: (g, a) => { const x = 200;
      g.beginPath(); g.moveTo(x - 24, 270); g.lineTo(x - 16, 150); g.lineTo(x + 16, 150); g.lineTo(x + 24, 270); fillOut(g, '#9b6a3c', 3.5);
      for (const [dx, dy, r] of [[-70, 120, 50], [70, 120, 50], [0, 70, 64], [-40, 150, 44], [40, 150, 44]]) C(g, x + dx, dy, r + 3, OUT, 0); for (const [dx, dy, r] of [[-70, 120, 50], [70, 120, 50], [0, 70, 64], [-40, 150, 44], [40, 150, 44]]) C(g, x + dx, dy, r, '#4cc34f', 0); C(g, x - 30, 50, 18, '#7ee06a', 0);
      for (const [dx, dy] of [[-80, 110], [70, 100], [-20, 60], [30, 150], [-50, 160], [90, 140]]) { C(g, x + dx, dy, 11, '#ff3b3b', 2.5); }
      face(g, x, 100, 60, a); C(g, x, 236, 12, '#5a3a26', 2.5); } },
  { id: 'flor', scene: 'garden', anim: 'sway', at: [200, 290], snd: () => SND.chime(), draw: (g, a) => { const x = 200;
      g.beginPath(); g.moveTo(x, 300); g.quadraticCurveTo(x + 10, 220, x, 150); line(g, 12, OUT); line(g, 8, '#3fae4a'); for (const s of [-1, 1]) { g.save(); g.translate(x + s * 4, 240); g.rotate(s * 0.9); E(g, 0, -26, 14, 30, '#5ccf4a', 0, 3); g.restore(); }
      for (let k = 0; k < 12; k++) { g.save(); g.translate(x, 120); g.rotate(k * TAU / 12 + (live(a) ? a * 0.6 : 0)); E(g, 0, -64, 18, 34, '#ffd23f', 0, 3); g.restore(); }
      C(g, x, 120, 48, '#a0643a', 3.5); face(g, x, 120, 56, a); } },
  { id: 'cacto', scene: 'desert', anim: 'wiggle', at: [200, 270], snd: () => SND.boing(), draw: (g, a) => { const x = 200;
      R(g, x - 86, 120, 34, 80, 17, '#4cb050', 3.5); R(g, x - 86, 180, 60, 30, 14, '#4cb050', 3.5); R(g, x + 54, 100, 34, 80, 17, '#4cb050', 3.5); R(g, x + 30, 160, 60, 30, 14, '#4cb050', 3.5);
      R(g, x - 44, 60, 88, 210, 44, '#5ccf4a', 3.5); g.strokeStyle = '#3fae4a'; g.lineWidth = 3; for (const dx of [-20, 0, 20]) { g.beginPath(); g.moveTo(x + dx, 80); g.lineTo(x + dx, 260); g.stroke(); }
      for (let k = 0; k < 6; k++) C(g, x + Math.cos(k * 1.05) * 12, 56 + Math.sin(k * 1.05) * 12, 9, '#ff8fd6', 2); C(g, x, 56, 6, '#ffd23f', 0);
      R(g, x - 70, 250, 140, 36, 10, '#e8743a', 3.5); face(g, x, 140, 66, a); } },
];

{ const GR = [NEW.slice(0, 12), NEW.slice(12, 21), NEW.slice(21), NEW2.slice(0, 8), NEW2.slice(8, 13), NEW2.slice(13), NEW3.slice(0, 14), NEW3.slice(14, 27), NEW3.slice(27, 37), NEW3.slice(37)], ALL = [];
  while (GR.some(x => x.length)) for (const gr of GR) if (gr.length) ALL.push(gr.shift());
  for (const n of ALL) PICS.push({ id: n.id, bg: SCENE_BG[n.scene] || '#9bdcff', sound: n.snd, draw(g, t, a) { SCENES[n.scene](g, t, a); g.save(); const [ax, ay] = n.at || [200, 250]; animT(g, n.anim, ax, ay, a); n.draw(g, a, t); g.restore(); } }); }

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
#qcGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(120px,27vmin,180px),1fr));gap:14px;padding-bottom:20px}
.qcT{position:relative;aspect-ratio:4/3;border-radius:18px;border:5px solid #fff;overflow:hidden;box-shadow:0 6px 0 rgba(0,0,0,.2);padding:0;cursor:pointer;touch-action:manipulation;animation:qcPopT .35s cubic-bezier(.3,1.6,.5,1) both}
.qcT img{width:100%;height:100%;display:block;object-fit:cover;pointer-events:none}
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
let gridBuilt = false, thumbQ = [];
function openPicker() {
  const grid = pickEl.querySelector('#qcGrid');
  if (!gridBuilt) {
    gridBuilt = true;
    grid.innerHTML = PICS.map((p, i) => `<button class="qcT" data-i="${i}" aria-label="${p.id}" style="background:${p.bg}"><img alt="" draggable="false">${SV.star}</button>`).join('');
    thumbQ = PICS.map((_, i) => i);
    const tc = document.createElement('canvas'); tc.width = 240; tc.height = 180; const tg = tc.getContext('2d');
    const pump = () => {
      for (let k = 0; k < 4 && thumbQ.length; k++) {
        const i = thumbQ.shift(); tg.setTransform(240 / 400, 0, 0, 180 / 300, 0, 0); tg.clearRect(0, 0, 400, 300);
        try { PICS[i].draw(tg, 0, -1); } catch (e) {}
        const im = grid.children[i]?.querySelector('img'); if (im) im.src = tc.toDataURL('image/jpeg', 0.82);
      }
      if (thumbQ.length) requestAnimationFrame(pump);
    };
    requestAnimationFrame(pump);
  }
  [...grid.children].forEach((b, i) => { b.classList.toggle('cur', i === cur); b.querySelector('.st').style.display = save.stars[PICS[i].id] ? '' : 'none'; });
  pickEl.classList.add('on');
  const c = grid.children[cur]; if (c) requestAnimationFrame(() => { try { pickEl.scrollTop = Math.max(0, c.offsetTop - pickEl.clientHeight / 2 + c.offsetHeight / 2); } catch (e) {} });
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
