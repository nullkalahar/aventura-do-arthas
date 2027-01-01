// Fazendinha: minijogo da Aventura do Arthas.
// Uma fazenda colorida: tocar num bicho faz ele pular e fazer o seu som (sons gerados na hora, sem arquivos).
// Extras: dia e noite (toque no sol ou na lua), ovos que chocam, trator que passeia, nuvem que chove flores,
// arco-íris, peixinho no lago, maçãs na árvore, coruja à noite, ratinho no celeiro e o jogo da orelha
// (a orelha toca o som de um bicho e a criança acha quem fez). Sem textos, sem perder, sem imagens externas.
// Arquivo autocontido: cria o próprio DOM e CSS e expõe window.Fazendinha = { open(), close() }.
(() => {
'use strict';
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const rr = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const HEX = {};
function hx(c) { if (HEX[c]) return HEX[c]; const n = parseInt(c.slice(1), 16); return (HEX[c] = [n >> 16, (n >> 8) & 255, n & 255]); }
function mixA(a, b, t) { a = typeof a === 'string' ? hx(a) : a; b = typeof b === 'string' ? hx(b) : b; return a.map((v, i) => v + (b[i] - v) * t); }
const rgb = (a, al = 1) => `rgba(${a.map(Math.round).join(',')},${al})`;
const mix = (a, b, t) => rgb(mixA(a, b, t));

// ================= Som (WebAudio, tudo sintetizado) =================
const SAVE_KEY = 'arthas-colinas-v1';
let ac = null, bus = null, noiseBuf = null, muted = false, vq = 1;
function readMute() {
  try { muted = !!JSON.parse(localStorage.getItem(SAVE_KEY) || '{}').muted; } catch (e) { muted = false; }
  if (bus) bus.gain.value = muted ? 0 : 0.85;
}
function audio() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  try {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
    bus = ac.createGain(); bus.connect(comp); comp.connect(ac.destination);
    readMute();
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource(); s.buffer = b; s.connect(bus); s.start(0);
  } catch (e) { ac = null; }
}
function curve(p, v, t0) {
  if (typeof v === 'number') { p.setValueAtTime(v, t0); return; }
  p.setValueAtTime(v[0][1], t0 + v[0][0]);
  for (let i = 1; i < v.length; i++) p.linearRampToValueAtTime(v[i][1], t0 + v[i][0]);
}
// Uma "voz": oscilador (ou ruído) com curva de altura, vibrato, tremolo, filtros em série e formantes em paralelo.
function voice(o) {
  if (!ac || muted) return;
  const t0 = ac.currentTime + 0.01 + (o.at || 0), d = o.dur, end = t0 + d;
  let src;
  if (o.noise) { src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true; }
  else { src = ac.createOscillator(); src.type = o.type || 'sawtooth'; curve(src.frequency, o.f, t0); }
  if (o.vib && !o.noise) {
    const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1];
    l.connect(lg); lg.connect(src.frequency); l.start(t0); l.stop(end + 0.1);
  }
  let head = src;
  for (const f of o.filt || []) {
    const b = ac.createBiquadFilter(); b.type = f.type || 'lowpass'; curve(b.frequency, f.f, t0); b.Q.value = f.q ?? 1;
    head.connect(b); head = b;
  }
  if (o.trem) {
    const tg = ac.createGain(); tg.gain.value = 1 - o.trem[1] / 2;
    const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.trem[0]; lg.gain.value = o.trem[1] / 2;
    l.connect(lg); lg.connect(tg.gain); l.start(t0); l.stop(end + 0.1); head.connect(tg); head = tg;
  }
  const out = ac.createGain();
  const a = o.a ?? 0.02, r = o.r ?? Math.min(0.15, d * 0.4), v = (o.vol ?? 0.3) * vq;
  out.gain.setValueAtTime(0.0001, t0); out.gain.linearRampToValueAtTime(v, t0 + a);
  out.gain.setValueAtTime(v, Math.max(t0 + a, end - r)); out.gain.exponentialRampToValueAtTime(0.0001, end);
  if (o.formants) {
    for (const [f, q, gn] of o.formants) {
      const b = ac.createBiquadFilter(); b.type = 'bandpass'; curve(b.frequency, f, t0); b.Q.value = q;
      const fg = ac.createGain(); fg.gain.value = gn * 3; head.connect(b); b.connect(fg); fg.connect(out);
    }
  } else head.connect(out);
  out.connect(bus);
  src.start(t0); src.stop(end + 0.05);
}
const PENTA = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
const tn = (f, at, dur, type = 'sine', vol = 0.2, f2) => voice({ type, at, dur, vol, a: 0.008, r: dur * 0.7, f: f2 ? [[0, f], [dur, f2]] : f });
const SND = {
  vaca() {
    const f = [[0, 98], [0.3, 120], [1.0, 112], [1.45, 86]];
    voice({ type: 'sawtooth', dur: 1.45, a: 0.15, r: 0.35, vol: 0.5, f, vib: [5, 2.5], filt: [{ type: 'lowpass', f: [[0, 220], [0.35, 950], [1.0, 720], [1.45, 260]], q: 5 }] });
    voice({ type: 'sine', dur: 1.45, a: 0.15, r: 0.35, vol: 0.22, f });
  },
  porco() {
    for (const at of [0, 0.3]) {
      voice({ at, type: 'sawtooth', dur: 0.22, a: 0.01, r: 0.08, vol: 0.45, f: [[0, 150], [0.05, 260], [0.22, 170]], trem: [45, 0.9], filt: [{ type: 'bandpass', f: [[0, 700], [0.08, 1300], [0.22, 800]], q: 2.5 }] });
      voice({ at, noise: true, dur: 0.18, a: 0.01, vol: 0.16, trem: [45, 0.9], filt: [{ type: 'bandpass', f: 1000, q: 1.5 }] });
    }
  },
  ovelha() {
    voice({ type: 'sawtooth', dur: 1.05, a: 0.05, r: 0.3, vol: 0.32, f: [[0, 300], [0.12, 360], [0.8, 340], [1.05, 290]], vib: [8, 8], trem: [8, 0.8], formants: [[650, 6, 1], [1700, 9, 0.5], [2700, 10, 0.25]] });
  },
  cavalo() {
    voice({ type: 'sawtooth', dur: 1.3, a: 0.05, r: 0.35, vol: 0.3, f: [[0, 650], [0.15, 1150], [0.5, 1000], [0.9, 760], [1.3, 480]], vib: [12, 60], trem: [12, 0.6], filt: [{ type: 'bandpass', f: 1600, q: 1.2 }] });
    voice({ at: 1.25, noise: true, dur: 0.45, a: 0.02, vol: 0.35, trem: [28, 0.9], filt: [{ type: 'lowpass', f: [[0, 900], [0.45, 400]], q: 1 }] });
  },
  cachorro() {
    for (const at of [0, 0.3]) {
      voice({ at, type: 'sawtooth', dur: 0.17, a: 0.005, r: 0.09, vol: 0.5, f: [[0, 480], [0.03, 620], [0.17, 320]], filt: [{ type: 'bandpass', f: [[0, 1400], [0.17, 700]], q: 1.8 }] });
      voice({ at, noise: true, dur: 0.09, a: 0.003, vol: 0.28, filt: [{ type: 'bandpass', f: 1300, q: 1 }] });
    }
  },
  gato() {
    voice({ type: 'sawtooth', dur: 0.9, a: 0.06, r: 0.3, vol: 0.3, f: [[0, 460], [0.25, 720], [0.6, 680], [0.9, 430]], vib: [6, 8], filt: [{ type: 'bandpass', f: [[0, 600], [0.28, 2400], [0.6, 1900], [0.9, 650]], q: 4 }] });
    voice({ type: 'sine', dur: 0.9, a: 0.06, r: 0.3, vol: 0.1, f: [[0, 920], [0.25, 1440], [0.6, 1360], [0.9, 860]] });
  },
  pato() {
    for (const at of [0, 0.24, 0.48]) {
      voice({ at, type: 'sawtooth', dur: 0.17, a: 0.01, r: 0.08, vol: 0.35, f: [[0, 330], [0.17, 290]], filt: [{ type: 'bandpass', f: [[0, 1300], [0.06, 2000], [0.17, 1100]], q: 5 }] });
      voice({ at, type: 'square', dur: 0.17, a: 0.01, r: 0.08, vol: 0.08, f: [[0, 660], [0.17, 580]], filt: [{ type: 'lowpass', f: 2500 }] });
    }
  },
  galinha() {
    [[0, 0.09], [0.14, 0.09], [0.28, 0.09], [0.45, 0.42]].forEach(([at, d], i) => voice({
      at, type: 'sawtooth', dur: d, a: 0.01, r: Math.min(0.1, d * 0.5), vol: 0.28, vib: i === 3 ? [10, 25] : null,
      f: i < 3 ? [[0, 760], [d, 560]] : [[0, 650], [0.12, 950], [d, 720]], filt: [{ type: 'bandpass', f: 1500, q: 3 }],
    }));
  },
  galo() {
    [[0, 0.16, [[0, 620], [0.16, 700]]], [0.2, 0.16, [[0, 760], [0.16, 840]]], [0.4, 0.22, [[0, 900], [0.22, 1040]]], [0.66, 0.95, [[0, 1060], [0.3, 1150], [0.95, 820]]]]
      .forEach(([at, d, f]) => voice({ at, type: 'sawtooth', dur: d, a: 0.02, r: Math.min(0.2, d * 0.4), vol: 0.3, f, vib: [7, 18], filt: [{ type: 'bandpass', f: 1700, q: 2 }, { type: 'lowpass', f: 3500, q: 0.7 }] }));
  },
  sapo() {
    for (const at of [0, 0.42]) voice({ at, type: 'square', dur: 0.3, a: 0.02, r: 0.1, vol: 0.35, f: [[0, 150], [0.3, 115]], trem: [30, 1], filt: [{ type: 'lowpass', f: 800, q: 6 }] });
  },
  pinto() { for (const at of [0, 0.16]) voice({ at, type: 'sine', dur: 0.11, a: 0.005, r: 0.05, vol: 0.22, f: [[0, 2900], [0.05, 4200], [0.11, 3300]] }); },
  coruja() {
    voice({ type: 'sine', dur: 0.38, a: 0.08, r: 0.15, vol: 0.38, f: [[0, 410], [0.38, 380]], vib: [4, 5] });
    voice({ at: 0.55, type: 'sine', dur: 0.8, a: 0.1, r: 0.3, vol: 0.38, f: [[0, 400], [0.2, 420], [0.8, 360]], vib: [5, 6] });
  },
  rato() { for (const at of [0, 0.13, 0.26]) voice({ at, type: 'sine', dur: 0.08, a: 0.005, r: 0.04, vol: 0.18, f: [[0, 2400], [0.08, 3100]] }); },
  rangido() { voice({ type: 'sawtooth', dur: 0.3, a: 0.03, vol: 0.08, f: [[0, 170], [0.3, 260]], trem: [22, 0.8], filt: [{ type: 'bandpass', f: 900, q: 4 }] }); },
  trator(d) {
    voice({ type: 'sawtooth', dur: d, a: 0.3, r: 0.6, vol: 0.3, f: [[0, 45], [0.6, 62], [Math.max(0.7, d - 0.8), 62], [d, 48]], trem: [16, 0.7], filt: [{ type: 'lowpass', f: 420, q: 2 }] });
    SND.bibi();
  },
  bibi() { for (const at of [0, 0.2]) { voice({ at, type: 'square', dur: 0.14, vol: 0.12, f: 523, filt: [{ type: 'lowpass', f: 1800 }] }); voice({ at, type: 'square', dur: 0.14, vol: 0.08, f: 659, filt: [{ type: 'lowpass', f: 1800 }] }); } },
  toc() { voice({ type: 'triangle', dur: 0.07, a: 0.003, r: 0.05, vol: 0.32, f: [[0, 1100], [0.07, 700]] }); },
  crack() {
    for (const at of [0, 0.06, 0.12]) voice({ at, noise: true, dur: 0.05, a: 0.002, r: 0.03, vol: 0.3, filt: [{ type: 'highpass', f: 2500 }] });
    voice({ at: 0.18, type: 'sine', dur: 0.15, a: 0.005, vol: 0.25, f: [[0, 400], [0.15, 900]] });
    setTimeout(() => SND.pinto(), 280);
  },
  plop() { voice({ type: 'sine', dur: 0.13, a: 0.004, r: 0.08, vol: 0.35, f: [[0, 280], [0.13, 900]] }); },
  splash() { voice({ noise: true, dur: 0.3, a: 0.005, r: 0.2, vol: 0.22, filt: [{ type: 'bandpass', f: [[0, 2200], [0.3, 900]], q: 1 }] }); },
  ding() { const n = pick(PENTA); tn(n, 0, 0.3, 'triangle', 0.2); tn(n * 2, 0, 0.18, 'sine', 0.06); },
  chime() { const b = Math.floor(rr(0, 4)); [0, 2, 4].forEach((k, i) => tn(PENTA[b + k], i * 0.07, 0.3, 'sine', 0.16)); },
  estrela() { voice({ type: 'sine', dur: 0.7, a: 0.02, r: 0.4, vol: 0.12, f: [[0, 2200], [0.7, 700]] }); tn(1568, 0.4, 0.4, 'triangle', 0.08); },
  chuva(d) {
    voice({ noise: true, dur: d, a: 0.35, r: 0.6, vol: 0.13, filt: [{ type: 'lowpass', f: 2600 }, { type: 'highpass', f: 500 }] });
    for (let i = 0; i < Math.floor(d * 5); i++) tn(rr(1400, 2600), rr(0.2, d), 0.05, 'sine', 0.05);
  },
  arco() { [523, 659, 784, 1047, 1319, 1568].forEach((n, i) => tn(n, i * 0.1, 0.5, 'sine', 0.12)); },
  yay() { [523, 659, 784, 1047, 1319].forEach((n, i) => tn(n, i * 0.09, 0.3, 'triangle', 0.22)); },
  festa() {
    [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((n, i) => { tn(n, i * 0.12, 0.35, 'triangle', 0.22); tn(n / 2, i * 0.12, 0.3, 'square', 0.04); });
  },
  noite() { [784, 659, 587, 523, 392].forEach((n, i) => tn(n, i * 0.32, 0.6, 'sine', 0.14)); },
  folhas() { voice({ noise: true, dur: 0.4, a: 0.03, r: 0.25, vol: 0.12, trem: [18, 0.7], filt: [{ type: 'highpass', f: 2500 }] }); },
  pum() { voice({ type: 'triangle', dur: 0.12, a: 0.003, vol: 0.3, f: [[0, 320], [0.12, 120]] }); },
  click() { tn(880, 0, 0.06, 'sine', 0.15); },
  grilo() { for (const at of [0, 0.45]) voice({ at, type: 'sine', dur: 0.3, a: 0.02, r: 0.1, vol: 0.035, f: 4600, trem: [45, 1] }); },
  passarinho() { for (let i = 0; i < 3; i++) voice({ at: i * 0.11, type: 'sine', dur: 0.08, a: 0.005, r: 0.04, vol: 0.05, f: [[0, 2600], [0.08, 3400]] }); },
};

// ================= Cena: dois arranjos (deitado e em pé), em unidades de desenho =================
const LAYOUTS = {
  land: {
    w: 1600, h: 900, hz: 392, road: 430, fence: 464, sun: [1150, 128], pond: [1275, 742, 235, 82], mud: [640, 800, 110, 26],
    barn: [215, 450], tree: [1440, 450], tractor: 1110, chick: [50, 772, 430, 892],
    clouds: [[300, 120, 1], [760, 92, 0.8], [1380, 180, 0.85]],
    A: { vaca: [560, 588, 1, 1], cavalo: [845, 566, 0.95, 1], ovelha: [300, 655, 1, 1], porco: [640, 800, 1, -1], cachorro: [930, 812, 1, 1],
      gato: [1060, 605, 1, -1], galinha: [120, 850, 1, 1], galo: [440, 394, 0.85, 1], pato: [1215, 745, 1, 1], sapo: [1395, 770, 1, -1] },
    nest: [232, 858],
  },
  port: {
    w: 900, h: 1600, hz: 560, road: 598, fence: 632, sun: [650, 218], pond: [565, 1395, 265, 88], mud: [505, 1102, 105, 24],
    barn: [185, 618], tree: [770, 618], tractor: 470, chick: [40, 1445, 300, 1590],
    clouds: [[180, 150, 0.8], [560, 95, 0.75], [330, 330, 0.7]],
    A: { vaca: [275, 818, 1, 1], cavalo: [655, 800, 0.95, -1], ovelha: [205, 1068, 1, 1], porco: [505, 1102, 1, -1], cachorro: [770, 1130, 1, -1],
      gato: [150, 1300, 1, 1], galinha: [110, 1545, 1, 1], galo: [330, 562, 0.85, 1], pato: [505, 1398, 1, 1], sapo: [705, 1425, 1, -1] },
    nest: [222, 1553], as: 1.15,
  },
};
LAYOUTS.land.galoY = LAYOUTS.land.fence - 70; LAYOUTS.port.galoY = LAYOUTS.port.fence - 70;

// ================= Estado =================
let root, cv, g, bgCv, fenceCv, W = 0, H = 0, DPR = 1, K = 1, OX = 0, OY = 0, L = LAYOUTS.land, lname = '';
let vx0 = 0, vx1 = 1600, vy0 = 0, vy1 = 900;
let running = false, raf = 0, last = 0, T = 0, built = false;
let night = 0, nightTarget = 0, rainbow = 0, idle = 0, ambT = 6;
let guess = null, lastGuess = '', stars = 0;
const timers = [];
const later = (s, fn) => timers.push({ at: T + s, fn });
const parts = [];
let animals = [], clouds = [], chicks = [], flowers = [], apples = [], drops = [], fishes = [], starsSky = [];
const nest = { x: 0, y: 0, eggs: [] };
const tractor = { x: 0, mode: 'park', v: 0, lap: false, rot: 0, puff: 0 };
const barn = { t: 9 };
const tree = { t: 9, owl: 0, slots: [1, 1, 1, 1, 1], regrow: [0, 0, 0, 0, 0] };
const butterflies = [0, 1, 2].map(i => ({ ph: i * 2.1, boost: 0, c: ['#ff7ab8', '#ffd23f', '#7fc8ff'][i] }));

const DEF = {
  vaca: { hit: [15, -95, 118], mouth: [92, -100], top: [90, -175], sh: 100, mr: 3, dur: 1.45 },
  cavalo: { hit: [20, -140, 128], mouth: [114, -172], top: [112, -262], sh: 100, mr: 9, dur: 1.75 },
  ovelha: { hit: [0, -75, 92], mouth: [62, -58], top: [10, -140], sh: 85, mr: 14, dur: 1.05 },
  porco: { hit: [10, -60, 92], mouth: [62, -40], top: [62, -112], sh: 80, mr: 11, dur: 0.55 },
  cachorro: { hit: [0, -80, 84], mouth: [24, -92], top: [18, -162], sh: 62, mr: 11, dur: 0.5 },
  gato: { hit: [-5, -72, 78], mouth: [2, -88], top: [2, -146], sh: 52, mr: 4, dur: 0.9 },
  galinha: { hit: [0, -50, 60], mouth: [50, -72], top: [26, -102], sh: 44, mr: 14, dur: 0.9 },
  galo: { hit: [0, -62, 62], mouth: [52, -86], top: [26, -118], sh: 0, mr: 6, dur: 1.65 },
  pato: { hit: [10, -38, 64], mouth: [80, -58], top: [38, -88], sh: 0, mr: 12, dur: 0.72 },
  sapo: { hit: [0, -26, 50], mouth: [0, -18], top: [0, -62], sh: 0, mr: 8, dur: 0.75 },
};
const GUESS_IDS = Object.keys(DEF);

function makeAnimals() {
  const old = {}; for (const a of animals) old[a.id] = a;
  animals = Object.entries(L.A).map(([id, [x, y, sc, face]], i) => Object.assign(old[id] || { hop: 0, hopH: 1, talk: 0, blink: rr(1, 4), bl: 0, zz: rr(0, 3), ph: i * 1.7, happy: 0 }, { id, x, y, sc: sc * (L.as || 1), face, bx: x, def: DEF[id] }));
  const gl = animals.find(a => a.id === 'galo'); gl.y = L.galoY;
  [nest.x, nest.y] = L.nest;
  if (!nest.eggs.length && !nest.init) { nest.init = true; nest.eggs = [0, 1, 2].map(s => ({ s, taps: 0, wob: 0, pop: 1 })); }
  const [cx0, cy0, cx1, cy1] = L.chick;
  for (const c of chicks) { c.x = clamp(c.x, cx0, cx1); c.y = clamp(c.y, cy0, cy1); c.tx = c.x; c.ty = c.y; }
  tractor.x = L.tractor; tractor.mode = 'park'; tractor.v = 0;
  const oc = clouds; clouds = L.clouds.map(([x, y, s], i) => ({ x, y, s, sp: 8 + i * 4, rain: oc[i]?.rain || 0 }));
  flowers = []; apples = []; drops = []; fishes = [];
  starsSky = []; for (let i = 0; i < 46; i++) starsSky.push({ x: vx0 + rnd(i + 3) * (vx1 - vx0), y: vy0 + 10 + rnd(i + 90) * (L.hz - 150 - vy0), s: 3 + rnd(i + 7) * 5, p: rnd(i) * 6 });
}

// ================= Desenho: ajudantes =================
const OL = '#3b2a20';
function fs(fill, lw = 5, st = OL) { if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = st; g.stroke(); } }
function E(x, y, rx, ry, fill, rot = 0, lw = 5) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); fs(fill, lw); }
function C(x, y, r, fill, lw = 5) { E(x, y, r, r, fill, 0, lw); }
function rrp(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function R(x, y, w, h, r, fill, lw = 5) { rrp(x, y, w, h, r); fs(fill, lw); }
function line(pts, lw, col) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.lineWidth = lw; g.strokeStyle = col; g.stroke(); }
function tri(a, b, c, d, e, f, fill, lw = 5) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e, f); g.closePath(); fs(fill, lw); }
// Olho fofo: fechado (dormindo/piscando) vira um arquinho.
function eye(x, y, r, s, iris = '#2b2320') {
  if (s.closed) { g.beginPath(); g.arc(x, y - r * 0.3, r * 0.85, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = Math.max(2.5, r * 0.42); g.strokeStyle = '#2b2320'; g.stroke(); return; }
  C(x, y, r, '#fff', Math.max(2, r * 0.3));
  C(x + r * 0.12, y + r * 0.12, r * 0.6, iris, 0);
  C(x - r * 0.1, y - r * 0.18, r * 0.24, '#fff', 0);
}
function mouthO(x, y, w, h, s, col = '#7a2d3e') { E(x, y, w, 1.5 + h * s.mouth, col, 0, 3); }
function smile(x, y, w, lw = 3.5) { g.beginPath(); g.arc(x, y - w * 0.6, w, 0.25 * Math.PI, 0.75 * Math.PI); g.lineWidth = lw; g.strokeStyle = OL; g.stroke(); }
// Contorno + preenchimento de um grupo de círculos (lã, nuvem, copa), sem linhas por dentro.
function blob(list, fill, lw = 10, st = OL) {
  g.beginPath(); for (const [x, y, r] of list) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
  if (lw) { g.lineWidth = lw; g.strokeStyle = st; g.stroke(); }
  g.fillStyle = fill; g.fill();
}
function leg(x, y, w, h, col, hoof = '#4a3426', hh = 12) { R(x - w / 2, y, w, h, w / 2.4, col, 4); if (hh) { rrp(x - w / 2, y + h - hh, w, hh, 4); fs(hoof, 4); } }

// ================= Bichos (origem = pés no chão, olhando para a direita) =================
function dVaca(s) {
  const tw = Math.sin(T * 2 + s.ph) * 0.22 + (s.happy ? Math.sin(T * 14) * 0.3 : 0);
  g.save(); g.translate(-90, -112); g.rotate(0.3 + tw);
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-16, 30, -6, 60); g.lineWidth = 11; g.strokeStyle = OL; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#f4efe8'; g.stroke();
  E(-6, 66, 9, 13, '#3a3432', 0, 4); g.restore();
  leg(-70, -62, 22, 62, '#ddd6cb'); leg(44, -62, 22, 62, '#ddd6cb');
  E(8, -40, 22, 13, '#ffb3c6', 0, 4); for (const x of [-4, 8, 20]) R(x - 3, -32, 6, 9, 3, '#ff9ab3', 3);
  leg(-50, -62, 22, 62, '#fbf8f2'); leg(66, -62, 22, 62, '#fbf8f2');
  E(0, -94, 98, 56, '#fbf8f2');
  g.save(); g.beginPath(); g.ellipse(0, -94, 96, 54, 0, 0, TAU); g.clip();
  E(-42, -112, 30, 22, '#3a3432', 0.3, 0); E(28, -72, 26, 18, '#3a3432', -0.2, 0); E(-78, -72, 20, 15, '#3a3432', 0, 0); E(50, -128, 20, 13, '#3a3432', 0, 0);
  g.restore();
  R(64, -84, 34, 12, 6, '#ff5a5f', 3); E(80, -66, 10, 11, '#ffd23f', 0, 4); C(80, -58, 3, OL, 0);
  g.save(); g.translate(96, -124); g.rotate(-0.12 * s.talkA + Math.sin(T * 1.3 + s.ph) * 0.03);
  E(-24, -40, 7, 14, '#f3e2b6', -0.5, 4); E(24, -40, 7, 14, '#f3e2b6', 0.5, 4);
  E(-46, -14, 22, 11, '#fbf8f2', -0.4, 4); E(46, -14, 22, 11, '#fbf8f2', 0.4, 4);
  E(-48, -14, 12, 5, '#ffb3c6', -0.4, 0); E(48, -14, 12, 5, '#ffb3c6', 0.4, 0);
  E(0, -6, 40, 42, '#fbf8f2');
  g.save(); g.beginPath(); g.ellipse(0, -6, 38, 40, 0, 0, TAU); g.clip(); E(-18, -24, 18, 14, '#3a3432', 0.3, 0); g.restore();
  E(0, 22, 34, 24, '#ffc2cf', 0, 4); E(-12, 17, 5, 7, '#c76b84', 0, 0); E(12, 17, 5, 7, '#c76b84', 0, 0);
  if (s.mouth > 0.05) mouthO(0, 34, 12, 8, s); else smile(0, 33, 9);
  eye(-15, -14, 9, s); eye(15, -14, 9, s);
  g.restore();
}
function dPorco(s) {
  g.save(); g.translate(-72, -66); g.rotate(Math.sin(T * 3 + s.ph) * 0.2);
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-18, -6, -22, -24, -10, -26); g.bezierCurveTo(0, -27, 0, -14, -10, -14); g.lineWidth = 11; g.strokeStyle = OL; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#ffb3c6'; g.stroke(); g.restore();
  leg(-45, -32, 20, 32, '#f29ab3', '#d9708f', 9); leg(30, -32, 20, 32, '#f29ab3', '#d9708f', 9);
  leg(-26, -32, 20, 32, '#ffb3c6', '#d9708f', 9); leg(48, -32, 20, 32, '#ffb3c6', '#d9708f', 9);
  E(0, -56, 74, 48, '#ffb3c6');
  E(-30, -40, 15, 8, '#b98a5a', 0.2, 0); E(18, -80, 9, 5, '#b98a5a', 0, 0);
  g.save(); g.translate(64, -70); g.rotate(-0.1 * s.talkA + Math.sin(T * 1.6 + s.ph) * 0.04);
  tri(-26, -20, -36, -50, -6, -34, '#ff9fb8', 4); tri(26, -20, 36, -50, 6, -34, '#ff9fb8', 4);
  C(0, 0, 38, '#ffb3c6');
  E(-22, 12, 8, 5, '#ff8fab', 0, 0); E(22, 12, 8, 5, '#ff8fab', 0, 0);
  eye(-13, -9, 7, s); eye(13, -9, 7, s);
  E(0, 14, 19, 14, '#ff8fab', 0, 4); E(-6, 14, 3.5, 5, '#b24d6a', 0, 0); E(6, 14, 3.5, 5, '#b24d6a', 0, 0);
  if (s.mouth > 0.05) mouthO(0, 31, 8, 6, s); else smile(0, 31, 7, 3);
  g.restore();
}
function dOvelha(s) {
  for (const x of [-42, -20, 22, 44]) leg(x, -42, 14, 42, '#3b3b48', '#22222a', 8);
  C(-72, -82, 14, '#fffdf5', 5);
  const wool = [[-50, -72, 30], [-25, -97, 32], [10, -102, 32], [42, -90, 30], [56, -64, 26], [30, -46, 28], [-10, -44, 30], [-46, -50, 26], [0, -72, 40]];
  blob(wool, '#fffdf5');
  g.lineWidth = 3; g.strokeStyle = '#e6dfcc';
  for (const [x, y] of [[-30, -80], [5, -95], [30, -68], [-10, -55]]) { g.beginPath(); g.arc(x, y, 8, 0.2, 2.6); g.stroke(); }
  g.save(); g.translate(64, -90); g.rotate(-0.15 * s.talkA + Math.sin(T * 1.5 + s.ph) * 0.05);
  E(-26, -4, 16, 8, '#3b3b48', -0.5, 4); E(26, -4, 16, 8, '#3b3b48', 0.5, 4);
  E(0, 8, 24, 30, '#3b3b48');
  blob([[-12, -22, 12], [0, -27, 13], [12, -22, 12]], '#fffdf5', 7);
  eye(-10, 4, 7, s); eye(10, 4, 7, s);
  E(0, 26, 6, 4, '#ff9fb8', 0, 0);
  if (s.mouth > 0.05) mouthO(0, 32, 6, 6, s, '#1c1c24');
  g.restore();
}
function dCavalo(s) {
  const mane = '#5a3420', body = '#b97a45';
  g.save(); g.translate(-86, -128); g.rotate(Math.sin(T * 1.7 + s.ph) * 0.15 + (s.happy ? Math.sin(T * 10) * 0.2 : 0));
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-30, 10, -40, 60, -22, 96); g.lineWidth = 26; g.strokeStyle = OL; g.stroke(); g.lineWidth = 18; g.strokeStyle = mane; g.stroke(); g.restore();
  leg(-62, -104, 20, 104, '#a36a3a', '#3a2a1f', 14); leg(44, -104, 20, 104, '#a36a3a', '#3a2a1f', 14);
  for (const x of [-40, 66]) { leg(x, -104, 20, 104, body, '#3a2a1f', 14); R(x - 10, -32, 20, 18, 5, '#fff3e0', 3); }
  E(0, -120, 88, 42, body);
  g.beginPath(); g.moveTo(42, -146); g.quadraticCurveTo(70, -196, 96, -228); g.lineTo(128, -206); g.quadraticCurveTo(108, -150, 96, -102); g.closePath(); fs(body);
  g.beginPath(); g.moveTo(44, -150); g.quadraticCurveTo(70, -198, 98, -232); g.lineWidth = 22; g.strokeStyle = OL; g.stroke(); g.lineWidth = 15; g.strokeStyle = mane; g.stroke();
  g.save(); g.translate(114, -214); g.rotate(-0.1 - 0.35 * s.talkA + Math.sin(T * 1.2 + s.ph) * 0.04);
  tri(-18, -20, -25, -52, -5, -28, body, 4); tri(18, -20, 25, -52, 5, -28, body, 4);
  E(0, 0, 26, 32, body); E(0, 36, 22, 22, '#e8c7a0');
  E(0, -28, 13, 10, mane, 0, 4);
  E(-8, 42, 3, 5, '#6b4a30', 0, 0); E(8, 42, 3, 5, '#6b4a30', 0, 0);
  if (s.mouth > 0.05) mouthO(0, 52, 10, 7, s, '#4a2218'); else smile(0, 52, 8, 3);
  eye(-11, -6, 7, s); eye(11, -6, 7, s);
  g.restore();
}
function dCachorro(s) {
  const body = '#e8b86a', dark = '#a8672f', belly = '#fff1d6';
  g.save(); g.translate(-40, -32); g.rotate(-0.5 + Math.sin(T * (s.happy ? 18 : 5) + s.ph) * (s.happy ? 0.5 : 0.18));
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-30, -20, -36, -55); g.lineWidth = 17; g.strokeStyle = OL; g.stroke(); g.lineWidth = 10; g.strokeStyle = body; g.stroke(); g.restore();
  E(-15, -30, 40, 32, body);
  E(-30, -6, 22, 9, body, 0, 4);
  E(10, -56, 35, 48, body); E(20, -50, 18, 30, belly, 0, 0);
  R(8, -42, 17, 42, 8, body, 4); R(30, -42, 17, 42, 8, body, 4);
  E(17, -4, 13, 8, belly, 0, 4); E(39, -4, 13, 8, belly, 0, 4);
  E(18, -92, 28, 9, '#ff5a5f', 0, 4); C(26, -82, 6, '#ffd23f', 3);
  g.save(); g.translate(20, -120); g.rotate(Math.sin(T * 1.4 + s.ph) * 0.08 - 0.1 * s.talkA);
  C(0, 0, 36, body);
  E(6, 16, 20, 15, belly, 0, 4);
  E(6, 5, 8, 6, '#2b2320', 0, 0); C(3, 3, 2, '#fff', 0);
  eye(-12, -10, 7, s); eye(18, -10, 7, s);
  if (s.mouth > 0.05) { mouthO(6, 27, 9, 6, s); E(6, 30 + 4 * s.mouth, 6, 5, '#ff7a9a', 0, 0); }
  else if (s.happy) E(8, 30, 6, 7, '#ff7a9a', 0, 3); else smile(6, 27, 7, 3);
  const ef = Math.sin(T * 3 + s.ph) * 0.08;
  E(-30, 4, 14, 26, dark, 0.35 + ef, 4); E(31, 4, 14, 26, dark, -0.35 - ef, 4);
  g.restore();
}
function dGato(s) {
  const body = '#ff9f45', str = '#d9762a', belly = '#ffe3c2';
  const sw = Math.sin(T * 1.8 + s.ph) * (s.happy ? 25 : 14);
  g.beginPath(); g.moveTo(-26, -12); g.bezierCurveTo(-70, -10, -78, -60, -56 + sw, -90); g.lineWidth = 17; g.strokeStyle = OL; g.stroke(); g.lineWidth = 10; g.strokeStyle = body; g.stroke();
  g.beginPath(); g.moveTo(0, -96); g.bezierCurveTo(40, -90, 48, -10, 30, 0); g.lineTo(-30, 0); g.bezierCurveTo(-48, -10, -40, -90, 0, -96); g.closePath(); fs(body);
  E(4, -38, 16, 28, belly, 0, 0);
  g.lineWidth = 5; g.strokeStyle = str;
  for (const y of [-60, -42, -24]) { g.beginPath(); g.moveTo(-36, y); g.lineTo(-20, y + 4); g.stroke(); g.beginPath(); g.moveTo(38, y); g.lineTo(24, y + 4); g.stroke(); }
  E(-12, -4, 13, 7, belly, 0, 4); E(16, -4, 13, 7, belly, 0, 4);
  g.save(); g.translate(2, -108); g.rotate(Math.sin(T * 1.1 + s.ph) * 0.07 - 0.15 * s.talkA);
  tri(-32, -8, -27, -46, -5, -27, body, 4); tri(32, -8, 27, -46, 5, -27, body, 4);
  tri(-26, -14, -24, -36, -12, -25, '#ffb3c6', 0); tri(26, -14, 24, -36, 12, -25, '#ffb3c6', 0);
  E(0, 0, 35, 30, body);
  g.lineWidth = 4; g.strokeStyle = str; for (const x of [-9, 0, 9]) { g.beginPath(); g.moveTo(x, -28); g.lineTo(x * 0.8, -18); g.stroke(); }
  E(-9, 12, 10, 8, belly, 0, 0); E(9, 12, 10, 8, belly, 0, 0);
  tri(-5, 5, 5, 5, 0, 11, '#ff7a9a', 0);
  eye(-13, -5, 8, s, '#3aa35a'); eye(13, -5, 8, s, '#3aa35a');
  g.lineWidth = 2; g.strokeStyle = '#5a3a2a';
  for (const d of [-1, 1]) for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(d * 14, 12 + k * 3); g.lineTo(d * 44, 8 + k * 7); g.stroke(); }
  if (s.mouth > 0.05) mouthO(0, 21, 7, 7, s);
  g.restore();
}
function dPato(s) {
  const bob = Math.sin(T * 2 + s.ph) * 3, wing = s.talkA;
  g.save(); g.translate(0, bob);
  tri(-38, -30, -68, -50, -44, -12, '#fff', 4);
  E(0, -24, 50, 24, '#fff');
  g.save(); g.translate(-6, -30); g.rotate(-0.15 - wing * 0.6 * Math.abs(Math.sin(T * 16))); E(-4, 0, 26, 13, '#eef2f7', 0, 4); g.restore();
  E(32, -40, 13, 20, '#fff', 0.2, 4); C(38, -60, 22, '#fff');
  E(44, -50, 6, 4, '#ffb3c6', 0, 0);
  g.save(); g.translate(56, -56); g.rotate(0.45 * s.mouth); tri(0, 0, 26, 4, 0, 8, '#ff9a2e', 3.5); g.restore();
  tri(56, -64, 84, -58, 56, -54, '#ffb02e', 3.5);
  eye(42, -66, 5, s);
  g.restore();
  g.beginPath(); g.ellipse(0, 2, 58 + Math.sin(T * 2) * 4, 7, 0, 0, TAU); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.7)'; g.stroke();
}
function dGalinha(s) {
  line([-8, -18, -10, 0, -18, 2], 4, '#f0a020'); line([8, -18, 10, 0, 18, 2], 4, '#f0a020');
  for (const [r, a] of [[-0.3, -36], [-0.7, -32], [-1.1, -26]]) E(a, -52, 18, 9, '#fffaf0', r, 4);
  E(0, -42, 38, 30, '#fffaf0');
  E(-6, -42, 20, 14, '#f1e6d4', 0.2 + Math.sin(T * 14) * 0.3 * s.talkA, 4);
  g.save(); g.translate(26, -74); g.rotate(s.peck - 0.15 * s.talkA);
  blob([[-6, -20, 7], [2, -24, 8], [10, -19, 7]], '#ff4b4b', 7);
  C(0, 0, 18, '#fffaf0');
  E(9, 14, 5, 8, '#ff4b4b', 0, 3);
  tri(14, -4, 28, 1, 14, 3, '#ffb02e', 3); g.save(); g.translate(14, 3); g.rotate(0.5 * s.mouth); tri(0, 0, 13, -1, 0, 5, '#ffb02e', 3); g.restore();
  eye(4, -4, 5, s);
  g.restore();
}
function dGalo(s) {
  line([-8, -18, -10, 0, -18, 2], 4, '#f0a020'); line([8, -18, 10, 0, 18, 2], 4, '#f0a020');
  for (const [c, a, b] of [['#1f4f8f', -74, -60], ['#2f6bd1', -80, -86], ['#2e9e5b', -70, -112]]) {
    g.beginPath(); g.moveTo(-24, -50); g.quadraticCurveTo(a + 10, b - 30, a, b); g.lineWidth = 16; g.strokeStyle = OL; g.stroke(); g.lineWidth = 10; g.strokeStyle = c; g.stroke();
  }
  E(0, -45, 34, 30, '#e0702a'); E(14, -42, 18, 22, '#f2a23a', 0, 0); E(-6, -44, 20, 14, '#a8401e', 0.2, 4);
  E(20, -68, 15, 20, '#f2b23a', 0.2, 4);
  g.save(); g.translate(26, -88); g.rotate(-0.55 * s.talkA + Math.sin(T * 1.2 + s.ph) * 0.05);
  blob([[-10, -17, 7], [-3, -24, 8], [6, -26, 8], [14, -20, 7]], '#ff3b3b', 7);
  C(0, 0, 17, '#f2b23a');
  E(9, 16, 6, 10, '#ff3b3b', 0, 3);
  tri(13, -4, 28, 1, 13, 3, '#ffd23f', 3); g.save(); g.translate(13, 3); g.rotate(0.6 * s.mouth); tri(0, 0, 14, -1, 0, 5, '#ffd23f', 3); g.restore();
  eye(4, -4, 5, s);
  g.restore();
}
function dSapo(s) {
  g.beginPath(); g.ellipse(0, 4, 56, 17, 0, 0.35, TAU - 0.05); g.lineTo(0, 4); g.closePath(); fs('#3da35a', 4);
  E(-26, -8, 17, 10, '#5cb03c', 0, 4); E(26, -8, 17, 10, '#5cb03c', 0, 4);
  E(0, -22, 34, 24, '#6cc24a');
  E(0, -14, 22, 13, '#c9ef9a', 0, 0);
  if (s.talkA > 0.05) C(0, -6, 6 + 14 * Math.abs(Math.sin(T * 10)) * s.talkA, '#eaffd0', 3);
  C(-14, -44, 12, '#6cc24a', 4); C(14, -44, 12, '#6cc24a', 4);
  eye(-14, -45, 7, s); eye(14, -45, 7, s);
  E(-20, -22, 6, 4, '#ff9fb8', 0, 0); E(20, -22, 6, 4, '#ff9fb8', 0, 0);
  if (s.mouth > 0.05) mouthO(0, -20, 13, 5, s); else { g.beginPath(); g.arc(0, -34, 16, 0.3 * Math.PI, 0.7 * Math.PI); g.lineWidth = 3; g.strokeStyle = OL; g.stroke(); }
}
const DRAW = { vaca: dVaca, porco: dPorco, ovelha: dOvelha, cavalo: dCavalo, cachorro: dCachorro, gato: dGato, pato: dPato, galinha: dGalinha, galo: dGalo, sapo: dSapo };

function dPinto(c) {
  const s = { closed: night > 0.6 && c.talk <= 0, mouth: c.talk > 0 ? Math.abs(Math.sin(T * 20)) : 0 };
  const hop = c.hop > 0 ? Math.sin((1 - c.hop) * Math.PI) * 16 : Math.abs(Math.sin(c.step)) * (c.moving ? 4 : 0);
  E(c.x, c.y, 16, 4, 'rgba(0,0,0,.14)', 0, 0);
  g.save(); g.translate(c.x, c.y - hop); g.scale(c.face * c.g, c.g);
  line([-4, -8, -5, 0], 3, '#f0a020'); line([4, -8, 5, 0], 3, '#f0a020');
  C(0, -15, 14, '#ffe14d', 4); E(-4, -15, 8, 5, '#ffd21a', 0.3, 0);
  C(8, -28, 10, '#ffe14d', 4);
  tri(16, -30, 24, -28, 16, -25, '#ff9a2e', 2.5); if (s.mouth > 0.1) tri(16, -25, 22, -23, 16, -22, '#ff9a2e', 2);
  eye(10, -31, 3, s);
  g.restore();
}
function dNest(n) {
  g.save(); g.translate(n.x, n.y);
  E(0, 4, 58, 10, 'rgba(0,0,0,.12)', 0, 0);
  E(0, -6, 56, 20, '#c98d3a');
  for (const e of n.eggs) {
    const ex = (e.s - 1) * 24, ey = -14 - (e.s === 1 ? 4 : 0), pop = ease(e.pop);
    g.save(); g.translate(ex, ey); g.rotate(Math.sin(T * 30) * 0.25 * e.wob); g.scale(pop, pop);
    E(0, -12, 13, 16, '#fff4dc', 0, 4); E(-4, -18, 3, 5, '#fff', -0.3, 0);
    if (e.taps > 0) line(e.taps > 1 ? [-11, -12, -6, -16, -2, -10, 3, -16, 7, -10, 12, -14] : [-11, -12, -5, -16, 0, -11, 5, -15], 2.5, '#8a6a3a');
    g.restore();
  }
  g.lineWidth = 4; g.strokeStyle = '#a06a28';
  for (let i = 0; i < 9; i++) { const x = -48 + i * 12; g.beginPath(); g.moveTo(x, -2 + (i % 2) * 4); g.quadraticCurveTo(x + 8, -12, x + 16, -3); g.stroke(); }
  E(0, 2, 56, 11, null, 0, 4);
  g.restore();
}

// ================= Celeiro, árvore, trator, sol, lua, nuvens =================
function dBarn() {
  const [x, y] = L.barn; g.save(); g.translate(x, y);
  E(0, 2, 150, 14, 'rgba(0,0,0,.13)', 0, 0);
  R(-120, -160, 240, 160, 4, '#d9443a');
  g.lineWidth = 3; g.strokeStyle = '#b8342c'; for (let i = -100; i <= 100; i += 25) { g.beginPath(); g.moveTo(i, -150); g.lineTo(i, -4); g.stroke(); }
  g.beginPath(); g.moveTo(-138, -148); g.lineTo(-112, -214); g.lineTo(0, -262); g.lineTo(112, -214); g.lineTo(138, -148); g.closePath(); fs('#8a2b22', 6);
  g.beginPath(); g.moveTo(-138, -148); g.lineTo(-112, -214); g.lineTo(0, -262); g.lineTo(112, -214); g.lineTo(138, -148); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke();
  R(-56, -112, 112, 112, 3, '#b8322a'); g.lineWidth = 8; g.strokeStyle = '#fff'; rrp(-56, -112, 112, 112, 3); g.stroke();
  line([-52, -108, 52, -4], 7, '#fff'); line([52, -108, -52, -4], 7, '#fff'); line([0, -112, 0, 0], 6, '#fff');
  const t = barn.t, open = t < 3 ? ease(t / 0.3) * (1 - ease((t - 2.5) / 0.4)) : 0, peek = t < 3 ? ease((t - 0.25) / 0.3) * (1 - ease((t - 2.0) / 0.35)) : 0;
  R(-30, -210, 60, 46, 3, '#4a2a1a', 5);
  g.save(); rrp(-30, -210, 60, 46, 3); g.clip();
  E(0, -170, 34, 14, '#e8c15a', 0, 3);
  if (peek > 0.01) {
    const my = -158 - 30 * peek;
    E(-14, my - 14, 9, 9, '#a9a9b8', 0, 3); E(14, my - 14, 9, 9, '#a9a9b8', 0, 3); E(-14, my - 14, 5, 5, '#ffb3c6', 0, 0); E(14, my - 14, 5, 5, '#ffb3c6', 0, 0);
    E(0, my, 16, 14, '#b9b9c6', 0, 3); C(-6, my - 3, 2.5, '#2b2320', 0); C(6, my - 3, 2.5, '#2b2320', 0); C(0, my + 4, 3, '#ff7a9a', 0);
  }
  g.restore();
  const sw = 30 * (1 - open);
  R(-30 - (30 - sw), -210, Math.max(2, sw), 46, 2, '#f4e3c3', 4); R(60 - 2 * sw, -210, Math.max(2, sw), 46, 2, '#f4e3c3', 4);
  g.lineWidth = 6; g.strokeStyle = '#fff'; rrp(-33, -213, 66, 52, 4); g.stroke();
  g.restore();
}
const APPLE_SLOTS = [[-60, -230], [40, -270], [70, -205], [-20, -190], [-75, -275]];
function dTree() {
  const [x, y] = L.tree; g.save(); g.translate(x, y);
  E(0, 2, 90, 12, 'rgba(0,0,0,.13)', 0, 0);
  R(-22, -160, 44, 160, 10, '#8b5a2b');
  E(0, -112, 17, 22, '#3a2414', 0, 4);
  if (night > 0.2) {
    g.save(); g.globalAlpha = ease((night - 0.2) / 0.5);
    const lean = tree.owl > 0 ? Math.sin(tree.owl * 8) * 0.12 : 0, oc = { closed: tree.owl <= 0 && Math.sin(T * 0.7) > 0.7 };
    g.translate(0, -106); g.rotate(lean); g.scale(1.35, 1.35);
    tri(-12, -14, -10, -30, -3, -17, '#8a5a32', 3); tri(12, -14, 10, -30, 3, -17, '#8a5a32', 3);
    E(0, -4, 14, 17, '#8a5a32', 0, 3); E(0, -8, 11, 9, '#e8c79a', 0, 0);
    if (oc.closed) { eye(-5, -9, 4.5, { closed: true }); eye(5, -9, 4.5, { closed: true }); }
    else { C(-5, -9, 4.5, '#ffd23f', 2); C(5, -9, 4.5, '#ffd23f', 2); C(-5, -9, 2.2, '#2b2320', 0); C(5, -9, 2.2, '#2b2320', 0); }
    tri(-2, -4, 2, -4, 0, 1, '#ffb02e', 0);
    g.restore();
  }
  const rus = tree.t < 0.6 ? Math.sin(tree.t * 40) * 6 * (1 - tree.t / 0.6) : 0;
  g.translate(rus, 0);
  const can = [[0, -230, 90], [-70, -205, 60], [70, -205, 60], [-50, -270, 56], [50, -270, 56], [0, -300, 56], [-90, -250, 44], [90, -250, 44]];
  blob(can, '#3fae49');
  blob([[-30, -275, 26], [25, -300, 22], [-70, -225, 18]], '#5cc95a', 0);
  APPLE_SLOTS.forEach(([ax, ay], i) => { if (tree.slots[i]) { C(ax, ay, 12, '#ff3b3b', 4); line([ax, ay - 12, ax + 3, ay - 19], 3, '#6b3a1a'); C(ax - 4, ay - 4, 3, '#ff9a9a', 0); } });
  g.restore();
}
function dTractor() {
  const x = tractor.x, y = L.road + 6; g.save(); g.translate(x, y);
  E(0, 2, 100, 10, 'rgba(0,0,0,.15)', 0, 0);
  R(-82, -160, 86, 12, 5, '#1f8a40');
  R(-74, -150, 8, 70, 3, '#1f8a40', 4); R(-12, -150, 8, 70, 3, '#1f8a40', 4);
  g.fillStyle = 'rgba(191,234,255,.75)'; g.fillRect(-66, -148, 54, 66);
  g.save(); g.translate(-38, -112); C(0, 0, 18, '#c98a4b', 4); C(-12, -14, 6, '#c98a4b', 3); C(12, -14, 6, '#c98a4b', 3);
  E(4, 6, 9, 6, '#e8c79a', 0, 0); C(4, 2, 3, '#2b2320', 0); eye(-5, -4, 3.5, { closed: night > 0.6 }); eye(9, -4, 3.5, { closed: night > 0.6 });
  E(0, -18, 24, 6, '#f1d36b', 0, 3); E(0, -24, 13, 9, '#f1d36b', 0, 3); g.restore();
  R(-84, -84, 170, 46, 12, '#2fa84f');
  R(-6, -100, 92, 20, 8, '#2fa84f');
  R(52, -132, 10, 34, 3, '#6b6b78', 4); R(48, -138, 18, 8, 3, '#4a4a55', 3);
  R(70, -76, 18, 12, 4, '#ffd23f', 3);
  g.beginPath(); g.arc(-40, -46, 56, Math.PI * 1.05, Math.PI * 1.95); g.lineWidth = 14; g.strokeStyle = OL; g.stroke(); g.lineWidth = 9; g.strokeStyle = '#1f8a40'; g.stroke();
  for (const [wx, wy, r, hr] of [[-40, -46, 46, 20], [58, -26, 26, 11]]) {
    C(wx, wy, r, '#2d2d3a'); C(wx, wy, hr, '#ffd23f', 4);
    g.save(); g.translate(wx, wy); g.rotate(tractor.rot * (46 / r));
    for (let k = 0; k < 8; k++) { g.rotate(TAU / 8); R(r - 6, -4, 8, 8, 2, '#44445a', 0); }
    line([-hr * 0.6, 0, hr * 0.6, 0], 4, '#e59a00'); line([0, -hr * 0.6, 0, hr * 0.6], 4, '#e59a00');
    g.restore();
  }
  g.restore();
}
function dSun(x, y) {
  g.save(); g.translate(x, y);
  const gr = g.createRadialGradient(0, 0, 50, 0, 0, 150); gr.addColorStop(0, 'rgba(255,236,140,.6)'); gr.addColorStop(1, 'rgba(255,236,140,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 150, 0, TAU); g.fill();
  g.save(); g.rotate(T * 0.25);
  for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); tri(-11, -74, 0, -104, 11, -74, '#ffc21f', 0); }
  g.restore();
  C(0, 0, 64, '#ffd84a', 6); g.lineWidth = 6; g.strokeStyle = '#f0a800'; g.beginPath(); g.arc(0, 0, 64, 0, TAU); g.stroke();
  for (const d of [-1, 1]) { g.beginPath(); g.arc(d * 21, -4, 9, 1.15 * Math.PI, 1.85 * Math.PI); g.lineWidth = 5; g.strokeStyle = '#8a4a00'; g.stroke(); }
  g.beginPath(); g.arc(0, 8, 24, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = 6; g.strokeStyle = '#8a4a00'; g.stroke();
  E(-36, 12, 10, 6, '#ff9f7a', 0, 0); E(36, 12, 10, 6, '#ff9f7a', 0, 0);
  g.restore();
}
function dMoon(x, y, a) {
  g.save(); g.translate(x, y); g.globalAlpha = a;
  const gr = g.createRadialGradient(0, 0, 40, 0, 0, 140); gr.addColorStop(0, 'rgba(255,248,200,.45)'); gr.addColorStop(1, 'rgba(255,248,200,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 140, 0, TAU); g.fill();
  C(0, 0, 56, '#fff3b8', 0); g.lineWidth = 5; g.strokeStyle = '#e8d27a'; g.beginPath(); g.arc(0, 0, 56, 0, TAU); g.stroke();
  E(22, -24, 10, 8, '#f3e29a', 0, 0); E(-26, 24, 8, 6, '#f3e29a', 0, 0); E(24, 26, 6, 5, '#f3e29a', 0, 0);
  eye(-17, -2, 8, { closed: true }); eye(17, -2, 8, { closed: true });
  smile(0, 18, 12, 4);
  E(-32, 12, 8, 5, '#ffc2a0', 0, 0); E(32, 12, 8, 5, '#ffc2a0', 0, 0);
  g.restore();
}
const CLOUD = [[-55, 10, 32], [-20, -12, 40], [25, -18, 44], [62, 6, 32], [0, 14, 40], [-35, 18, 28], [40, 18, 30]];
function dCloud(c) {
  g.save(); g.translate(c.x, c.y); g.scale(c.s, c.s);
  const base = c.rain > 0 ? '#d3dbea' : '#ffffff';
  blob(CLOUD, mix(base, '#8d97c4', night * 0.7), 9, mix('#d6e6f5', '#6a74a8', night));
  const sleepy = night > 0.6;
  if (sleepy) { eye(-16, 4, 4.5, { closed: true }); eye(16, 4, 4.5, { closed: true }); }
  else { C(-16, 3, 4.5, '#5a6a8a', 0); C(16, 3, 4.5, '#5a6a8a', 0); }
  g.beginPath(); g.arc(0, 8, 8, 0.15 * Math.PI, 0.85 * Math.PI); g.lineWidth = 3; g.strokeStyle = '#5a6a8a'; g.stroke();
  E(-26, 12, 6, 4, 'rgba(255,160,180,.6)', 0, 0); E(26, 12, 6, 4, 'rgba(255,160,180,.6)', 0, 0);
  g.restore();
}
function dButterfly(b, i) {
  const a = 1 - night; if (a < 0.02) return;
  const p = bfPos(b, i);
  g.save(); g.globalAlpha = a; g.translate(p.x, p.y); g.rotate(Math.sin(T * 2 + i) * 0.2);
  const f = 0.25 + 0.75 * Math.abs(Math.sin(T * 14 + i * 2));
  for (const d of [-1, 1]) { g.save(); g.scale(d * f, 1); E(12, -8, 14, 11, b.c, -0.4, 3); E(10, 8, 9, 8, b.c, 0.4, 3); g.restore(); }
  E(0, 0, 3.5, 12, '#3b2a20', 0, 0);
  line([0, -11, -5, -20], 2, OL); line([0, -11, 5, -20], 2, OL);
  g.restore();
}
function bfPos(b, i) {
  const cx = (vx0 + vx1) / 2 + (i - 1) * (vx1 - vx0) * 0.22, cy = L.fence + (vy1 - L.fence) * (0.25 + 0.2 * i);
  return { x: cx + Math.sin(b.ph * 0.5 + i) * (vx1 - vx0) * 0.18, y: cy + Math.sin(b.ph * 1.3 + i * 2) * 60 + Math.sin(T * 5 + i) * 6 };
}

// ================= Fundo guardado em cache (morros, pasto, estrada, lago, cerca) =================
function hill1(x) { return L.hz - 58 - 38 * Math.sin(x * 0.0045 + 1.2) - 22 * Math.sin(x * 0.013 + 0.4); }
function hill2(x) { return L.hz - 12 * Math.sin(x * 0.006 + 2) - 8 * Math.sin(x * 0.017); }
function drawBG() {
  const x0 = vx0 - 20, x1 = vx1 + 20, y1 = vy1 + 20;
  g.beginPath(); g.moveTo(x0, y1); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, hill1(x)); g.lineTo(x1 + 20, y1); g.closePath(); fs('#a6dd8a', 0);
  for (let i = 0; i < 18; i++) {
    const x = x0 + (i + 0.5) * (x1 - x0) / 18 + 30 * (rnd(i) - 0.5), y = hill1(x) + 14 + rnd(i + 5) * 10, r = 14 + rnd(i + 9) * 10;
    R(x - 3, y - 4, 6, 14, 2, '#7a5a30', 0); C(x, y - r * 0.6, r, '#7cc463', 0);
  }
  const gr = g.createLinearGradient(0, L.hz - 20, 0, L.h + 80); gr.addColorStop(0, '#8be874'); gr.addColorStop(0.5, '#62d150'); gr.addColorStop(1, '#46bb43');
  g.beginPath(); g.moveTo(x0, y1); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, hill2(x)); g.lineTo(x1 + 20, y1); g.closePath(); g.fillStyle = gr; g.fill();
  g.beginPath(); g.moveTo(x0, L.road - 17); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, L.road - 17 + 3 * Math.sin(x * 0.02));
  for (let x = x1 + 20; x >= x0 - 20; x -= 20) g.lineTo(x, L.road + 17 + 3 * Math.sin(x * 0.025 + 1)); g.closePath(); fs('#e6c48a', 3, '#c9a063');
  for (let i = 0; i < 40; i++) { const x = x0 + rnd(i + 40) * (x1 - x0); E(x, L.road + (rnd(i + 80) - 0.5) * 20, 4, 2.5, '#c9a063', 0, 0); }
  const [mx, my, mrx, mry] = L.mud; E(mx, my, mrx, mry, '#a8754a', 0, 0); E(mx - 20, my - 4, mrx * 0.5, mry * 0.4, '#8f623c', 0, 0);
  const [px, py, rx, ry] = L.pond;
  E(px, py + 6, rx + 16, ry + 12, '#c9a063', 0, 0);
  const wg = g.createLinearGradient(0, py - ry, 0, py + ry); wg.addColorStop(0, '#2f9be0'); wg.addColorStop(1, '#6cc8ff');
  E(px, py, rx, ry, wg, 0, 4);
  g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.55)';
  for (const [dx, dy, w] of [[-90, -30, 50], [60, -45, 40], [-10, 30, 60]]) { g.beginPath(); g.moveTo(px + dx, py + dy); g.lineTo(px + dx + w, py + dy); g.stroke(); }
  for (const [dx, dy, s] of [[-140, 20, 1], [150, -20, 0.8], [40, 50, 0.7]]) { g.beginPath(); g.ellipse(px + dx, py + dy, 26 * s, 9 * s, 0, 0.4, TAU - 0.1); g.lineTo(px + dx, py + dy); g.closePath(); fs('#3da35a', 3); }
  for (const d of [-1, 1]) for (let k = 0; k < 4; k++) {
    const x = px + d * (rx - 10 + k * 9), y = py - 4 + k * 8;
    line([x, y, x + d * 4, y - 60 - k * 6], 4, '#2f8a3e');
    if (k % 2 === 0) E(x + d * 4, y - 66 - k * 6, 5, 12, '#8b5a2b', 0, 3);
  }
  g.lineWidth = 3.5; g.strokeStyle = '#3fae45';
  for (let i = 0; i < 70; i++) {
    const x = x0 + rnd(i + 200) * (x1 - x0), y = L.fence + 20 + rnd(i + 300) * (y1 - L.fence - 30);
    if (((x - px) / (rx + 30)) ** 2 + ((y - py) / (ry + 30)) ** 2 < 1) continue;
    g.beginPath(); g.moveTo(x - 7, y - 10); g.lineTo(x - 2, y); g.lineTo(x, y - 13); g.lineTo(x + 3, y); g.lineTo(x + 8, y - 9); g.stroke();
  }
}
function drawFence() {
  const top = L.fence - 64, x0 = vx0 - 40, x1 = vx1 + 40;
  for (const yy of [top + 10, top + 36]) { g.fillStyle = '#c98d4a'; g.fillRect(x0, yy, x1 - x0, 14); g.lineWidth = 4; g.strokeStyle = OL; g.strokeRect(x0, yy, x1 - x0, 14); }
  for (let x = Math.floor(x0 / 110) * 110; x < x1; x += 110) { R(x - 10, top - 6, 20, 72, 6, '#b57a3a', 4); line([x - 4, top + 6, x - 4, top + 56], 2, '#9a6530'); }
}
function bake() {
  const mk = c => { c = c || document.createElement('canvas'); c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); return c; };
  bgCv = mk(bgCv); fenceCv = mk(fenceCv);
  const keep = g;
  for (const [c, fn] of [[bgCv, drawBG], [fenceCv, drawFence]]) {
    g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    g.setTransform(DPR * K, 0, 0, DPR * K, DPR * OX, DPR * OY); g.lineJoin = 'round'; g.lineCap = 'round'; fn();
  }
  g = keep;
}

// ================= Partículas =================
const CONF = ['#ff5a5f', '#ffd23f', '#3ccf5a', '#4f8dff', '#b57cff', '#ff8a3d', '#ff7ab8'];
function add(kind, x, y, o = {}) { if (parts.length > 420) parts.shift(); parts.push(Object.assign({ kind, x, y, vx: 0, vy: 0, life: 1, max: 1, rot: 0, vr: 0, s: 1, c: pick(CONF), gr: 0 }, o)); }
function burst(x, y, n = 30, spread = 1) {
  for (let i = 0; i < n; i++) { const a = rr(-Math.PI, 0), v = rr(250, 650) * spread; add('conf', x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, gr: 900, life: rr(1.2, 2), vr: rr(-10, 10), s: rr(0.8, 1.4) }); }
}
function sparks(x, y, n = 8, c = '#ffe14d') { for (let i = 0; i < n; i++) { const a = rr(0, TAU), v = rr(80, 260); add('spark', x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rr(0.5, 0.9), c, s: rr(0.7, 1.3) }); } }
function updParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
    p.vy += p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.kind === 'note' || p.kind === 'heart' || p.kind === 'zzz') p.x += Math.sin(T * 4 + p.s * 9) * 20 * dt;
    if (p.kind === 'conf') { p.vx *= 0.99; }
    if (p.kind === 'spark') { p.vx *= 0.94; p.vy *= 0.94; }
  }
}
function dHeart(s, c) { g.beginPath(); g.moveTo(0, 6 * s); g.bezierCurveTo(-14 * s, -4 * s, -8 * s, -16 * s, 0, -8 * s); g.bezierCurveTo(8 * s, -16 * s, 14 * s, -4 * s, 0, 6 * s); fs(c, 2.5, '#fff'); }
function dStar4(r, c) { g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rad = k % 2 ? r * 0.35 : r; g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } g.closePath(); g.fillStyle = c; g.fill(); }
function drawParts() {
  for (const p of parts) {
    const a = clamp(p.life / Math.min(p.max, 0.5), 0, 1);
    g.save(); g.globalAlpha = a; g.translate(p.x, p.y); g.rotate(p.rot);
    switch (p.kind) {
      case 'note': { const s = p.s * 1.3; E(0, 0, 8 * s, 6 * s, p.c, -0.4, 2.5); line([7 * s, -2 * s, 7 * s, -28 * s], 3.5 * s, p.c); g.beginPath(); g.moveTo(7 * s, -28 * s); g.quadraticCurveTo(18 * s, -22 * s, 16 * s, -12 * s); g.lineWidth = 3.5 * s; g.strokeStyle = p.c; g.stroke(); break; }
      case 'heart': dHeart(p.s * 1.4, '#ff5a8a'); break;
      case 'conf': g.fillStyle = p.c; g.fillRect(-7 * p.s, -4 * p.s, 14 * p.s, 8 * p.s); break;
      case 'spark': dStar4(12 * p.s, p.c); break;
      case 'zzz': { const s = p.s * 9; line([-s, -s, s, -s, -s, s, s, s], 5, '#2a3a7a'); line([-s, -s, s, -s, -s, s, s, s], 3, '#fff'); break; }
      case 'puff': { const s = 1 + (1 - p.life / p.max) * 1.6; C(0, 0, 12 * p.s * s, 'rgba(235,235,240,.9)', 0); break; }
      case 'ring': { const s = 1 + (1 - p.life / p.max) * 2.2; g.beginPath(); g.ellipse(0, 0, 20 * s * p.s, 6 * s * p.s, 0, 0, TAU); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); break; }
      case 'drip': C(0, 0, 4 * p.s, '#8fd3ff', 0); break;
      case 'shell': E(0, 0, 10, 7, '#fff4dc', 0, 3); break;
      case 'leaf': E(0, 0, 9, 5, p.c, 0, 2.5); break;
      case 'shoot': { g.rotate(-p.rot); const tx = -p.vx * 0.12, ty = -p.vy * 0.12; const lg = g.createLinearGradient(0, 0, tx, ty); lg.addColorStop(0, 'rgba(255,250,200,1)'); lg.addColorStop(1, 'rgba(255,250,200,0)'); g.beginPath(); g.moveTo(0, 0); g.lineTo(tx, ty); g.lineWidth = 6; g.strokeStyle = lg; g.stroke(); dStar4(12, '#fff8c8'); break; }
    }
    g.restore();
  }
}

// ================= Ações de toque =================
function world(a, lx, ly) { return [a.x + a.face * lx * a.sc, a.y + ly * a.sc]; }
function react(a, fromGuess) {
  const d = a.def;
  if (T - (a.lastT || -9) < 0.35) return;
  a.lastT = T; a.hop = 1; a.hopH = a.id === 'ovelha' || a.id === 'sapo' ? 1.6 : 1; a.talk = d.dur; a.happy = 2.5;
  SND[a.id]();
  const [mx, my] = world(a, d.mouth[0], d.mouth[1]), [tx, ty] = world(a, d.top[0], d.top[1]);
  for (let i = 0; i < 3; i++) add('note', mx + a.face * 20, my - 10, { vx: a.face * rr(30, 90), vy: rr(-140, -90), life: rr(1.2, 1.7), max: 1.7, s: rr(0.8, 1.2) });
  for (let i = 0; i < 2; i++) add('heart', tx + rr(-20, 20), ty, { vy: rr(-110, -70), life: 1.3, max: 1.3, s: rr(0.8, 1.2) });
  if (a.id === 'galinha' && nest.eggs.length < 3) later(0.95, layEgg);
  if (a.id === 'pato') for (let i = 0; i < 2; i++) add('ring', a.x, a.y + 2, { life: 1 + i * 0.3, max: 1.3, s: 1.4 });
  if (guess && a.id === guess.id && !fromGuess) win(a);
}
function layEgg() {
  const used = nest.eggs.map(e => e.s), s = [0, 1, 2].find(k => !used.includes(k)); if (s === undefined) return;
  nest.eggs.push({ s, taps: 0, wob: 0, pop: 0 }); SND.pum(); sparks(nest.x + (s - 1) * 24, nest.y - 30, 6, '#fff4dc');
}
function tapEgg(e) {
  e.taps++; e.wob = 1;
  const ex = nest.x + (e.s - 1) * 24, ey = nest.y - 30;
  if (e.taps < 3) { SND.toc(); return; }
  nest.eggs.splice(nest.eggs.indexOf(e), 1); SND.crack();
  for (let i = 0; i < 2; i++) add('shell', ex, ey, { vx: (i ? 1 : -1) * rr(80, 140), vy: -rr(200, 300), gr: 900, vr: rr(-8, 8), life: 0.9, max: 0.9 });
  sparks(ex, ey, 10); burst(ex, ey, 14, 0.5);
  if (chicks.length >= 6) { const o = chicks.shift(); add('puff', o.x, o.y - 14, { life: 0.5, max: 0.5, s: 1.2 }); }
  chicks.push({ x: ex, y: nest.y + 14, tx: ex + rr(-80, 80), ty: nest.y + rr(0, 30), face: 1, hop: 1, talk: 0.4, wait: 0.6, step: 0, moving: false, g: 0.2 });
}
function win(a) {
  const [tx, ty] = world(a, a.def.hit[0], a.def.hit[1] - a.def.hit[2] * 0.6);
  burst(tx, ty, 40); sparks(tx, ty, 12);
  guess = null; root.querySelector('#fzEar').classList.remove('on');
  stars = Math.min(5, stars + 1); drawStars(stars - 1);
  later(0.45, () => SND.yay());
  if (stars >= 5) later(1.0, () => {
    SND.festa();
    for (let i = 0; i < 6; i++) later(i * 0.25, () => burst(rr(vx0 + 100, vx1 - 100), vy0 + rr(80, 260), 30, 1.2));
    for (const b of animals) { b.hop = 1; b.happy = 3; b.hopH = 0.8; }
    later(2.6, () => { stars = 0; drawStars(); });
  });
}
function startGuess() {
  if (!guess) {
    let id; do { id = pick(GUESS_IDS); } while (id === lastGuess);
    lastGuess = id; guess = { id, t: 0, hint: 4 };
  }
  const a = animals.find(b => b.id === guess.id); a.talk = 0; SND[guess.id]();
  root.querySelector('#fzEar').classList.add('on');
}
function toggleNight() {
  nightTarget = nightTarget > 0.5 ? 0 : 1;
  if (nightTarget) { SND.noite(); }
  else later(0.9, () => { const gl = animals.find(b => b.id === 'galo'); gl.lastT = -9; react(gl, true); });
}
function tapTractor() {
  if (tractor.mode === 'go') { SND.bibi(); return; }
  tractor.mode = 'go'; tractor.v = 0; tractor.lap = false;
  SND.trator((vx1 - vx0 + 440) / 400 + 0.8);
}
function tapBarn() { if (barn.t < 3) return; barn.t = 0; SND.rangido(); later(0.35, () => SND.rato()); later(1.3, () => SND.rato()); }
function tapTree() {
  tree.t = 0;
  if (night > 0.5) { tree.owl = 1.4; SND.coruja(); return; }
  SND.folhas();
  const [x, y] = L.tree;
  for (let i = 0; i < 5; i++) add('leaf', x + rr(-90, 90), y - rr(200, 300), { vx: rr(-40, 40), vy: rr(20, 60), gr: 60, vr: rr(-3, 3), life: 2, max: 2, c: pick(['#3fae49', '#5cc95a', '#8bd85a']) });
  const full = tree.slots.map((v, i) => v ? i : -1).filter(i => i >= 0);
  if (!full.length) { SND.passarinho(); return; }
  const k = pick(full); tree.slots[k] = 0; tree.regrow[k] = 7;
  const [ax, ay] = APPLE_SLOTS[k];
  apples.push({ x: x + ax, y: y + ay, vy: 0, vx: rr(-40, 40), gy: L.fence + rr(18, 50), b: 0, life: 12, rot: 0 });
}
function tapCloud(c) {
  if (c.rain > 0) { SND.ding(); return; }
  c.rain = 2.8; SND.chuva(2.8);
}
function tapPond(x, y) {
  SND.plop(); add('ring', x, y, { life: 1, max: 1, s: 1 });
  fishes.push({ x0: x, y0: y, t: 0, d: Math.random() < 0.5 ? -1 : 1, c: pick(['#ff8a3d', '#ffd23f', '#ff5a5f']) });
}
function inPond(x, y) { const [px, py, rx, ry] = L.pond; return ((x - px) / rx) ** 2 + ((y - py) / ry) ** 2 < 1; }
function addFlower(x, y) {
  if (flowers.length >= 45) flowers.shift();
  flowers.push({ x, y, t: 0, c: pick(['#ff5a8a', '#ffd23f', '#ffffff', '#b57cff', '#ff8a3d', '#4f8dff']), k: Math.random() < 0.5 ? 5 : 6, h: rr(18, 30) });
}

// Escolhe o que foi tocado: o alvo mais perto do dedo, proporcional ao tamanho.
function targets() {
  const list = [];
  const sun = sunPos(), moon = moonPos();
  if (night < 0.5) list.push({ x: sun[0], y: sun[1], r: 90, fn: toggleNight });
  else list.push({ x: moon[0], y: moon[1], r: 85, fn: toggleNight });
  for (const c of clouds) list.push({ x: c.x, y: c.y, r: 80 * c.s, fn: () => tapCloud(c) });
  for (const [i, b] of butterflies.entries()) if (night < 0.5) { const p = bfPos(b, i); list.push({ x: p.x, y: p.y, r: 42, fn: () => { b.boost = 2; SND.chime(); sparks(p.x, p.y, 10, b.c); } }); }
  list.push({ x: L.barn[0], y: L.barn[1] - 140, r: 145, fn: tapBarn });
  list.push({ x: L.tree[0], y: L.tree[1] - 220, r: 125, fn: tapTree }, { x: L.tree[0], y: L.tree[1] - 80, r: 50, fn: tapTree });
  list.push({ x: tractor.x, y: L.road - 75, r: 100, fn: tapTractor });
  for (const a of animals) { const [hx, hy, r] = a.def.hit; const [x, y] = world(a, hx, hy); list.push({ x, y, r: r * a.sc * 1.08, fn: () => react(a) }); }
  for (const e of nest.eggs) list.push({ x: nest.x + (e.s - 1) * 24, y: nest.y - 30, r: 24, w: 0.6, fn: () => tapEgg(e) });
  for (const c of chicks) list.push({ x: c.x, y: c.y - 18, r: 30, w: 0.8, fn: () => { c.hop = 1; c.talk = 0.35; SND.pinto(); add('heart', c.x, c.y - 40, { vy: -90, life: 1, max: 1, s: 0.7 }); } });
  return list;
}
function onTap(cx, cy) {
  idle = 0;
  const x = (cx - OX) / K, y = (cy - OY) / K;
  let best = null, bd = 1;
  for (const t of targets()) { const d = Math.hypot(x - t.x, y - t.y) / t.r * (t.w || 1); if (d < bd) { bd = d; best = t; } }
  if (best) { best.fn(); return; }
  if (inPond(x, y)) return tapPond(x, y);
  if (y > L.fence + 8) { addFlower(x, y); SND.ding(); sparks(x, y - 10, 5, '#fff'); return; }
  if (y < hill1(x) - 10) {
    if (night > 0.5) { add('shoot', x, y, { vx: -rr(350, 500), vy: rr(180, 260), life: 1.1, max: 1.1 }); SND.estrela(); }
    else { sparks(x, y, 12); SND.chime(); }
    return;
  }
  sparks(x, y, 6); SND.click();
}
function sunPos() { const k = ease(night); return [L.sun[0], L.sun[1] + k * 360]; }
function moonPos() { const k = ease(night); return [L.sun[0], L.sun[1] - (1 - k) * 120]; }

// ================= Atualização =================
function update(dt) {
  T += dt; idle += dt;
  for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= T) { const t = timers.splice(i, 1)[0]; try { t.fn(); } catch (e) {} }
  const nt = nightTarget; night += clamp(nt - night, -dt / 1.8, dt / 1.8);
  vq = night > 0.5 ? 0.75 : 1;
  const sleepy = night > 0.6;
  for (const a of animals) {
    a.hop = Math.max(0, a.hop - dt / 0.55); a.talk = Math.max(0, a.talk - dt); a.happy = Math.max(0, a.happy - dt);
    a.blink -= dt; if (a.blink < 0) { a.bl = 0.14; a.blink = rr(2.5, 5.5); } a.bl = Math.max(0, a.bl - dt);
    if (a.id === 'pato') { a.x = a.bx + Math.sin(T * 0.25) * 60; a.face = Math.cos(T * 0.25) >= 0 ? 1 : -1; }
    if (sleepy && a.talk <= 0) { a.zz -= dt; if (a.zz < 0) { a.zz = rr(2.2, 3.6); const [tx, ty] = world(a, a.def.top[0], a.def.top[1]); add('zzz', tx + a.face * 10, ty + 10, { vx: a.face * 18, vy: -40, life: 2.2, max: 2.2, s: rr(0.8, 1.3) }); } }
  }
  if (guess) {
    guess.t += dt;
    if (guess.t > guess.hint) { guess.hint += 3.2; const a = animals.find(b => b.id === guess.id); if (a.hop <= 0) { a.hop = 1; a.hopH = 0.45; } const [x, y] = world(a, a.def.top[0], a.def.top[1]); sparks(x, y, 5); }
  }
  if (idle > 10 && !guess) { idle = 3; const a = pick(animals); a.hop = 1; a.hopH = 0.4; const [x, y] = world(a, a.def.top[0], a.def.top[1]); sparks(x, y, 6); }
  for (const e of nest.eggs) { e.wob = Math.max(0, e.wob - dt * 2.5); e.pop = Math.min(1, e.pop + dt * 3); }
  const [cx0, cy0, cx1, cy1] = L.chick;
  for (const c of chicks) {
    c.g = Math.min(1, c.g + dt * 2); c.hop = Math.max(0, c.hop - dt / 0.4); c.talk = Math.max(0, c.talk - dt);
    const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
    if (sleepy) c.moving = false;
    else if (d > 4) { const v = 55 * dt; c.x += dx / d * Math.min(v, d); c.y += dy / d * Math.min(v, d); c.face = dx >= 0 ? 1 : -1; c.step += dt * 14; c.moving = true; }
    else { c.moving = false; c.wait -= dt; if (c.wait < 0) { c.wait = rr(1, 3.5); c.tx = rr(cx0, cx1); c.ty = rr(cy0, cy1); } }
  }
  if (tractor.mode === 'go') {
    const home = L.tractor;
    let target = 400; if (tractor.lap && home - tractor.x < 220) target = Math.max(30, (home - tractor.x) * 1.8);
    tractor.v += clamp(target - tractor.v, -500 * dt, 260 * dt);
    tractor.x += tractor.v * dt; tractor.rot += tractor.v * dt / 46;
    if (!tractor.lap && tractor.x > vx1 + 220) { tractor.x = vx0 - 220; tractor.lap = true; }
    if (tractor.lap && tractor.x >= home - 2) { tractor.x = home; tractor.mode = 'park'; tractor.v = 0; }
    tractor.puff -= dt; if (tractor.puff < 0) { tractor.puff = 0.14; add('puff', tractor.x + 57, L.road - 136, { vx: -tractor.v * 0.2 + rr(-10, 10), vy: -60, life: 0.9, max: 0.9, s: rr(0.6, 1) }); }
  }
  barn.t += dt; tree.t += dt; tree.owl = Math.max(0, tree.owl - dt);
  for (let i = 0; i < 5; i++) if (!tree.slots[i]) { tree.regrow[i] -= dt; if (tree.regrow[i] < 0) tree.slots[i] = 1; }
  for (let i = apples.length - 1; i >= 0; i--) {
    const p = apples[i]; p.life -= dt; if (p.life < 0) { apples.splice(i, 1); continue; }
    if (p.b < 3) { p.vy += 1400 * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.rot += p.vx * dt * 0.05; if (p.y > p.gy) { p.y = p.gy; p.vy *= -0.4; p.b++; if (p.b === 1) SND.pum(); if (p.b >= 3) p.vy = 0; } }
  }
  for (const c of clouds) {
    c.x += c.sp * dt; if (c.x > vx1 + 160 * c.s) c.x = vx0 - 160 * c.s;
    if (c.rain > 0) {
      c.rain -= dt;
      for (let k = 0; k < 3; k++) if (Math.random() < 50 * dt / 3) {
        const x = c.x + rr(-70, 70) * c.s, gy = rr(L.fence + 14, vy1 - 10);
        drops.push({ x, y: c.y + 30 * c.s, vy: rr(600, 800), gy });
      }
      if (c.rain <= 0) { rainbow = 6; later(0.3, () => SND.arco()); }
    }
  }
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i]; d.y += d.vy * dt;
    if (d.y >= d.gy) {
      drops.splice(i, 1);
      if (inPond(d.x, d.y)) add('ring', d.x, d.y, { life: 0.6, max: 0.6, s: 0.5 });
      else { for (let k = 0; k < 2; k++) add('drip', d.x, d.y, { vx: rr(-60, 60), vy: rr(-120, -60), gr: 600, life: 0.35, max: 0.35, s: 0.8 }); if (Math.random() < 0.13) addFlower(d.x, d.y); }
    }
  }
  rainbow = Math.max(0, rainbow - dt);
  for (const f of flowers) f.t = Math.min(1, f.t + dt * 2.5);
  for (let i = fishes.length - 1; i >= 0; i--) {
    const f = fishes[i], old = f.t; f.t += dt / 0.8;
    if (f.t >= 1) { fishes.splice(i, 1); const x = f.x0 + f.d * 90; add('ring', x, f.y0, { life: 1, max: 1, s: 1 }); for (let k = 0; k < 5; k++) add('drip', x, f.y0, { vx: rr(-90, 90), vy: rr(-260, -120), gr: 900, life: 0.5, max: 0.5 }); SND.splash(); }
    else if (old === 0) for (let k = 0; k < 4; k++) add('drip', f.x0, f.y0, { vx: rr(-70, 70), vy: rr(-220, -100), gr: 900, life: 0.45, max: 0.45 });
  }
  for (const [i, b] of butterflies.entries()) { b.ph += dt * (0.5 + b.boost * 2.5); b.boost = Math.max(0, b.boost - dt); void i; }
  ambT -= dt; if (ambT < 0) { if (night > 0.6) { SND.grilo(); ambT = rr(4, 7); } else { SND.passarinho(); ambT = rr(9, 15); } }
  updParts(dt);
}

// ================= Desenho do quadro =================
function drawAnimal(a) {
  const d = a.def, hp = a.hop > 0 ? Math.sin((1 - a.hop) * Math.PI) : 0;
  const hopY = hp * 42 * a.hopH, land = a.hop > 0 && a.hop < 0.25 ? (0.25 - a.hop) * 0.5 : 0;
  const sq = -hp * 0.06 * a.hopH + land, br = 1 + Math.sin(T * 2.2 + a.ph) * 0.012;
  if (d.sh) E(a.x, a.y, d.sh * a.sc * (1 - hp * 0.3), 13 * a.sc, 'rgba(0,0,0,.15)', 0, 0);
  const talking = a.talk > 0;
  const s = {
    closed: (a.bl > 0 || night > 0.6) && !talking,
    mouth: talking ? 0.5 + 0.5 * Math.abs(Math.sin(T * d.mr)) : 0,
    talkA: talking ? Math.min(1, a.talk * 4, (d.dur - a.talk) * 8) : 0,
    happy: a.happy > 0, ph: a.ph, peck: a.id === 'galinha' && !talking ? Math.max(0, Math.sin(T * 0.9 + a.ph) * 4 - 3) * 0.4 : 0,
  };
  g.save(); g.translate(a.x, a.y - hopY * a.sc); g.scale(a.face * a.sc * (1 - sq), a.sc * (1 + sq) * br);
  DRAW[a.id](s);
  g.restore();
  if (talking) {
    const [mx, my] = world(a, d.mouth[0] + 24, d.mouth[1]);
    g.save(); g.lineWidth = 5; g.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      const ph = ((T * 1.6 + k / 3) % 1), r = 14 + ph * 46;
      g.globalAlpha = (1 - ph) * 0.9; g.strokeStyle = '#fff';
      g.beginPath(); if (a.face > 0) g.arc(mx, my, r, -0.6, 0.6); else g.arc(mx, my, r, Math.PI - 0.6, Math.PI + 0.6); g.stroke();
    }
    g.restore();
  }
}
function dFlower(f) {
  const s = ease(f.t); if (s < 0.02) return;
  g.save(); g.translate(f.x, f.y); g.scale(s, s); g.rotate(Math.sin(T * 1.5 + f.x) * 0.06);
  line([0, 0, 0, -f.h], 4, '#2f9e3e'); E(6, -f.h * 0.45, 7, 3.5, '#3fae49', -0.5, 0);
  g.translate(0, -f.h);
  for (let k = 0; k < f.k; k++) { const a = k * TAU / f.k; E(Math.cos(a) * 9, Math.sin(a) * 9, 7, 7, f.c, 0, 2.5); }
  C(0, 0, 6, f.c === '#ffd23f' ? '#ff8a3d' : '#ffd23f', 2.5);
  g.restore();
}
function dApple(p) {
  g.save(); g.globalAlpha = clamp(p.life, 0, 1); g.translate(p.x, p.y); g.rotate(p.rot);
  C(0, -12, 12, '#ff3b3b', 4); line([0, -24, 3, -31], 3, '#6b3a1a'); C(-4, -16, 3, '#ff9a9a', 0);
  g.restore();
}
function dFish(f) {
  const x = f.x0 + f.d * 90 * f.t, y = f.y0 - Math.sin(f.t * Math.PI) * 90, ang = Math.atan2(-Math.cos(f.t * Math.PI) * 90 * Math.PI, f.d * 90);
  g.save(); g.translate(x, y); g.rotate(ang); if (f.d < 0) g.scale(1, -1);
  tri(-14, 0, -28, -10, -28, 10, f.c, 3); E(0, 0, 18, 10, f.c, 0, 3); C(8, -2, 3.5, '#fff', 0); C(9, -2, 1.8, '#2b2320', 0);
  g.restore();
}
function dRainbow(a) {
  const cx = (vx0 + vx1) / 2, cy = L.hz + 60, r0 = Math.min(560, (vx1 - vx0) * 0.42);
  g.save(); g.globalAlpha = a * 0.75;
  ['#ff5a5f', '#ff8a3d', '#ffd23f', '#3ccf5a', '#4f8dff', '#b57cff'].forEach((c, i) => { g.beginPath(); g.arc(cx, cy, r0 - i * 18, Math.PI, TAU); g.lineWidth = 19; g.strokeStyle = c; g.stroke(); });
  g.restore();
}
function render() {
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.lineJoin = 'round'; g.lineCap = 'round';
  const bell = Math.sin(night * Math.PI) * 0.75;
  const top = mixA(mixA('#4fb8ff', '#ff9a6a', bell * 0.35), '#24357e', night), bot = mixA(mixA('#c7efff', '#ffc27a', bell), '#5a5fb4', night);
  const sg = g.createLinearGradient(0, 0, 0, OY + L.hz * K); sg.addColorStop(0, rgb(top)); sg.addColorStop(1, rgb(bot));
  g.fillStyle = sg; g.fillRect(0, 0, W, H);
  g.setTransform(DPR * K, 0, 0, DPR * K, DPR * OX, DPR * OY);
  if (night > 0.05) for (const [i, st] of starsSky.entries()) { g.save(); g.globalAlpha = night * (0.55 + 0.45 * Math.sin(T * 2.5 + st.p)); g.translate(st.x, st.y); dStar4(st.s * (i % 5 ? 1 : 1.6), '#fff8c8'); g.restore(); }
  if (rainbow > 0) dRainbow(Math.min(1, rainbow / 1.2, (6 - rainbow) / 1));
  if (night < 0.999) { const [sx, sy] = sunPos(); dSun(sx, sy); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bgCv, 0, 0);
  g.setTransform(DPR * K, 0, 0, DPR * K, DPR * OX, DPR * OY);
  dBarn(); dTree(); dTractor();
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(fenceCv, 0, 0);
  g.setTransform(DPR * K, 0, 0, DPR * K, DPR * OX, DPR * OY);
  for (const f of flowers) dFlower(f);
  for (const p of apples) dApple(p);
  const list = [...animals.map(a => ({ y: a.id === 'galo' ? -1 : a.y, f: () => drawAnimal(a) })), { y: nest.y, f: () => dNest(nest) }, ...chicks.map(c => ({ y: c.y, f: () => dPinto(c) }))];
  list.sort((a, b) => a.y - b.y); for (const it of list) it.f();
  for (const f of fishes) dFish(f);
  butterflies.forEach(dButterfly);
  if (night > 0.01) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(22,26,78,${0.42 * night})`; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(DPR * K, 0, 0, DPR * K, DPR * OX, DPR * OY); }
  if (night > 0.01) { const [mx, my] = moonPos(); dMoon(mx, my, ease(night)); }
  if (night > 0.05) for (let i = 0; i < 12; i++) {
    const x = vx0 + rnd(i + 500) * (vx1 - vx0) + Math.sin(T * 0.6 + i) * 40, y = L.fence + 30 + rnd(i + 600) * (vy1 - L.fence - 60) + Math.sin(T * 0.9 + i * 2) * 25;
    const al = night * (0.35 + 0.65 * Math.max(0, Math.sin(T * 2 + i * 1.3)));
    const gr = g.createRadialGradient(x, y, 0, x, y, 18); gr.addColorStop(0, `rgba(230,255,140,${al})`); gr.addColorStop(1, 'rgba(230,255,140,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, 18, 0, TAU); g.fill(); C(x, y, 3.5, `rgba(250,255,200,${al})`, 0);
  }
  for (const c of clouds) dCloud(c);
  g.lineWidth = 4; g.strokeStyle = 'rgba(120,190,255,.9)';
  for (const d of drops) { g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - 2, d.y - 18); g.stroke(); }
  drawParts();
}
function frame(now) {
  if (!running) return;
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  try { update(dt); render(); } catch (e) { if (!frame.err) { frame.err = 1; console.error(e); } }
}

// ================= Tela, botões e ciclo =================
function resize() {
  W = innerWidth; H = innerHeight; DPR = Math.min(2, window.devicePixelRatio || 1);
  const nl = H > W * 1.05 ? 'port' : 'land';
  L = LAYOUTS[nl];
  K = Math.min(W / L.w, H / L.h); OX = (W - L.w * K) / 2; OY = (H - L.h * K) / 2;
  vx0 = -OX / K; vx1 = (W - OX) / K; vy0 = -OY / K; vy1 = (H - OY) / K;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  if (nl !== lname || !animals.length) { lname = nl; makeAnimals(); }
  else { starsSky = []; for (let i = 0; i < 46; i++) starsSky.push({ x: vx0 + rnd(i + 3) * (vx1 - vx0), y: vy0 + 10 + rnd(i + 90) * (L.hz - 150 - vy0), s: 3 + rnd(i + 7) * 5, p: rnd(i) * 6 }); }
  bake();
}
const STAR = '<svg viewBox="0 0 24 24"><path class="s" d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z"/></svg>';
function drawStars(popI = -1) {
  const el = root.querySelector('#fzStars');
  el.innerHTML = Array.from({ length: 5 }, () => STAR).join('');
  [...el.children].forEach((sv, i) => { if (i < stars) sv.querySelector('.s').classList.add('f'); if (i === popI) sv.classList.add('pop'); });
}
const CSS = `
#fz{position:fixed;inset:0;display:none;z-index:6;background:#4fb8ff;touch-action:none;overflow:hidden;-webkit-user-select:none;user-select:none}
body.app-fazendinha #fz{display:block}
body.app-fazendinha #hub{display:none}
#fz canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#fz .fzb{position:absolute;width:clamp(56px,14vmin,78px);height:clamp(56px,14vmin,78px);border-radius:50%;border:4px solid #fff;display:grid;place-items:center;box-shadow:0 6px 0 rgba(0,0,0,.2);touch-action:manipulation;z-index:2}
#fz .fzb svg{width:62%;height:62%;pointer-events:none}
#fz .fzb:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.2)}
#fzHome{top:calc(12px + env(safe-area-inset-top));left:calc(14px + env(safe-area-inset-left));background:#fff}
#fzMute{top:calc(12px + env(safe-area-inset-top));right:calc(14px + env(safe-area-inset-right));background:rgba(255,255,255,.9)}
#fz #fzEar{top:calc(10px + env(safe-area-inset-top));left:50%;margin-left:calc(clamp(68px,17vmin,96px) / -2);width:clamp(68px,17vmin,96px);height:clamp(68px,17vmin,96px);background:#b57cff}
#fz #fzEar.on{animation:fzpulse .9s ease-in-out infinite}
@keyframes fzpulse{50%{transform:scale(1.13)}}
#fzStars{position:absolute;z-index:2;top:calc(18px + env(safe-area-inset-top) + clamp(68px,17vmin,96px));left:50%;transform:translateX(-50%);display:flex;gap:3px;pointer-events:none}
#fzStars svg{width:clamp(20px,5vmin,30px);height:clamp(20px,5vmin,30px);overflow:visible}
#fzStars .s{fill:rgba(255,255,255,.5);stroke:#fff;stroke-width:1.6;stroke-linejoin:round}
#fzStars .s.f{fill:#ffd23f;stroke:#e59a00}
#fzStars svg.pop{animation:fzpop .55s}
@keyframes fzpop{40%{transform:scale(1.7) rotate(20deg)}}
`;
const ICON_HOME = '<svg viewBox="0 0 32 32"><path d="M4 15L16 5l12 10" fill="none" stroke="#e8524a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 14v13h16V14" fill="#ffefd0" stroke="#e8524a" stroke-width="3" stroke-linejoin="round"/><rect x="13" y="19" width="6" height="8" fill="#9b6a3c"/></svg>';
const ICON_MUTE = '<svg viewBox="0 0 32 32"><path d="M4 12h6l8-6v20l-8-6H4z" fill="#333"/><path class="wave" d="M22 11c2 1.5 3 3 3 5s-1 3.5-3 5" fill="none" stroke="#333" stroke-width="3" stroke-linecap="round"/><path class="xx" d="M21 12l8 8M29 12l-8 8" stroke="#333" stroke-width="3" stroke-linecap="round" style="display:none"/></svg>';
const ICON_EAR = '<svg viewBox="0 0 48 48"><path d="M12 21a12 12 0 0 1 24 0c0 6-4 8.5-6.5 11.5-2.5 3-2.5 8-8 9-4 .8-7-2-7-5" fill="#ffd9c0" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.5 21.5a5.5 5.5 0 0 1 11 0c0 3-2.5 4-3.5 5.5" fill="none" stroke="#e8926a" stroke-width="3" stroke-linecap="round"/><path d="M39.5 14a10 10 0 0 1 0 14M43.5 10a16 16 0 0 1 0 22" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';
function syncMuteIcon() {
  const b = root.querySelector('#fzMute');
  b.querySelector('.wave').style.display = muted ? 'none' : ''; b.querySelector('.xx').style.display = muted ? '' : 'none';
}
function build() {
  built = true;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  root = document.createElement('div'); root.id = 'fz';
  root.innerHTML = `<canvas></canvas><button class="fzb" id="fzHome" aria-label="Início">${ICON_HOME}</button><button class="fzb" id="fzEar" aria-label="Ouvir">${ICON_EAR}</button><div id="fzStars"></div><button class="fzb" id="fzMute" aria-label="Som">${ICON_MUTE}</button>`;
  document.body.appendChild(root);
  cv = root.querySelector('canvas'); g = cv.getContext('2d');
  cv.addEventListener('pointerdown', e => { e.preventDefault(); audio(); onTap(e.clientX, e.clientY); });
  for (const ev of ['touchend', 'click']) root.addEventListener(ev, () => audio(), { passive: true });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  const btn = (id, fn) => root.querySelector(id).addEventListener('click', e => { e.stopPropagation(); audio(); fn(); });
  btn('#fzHome', () => { SND.click(); const go = () => (window.Hub ? window.Hub.show() : close()); (window.wipe || (f => f()))(go); });
  btn('#fzEar', () => { idle = 0; startGuess(); });
  btn('#fzMute', () => {
    const m1 = document.getElementById('mute1');
    if (m1) { m1.click(); readMute(); }
    else { muted = !muted; if (bus) bus.gain.value = muted ? 0 : 0.85; }
    syncMuteIcon(); if (!muted) SND.click();
  });
  addEventListener('resize', () => { if (running) resize(); });
  document.addEventListener('visibilitychange', () => {
    if (!running) return;
    if (document.hidden) { cancelAnimationFrame(raf); if (ac) ac.suspend().catch(() => {}); }
    else { last = performance.now(); raf = requestAnimationFrame(frame); }
  });
  drawStars();
}
function open() {
  if (!built) build();
  document.body.classList.add('app-fazendinha');
  readMute(); syncMuteIcon();
  resize();
  running = true; cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame);
  if (ac && ac.state !== 'running') ac.resume().catch(() => {});
}
function close() {
  if (!built) return;
  running = false; cancelAnimationFrame(raf);
  document.body.classList.remove('app-fazendinha');
  guess = null; root.querySelector('#fzEar').classList.remove('on');
  if (ac && ac.state === 'running') ac.suspend().catch(() => {});
}
// O toque no ícone da fazendinha já destrava o som (no iPhone o som só liga dentro de um toque).
for (const ev of ['click', 'touchend']) document.addEventListener(ev, e => { if (e.target && e.target.closest && e.target.closest('[data-g="fazendinha"]')) audio(); }, true);
window.Fazendinha = { open, close, _test: { onTap, update, render, get animals() { return animals; }, get state() { return { night, nightTarget, stars, guess, chicks: chicks.length, eggs: nest.eggs.length, flowers: flowers.length, tractor: tractor.mode, rainbow, parts: parts.length }; }, toXY: (x, y) => [OX + x * K, OY + y * K], get L() { return L; }, tractor, get clouds() { return clouds; } } };
})();
