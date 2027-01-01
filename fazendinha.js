// Fazendinha: minijogo da Aventura do Arthas, agora com vários cenários.
// Primeiro uma tela de escolha (quadros grandes, sem texto): fazenda, selva, savana, deserto, pântano, fundo do mar e gelo.
// Em cada cenário, tocar num bicho faz ele pular e fazer o seu som (sons gerados na hora, sem arquivos).
// Extras: dia e noite (toque no sol ou na lua), nuvem que chove flores (ou neve), arco-íris, peixinho no lago,
// frutas nas árvores, enfeites que reagem ao toque (celeiro, trator, ovos, cactos, baú do tesouro, iglu) e
// o jogo da orelha (a orelha toca o som de um bicho e a criança acha quem fez). Sem textos, sem perder.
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
    setTimeout(() => loadAllRec(SCENE_ORDER.map(k => SCENES[k].thumb)), 50);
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



// ================= Gravações reais (pasta sons/, domínio público ou licenças livres; créditos no LICENSE.txt) =================
// Cada bicho com gravação toca o arquivo; se o arquivo não carregar (sem internet na primeira vez), toca o som gerado.
const REC = ['baleia', 'cachorro', 'cavalo', 'elefante', 'feneco', 'galo', 'garca', 'gato', 'jacare', 'leao', 'ovelha', 'pato', 'porco', 'sapo', 'tigre', 'urso', 'vaca'];
const recBuf = {}, recTry = {};
function loadRec(id) {
  if (!ac || recBuf[id] || recTry[id] || !REC.includes(id) || !window.fetch) return;
  recTry[id] = 1;
  fetch('sons/' + id + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
    .then(b => new Promise((ok, no) => { const p = ac.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }))
    .then(buf => { recBuf[id] = buf; }).catch(() => { setTimeout(() => { recTry[id] = 0; }, 20000); });
}
function loadAllRec(first) { for (const id of first || []) loadRec(id); for (const id of REC) loadRec(id); }
// Toca o som do bicho e diz quanto tempo dura.
function say(id) {
  const b = recBuf[id];
  if (b && ac && !muted) {
    const src = ac.createBufferSource(), gn = ac.createGain();
    src.buffer = b; src.playbackRate.value = rr(0.96, 1.04); gn.gain.value = 0.9 * vq;
    src.connect(gn); gn.connect(bus); src.start(ac.currentTime + 0.01);
    return b.duration / src.playbackRate.value;
  }
  loadRec(id);
  SND[id]();
  return null;
}

// Sons dos bichos dos outros cenários.
Object.assign(SND, {
  macaco() {
    [0, 0.14, 0.28, 0.42].forEach((at, i) => voice({ at, type: 'sawtooth', dur: 0.12, a: 0.01, r: 0.06, vol: 0.32, f: [[0, 300 + i * 60], [0.12, 470 + i * 70]], filt: [{ type: 'bandpass', f: 900, q: 3 }] }));
    for (const at of [0.62, 0.84]) voice({ at, type: 'sawtooth', dur: 0.17, a: 0.01, r: 0.08, vol: 0.24, f: [[0, 900], [0.08, 1450], [0.17, 1100]], filt: [{ type: 'bandpass', f: 2000, q: 2 }] });
  },
  elefante() {
    voice({ type: 'sawtooth', dur: 1.25, a: 0.06, r: 0.4, vol: 0.34, f: [[0, 380], [0.15, 720], [0.8, 650], [1.25, 420]], vib: [7, 25], trem: [7, 0.3], filt: [{ type: 'bandpass', f: 1200, q: 1.5 }] });
    voice({ noise: true, dur: 1.1, a: 0.08, r: 0.4, vol: 0.08, filt: [{ type: 'bandpass', f: 2200, q: 2 }] });
  },
  tigre() {
    voice({ noise: true, dur: 1.3, a: 0.08, r: 0.5, vol: 0.42, trem: [25, 0.8], filt: [{ type: 'lowpass', f: [[0, 300], [0.3, 1400], [1.3, 400]], q: 1.5 }] });
    voice({ type: 'sawtooth', dur: 1.3, a: 0.08, r: 0.5, vol: 0.34, f: [[0, 110], [0.3, 160], [1.3, 80]], trem: [25, 0.7], filt: [{ type: 'lowpass', f: 700, q: 3 }] });
  },
  leao() {
    voice({ noise: true, dur: 1.6, a: 0.1, r: 0.6, vol: 0.45, trem: [20, 0.85], filt: [{ type: 'lowpass', f: [[0, 250], [0.35, 1100], [1.6, 300]], q: 1.5 }] });
    voice({ type: 'sawtooth', dur: 1.6, a: 0.1, r: 0.6, vol: 0.4, f: [[0, 85], [0.35, 140], [1.6, 65]], trem: [20, 0.7], filt: [{ type: 'lowpass', f: 600, q: 3 }] });
  },
  papagaio() {
    for (const at of [0, 0.22]) voice({ at, type: 'sawtooth', dur: 0.16, a: 0.01, r: 0.07, vol: 0.24, f: [[0, 1100], [0.14, 1700]], filt: [{ type: 'bandpass', f: 2200, q: 2 }] });
    voice({ at: 0.5, type: 'sine', dur: 0.35, a: 0.02, r: 0.15, vol: 0.18, f: [[0, 1800], [0.15, 2700], [0.35, 2000]] });
  },
  tucano() { for (const at of [0, 0.22, 0.44]) voice({ at, type: 'square', dur: 0.15, a: 0.01, r: 0.06, vol: 0.28, f: [[0, 430], [0.15, 380]], trem: [35, 0.9], filt: [{ type: 'bandpass', f: 900, q: 3 }] }); },
  cobra() { voice({ noise: true, dur: 1.0, a: 0.06, r: 0.3, vol: 0.28, trem: [6, 0.4], filt: [{ type: 'highpass', f: 3500 }] }); },
  cascavel() { voice({ noise: true, dur: 1.0, a: 0.03, r: 0.3, vol: 0.34, trem: [42, 1], filt: [{ type: 'bandpass', f: 5500, q: 2 }] }); },
  girafa() {
    voice({ noise: true, dur: 0.2, a: 0.01, vol: 0.25, filt: [{ type: 'lowpass', f: 700 }] });
    voice({ at: 0.2, type: 'sine', dur: 0.8, a: 0.08, r: 0.3, vol: 0.38, f: [[0, 120], [0.4, 135], [0.8, 100]], trem: [12, 0.35] });
  },
  zebra() {
    [0, 0.18, 0.36, 0.54].forEach((at, i) => {
      voice({ at, type: 'sawtooth', dur: 0.14, a: 0.01, r: 0.06, vol: 0.3, f: i % 2 ? [[0, 900], [0.14, 600]] : [[0, 650], [0.14, 1000]], filt: [{ type: 'bandpass', f: 1400, q: 1.5 }] });
      voice({ at, noise: true, dur: 0.08, a: 0.005, vol: 0.12, filt: [{ type: 'bandpass', f: 1800 }] });
    });
  },
  hipopotamo() { for (const at of [0, 0.3, 0.6]) voice({ at, type: 'sawtooth', dur: 0.25, a: 0.02, r: 0.1, vol: 0.5, f: [[0, 140], [0.25, 105]], trem: [20, 0.5], filt: [{ type: 'bandpass', f: 450, q: 2 }] }); },
  avestruz() {
    for (const at of [0, 0.45]) voice({ at, type: 'sine', dur: 0.32, a: 0.04, r: 0.15, vol: 0.55, f: [[0, 82], [0.32, 62]] });
    voice({ at: 0.9, noise: true, dur: 0.25, a: 0.02, vol: 0.15, filt: [{ type: 'lowpass', f: 500 }] });
  },
  rinoceronte() {
    voice({ noise: true, dur: 0.4, a: 0.02, r: 0.2, vol: 0.38, trem: [20, 0.8], filt: [{ type: 'lowpass', f: 600 }] });
    voice({ at: 0.35, type: 'sawtooth', dur: 0.65, a: 0.05, r: 0.25, vol: 0.4, f: [[0, 95], [0.65, 75]], trem: [16, 0.5], filt: [{ type: 'lowpass', f: 450, q: 2 }] });
  },
  camelo() {
    voice({ type: 'sawtooth', dur: 1.35, a: 0.08, r: 0.4, vol: 0.34, f: [[0, 170], [0.4, 225], [1.35, 140]], trem: [14, 0.6], formants: [[500, 6, 1], [1100, 8, 0.6]] });
  },
  suricato() { for (const at of [0, 0.12, 0.24, 0.36]) voice({ at, type: 'sine', dur: 0.07, a: 0.005, r: 0.03, vol: 0.2, f: [[0, 1800], [0.07, 2700]] }); },
  feneco() { for (const at of [0, 0.18, 0.36]) voice({ at, type: 'sawtooth', dur: 0.12, a: 0.005, r: 0.05, vol: 0.24, f: [[0, 900], [0.05, 1300], [0.12, 1000]], filt: [{ type: 'bandpass', f: 1500, q: 1.5 }] }); },
  lagarto() {
    for (const at of [0, 0.08, 0.16, 0.24]) voice({ at, noise: true, dur: 0.03, a: 0.002, r: 0.02, vol: 0.3, filt: [{ type: 'highpass', f: 3000 }] });
    voice({ at: 0.32, type: 'sine', dur: 0.14, a: 0.005, vol: 0.14, f: [[0, 1400], [0.14, 2200]] });
  },
  jacare() {
    voice({ type: 'sawtooth', dur: 1.0, a: 0.08, r: 0.3, vol: 0.55, f: [[0, 62], [1.0, 52]], trem: [18, 0.8], filt: [{ type: 'lowpass', f: 320, q: 4 }] });
    voice({ at: 1.02, noise: true, dur: 0.06, a: 0.002, r: 0.04, vol: 0.4, filt: [{ type: 'highpass', f: 1800 }] });
    voice({ at: 1.02, type: 'triangle', dur: 0.08, a: 0.002, vol: 0.3, f: [[0, 500], [0.08, 200]] });
  },
  garca() {
    voice({ type: 'sawtooth', dur: 0.5, a: 0.02, r: 0.2, vol: 0.38, f: [[0, 290], [0.5, 240]], trem: [40, 0.6], filt: [{ type: 'bandpass', f: 900, q: 2 }] });
    voice({ noise: true, dur: 0.4, a: 0.02, vol: 0.08, filt: [{ type: 'bandpass', f: 1500 }] });
  },
  tartaruga() { tn(988, 0, 0.18, 'triangle', 0.22); tn(1319, 0.14, 0.25, 'triangle', 0.2); voice({ at: 0.32, type: 'sine', dur: 0.12, a: 0.004, vol: 0.2, f: [[0, 300], [0.12, 800]] }); },
  libelula() { voice({ type: 'sawtooth', dur: 0.8, a: 0.05, r: 0.25, vol: 0.2, f: [[0, 150], [0.3, 190], [0.8, 160]], trem: [60, 0.6], filt: [{ type: 'bandpass', f: 700, q: 2 }] }); },
  capivara() {
    for (const at of [0, 0.1, 0.2]) voice({ at, type: 'sine', dur: 0.08, a: 0.005, r: 0.04, vol: 0.16, f: [[0, 950], [0.08, 700]] });
    voice({ at: 0.32, type: 'square', dur: 0.5, a: 0.05, r: 0.2, vol: 0.14, f: 62, trem: [25, 0.9], filt: [{ type: 'lowpass', f: 320 }] });
  },
  peixe() { for (const at of [0, 0.14, 0.28]) voice({ at, type: 'sine', dur: 0.1, a: 0.004, r: 0.05, vol: 0.26, f: [[0, 300], [0.1, 950]] }); },
  baleia() {
    const f = [[0, 320], [0.5, 620], [1.2, 450], [1.9, 260]];
    voice({ type: 'sine', dur: 1.9, a: 0.3, r: 0.5, vol: 0.38, f, vib: [5, 12] });
    voice({ type: 'triangle', dur: 1.9, a: 0.3, r: 0.5, vol: 0.12, f: f.map(([t, v]) => [t, v / 2]) });
  },
  golfinho() {
    for (let i = 0; i < 6; i++) voice({ at: i * 0.05, noise: true, dur: 0.02, a: 0.002, r: 0.01, vol: 0.25, filt: [{ type: 'highpass', f: 4000 }] });
    voice({ at: 0.35, type: 'sine', dur: 0.7, a: 0.02, r: 0.2, vol: 0.15, f: [[0, 3000], [0.2, 5200], [0.5, 3500], [0.7, 4800]] });
  },
  polvo() { voice({ type: 'sine', dur: 0.5, a: 0.02, r: 0.2, vol: 0.35, f: [[0, 260], [0.5, 90]], trem: [18, 0.6] }); SND.peixe(); },
  caranguejo() { for (const at of [0, 0.12, 0.24, 0.36]) voice({ at, noise: true, dur: 0.03, a: 0.002, r: 0.02, vol: 0.34, filt: [{ type: 'bandpass', f: 3500, q: 2 }] }); SND.toc(); },
  aguaviva() { [1568, 2093, 2637, 3136].forEach((n, i) => tn(n, i * 0.12, 0.4, 'triangle', 0.1)); voice({ type: 'sine', dur: 0.8, a: 0.1, r: 0.4, vol: 0.06, f: [[0, 800], [0.8, 1600]] }); },
  pinguim() { for (const at of [0, 0.24]) voice({ at, type: 'sawtooth', dur: 0.19, a: 0.01, r: 0.07, vol: 0.34, f: [[0, 620], [0.19, 500]], trem: [30, 0.5], filt: [{ type: 'bandpass', f: 1200, q: 4 }] }); },
  urso() {
    voice({ type: 'sawtooth', dur: 1.2, a: 0.08, r: 0.4, vol: 0.45, f: [[0, 95], [0.4, 125], [1.2, 80]], trem: [22, 0.7], filt: [{ type: 'lowpass', f: 600, q: 3 }] });
    voice({ noise: true, dur: 1.1, a: 0.08, r: 0.4, vol: 0.2, trem: [22, 0.8], filt: [{ type: 'lowpass', f: 800 }] });
  },
  foca() {
    for (const at of [0, 0.32]) voice({ at, type: 'sawtooth', dur: 0.2, a: 0.01, r: 0.08, vol: 0.45, f: [[0, 400], [0.05, 570], [0.2, 350]], filt: [{ type: 'bandpass', f: 900, q: 2 }] });
    for (const at of [0.6, 0.72]) voice({ at, noise: true, dur: 0.04, a: 0.002, r: 0.03, vol: 0.3, filt: [{ type: 'bandpass', f: 1500 }] });
  },
  morsa() { voice({ type: 'sawtooth', dur: 1.2, a: 0.08, r: 0.4, vol: 0.45, f: [[0, 100], [0.5, 110], [1.2, 82]], trem: [10, 0.5], formants: [[400, 5, 1], [900, 7, 0.5]] }); },
  boing() { voice({ type: 'sine', dur: 0.35, a: 0.005, r: 0.2, vol: 0.32, f: [[0, 180], [0.35, 720]] }); voice({ type: 'triangle', dur: 0.3, a: 0.005, vol: 0.1, f: [[0, 360], [0.3, 1200]] }); },
  tesouro() { SND.rangido(); [1047, 1319, 1568, 2093].forEach((n, i) => tn(n, 0.2 + i * 0.08, 0.35, 'triangle', 0.16)); },
  bolhas() { for (let i = 0; i < 4; i++) voice({ at: i * 0.07 + Math.random() * 0.03, type: 'sine', dur: 0.08, a: 0.004, r: 0.04, vol: 0.14, f: [[0, rr(300, 500)], [0.08, rr(900, 1400)]] }); },
  vento() { voice({ noise: true, dur: 2.2, a: 0.8, r: 0.8, vol: 0.05, filt: [{ type: 'bandpass', f: [[0, 400], [1.1, 700], [2.2, 350]], q: 2 }] }); },
  araraLonge() { voice({ type: 'sine', dur: 0.25, a: 0.02, r: 0.1, vol: 0.05, f: [[0, 1400], [0.12, 2200], [0.25, 1600]] }); voice({ at: 0.3, type: 'sine', dur: 0.25, a: 0.02, r: 0.1, vol: 0.05, f: [[0, 1600], [0.25, 2400]] }); },
  sapoLonge() { for (const at of [0, 0.4]) voice({ at, type: 'square', dur: 0.2, a: 0.02, r: 0.08, vol: 0.05, f: 130, trem: [30, 1], filt: [{ type: 'lowpass', f: 700 }] }); },
});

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
function dCavalo(s, c = HORSE) {
  const mane = c.mane, body = c.body;
  g.save(); g.translate(-86, -128); g.rotate(Math.sin(T * 1.7 + s.ph) * 0.15 + (s.happy ? Math.sin(T * 10) * 0.2 : 0));
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-30, 10, -40, 60, -22, 96); g.lineWidth = 26; g.strokeStyle = OL; g.stroke(); g.lineWidth = 18; g.strokeStyle = mane; g.stroke(); g.restore();
  const stripes = (x0, y0, x1, y1, n, lw) => { g.lineWidth = lw; g.strokeStyle = '#2b2320'; for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; g.beginPath(); g.moveTo(x - 12, y - 4); g.lineTo(x + 12, y + 4); g.stroke(); } };
  for (const x of [-62, 44]) { leg(x, -104, 20, 104, c.shade, '#3a2a1f', 14); if (c.stripes) { g.save(); rrp(x - 10, -104, 20, 90, 8); g.clip(); stripes(x, -100, x, -20, 5, 6); g.restore(); } }
  for (const x of [-40, 66]) { leg(x, -104, 20, 104, body, '#3a2a1f', 14); if (c.sock) R(x - 10, -32, 20, 18, 5, c.sock, 3); if (c.stripes) { g.save(); rrp(x - 10, -104, 20, 90, 8); g.clip(); stripes(x, -100, x, -20, 5, 6); g.restore(); } }
  E(0, -120, 88, 42, body);
  if (c.stripes) { g.save(); g.beginPath(); g.ellipse(0, -120, 86, 40, 0, 0, TAU); g.clip(); g.lineWidth = 9; g.strokeStyle = '#2b2320'; for (let x = -76; x <= 70; x += 20) { g.beginPath(); g.moveTo(x, -164); g.quadraticCurveTo(x + 12, -130, x - 4, -96); g.stroke(); } g.restore(); }
  g.beginPath(); g.moveTo(42, -146); g.quadraticCurveTo(70, -196, 96, -228); g.lineTo(128, -206); g.quadraticCurveTo(108, -150, 96, -102); g.closePath(); fs(body);
  if (c.stripes) { g.save(); g.beginPath(); g.moveTo(42, -146); g.quadraticCurveTo(70, -196, 96, -228); g.lineTo(128, -206); g.quadraticCurveTo(108, -150, 96, -102); g.closePath(); g.clip(); g.lineWidth = 8; g.strokeStyle = '#2b2320'; for (let k = 0; k < 6; k++) { const y = -120 - k * 18; g.beginPath(); g.moveTo(40, y + 20); g.lineTo(140, y - 10); g.stroke(); } g.restore(); }
  g.beginPath(); g.moveTo(44, -150); g.quadraticCurveTo(70, -198, 98, -232); g.lineWidth = 22; g.strokeStyle = OL; g.stroke(); g.lineWidth = 15; g.strokeStyle = mane; g.stroke();
  g.save(); g.translate(114, -214); g.rotate(-0.1 - 0.35 * s.talkA + Math.sin(T * 1.2 + s.ph) * 0.04);
  tri(-18, -20, -25, -52, -5, -28, body, 4); tri(18, -20, 25, -52, 5, -28, body, 4);
  E(0, 0, 26, 32, body);
  if (c.stripes) { g.lineWidth = 5; g.strokeStyle = '#2b2320'; for (const y of [-18, -8, 2]) { g.beginPath(); g.moveTo(-22, y); g.quadraticCurveTo(0, y + 6, 22, y); g.stroke(); } }
  E(0, 36, 22, 22, c.muzzle);
  E(0, -28, 13, 10, mane, 0, 4);
  E(-8, 42, 3, 5, '#4a3020', 0, 0); E(8, 42, 3, 5, '#4a3020', 0, 0);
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



// ================= Bichos da selva, savana, deserto, pântano, mar e gelo =================
function arm(x0, y0, x1, y1, col, hand) { line([x0, y0, x1, y1], 15, OL); line([x0, y0, x1, y1], 9, col); C(x1, y1, 8, hand, 3); }
function dMacaco(s) {
  const fur = '#8b5a2b', face = '#f1c99a';
  g.beginPath(); g.moveTo(-26, -20); g.bezierCurveTo(-74, -10, -84, -70, -56, -84); g.bezierCurveTo(-40, -92, -36, -70, -50, -70 + Math.sin(T * 2 + s.ph) * 4);
  g.lineWidth = 13; g.strokeStyle = OL; g.stroke(); g.lineWidth = 7; g.strokeStyle = fur; g.stroke();
  E(0, -50, 34, 42, fur); E(4, -46, 20, 28, face, 0, 0);
  E(-20, -8, 20, 10, fur, 0, 4); E(24, -8, 20, 10, fur, 0, 4); E(-30, -4, 9, 6, face, 0, 3); E(36, -4, 9, 6, face, 0, 3);
  const up = s.talkA;
  arm(-24, -70, -24 - 16 * up, -22 - 100 * up, fur, face); arm(28, -70, 30 + 16 * up, -22 - 100 * up, fur, face);
  g.save(); g.translate(4, -112); g.rotate(Math.sin(T * 1.5 + s.ph) * 0.08 - 0.1 * up);
  C(-34, -2, 13, fur, 4); C(34, -2, 13, fur, 4); C(-34, -2, 7, face, 0); C(34, -2, 7, face, 0);
  C(0, 0, 32, fur);
  E(-10, -6, 12, 12, face, 0, 0); E(10, -6, 12, 12, face, 0, 0); E(0, 10, 22, 16, face, 0, 0);
  eye(-10, -6, 6, s); eye(10, -6, 6, s);
  C(-4, 6, 2, OL, 0); C(4, 6, 2, OL, 0);
  if (s.mouth > 0.05) E(0, 17, 8, 3 + 8 * s.mouth, '#7a2d3e', 0, 3); else smile(0, 16, 8, 3);
  g.restore();
}
function dElefante(s) {
  const m = '#9aa3b5', sh = '#8790a4', ear = '#8a93a8';
  line([-96, -112, -108, -70], 5, OL); E(-109, -66, 5, 8, '#555', 0, 0);
  leg(-64, -70, 30, 70, sh, '#eef0f5', 10); leg(40, -70, 30, 70, sh, '#eef0f5', 10);
  leg(-40, -70, 30, 70, m, '#eef0f5', 10); leg(64, -70, 30, 70, m, '#eef0f5', 10);
  E(0, -112, 100, 64, m);
  g.save(); g.translate(92, -140); g.rotate(-0.12 * s.talkA);
  const fl = 1 + Math.sin(T * 3 + s.ph) * 0.06 + s.talkA * 0.1;
  g.save(); g.translate(-20, 0); g.scale(fl, 1); E(0, 0, 44, 54, ear, -0.2); E(-2, 2, 30, 40, '#f4b6c8', -0.2, 0); g.restore();
  C(12, -4, 42, m);
  const k = s.talkA, cx = 60 + 20 * k, cy = 42 - 40 * k, ex = 54 + 26 * k, ey = 88 - 134 * k;
  g.beginPath(); g.moveTo(32, 12); g.quadraticCurveTo(cx, cy, ex, ey); g.lineWidth = 30; g.strokeStyle = OL; g.stroke(); g.lineWidth = 22; g.strokeStyle = m; g.stroke();
  E(ex, ey, 11, 7, m, k * -1.2, 4);
  E(34, 24, 13, 5, '#fffbef', 0.5, 3);
  eye(18, -12, 7, s); E(30, 4, 7, 4, '#f4b6c8', 0, 0);
  g.restore();
}
const FELINE = {
  tigre: { body: '#ff9a3c', dark: '#2b2320', belly: '#fff3e0', stripes: true },
  leao: { body: '#e8b04a', dark: '#8a5a20', belly: '#fff0c8', mane: '#b8652a' },
};
function dFelino(s, c) {
  const sw = Math.sin(T * 1.6 + s.ph) * 0.2 + (s.happy ? Math.sin(T * 9) * 0.2 : 0);
  g.save(); g.translate(-84, -96); g.rotate(sw);
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-30, -10, -40, -50, -26, -70); g.lineWidth = 13; g.strokeStyle = OL; g.stroke(); g.lineWidth = 7; g.strokeStyle = c.body; g.stroke();
  E(-26, -74, 9, 11, c.mane || c.dark, 0, 3); g.restore();
  const dkc = mix(c.body, '#000000', 0.12);
  for (const [x, col] of [[-60, dkc], [42, dkc], [-38, c.body], [64, c.body]]) leg(x, -60, 24, 60, col, c.belly, 10);
  E(0, -88, 88, 40, c.body);
  if (c.stripes) {
    g.save(); g.beginPath(); g.ellipse(0, -88, 86, 38, 0, 0, TAU); g.clip();
    g.lineWidth = 8; g.strokeStyle = c.dark;
    for (let x = -70; x <= 60; x += 24) { g.beginPath(); g.moveTo(x, -128); g.quadraticCurveTo(x + 10, -104, x - 2, -82); g.stroke(); }
    g.restore();
  }
  E(10, -64, 50, 12, c.belly, 0, 0);
  g.save(); g.translate(90, -112); g.rotate(Math.sin(T * 1.2 + s.ph) * 0.05 - 0.2 * s.talkA);
  if (c.mane) { const m = []; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; m.push([Math.cos(a) * 46, Math.sin(a) * 46 + 4, 20]); } blob(m, c.mane, 9); }
  C(-26, -30, 12, c.body, 4); C(26, -30, 12, c.body, 4); C(-26, -30, 6, c.dark, 0); C(26, -30, 6, c.dark, 0);
  C(0, 0, 38, c.body);
  if (c.stripes) { g.lineWidth = 5; g.strokeStyle = c.dark; for (const x of [-10, 0, 10]) { g.beginPath(); g.moveTo(x, -36); g.lineTo(x * 0.6, -22); g.stroke(); } for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 36, -6); g.lineTo(d * 24, -2); g.stroke(); } }
  E(-15, 15, 17, 13, c.belly, 0, 0); E(15, 15, 17, 13, c.belly, 0, 0);
  tri(-7, 6, 7, 6, 0, 13, '#ff7a9a', 3);
  eye(-14, -8, 8, s, '#c8860a'); eye(14, -8, 8, s, '#c8860a');
  if (s.mouth > 0.05) { E(0, 26, 14, 4 + 12 * s.mouth, '#7a2d3e', 0, 3); tri(-8, 22, -4, 22, -6, 28, '#fff', 0); tri(4, 22, 8, 22, 6, 28, '#fff', 0); }
  else smile(0, 24, 8, 3);
  g.lineWidth = 2; g.strokeStyle = '#5a3a2a';
  for (const d of [-1, 1]) for (const k of [-1, 1]) { g.beginPath(); g.moveTo(d * 18, 16 + k * 3); g.lineTo(d * 46, 12 + k * 7); g.stroke(); }
  g.restore();
}
function dPapagaio(s) {
  g.beginPath(); g.moveTo(-8, -14); g.lineTo(-26, 52); g.lineTo(-10, 48); g.lineTo(4, -12); g.closePath(); fs('#ff3b3b', 4);
  g.beginPath(); g.moveTo(-10, -14); g.lineTo(-34, 38); g.lineTo(-22, 42); g.closePath(); fs('#2f6bd1', 4);
  line([-6, -4, -8, 0], 4, '#6b6b78'); line([6, -4, 6, 0], 4, '#6b6b78');
  E(0, -34, 20, 32, '#ff3b3b', -0.2);
  g.save(); g.translate(-6, -32); g.rotate(-0.2 - s.talkA * 0.8 * Math.abs(Math.sin(T * 14))); E(0, 0, 13, 26, '#2f6bd1', 0, 4); E(2, -8, 9, 9, '#ffd23f', 0, 0); g.restore();
  g.save(); g.translate(6, -66); g.rotate(-0.2 * s.talkA);
  C(0, 0, 17, '#ff3b3b');
  E(6, 0, 9, 10, '#fff', 0, 0);
  g.save(); g.translate(14, 6); g.rotate(0.4 * s.mouth); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(10, 2, 8, 9); g.quadraticCurveTo(2, 6, 0, 0); fs('#3a3432', 2.5); g.restore();
  g.beginPath(); g.moveTo(13, -7); g.quadraticCurveTo(30, -6, 24, 13); g.quadraticCurveTo(19, 5, 13, 6); g.closePath(); fs('#3a3432', 3);
  eye(5, -4, 4.5, s);
  g.restore();
}
function dTucano(s) {
  R(-16, -20, 14, 34, 6, '#2b2b33', 3);
  line([-5, -4, -6, 0], 4, '#5ab0ff'); line([6, -4, 6, 0], 4, '#5ab0ff');
  E(0, -34, 22, 32, '#2b2b33');
  E(10, -52, 12, 14, '#fff6d0', 0, 0);
  g.save(); g.translate(8, -64); g.rotate(-0.15 * s.talkA);
  C(0, 0, 16, '#2b2b33');
  C(4, -3, 7, '#5ab0ff', 0); eye(4, -3, 4.5, s);
  g.save(); g.translate(12, 4); g.rotate(0.35 * s.mouth); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(30, 6, 46, 2); g.quadraticCurveTo(30, 12, 0, 6); g.closePath(); fs('#ff9a1f', 3); g.restore();
  g.beginPath(); g.moveTo(12, -10); g.quadraticCurveTo(50, -18, 60, 2); g.quadraticCurveTo(40, 6, 12, 4); g.closePath(); fs('#ff9a1f', 3.5);
  g.beginPath(); g.moveTo(50, -8); g.quadraticCurveTo(58, -4, 60, 2); g.quadraticCurveTo(54, 3, 50, 3); g.closePath(); fs('#2b2320', 0);
  line([16, -9, 48, -12], 3, '#ff3b3b');
  g.restore();
}
const SNAKE = { cobra: { body: '#5cc24a', spot: '#3f9e35', belly: '#e8f59a' }, cascavel: { body: '#d9a860', spot: '#8a5a2a', belly: '#f3e0b0', rattle: true } };
function dCobra(s, c) {
  if (c.rattle) {
    g.save(); g.translate(-44, -12); g.rotate(-0.9 + Math.sin(T * 50) * 0.15 * (s.talkA > 0 ? 1 : 0.2));
    for (let i = 0; i < 4; i++) E(0, -i * 9, 7 - i * 0.5, 6, '#f3e0b0', 0, 3);
    g.restore();
  }
  E(0, -14, 48, 16, c.body); E(0, -30, 38, 14, c.body); E(0, -44, 26, 12, c.body);
  for (const [x, y] of [[-30, -14], [0, -8], [28, -16], [-18, -30], [16, -32], [-6, -46]]) E(x, y, 6, 4, c.spot, 0, 0);
  g.beginPath(); g.moveTo(8, -48); g.quadraticCurveTo(34, -70, 24, -92); g.lineWidth = 20; g.strokeStyle = OL; g.stroke(); g.lineWidth = 13; g.strokeStyle = c.body; g.stroke();
  g.save(); g.translate(26, -100); g.rotate(Math.sin(T * 2 + s.ph) * 0.1);
  const fl = s.talkA > 0 || Math.sin(T * 3 + s.ph) > 0.8;
  if (fl) { line([20, 6, 34, 8], 3, '#ff3b5a'); line([34, 8, 40, 4], 2.5, '#ff3b5a'); line([34, 8, 40, 12], 2.5, '#ff3b5a'); }
  E(6, 0, 21, 15, c.body);
  eye(0, -5, 5.5, s); eye(14, -5, 5.5, s);
  E(8, 7, 10, 3, c.belly, 0, 0);
  if (s.mouth > 0.05) mouthO(14, 6, 6, 4, s);
  g.restore();
}
function dGirafa(s) {
  const y = '#f2c14e', sp = '#b8652a';
  line([-64, -148, -76, -108], 5, OL); E(-77, -104, 5, 8, '#5a3420', 0, 0);
  for (const [x, c] of [[-48, '#dca640'], [36, '#dca640'], [-30, y], [54, y]]) leg(x, -132, 16, 132, c, '#5a3420', 12);
  g.beginPath(); g.moveTo(34, -162); g.lineTo(70, -302); g.lineTo(100, -292); g.lineTo(72, -140); g.closePath(); fs(y);
  line([38, -168, 72, -300], 6, '#a8652a');
  E(0, -150, 72, 36, y);
  g.save(); g.beginPath(); g.ellipse(0, -150, 70, 34, 0, 0, TAU); g.moveTo(34, -162); g.lineTo(70, -302); g.lineTo(100, -292); g.lineTo(72, -140); g.closePath(); g.clip();
  for (const [x, yy, r] of [[-40, -160, 12], [-10, -140, 14], [20, -165, 11], [45, -140, 10], [-50, -132, 9], [62, -190, 9], [74, -230, 8], [84, -262, 7], [10, -124, 9]]) E(x, yy, r, r * 0.8, sp, 0.3, 0);
  g.restore();
  g.save(); g.translate(88, -312); g.rotate(Math.sin(T * 1 + s.ph) * 0.06 - 0.15 * s.talkA);
  line([-8, -20, -10, -40], 5, '#b8652a'); line([8, -20, 10, -40], 5, '#b8652a'); C(-10, -42, 5, '#8a4a1a', 2); C(10, -42, 5, '#8a4a1a', 2);
  E(-22, -12, 12, 6, y, -0.4, 4); E(22, -12, 12, 6, y, 0.4, 4);
  E(0, 0, 20, 26, y); E(0, 18, 16, 14, '#f7dca0', 0, 3);
  C(-5, 16, 2, OL, 0); C(5, 16, 2, OL, 0);
  eye(-9, -6, 6, s); eye(9, -6, 6, s);
  if (s.mouth > 0.05) mouthO(0, 27, 6, 5, s); else smile(0, 26, 6, 3);
  g.restore();
}
function dHipopotamo(s) {
  const m = '#9a8fb8', lt = '#b3a8cf';
  for (const [x, c] of [[-56, '#8a80a8'], [40, '#8a80a8'], [-36, m], [58, m]]) leg(x, -44, 28, 44, c, '#7a7096', 8);
  E(0, -74, 96, 56, m);
  g.save(); g.translate(86, -86); g.rotate(-0.1 * s.talkA);
  E(-14, -42, 7, 10, m, -0.3, 4); E(12, -46, 7, 10, m, 0.3, 4);
  const op = s.mouth;
  if (op > 0.05) { E(34, 24, 38, 6 + 24 * op, '#ff7a9a', 0, 4); R(14, 16 - 8 * op, 8, 12, 3, '#fff', 2); R(50, 16 - 8 * op, 8, 12, 3, '#fff', 2); }
  g.save(); g.rotate(-0.35 * op);
  E(14, -6, 44, 36, m); E(40, 8, 30, 24, lt);
  E(48, -8, 4, 3, '#5a4f7a', 0, 0); E(60, -4, 4, 3, '#5a4f7a', 0, 0);
  C(-4, -34, 11, m, 4); C(20, -36, 11, m, 4); eye(-4, -36, 6, s); eye(20, -38, 6, s);
  E(-10, 0, 8, 5, '#ff9fb8', 0, 0);
  g.restore();
  g.restore();
}
function dAvestruz(s) {
  line([-10, -112, -16, -58, -12, 0], 10, OL); line([-10, -112, -16, -58, -12, 0], 6, '#f2a0a8');
  line([10, -112, 18, -58, 14, 0], 10, OL); line([10, -112, 18, -58, 14, 0], 6, '#f2a0a8');
  E(-12, -2, 12, 5, '#f2a0a8', 0, 3); E(16, -2, 12, 5, '#f2a0a8', 0, 3);
  blob([[-46, -146, 22], [-58, -128, 16], [-40, -124, 16]], '#fff', 8);
  blob([[0, -130, 40], [-26, -140, 28], [24, -140, 26], [0, -112, 26], [-22, -118, 22], [22, -118, 22]], '#3a3432', 9);
  g.beginPath(); g.moveTo(26, -148); g.quadraticCurveTo(44, -200, 50, -250); g.lineWidth = 18; g.strokeStyle = OL; g.stroke(); g.lineWidth = 12; g.strokeStyle = '#e8b8b0'; g.stroke();
  g.save(); g.translate(52, -262); g.rotate(-0.25 * s.talkA + Math.sin(T * 1.7 + s.ph) * 0.1);
  C(0, 0, 17, '#e8b8b0');
  g.save(); g.translate(12, 4); g.rotate(0.4 * s.mouth); tri(0, 0, 22, 2, 0, 6, '#f0b070', 3); g.restore();
  tri(12, -4, 30, 2, 12, 4, '#f0b070', 3);
  eye(2, -4, 7, s);
  if (!s.closed) for (const a of [-2.2, -1.8, -1.4]) line([2 + Math.cos(a) * 7, -4 + Math.sin(a) * 7, 2 + Math.cos(a) * 12, -4 + Math.sin(a) * 12], 2, OL);
  g.restore();
}
function dRino(s) {
  const m = '#a9a9b8';
  line([-94, -96, -104, -64], 5, OL);
  for (const [x, c] of [[-60, '#9696a6'], [42, '#9696a6'], [-38, m], [62, m]]) leg(x, -56, 28, 56, c, '#6b6b78', 9);
  E(0, -86, 96, 50, m);
  g.lineWidth = 3; g.strokeStyle = '#8a8a9a'; for (const x of [-30, 30]) { g.beginPath(); g.arc(x, -86, 40, -0.9, 0.9); g.stroke(); }
  g.save(); g.translate(90, -96); g.rotate(-0.15 * s.talkA + Math.sin(T * 1.3 + s.ph) * 0.04);
  tri(-10, -26, -4, -50, 8, -28, m, 4);
  E(18, 0, 42, 32, m, 0.15);
  tri(40, -18, 60, -62, 60, -10, '#f1e6cf', 4); tri(20, -24, 28, -44, 34, -22, '#f1e6cf', 3);
  eye(14, -8, 6, s);
  E(52, 14, 5, 3, '#6b6b78', 0, 0);
  if (s.mouth > 0.05) mouthO(44, 24, 9, 6, s); else smile(44, 22, 8, 3);
  g.restore();
}
function dCamelo(s) {
  const t = '#d9a860', dk = '#c4924a';
  line([-80, -134, -88, -96], 5, OL);
  for (const [x, c] of [[-50, dk], [36, dk], [-30, t], [56, t]]) { leg(x, -118, 16, 118, c, '#8a6a3a', 12); C(x, -58, 9, c, 3); }
  E(-30, -166, 28, 26, t); E(24, -164, 26, 24, t);
  E(0, -130, 80, 34, t);
  g.beginPath(); g.moveTo(56, -130); g.quadraticCurveTo(118, -140, 114, -206); g.lineWidth = 32; g.strokeStyle = OL; g.stroke(); g.lineWidth = 24; g.strokeStyle = t; g.stroke();
  g.save(); g.translate(124, -214); g.rotate(Math.sin(T * 1.1 + s.ph) * 0.06 - 0.15 * s.talkA);
  E(-12, -14, 5, 9, t, -0.3, 3);
  E(8, 0, 27, 18, t, 0.15); E(28, 8, 13, 12, '#e8c48a', 0, 3);
  C(34, 2, 2.5, OL, 0);
  eye(2, -6, 6, s);
  if (!s.closed) line([-5, -12, 9, -12], 3, t);
  if (s.mouth > 0.05) mouthO(30, 18, 8, 5, s); else smile(28, 16, 6, 3);
  g.restore();
}
function dSuricato(s) {
  const c = '#d9b27a', lt = '#f3dcb0';
  g.beginPath(); g.moveTo(-6, -12); g.quadraticCurveTo(-30, -6, -36, 0); g.lineWidth = 10; g.strokeStyle = OL; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#a8804a'; g.stroke();
  E(-8, -4, 10, 5, c, 0, 3); E(10, -4, 10, 5, c, 0, 3);
  E(0, -50, 17, 42, c); E(3, -46, 9, 30, lt, 0, 0);
  E(6, -68, 5, 11, c, 0.3, 3); E(-4, -68, 5, 11, c, -0.3, 3);
  g.save(); g.translate(2, -100); g.rotate(Math.sin(T * 0.8 + s.ph) > 0.6 ? 0.3 : -0.05);
  C(-10, -8, 5, '#6b4a30', 2);
  E(0, 0, 15, 13, c); E(12, 4, 9, 6, lt, 0, 3); C(20, 3, 2.5, OL, 0);
  E(-2, -2, 7, 6, '#6b4a30', 0, 0); eye(-2, -2, 4, s);
  if (s.mouth > 0.05) mouthO(12, 9, 4, 3, s);
  g.restore();
}
function dFeneco(s) {
  const c = '#f3d29a';
  g.save(); g.translate(-24, -16); g.rotate(-0.4 + Math.sin(T * 2 + s.ph) * 0.15); E(-20, 0, 26, 12, c, 0, 4); E(-38, 0, 9, 8, '#c8904a', 0, 0); g.restore();
  E(0, -34, 28, 32, c); E(6, -32, 14, 22, '#fff8e8', 0, 0);
  R(2, -26, 12, 26, 6, c, 3); R(16, -26, 12, 26, 6, c, 3);
  g.save(); g.translate(8, -76); g.rotate(Math.sin(T * 1.3 + s.ph) * 0.08 - 0.1 * s.talkA);
  tri(-8, -12, -32, -72, 6, -22, c, 4); tri(8, -12, 32, -72, -6, -22, c, 4);
  tri(-10, -18, -26, -60, 2, -24, '#ffc2cf', 0); tri(10, -18, 26, -60, -2, -24, '#ffc2cf', 0);
  E(0, 0, 24, 20, c); E(10, 8, 12, 8, '#fff8e8', 0, 0);
  C(18, 6, 3.5, '#2b2320', 0);
  eye(-8, -4, 6, s); eye(8, -4, 6, s);
  if (s.mouth > 0.05) mouthO(10, 14, 5, 4, s);
  g.restore();
}
function dLagarto(s) {
  const c = '#4fc27a';
  g.beginPath(); g.moveTo(-20, -8); g.quadraticCurveTo(-60, -4, -86, 0 + Math.sin(T * 2 + s.ph) * 4); g.lineWidth = 14; g.strokeStyle = OL; g.stroke(); g.lineWidth = 8; g.strokeStyle = c; g.stroke();
  for (const [x, d] of [[-14, -1], [18, 1]]) { line([x, -8, x + d * 8, 0, x + d * 14, 0], 6, OL); line([x, -8, x + d * 8, 0, x + d * 14, 0], 3, c); }
  E(0, -12, 28, 12, c);
  for (const x of [-14, 0, 14]) C(x, -16, 3.5, '#ff9a3c', 0);
  g.save(); g.translate(30, -18); g.rotate(-0.2 * s.talkA);
  E(8, 0, 16, 10, c); C(6, -8, 6, c, 3); eye(6, -8, 4, s);
  if (s.mouth > 0.05) { line([14, 4, 30, 4], 3, '#ff3b5a'); }
  g.restore();
}
function dJacare(s) {
  const c = '#5a9e4a', lt = '#8ac070';
  g.beginPath(); g.moveTo(-60, -28); g.quadraticCurveTo(-110, -20, -152, -6 + Math.sin(T * 1.5 + s.ph) * 4); g.quadraticCurveTo(-110, 0, -60, 0); g.closePath(); fs(c, 4);
  for (let i = 0; i < 4; i++) tri(-70 - i * 18, -26 + i * 4, -62 - i * 18, -36 + i * 4, -54 - i * 18, -26 + i * 4, c, 3);
  E(-10, -16, 70, 22, c);
  for (const x of [-40, -10, 20]) tri(x - 6, -36, x, -44, x + 6, -36, c, 3);
  E(-10, -6, 60, 8, lt, 0, 0);
  g.save(); g.translate(58, -22);
  const op = s.mouth;
  g.beginPath(); g.moveTo(-10, 0); g.lineTo(78, 4); g.quadraticCurveTo(90, 8, 78, 12); g.lineTo(-10, 14); g.closePath(); fs(c, 4);
  if (op > 0.05) { E(34, 2, 40, 4 + 12 * op, '#ff7a9a', -0.15 * op, 0); }
  g.save(); g.rotate(-0.45 * op);
  if (op > 0.05) for (let x = 6; x < 76; x += 10) tri(x, 2, x + 4, 8, x + 8, 2, '#fff', 0);
  g.beginPath(); g.moveTo(-10, -16); g.lineTo(76, -10); g.quadraticCurveTo(92, -4, 80, 2); g.lineTo(-10, 4); g.closePath(); fs(c, 4);
  C(72, -8, 2.5, OL, 0);
  C(4, -20, 11, c, 4); eye(4, -22, 6.5, s);
  g.restore(); g.restore();
  g.fillStyle = 'rgba(70,140,170,.45)'; g.fillRect(-160, -2, 330, 12);
  g.beginPath(); g.ellipse(-10, 2, 150, 8, 0, 0, TAU); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke();
}
function dGarca(s) {
  line([0, -100, 2, 0], 5, '#c9b458'); line([0, -100, -16, -78, -2, -70], 5, '#c9b458');
  tri(-24, -124, -50, -112, -26, -106, '#fff', 3);
  E(0, -118, 30, 20, '#fff', -0.3);
  g.beginPath(); g.moveTo(16, -128); g.bezierCurveTo(40, -150, 8, -172, 28, -200); g.lineWidth = 15; g.strokeStyle = OL; g.stroke(); g.lineWidth = 9; g.strokeStyle = '#fff'; g.stroke();
  g.save(); g.translate(32, -206); g.rotate(Math.sin(T * 0.9 + s.ph) * 0.08 - 0.2 * s.talkA);
  line([-6, -8, -26, -12], 3, OL);
  C(0, 0, 12, '#fff', 4);
  g.save(); g.translate(8, 3); g.rotate(0.35 * s.mouth); tri(0, 0, 38, 2, 0, 4, '#ffc23a', 2.5); g.restore();
  tri(8, -3, 48, 2, 8, 3, '#ffc23a', 3);
  eye(3, -3, 4.5, s, '#c8860a');
  g.restore();
  g.beginPath(); g.ellipse(2, 2, 34, 6, 0, 0, TAU); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.6)'; g.stroke();
}
function dTartaruga(s) {
  const sk = '#9ad05a';
  for (const x of [-30, 28]) E(x, -6, 12, 7, sk, 0, 3);
  tri(-44, -12, -56, -8, -44, -4, sk, 3);
  g.save(); g.translate(50 + 8 * s.talkA, -22);
  C(0, 0, 14, sk, 4); eye(4, -4, 5, s); if (s.mouth > 0.05) mouthO(8, 6, 4, 3, s); else smile(6, 6, 5, 2.5);
  g.restore();
  g.beginPath(); g.moveTo(-46, -10); g.quadraticCurveTo(0, -84, 46, -10); g.closePath(); fs('#3f9e4a');
  for (const [x, y] of [[0, -40], [-22, -24], [22, -24], [-10, -20], [10, -20]]) E(x, y, 9, 7, '#6cc24a', 0, 0);
  E(0, -10, 48, 8, '#2f7f3a', 0, 4);
}
function dLibelula(s) {
  const f = Math.abs(Math.sin(T * 30));
  g.save(); g.globalAlpha = 0.8;
  for (const [x, d] of [[-4, -1], [8, -1], [-4, 1], [8, 1]]) { g.save(); g.translate(x, -4); g.scale(1, 0.3 + f * 0.7); E(0, d * 22, 9, 22, 'rgba(200,240,255,.8)', 0, 2.5); g.restore(); }
  g.restore();
  g.lineWidth = 9; g.strokeStyle = OL; g.beginPath(); g.moveTo(-50, 2); g.lineTo(10, -2); g.stroke(); g.lineWidth = 5; g.strokeStyle = '#3fb8c8'; g.stroke();
  C(16, -3, 12, '#3fb8c8', 3);
  C(14, -8, 6, '#2b8aa8', 0); C(22, -7, 6, '#2b8aa8', 0);
  eye(14, -8, 4, s); eye(22, -7, 4, s);
}
function dCapivara(s) {
  const c = '#a0703c', dk = '#8a5c30';
  for (const [x, col] of [[-48, dk], [30, dk], [-28, c], [48, c]]) leg(x, -26, 18, 26, col, '#5a3a20', 6);
  E(0, -46, 72, 38, c);
  g.save(); g.translate(64, -62); g.rotate(Math.sin(T * 0.9 + s.ph) * 0.04 - 0.1 * s.talkA);
  C(-8, -26, 7, c, 3);
  R(-20, -26, 58, 46, 20, c);
  E(34, -6, 6, 8, '#5a3a20', 0, 0);
  eye(10, -10, 5, s);
  if (s.mouth > 0.05) mouthO(28, 12, 5, 4, s); else smile(26, 10, 5, 2.5);
  g.restore();
  const bob = Math.sin(T * 2 + s.ph) * 2;
  g.save(); g.translate(-10, -86 + bob);
  line([-3, 2, -3, 6], 2.5, '#f0a020'); line([3, 2, 3, 6], 2.5, '#f0a020');
  E(0, -8, 11, 9, '#ffd23f', 0, 3); C(7, -16, 6, '#ffd23f', 3); tri(12, -17, 18, -16, 12, -14, '#ff9a2e', 2); C(8, -17, 1.6, OL, 0);
  g.restore();
}
function dPeixe(s) {
  const c = '#ff8a1f';
  tri(-26, 0, -46, -16, -46, 16, c, 4);
  E(0, -20, 12, 8, c, 0.3, 4);
  E(0, 0, 30, 20, c);
  g.save(); g.beginPath(); g.ellipse(0, 0, 28, 18, 0, 0, TAU); g.clip();
  for (const x of [-12, 10]) { g.fillStyle = '#fff'; g.fillRect(x - 5, -22, 10, 44); g.lineWidth = 2.5; g.strokeStyle = OL; g.strokeRect(x - 5, -22, 10, 44); }
  g.restore(); E(0, 0, 30, 20, null, 0, 5);
  E(-2, 12, 9, 5, c, 0.6 + Math.sin(T * 8) * 0.3, 3);
  eye(18, -4, 6, s);
  if (s.mouth > 0.05) mouthO(28, 6, 4, 4, s); else smile(26, 6, 4, 2.5);
}
function dBaleia(s) {
  const c = '#4f8dff';
  g.save(); g.translate(-124, -6); g.rotate(Math.sin(T * 1.2 + s.ph) * 0.15);
  g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-30, -20, -50, -40); g.quadraticCurveTo(-30, -6, -20, 0); g.quadraticCurveTo(-30, 6, -50, 30); g.quadraticCurveTo(-30, 14, 0, 6); g.closePath(); fs(c, 5);
  g.restore();
  E(0, 0, 132, 62, c);
  g.save(); g.beginPath(); g.ellipse(0, 0, 130, 60, 0, 0, TAU); g.clip();
  E(20, 40, 110, 34, '#cfe3ff', 0, 0);
  g.lineWidth = 3; g.strokeStyle = '#a9c8f0'; for (let y = 20; y <= 48; y += 9) { g.beginPath(); g.moveTo(-40, y + 6); g.quadraticCurveTo(40, y + 14, 120, y - 6); g.stroke(); }
  g.restore(); E(0, 0, 132, 62, null, 0, 5);
  E(0, 32, 30, 12, '#3f78e6', 0.6 + Math.sin(T * 1.5) * 0.2, 4);
  eye(74, -12, 8, s);
  E(86, 6, 8, 5, '#ffb3c6', 0, 0);
  if (s.mouth > 0.05) mouthO(104, 18, 14, 5, s); else { g.beginPath(); g.arc(70, -6, 48, 0.35, 0.75); g.lineWidth = 3.5; g.strokeStyle = OL; g.stroke(); }
}
function dGolfinho(s) {
  const c = '#8fa6c0';
  g.beginPath(); g.moveTo(-66, 2); g.quadraticCurveTo(-84, -14, -96, -20); g.quadraticCurveTo(-88, 0, -96, 22); g.quadraticCurveTo(-84, 14, -66, 6); g.closePath(); fs(c, 4);
  tri(-6, -26, -26, -52, 12, -28, c, 4);
  g.beginPath(); g.moveTo(-70, 2); g.quadraticCurveTo(-10, -42, 56, -10); g.quadraticCurveTo(80, -6, 94, 0); g.quadraticCurveTo(80, 8, 56, 10); g.quadraticCurveTo(-10, 32, -70, 6); g.closePath(); fs(c);
  g.beginPath(); g.moveTo(-50, 8); g.quadraticCurveTo(0, 26, 60, 8); g.quadraticCurveTo(0, 14, -50, 8); fs('#e3ecf6', 0);
  E(0, 14, 16, 7, c, 0.6 + Math.sin(T * 6) * 0.2, 3);
  eye(50, -10, 6, s);
  if (s.mouth > 0.05) mouthO(80, 4, 8, 4, s); else smile(76, 2, 6, 2.5);
}
function dPolvo(s) {
  const c = '#b57cff';
  for (let i = 0; i < 6; i++) {
    const x0 = -34 + i * 14, w = Math.sin(T * 3 + i + s.ph) * (8 + 10 * s.talkA), x1 = x0 * 1.9 + w;
    g.beginPath(); g.moveTo(x0, -40); g.quadraticCurveTo(x0 * 1.4 - w, -12, x1, -4); g.arc(x1 + Math.sign(x0 || 1) * 6, -4, 6, Math.PI, Math.PI * 2.2, x0 < 0);
    g.lineWidth = 17; g.strokeStyle = OL; g.stroke(); g.lineWidth = 11; g.strokeStyle = c; g.stroke();
  }
  E(0, -74, 44, 46, c);
  E(-18, -100, 9, 7, '#d2aaff', 0, 0); E(16, -106, 6, 5, '#d2aaff', 0, 0);
  eye(-14, -70, 9, s); eye(14, -70, 9, s);
  E(-26, -56, 7, 4, '#ff9fd0', 0, 0); E(26, -56, 7, 4, '#ff9fd0', 0, 0);
  if (s.mouth > 0.05) mouthO(0, -50, 7, 6, s); else smile(0, -52, 7, 3);
}
function dCaranguejo(s) {
  const c = '#ff5a4a';
  for (const d of [-1, 1]) for (let k = 0; k < 3; k++) { const x = d * (18 + k * 10); line([x, -16, x + d * 14, -8, x + d * 18, 0], 5, OL); line([x, -16, x + d * 14, -8, x + d * 18, 0], 2.5, c); }
  const op = s.talkA > 0 ? Math.abs(Math.sin(T * 16)) * 0.6 : 0.1;
  for (const d of [-1, 1]) {
    line([d * 30, -26, d * 48, -44], 11, OL); line([d * 30, -26, d * 48, -44], 6, c);
    g.save(); g.translate(d * 52, -50); g.scale(d, 1);
    g.save(); g.rotate(-op); E(6, -8, 12, 7, c, -0.3, 3.5); g.restore();
    g.save(); g.rotate(op); E(6, 4, 11, 6, c, 0.3, 3.5); g.restore();
    g.restore();
  }
  for (const d of [-1, 1]) { line([d * 10, -40, d * 14, -58], 4, OL); C(d * 14, -62, 8, '#fff', 3); C(d * 14 + 1, -61, 4, '#2b2320', 0); }
  E(0, -24, 40, 24, c);
  E(-24, -20, 6, 4, '#ffb3c6', 0, 0); E(24, -20, 6, 4, '#ffb3c6', 0, 0);
  if (s.mouth > 0.05) mouthO(0, -16, 6, 4, s); else smile(0, -18, 7, 3);
}
function dAguaviva(s) {
  g.save();
  g.lineWidth = 4; g.strokeStyle = 'rgba(255,170,220,.9)';
  for (let i = 0; i < 5; i++) { const x = -22 + i * 11; g.beginPath(); g.moveTo(x, 0); for (let k = 1; k <= 6; k++) g.lineTo(x + Math.sin(T * 3 + k + i) * 5, k * 11); g.stroke(); }
  g.beginPath(); g.moveTo(-34, 0); g.quadraticCurveTo(-34, -50, 0, -50); g.quadraticCurveTo(34, -50, 34, 0); g.quadraticCurveTo(17, 8, 0, 2); g.quadraticCurveTo(-17, 8, -34, 0); g.closePath();
  fs('rgba(255,150,210,.9)', 4, '#c65a9a');
  E(-12, -34, 8, 5, 'rgba(255,255,255,.6)', -0.5, 0);
  eye(-10, -18, 5, s); eye(10, -18, 5, s);
  if (s.mouth > 0.05) mouthO(0, -8, 5, 4, s); else smile(0, -9, 5, 2.5);
  g.restore();
}
function dPinguim(s) {
  const b = '#2b2b38', wd = Math.sin(T * 3 + s.ph) * 0.05;
  g.rotate(wd);
  E(-10, -3, 11, 5, '#ff9a2e', 0, 3); E(12, -3, 11, 5, '#ff9a2e', 0, 3);
  const fl = s.talkA * Math.abs(Math.sin(T * 14)) * 0.8;
  E(-27, -48, 8, 22, b, 0.3 + fl, 4);
  E(0, -46, 30, 44, b); E(6, -40, 20, 34, '#fff', 0, 0);
  E(28, -48, 8, 22, b, -0.3 - fl, 4);
  g.save(); g.translate(4, -92); g.rotate(-0.2 * s.talkA);
  C(0, 0, 22, b); E(4, 4, 15, 13, '#fff', 0, 0);
  eye(-2, 0, 5, s); eye(10, 0, 5, s);
  E(-6, 10, 4, 3, '#ffb3c6', 0, 0); E(16, 10, 4, 3, '#ffb3c6', 0, 0);
  g.save(); g.translate(16, 8); g.rotate(0.4 * s.mouth); tri(0, 0, 12, 2, 0, 5, '#ff9a2e', 2.5); g.restore();
  tri(16, 2, 30, 6, 16, 9, '#ff9a2e', 3);
  g.restore();
}
function dUrso(s) {
  const w = '#f6f8fb', sh = '#e1e6ee';
  C(-90, -86, 10, w, 4);
  for (const [x, c] of [[-60, sh], [42, sh], [-38, w], [62, w]]) leg(x, -56, 28, 56, c, '#d0d6e0', 8);
  E(0, -82, 92, 52, w);
  g.save(); g.translate(88, -104); g.rotate(Math.sin(T * 1.2 + s.ph) * 0.05 - 0.15 * s.talkA);
  C(-22, -28, 11, w, 4); C(18, -32, 11, w, 4); C(-22, -28, 5, '#cfd6e2', 0); C(18, -32, 5, '#cfd6e2', 0);
  E(8, 0, 34, 30, w); E(30, 10, 20, 15, '#fff', 0, 3);
  E(44, 4, 8, 6, '#2b2320', 0, 0);
  eye(10, -8, 6, s);
  if (s.mouth > 0.05) mouthO(34, 22, 9, 7, s); else smile(32, 20, 7, 3);
  g.restore();
}
function dFoca(s) {
  const c = '#9ea9b8';
  tri(-68, -16, -92, -30, -90, -2, c, 4);
  E(0, -24, 72, 24, c);
  for (const [x, y] of [[-30, -30], [-10, -20], [12, -34], [-44, -18]]) C(x, y, 4, '#7f8a9a', 0);
  const cl = s.talkA > 0 ? Math.sin(T * 18) * 0.5 : 0;
  E(24, -8, 18, 8, c, 0.6 + cl, 4);
  g.save(); g.translate(62, -46); g.rotate(-0.2 * s.talkA);
  C(0, 0, 26, c);
  E(14, 8, 14, 10, '#c3ccd8', 0, 0); E(20, 2, 6, 4, '#2b2320', 0, 0);
  eye(-2, -6, 7, s); eye(14, -8, 6, s);
  g.lineWidth = 2; g.strokeStyle = '#5a6370'; for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(20, 10 + k * 3); g.lineTo(40, 6 + k * 6); g.stroke(); }
  if (s.mouth > 0.05) mouthO(16, 16, 6, 5, s);
  g.restore();
}
function dMorsa(s) {
  const c = '#a0704a';
  tri(-72, -30, -96, -40, -94, -10, c, 4);
  E(0, -44, 84, 44, c);
  E(30, -8, 22, 9, c, 0.5, 4);
  g.save(); g.translate(72, -70); g.rotate(-0.15 * s.talkA + Math.sin(T * 1 + s.ph) * 0.04);
  C(0, 0, 34, c);
  tri(6, 22, 10, 64, 14, 22, '#fffbef', 3); tri(24, 22, 28, 62, 32, 22, '#fffbef', 3);
  E(10, 14, 14, 12, '#c89a6a', 0, 3); E(28, 14, 14, 12, '#c89a6a', 0, 3);
  for (const [x, y] of [[6, 12], [12, 18], [26, 12], [32, 18]]) C(x, y, 1.6, '#6b4a30', 0);
  E(19, 4, 6, 4, '#5a3a20', 0, 0);
  eye(4, -12, 5, s); eye(24, -14, 5, s);
  if (s.mouth > 0.05) mouthO(19, 26, 7, 5, s);
  g.restore();
}
function dCoruja(s) {
  const w = '#f8f8ff';
  line([-6, -2, -6, 2], 4, '#ffc23a'); line([6, -2, 6, 2], 4, '#ffc23a');
  E(-24, -38, 10, 24, w, 0.2 + s.talkA * Math.sin(T * 12) * 0.3, 4); E(24, -38, 10, 24, w, -0.2 - s.talkA * Math.sin(T * 12) * 0.3, 4);
  E(0, -40, 30, 38, w);
  for (const [x, y] of [[-12, -30], [8, -22], [-4, -12], [14, -38], [-16, -48]]) { line([x - 3, y, x + 3, y], 3, '#3a3432'); }
  g.save(); g.translate(0, -78); g.rotate(Math.sin(T * 0.6 + s.ph) * 0.15);
  C(0, 0, 26, w); E(0, 2, 20, 16, '#fff', 0, 0);
  if (s.closed) { eye(-9, 0, 7, s); eye(9, 0, 7, s); }
  else { C(-9, 0, 8, '#ffd23f', 3); C(9, 0, 8, '#ffd23f', 3); C(-9, 0, 4, '#2b2320', 0); C(9, 0, 4, '#2b2320', 0); C(-10, -2, 1.5, '#fff', 0); C(8, -2, 1.5, '#fff', 0); }
  tri(-3, 6, 3, 6, 0, 13, '#3a3432', 0);
  if (s.mouth > 0.05) mouthO(0, 15, 4, 3, s);
  g.restore();
}
const HORSE = { body: '#b97a45', shade: '#a36a3a', mane: '#5a3420', muzzle: '#e8c7a0', sock: '#fff3e0' };
const ZEBRA = { body: '#fafafa', shade: '#e6e6ea', mane: '#2b2320', muzzle: '#8a8a94', sock: null, stripes: true };
Object.assign(DRAW, {
  macaco: dMacaco, elefante: dElefante, tigre: s => dFelino(s, FELINE.tigre), leao: s => dFelino(s, FELINE.leao), papagaio: dPapagaio, tucano: dTucano,
  cobra: s => dCobra(s, SNAKE.cobra), cascavel: s => dCobra(s, SNAKE.cascavel), girafa: dGirafa, zebra: s => dCavalo(s, ZEBRA), hipopotamo: dHipopotamo,
  avestruz: dAvestruz, rinoceronte: dRino, camelo: dCamelo, suricato: dSuricato, feneco: dFeneco, lagarto: dLagarto, jacare: dJacare, garca: dGarca,
  tartaruga: dTartaruga, libelula: dLibelula, capivara: dCapivara, peixe: dPeixe, baleia: dBaleia, golfinho: dGolfinho, polvo: dPolvo, caranguejo: dCaranguejo,
  aguaviva: dAguaviva, pinguim: dPinguim, urso: dUrso, foca: dFoca, morsa: dMorsa, coruja: dCoruja,
});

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
  const cx = (vx0 + vx1) / 2 + (i - 1) * (vx1 - vx0) * 0.22, cy = L.gy + (vy1 - L.gy) * (0.25 + 0.2 * i);
  return { x: cx + Math.sin(b.ph * 0.5 + i) * (vx1 - vx0) * 0.18, y: cy + Math.sin(b.ph * 1.3 + i * 2) * 60 + Math.sin(T * 5 + i) * 6 };
}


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


// ================= Árvores (maçã, banana, coqueiro, acácia) =================
function blobE(list, fill, lw = 10, st = OL) {
  g.beginPath(); for (const [x, y, rx, ry] of list) { g.moveTo(x + rx, y); g.ellipse(x, y, rx, ry, 0, 0, TAU); }
  if (lw) { g.lineWidth = lw; g.strokeStyle = st; g.stroke(); }
  g.fillStyle = fill; g.fill();
}
function fApple() { C(0, -12, 12, '#ff3b3b', 4); line([0, -24, 3, -31], 3, '#6b3a1a'); C(-4, -16, 3, '#ff9a9a', 0); }
function fBanana() { g.beginPath(); g.arc(0, -22, 16, 0.35 * Math.PI, 0.95 * Math.PI); g.lineWidth = 13; g.strokeStyle = OL; g.stroke(); g.lineWidth = 8; g.strokeStyle = '#ffe14d'; g.stroke(); C(-15, -17, 2.5, '#6b4a20', 0); }
function fCoco() { C(0, -12, 13, '#8b5a2b', 4); for (const [x, y] of [[-4, -16], [4, -16], [0, -9]]) C(x, y, 2, '#4a2a14', 0); }
const TREES = {
  maca: {
    slots: [[-60, -230], [40, -270], [70, -205], [-20, -190], [-75, -275]], fruit: fApple, hit: [[0, -220, 125], [0, -80, 50]],
    draw() {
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
      g.translate(rustle(), 0);
      blob([[0, -230, 90], [-70, -205, 60], [70, -205, 60], [-50, -270, 56], [50, -270, 56], [0, -300, 56], [-90, -250, 44], [90, -250, 44]], '#3fae49');
      blob([[-30, -275, 26], [25, -300, 22], [-70, -225, 18]], '#5cc95a', 0);
      this.slots.forEach(([ax, ay], i) => { if (tree.slots[i]) { g.save(); g.translate(ax, ay + 12); fApple(); g.restore(); } });
    },
  },
  banana: {
    slots: [[-4, -176], [12, -170], [26, -178], [2, -156], [20, -152]], fruit: fBanana, hit: [[10, -200, 110]],
    draw() {
      E(0, 2, 70, 10, 'rgba(0,0,0,.13)', 0, 0);
      g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(-8, -120, 4, -226); g.lineTo(22, -226); g.quadraticCurveTo(12, -120, 14, 0); g.closePath(); fs('#8bb04a');
      g.translate(rustle(), 0);
      const ls = [[-2.6, 110], [-2.1, 120], [-1.5, 100], [-0.9, 118], [-0.4, 110], [-3.0, 96]];
      for (const [a, len] of ls) {
        const sw = Math.sin(T * 1.2 + a) * 0.05;
        g.save(); g.translate(12, -226); g.rotate(a + sw);
        E(len / 2, 0, len / 2, 20, '#4cbf5a', 0.25, 5); line([8, 0, len - 10, 8], 3, '#3a9e45');
        g.restore();
      }
      line([12, -210, 12, -150], 5, '#6b8a3a');
      this.slots.forEach(([ax, ay], i) => { if (tree.slots[i]) { g.save(); g.translate(ax, ay + 22); g.rotate(-0.3); fBanana(); g.restore(); } });
      E(12, -140, 8, 12, '#a83a5a', 0, 3);
    },
  },
  coco: {
    slots: [[-8, -226], [10, -220], [26, -228], [4, -240]], fruit: fCoco, hit: [[20, -200, 110]],
    draw() {
      E(0, 2, 60, 9, 'rgba(0,0,0,.13)', 0, 0);
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-24, -120, 14, -232); g.lineWidth = 30; g.strokeStyle = OL; g.stroke(); g.lineWidth = 22; g.strokeStyle = '#b8865a'; g.stroke();
      for (let k = 1; k < 9; k++) { const t = k / 9, x = 2 * (1 - t) * t * -24 + t * t * 14, y = 2 * (1 - t) * t * -120 + t * t * -232; line([x - 10, y, x + 10, y - 3], 3, '#8a5a30'); }
      g.translate(rustle(), 0);
      for (const a of [-2.9, -2.4, -1.9, -1.2, -0.7, -0.2, 0.3]) {
        const sw = Math.sin(T * 1.3 + a) * 0.06, dx = Math.cos(a + sw), dy = Math.sin(a + sw);
        g.beginPath(); g.moveTo(14, -236); g.quadraticCurveTo(14 + dx * 70, -236 + dy * 70 - 30, 14 + dx * 130, -236 + dy * 110 + 30);
        g.lineWidth = 22; g.strokeStyle = OL; g.stroke(); g.lineWidth = 15; g.strokeStyle = '#3fae49'; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#6ad06a'; g.stroke();
      }
      this.slots.forEach(([ax, ay], i) => { if (tree.slots[i]) { g.save(); g.translate(ax, ay + 12); fCoco(); g.restore(); } });
    },
  },
  acacia: {
    slots: [], hit: [[0, -180, 130]],
    draw() {
      E(0, 2, 80, 10, 'rgba(0,0,0,.13)', 0, 0);
      line([0, 0, -4, -130, -60, -178], 20, OL); line([0, 0, -4, -130, -60, -178], 13, '#8a5a30');
      line([-4, -130, 50, -186], 16, OL); line([-4, -130, 50, -186], 10, '#8a5a30');
      g.translate(rustle(), 0);
      blobE([[-100, -190, 50, 22], [-40, -206, 64, 28], [30, -210, 66, 28], [96, -196, 50, 22], [0, -186, 90, 24]], '#6aa84a', 9);
      blobE([[-50, -214, 30, 10], [30, -218, 30, 10]], '#86c060', 0);
    },
  },
};
function rustle() { return tree.t < 0.6 ? Math.sin(tree.t * 40) * 6 * (1 - tree.t / 0.6) : 0; }
function dTree() { const tr = L.tree; if (!tr) return; g.save(); g.translate(tr.x, tr.y); TREES[tr.k].draw(); g.restore(); }

// ================= Outros enfeites que reagem ao toque =================
function dCactus(c) {
  const sq = c.t < 0.5 ? Math.sin(c.t * 25) * 0.12 * (1 - c.t / 0.5) : 0;
  g.save(); g.translate(c.x, c.y); g.scale(c.s * (1 + sq), c.s * (1 - sq));
  E(0, 2, 70, 10, 'rgba(0,0,0,.13)', 0, 0);
  const gc = '#4caf50';
  R(-66, -156, 28, 76, 14, gc); R(-52, -106, 40, 24, 12, gc, 0); R(36, -196, 28, 86, 14, gc); R(12, -134, 40, 24, 12, gc, 0);
  R(-26, -236, 52, 236, 26, gc);
  g.lineWidth = 3; g.strokeStyle = '#3e9a44'; for (const x of [-10, 10]) { g.beginPath(); g.moveTo(x, -220); g.lineTo(x, -10); g.stroke(); }
  g.lineWidth = 2; g.strokeStyle = '#eaf5d0'; for (let i = 0; i < 14; i++) { const x = (i % 2 ? 1 : -1) * 24, y = -30 - i * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x * 1.25, y - 3); g.stroke(); }
  const sl = { closed: night > 0.6 };
  eye(-10, -170, 6, sl); eye(10, -170, 6, sl); smile(0, -156, 8, 3);
  E(-18, -158, 5, 3, '#ff9fb8', 0, 0); E(18, -158, 5, 3, '#ff9fb8', 0, 0);
  [[0, -238], [-52, -158], [50, -198]].slice(0, c.fl).forEach(([x, y]) => { for (let k = 0; k < 5; k++) { const a = k * TAU / 5; E(x + Math.cos(a) * 8, y + Math.sin(a) * 8, 7, 7, '#ff5a9a', 0, 2.5); } C(x, y, 5, '#ffd23f', 2); });
  g.restore();
}
function dTumble(t) {
  const x = t.x, y = L.tumble - t.jy - 28;
  E(x, L.tumble, 30 * (1 - t.jy / 300), 6, 'rgba(0,0,0,.12)', 0, 0);
  g.save(); g.translate(x, y); g.rotate(t.rot);
  g.lineWidth = 3; g.strokeStyle = '#a8784a';
  for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(0, 0, 28, 14 + k * 2, k * 0.45, 0, TAU); g.stroke(); }
  g.lineWidth = 2; g.strokeStyle = '#7a5230'; g.beginPath(); g.arc(0, 0, 28, 0, TAU); g.stroke();
  g.restore();
}
function dChest() {
  const [x, y] = L.chest, t = chest.t, op = t < 3.2 ? ease(t / 0.35) * (1 - ease((t - 2.7) / 0.5)) : 0;
  g.save(); g.translate(x, y);
  E(0, 2, 70, 9, 'rgba(0,0,0,.15)', 0, 0);
  if (op > 0.05) { const gr = g.createRadialGradient(0, -60, 0, 0, -60, 90); gr.addColorStop(0, `rgba(255,230,120,${0.8 * op})`); gr.addColorStop(1, 'rgba(255,230,120,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, -60, 90, 0, TAU); g.fill(); }
  R(-52, -62, 104, 62, 8, '#a0602a');
  R(-52, -40, 104, 10, 2, '#e0a83a', 3); R(-8, -50, 16, 22, 4, '#ffd23f', 3);
  E(0, -60, 44, 10, '#ffd23f', 0, 3); for (const [cx, cy] of [[-20, -64], [4, -68], [24, -63]]) C(cx, cy, 7, '#ffe14d', 2.5);
  g.save(); g.translate(-52, -62); g.rotate(-op * 1.15);
  R(0, -28, 104, 28, 12, '#b8702f'); R(46, -26, 12, 26, 2, '#e0a83a', 3);
  g.restore();
  g.restore();
}
function dIgloo() {
  const [x, y] = L.igloo, t = igloo.t, peek = t < 3 ? ease(t / 0.3) * (1 - ease((t - 2.2) / 0.4)) : 0;
  g.save(); g.translate(x, y);
  E(0, 2, 130, 12, 'rgba(0,0,0,.1)', 0, 0);
  g.beginPath(); g.arc(0, 0, 120, Math.PI, TAU); g.closePath(); fs('#f4fbff', 6, '#5a7a9a');
  g.save(); g.beginPath(); g.arc(0, 0, 118, Math.PI, TAU); g.closePath(); g.clip();
  g.lineWidth = 3; g.strokeStyle = '#b8cfe4';
  for (let r = 1; r < 4; r++) { const yy = -r * 30; g.beginPath(); g.moveTo(-130, yy); g.lineTo(130, yy); g.stroke(); for (let k = -4; k <= 4; k++) { const xx = k * 34 + (r % 2) * 17; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy + 30); g.stroke(); } }
  g.restore();
  g.beginPath(); g.moveTo(40, 0); g.lineTo(40, -50); g.arc(80, -50, 40, Math.PI, TAU); g.lineTo(120, 0); fs('#f4fbff', 6, '#5a7a9a');
  g.beginPath(); g.moveTo(56, 0); g.lineTo(56, -46); g.arc(80, -46, 24, Math.PI, TAU); g.lineTo(104, 0); g.closePath(); fs('#2a3a5a', 0);
  if (peek > 0.01) {
    g.save(); g.beginPath(); g.moveTo(56, 0); g.lineTo(56, -46); g.arc(80, -46, 24, Math.PI, TAU); g.lineTo(104, 0); g.closePath(); g.clip();
    g.translate(80, 40 - 46 * peek); g.scale(0.55, 0.55); dPinguim({ closed: false, mouth: Math.abs(Math.sin(T * 14)), talkA: 1, ph: 0 });
    g.restore();
  }
  g.restore();
}
function dWeed() {
  for (const [i, [x, y, h]] of (L.weed || []).entries()) {
    for (let k = 0; k < 3; k++) {
      const x0 = x + (k - 1) * 14, hh = (h || 170) * (0.75 + 0.25 * ((k + i) % 3) / 2);
      g.beginPath(); g.moveTo(x0, y);
      for (let j = 1; j <= 6; j++) { const t = j / 6; g.lineTo(x0 + Math.sin(T * 1.4 + j * 0.6 + i + k) * 16 * t, y - hh * t); }
      g.lineWidth = 15; g.strokeStyle = OL; g.stroke(); g.lineWidth = 9; g.strokeStyle = ['#3fae49', '#5cc95a', '#2e9e5b'][k]; g.stroke();
    }
  }
}
function dStump(x, y) { R(x - 34, y, 68, 52, 8, '#8b5a2b'); E(x, y, 34, 10, '#c98d4a', 0, 4); g.beginPath(); g.ellipse(x, y, 18, 5, 0, 0, TAU); g.lineWidth = 2.5; g.strokeStyle = '#a0703c'; g.stroke(); }
function dRock(x, y, c, snow) { blobE([[x, y - 18, 48, 24], [x - 24, y - 8, 32, 18], [x + 26, y - 8, 30, 18]], c, 8); if (snow) blobE([[x, y - 36, 34, 8], [x - 18, y - 30, 18, 6]], '#fff', 0); }
function dLog(x, y) { R(x - 82, y - 2, 164, 32, 16, '#8b5a2b'); E(x + 80, y + 14, 10, 16, '#c98d4a', 0, 4); g.beginPath(); g.ellipse(x + 80, y + 14, 5, 8, 0, 0, TAU); g.lineWidth = 2; g.strokeStyle = '#a0703c'; g.stroke(); line([x - 60, y + 8, x - 10, y + 8], 2.5, '#6b4420'); }
function dBigTree(x, y) {
  g.save(); g.translate(x, y);
  E(0, 2, 110, 12, 'rgba(0,0,0,.13)', 0, 0);
  g.beginPath(); g.moveTo(-50, 0); g.quadraticCurveTo(-26, -20, -28, -300); g.lineTo(28, -300); g.quadraticCurveTo(26, -20, 50, 0); g.closePath(); fs('#7a4a24');
  line([10, -223, 150, -228], 26, OL); line([10, -223, 150, -228], 18, '#7a4a24');
  blob([[0, -360, 110], [-100, -320, 80], [100, -330, 80], [-40, -430, 72], [60, -420, 72], [160, -300, 50]], '#2e8b4a');
  blob([[-40, -380, 36], [50, -400, 30], [-100, -330, 24]], '#3fae5a', 0);
  for (const [vx, len] of [[-80, 190], [-20, 150], [90, 170], [140, 120]]) {
    g.beginPath(); g.moveTo(vx, -300); g.quadraticCurveTo(vx + 14, -300 + len / 2, vx, -300 + len); g.lineWidth = 4; g.strokeStyle = '#3a7a3a'; g.stroke();
    for (let k = 1; k < 5; k++) E(vx + 6 + (k % 2) * -8, -300 + len * k / 5, 7, 4, '#4cbf5a', k % 2 ? 0.6 : -0.6, 2);
  }
  g.restore();
}
function dWillow(x, y) {
  g.save(); g.translate(x, y);
  R(-18, -200, 36, 200, 10, '#6b5a3a');
  blob([[0, -250, 90], [-70, -220, 60], [70, -220, 60]], '#6a9a4a');
  g.lineWidth = 5; g.strokeStyle = '#5a8a40';
  for (let i = -80; i <= 80; i += 14) { g.beginPath(); g.moveTo(i, -200); g.quadraticCurveTo(i + 6, -140, i - 2, -90 - Math.abs(i) * 0.5); g.stroke(); }
  g.restore();
}

// ================= Fundos de cada cenário (guardados em cache) =================
function hillsBG(farCol, treeCol, grad, hAmp = 1) {
  const x0 = vx0 - 20, x1 = vx1 + 20, y1 = vy1 + 20;
  const h1 = x => L.hz - 58 * hAmp - 38 * hAmp * Math.sin(x * 0.0045 + 1.2) - 22 * hAmp * Math.sin(x * 0.013 + 0.4);
  g.beginPath(); g.moveTo(x0, y1); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, h1(x)); g.lineTo(x1 + 20, y1); g.closePath(); fs(farCol, 0);
  if (treeCol) for (let i = 0; i < 18; i++) {
    const x = x0 + (i + 0.5) * (x1 - x0) / 18 + 30 * (rnd(i) - 0.5), y = h1(x) + 14 + rnd(i + 5) * 10, r = 14 + rnd(i + 9) * 10;
    R(x - 3, y - 4, 6, 14, 2, '#7a5a30', 0); C(x, y - r * 0.6, r, treeCol, 0);
  }
  const gr = g.createLinearGradient(0, L.hz - 20, 0, L.h + 80); grad.forEach((c, i) => gr.addColorStop(i / (grad.length - 1), c));
  g.beginPath(); g.moveTo(x0, y1); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, hill2(x)); g.lineTo(x1 + 20, y1); g.closePath(); g.fillStyle = gr; g.fill();
}
function pondBG(st) {
  if (!L.pond) return;
  const [px, py, rx, ry] = L.pond;
  E(px, py + 6, rx + 16, ry + 12, st.bank, 0, 0);
  const wg = g.createLinearGradient(0, py - ry, 0, py + ry); wg.addColorStop(0, st.w1); wg.addColorStop(1, st.w2);
  E(px, py, rx, ry, wg, 0, 4);
  g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.5)';
  for (const [dx, dy, w] of [[-90, -30, 50], [60, -45, 40], [-10, 30, 60]]) if (Math.abs(dx) < rx * 0.7) { g.beginPath(); g.moveTo(px + dx, py + dy * ry / 85); g.lineTo(px + dx + w, py + dy * ry / 85); g.stroke(); }
  if (st.pads) for (const [dx, dy, s] of [[-0.6, 0.25, 1], [0.64, -0.25, 0.8], [0.17, 0.6, 0.7], [-0.3, -0.5, 0.75]]) { const x = px + dx * rx, y = py + dy * ry; g.beginPath(); g.ellipse(x, y, 26 * s, 9 * s, 0, 0.4, TAU - 0.1); g.lineTo(x, y); g.closePath(); fs('#3da35a', 3); }
  if (st.reeds) for (const d of [-1, 1]) for (let k = 0; k < 4; k++) {
    const x = px + d * (rx - 10 + k * 9), y = py - 4 + k * 8;
    line([x, y, x + d * 4, y - 60 - k * 6], 4, '#2f8a3e');
    if (k % 2 === 0) E(x + d * 4, y - 66 - k * 6, 5, 12, '#8b5a2b', 0, 3);
  }
}
function tufts(col, n = 70, ybase) {
  const x0 = vx0 - 20, x1 = vx1 + 20, y1 = vy1 + 20, yb = ybase ?? L.gy + 12;
  g.lineWidth = 3.5; g.strokeStyle = col;
  for (let i = 0; i < n; i++) {
    const x = x0 + rnd(i + 200) * (x1 - x0), y = yb + rnd(i + 300) * (y1 - yb - 10);
    if (L.pond) { const [px, py, rx, ry] = L.pond; if (((x - px) / (rx + 30)) ** 2 + ((y - py) / (ry + 30)) ** 2 < 1) continue; }
    g.beginPath(); g.moveTo(x - 7, y - 10); g.lineTo(x - 2, y); g.lineTo(x, y - 13); g.lineTo(x + 3, y); g.lineTo(x + 8, y - 9); g.stroke();
  }
}
function hill2(x) { return L.hz - 12 * Math.sin(x * 0.006 + 2) - 8 * Math.sin(x * 0.017); }
function hill1(x) { return L.hz - 58 - 38 * Math.sin(x * 0.0045 + 1.2) - 22 * Math.sin(x * 0.013 + 0.4); }
function bgFazenda() {
  hillsBG('#a6dd8a', '#7cc463', ['#8be874', '#62d150', '#46bb43']);
  const x0 = vx0 - 20, x1 = vx1 + 20;
  g.beginPath(); g.moveTo(x0, L.road - 17); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, L.road - 17 + 3 * Math.sin(x * 0.02));
  for (let x = x1 + 20; x >= x0 - 20; x -= 20) g.lineTo(x, L.road + 17 + 3 * Math.sin(x * 0.025 + 1)); g.closePath(); fs('#e6c48a', 3, '#c9a063');
  for (let i = 0; i < 40; i++) { const x = x0 + rnd(i + 40) * (x1 - x0); E(x, L.road + (rnd(i + 80) - 0.5) * 20, 4, 2.5, '#c9a063', 0, 0); }
  const [mx, my, mrx, mry] = L.mud; E(mx, my, mrx, mry, '#a8754a', 0, 0); E(mx - 20, my - 4, mrx * 0.5, mry * 0.4, '#8f623c', 0, 0);
  pondBG({ bank: '#c9a063', w1: '#2f9be0', w2: '#6cc8ff', pads: true, reeds: true });
  tufts('#3fae45');
}
function bgSelva() {
  const x0 = vx0 - 20, x1 = vx1 + 20;
  g.beginPath(); g.moveTo(x0, L.hz); for (let x = x0; x <= x1 + 40; x += 40) g.lineTo(x, L.hz - 150 - 90 * Math.abs(Math.sin(x * 0.004 + 0.5)) - 40 * Math.sin(x * 0.011)); g.lineTo(x1 + 40, L.hz); g.closePath(); fs('#8fcfb0', 0);
  const bush = []; for (let x = x0; x <= x1 + 60; x += 55) bush.push([x, L.hz - 40 - 30 * rnd(x), 50 + 20 * rnd(x + 1)]);
  blob(bush, '#2e8b4a', 0); blob(bush.map(([x, y, r], i) => [x + 20, y + 24, r * 0.7]), '#3fae5a', 0);
  hillsBG('#2e8b4a', null, ['#6ccf5a', '#4fbf50', '#3aa84a'], 0);
  pondBG({ bank: '#7a9a4a', w1: '#2fa8c8', w2: '#6cd8e8', pads: true, reeds: true });
  g.save(); for (let i = 0; i < 16; i++) { const x = vx0 + rnd(i + 700) * (vx1 - vx0), y = L.gy + 30 + rnd(i + 710) * (vy1 - L.gy - 40); if (L.pond && inPond(x, y)) continue; for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) { g.save(); g.translate(x, y); g.rotate(a); E(0, -20, 6, 22, '#2e9e4a', 0, 0); g.restore(); } } g.restore();
  tufts('#2e8b3e', 50);
  dBigTree(L.bigTree[0], L.bigTree[1]);
  dStump(L.stump[0], L.stump[1]);
}
function bgSavana() {
  hillsBG('#e8c97a', null, ['#f4d98a', '#e8c25a', '#d9a84a']);
  for (let i = 0; i < 6; i++) { const x = vx0 + (i + 0.5) * (vx1 - vx0) / 6 + 40 * rnd(i + 30), y = hill1(x) + 12; line([x, y, x, y - 30], 5, '#9a7a4a'); blobE([[x, y - 34, 34, 9]], '#9ab060', 0); }
  const x0 = vx0 - 20, x1 = vx1 + 20; g.lineWidth = 3.5; g.strokeStyle = '#c99a3a';
  for (let i = 0; i < 90; i++) { const x = x0 + rnd(i + 900) * (x1 - x0), y = L.gy + 10 + rnd(i + 910) * (vy1 - L.gy); if (L.pond && inPond(x, y)) continue; for (const d of [-8, -3, 2, 7]) { g.beginPath(); g.moveTo(x + d * 0.3, y); g.quadraticCurveTo(x + d, y - 10, x + d * 1.6, y - 18 - rnd(i + d) * 8); g.stroke(); } }
  pondBG({ bank: '#b8864a', w1: '#4aa8d8', w2: '#8ad0f0', pads: false, reeds: true });
}
function bgDeserto() {
  const x0 = vx0 - 20, x1 = vx1 + 20, y1 = vy1 + 20;
  for (let i = 0; i < 3; i++) { const x = vx0 + (0.15 + i * 0.35) * (vx1 - vx0), w = 90 + 40 * rnd(i), h = 60 + 40 * rnd(i + 3); R(x - w, L.hz - 40 - h, w * 2, h + 40, 10, '#d98e5a', 0); g.fillStyle = '#c47a4a'; g.fillRect(x - w, L.hz - 40 - h + 14, w * 2, 8); }
  g.beginPath(); g.moveTo(x0, y1); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, L.hz - 40 - 30 * Math.sin(x * 0.005 + 1) - 14 * Math.sin(x * 0.013)); g.lineTo(x1 + 20, y1); g.closePath(); fs('#f2c98a', 0);
  const gr = g.createLinearGradient(0, L.hz, 0, L.h + 80); gr.addColorStop(0, '#f9dfa8'); gr.addColorStop(1, '#e8b870');
  g.beginPath(); g.moveTo(x0, y1); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, hill2(x)); g.lineTo(x1 + 20, y1); g.closePath(); g.fillStyle = gr; g.fill();
  g.lineWidth = 3; g.strokeStyle = 'rgba(200,150,80,.5)';
  for (let i = 0; i < 26; i++) { const x = x0 + rnd(i + 400) * (x1 - x0), y = L.gy + rnd(i + 410) * (vy1 - L.gy); if (L.pond && inPond(x, y)) continue; g.beginPath(); g.moveTo(x - 30, y); g.quadraticCurveTo(x, y - 8, x + 30, y); g.stroke(); }
  pondBG({ bank: '#8ac060', w1: '#2fb0d0', w2: '#7ae0f0', pads: false, reeds: true });
  dRock(L.rock[0], L.rock[1], '#c9955a');
}
function bgPantano() {
  hillsBG('#7fa890', '#5a8a6a', ['#8ab86a', '#6a9a55', '#557f45']);
  for (const [x, y] of L.willows) dWillow(x, y);
  pondBG({ bank: '#6b6a3a', w1: '#4f8a7a', w2: '#7ab0a0', pads: true, reeds: true });
  tufts('#4a7a3a', 60);
  dLog(L.log[0], L.log[1]);
  g.fillStyle = 'rgba(255,255,255,.1)'; for (let k = 0; k < 3; k++) g.fillRect(vx0, L.hz - 40 + k * 26, vx1 - vx0, 10);
}
function bgMar() {
  const x0 = vx0 - 20, x1 = vx1 + 20, y1 = vy1 + 20, sf = L.surface;
  const wg = g.createLinearGradient(0, sf, 0, L.hz); wg.addColorStop(0, '#4fd0ff'); wg.addColorStop(1, '#1f78c8');
  g.beginPath(); g.moveTo(x0, y1); g.lineTo(x0, sf); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, sf + 6 * Math.sin(x * 0.03)); g.lineTo(x1 + 20, y1); g.closePath(); g.fillStyle = wg; g.fill();
  g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.75)'; g.beginPath(); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, sf + 6 * Math.sin(x * 0.03)); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.08)';
  for (let i = 0; i < 6; i++) { const x = vx0 + (i + 0.3) * (vx1 - vx0) / 6; g.beginPath(); g.moveTo(x, sf); g.lineTo(x + 60, sf); g.lineTo(x + 180, L.hz); g.lineTo(x + 40, L.hz); g.closePath(); g.fill(); }
  const sg = g.createLinearGradient(0, L.hz, 0, L.h + 80); sg.addColorStop(0, '#f2d9a0'); sg.addColorStop(1, '#d9b878');
  g.beginPath(); g.moveTo(x0, y1); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, L.hz - 10 * Math.sin(x * 0.008 + 1)); g.lineTo(x1 + 20, y1); g.closePath(); g.fillStyle = sg; g.fill();
  for (let i = 0; i < 7; i++) { const x = vx0 + rnd(i + 50) * (vx1 - vx0), y = L.hz - 4; blobE([[x, y, 40 + 20 * rnd(i), 20], [x + 30, y + 4, 24, 14]], '#8a9ab0', 6); }
  const cor = ['#ff7a9a', '#ffb02e', '#b57cff']; for (let i = 0; i < 5; i++) { const x = vx0 + rnd(i + 60) * (vx1 - vx0), y = L.hz + 6; g.save(); g.translate(x, y); for (const a of [-0.6, 0, 0.6]) { g.save(); g.rotate(a); line([0, 0, 0, -50], 12, OL); line([0, 0, 0, -50], 7, cor[i % 3]); C(0, -50, 8, cor[i % 3], 3); g.restore(); } g.restore(); }
  g.fillStyle = 'rgba(180,140,80,.35)'; for (let i = 0; i < 40; i++) { const x = x0 + rnd(i + 120) * (x1 - x0), y = L.hz + 20 + rnd(i + 130) * (vy1 - L.hz); g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
}
function bgPolo() {
  const x0 = vx0 - 20, x1 = vx1 + 20, y1 = vy1 + 20;
  g.beginPath(); g.moveTo(x0, L.hz); for (let x = x0; x <= x1 + 40; x += 40) g.lineTo(x, L.hz - 60 - 90 * Math.abs(Math.sin(x * 0.005 + 0.3))); g.lineTo(x1 + 40, L.hz); g.closePath(); fs('#dceefa', 4, '#a8c8e0');
  g.fillStyle = '#5fb0e0'; g.fillRect(x0, L.hz, x1 - x0, 60);
  for (let i = 0; i < 5; i++) { const x = vx0 + rnd(i + 20) * (vx1 - vx0), w = 40 + 50 * rnd(i + 21); g.beginPath(); g.moveTo(x - w, L.hz + 30); g.lineTo(x - w * 0.6, L.hz - 20 - 30 * rnd(i)); g.lineTo(x + w * 0.2, L.hz - 35 - 30 * rnd(i + 2)); g.lineTo(x + w, L.hz + 30); g.closePath(); fs('#ffffff', 4, '#8ab8d8'); }
  const gr = g.createLinearGradient(0, L.hz + 50, 0, L.h + 80); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#cfe6f7');
  g.beginPath(); g.moveTo(x0, y1); for (let x = x0; x <= x1 + 20; x += 20) g.lineTo(x, L.hz + 52 - 6 * Math.sin(x * 0.01)); g.lineTo(x1 + 20, y1); g.closePath(); fs(gr, 4, '#a8c8e0');
  g.lineWidth = 2.5; g.strokeStyle = '#bcd8ee'; for (let i = 0; i < 18; i++) { const x = x0 + rnd(i + 80) * (x1 - x0), y = L.gy + rnd(i + 81) * (vy1 - L.gy); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20, y + 6); g.lineTo(x + 34, y + 2); g.stroke(); }
  pondBG({ bank: '#e8f4fc', w1: '#2f7ab8', w2: '#4fa0d8', pads: false, reeds: false });
  dRock(L.rock[0], L.rock[1], '#a9b8c8', true);
}
function drawFence() {
  const top = L.fence - 64, x0 = vx0 - 40, x1 = vx1 + 40;
  for (const yy of [top + 10, top + 36]) { g.fillStyle = '#c98d4a'; g.fillRect(x0, yy, x1 - x0, 14); g.lineWidth = 4; g.strokeStyle = OL; g.strokeRect(x0, yy, x1 - x0, 14); }
  for (let x = Math.floor(x0 / 110) * 110; x < x1; x += 110) { R(x - 10, top - 6, 20, 72, 6, '#b57a3a', 4); line([x - 4, top + 6, x - 4, top + 56], 2, '#9a6530'); }
}

// ================= Cenários: arranjo deitado (1600x900) e em pé (900x1600) =================
const SCENES = {
  fazenda: {
    thumb: 'vaca', fx: 'flor', bfly: true, bg: bgFazenda, fence: drawFence, sky: [['#4fb8ff', '#c7efff'], ['#24357e', '#5a5fb4']], tg: ['#8be874', '#46bb43'],
    land: {
      w: 1600, h: 900, hz: 392, road: 430, fence: 464, sun: [1150, 128], pond: [1275, 742, 235, 82], mud: [640, 800, 110, 26],
      barn: [215, 450], tree: { k: 'maca', x: 1440, y: 450 }, tractor: 1110, chick: [50, 772, 430, 892],
      clouds: [[300, 120, 1], [760, 92, 0.8], [1380, 180, 0.85]],
      A: { vaca: [560, 588, 1, 1], cavalo: [845, 566, 0.95, 1], ovelha: [300, 655, 1, 1], porco: [640, 800, 1, -1], cachorro: [930, 812, 1, 1],
        gato: [1060, 605, 1, -1], galinha: [120, 850, 1, 1], galo: [440, 394, 0.85, 1], pato: [1215, 745, 1, 1], sapo: [1395, 770, 1, -1] },
      nest: [232, 858],
    },
    port: {
      w: 900, h: 1600, hz: 560, road: 598, fence: 632, sun: [650, 218], pond: [565, 1395, 265, 88], mud: [505, 1102, 105, 24],
      barn: [185, 618], tree: { k: 'maca', x: 770, y: 618 }, tractor: 470, chick: [40, 1445, 300, 1590],
      clouds: [[180, 150, 0.8], [560, 95, 0.75], [330, 330, 0.7]],
      A: { vaca: [275, 818, 1, 1], cavalo: [655, 800, 0.95, -1], ovelha: [205, 1068, 1, 1], porco: [505, 1102, 1, -1], cachorro: [770, 1130, 1, -1],
        gato: [150, 1300, 1, 1], galinha: [110, 1545, 1, 1], galo: [330, 562, 0.85, 1], pato: [505, 1398, 1, 1], sapo: [705, 1425, 1, -1] },
      nest: [222, 1553], as: 1.15,
    },
  },
  selva: {
    thumb: 'macaco', fx: 'flor', pal: ['#ff4f7a', '#ffb02e', '#ff7ad9', '#fff3a0', '#ff5a3a'], bfly: true, bg: bgSelva, sky: [['#5cc8ff', '#d4f5e0'], ['#1f3a6a', '#3f6a7a']], tg: ['#6ccf5a', '#3aa84a'],
    land: {
      w: 1600, h: 900, hz: 420, sun: [1180, 120], clouds: [[460, 110, 0.9], [920, 80, 0.75]], pond: [1230, 775, 230, 78], bigTree: [170, 480], stump: [1075, 585],
      tree: { k: 'banana', x: 1470, y: 500 },
      A: { papagaio: [288, 246, 0.95, 1], elefante: [560, 620, 1, 1], macaco: [870, 565, 1, -1], tucano: [1075, 585, 1, -1], tigre: [330, 790, 1, 1], cobra: [730, 835, 1, 1] },
    },
    port: {
      w: 900, h: 1600, hz: 600, sun: [660, 210], clouds: [[220, 150, 0.8], [540, 110, 0.7]], pond: [560, 1430, 260, 85], bigTree: [130, 680], stump: [700, 1135],
      tree: { k: 'banana', x: 790, y: 690 },
      A: { papagaio: [248, 446, 0.95, 1], elefante: [320, 890, 1, 1], macaco: [700, 870, 1, -1], tucano: [700, 1135, 1, -1], tigre: [260, 1160, 1, 1], cobra: [150, 1440, 1, 1] }, as: 1.1,
    },
  },
  savana: {
    thumb: 'leao', fx: 'flor', pal: ['#ff8a3d', '#ffd23f', '#fff3a0', '#ff5a5f'], bfly: true, bg: bgSavana, sky: [['#5ab8ff', '#ffe6b0'], ['#2a2f7a', '#6a4f9a']], tg: ['#f4d98a', '#d9a84a'],
    land: {
      w: 1600, h: 900, hz: 430, sun: [1180, 125], clouds: [[380, 110, 0.85], [850, 85, 0.7]], pond: [1110, 800, 230, 70], tree: { k: 'acacia', x: 1390, y: 490 },
      A: { girafa: [270, 650, 0.88, 1], leao: [600, 690, 1, 1], zebra: [900, 620, 0.95, -1], avestruz: [430, 860, 0.95, 1], hipopotamo: [1100, 800, 1, -1], rinoceronte: [1400, 700, 1, -1] },
    },
    port: {
      w: 900, h: 1600, hz: 600, sun: [660, 215], clouds: [[200, 160, 0.8], [560, 110, 0.7]], pond: [560, 1440, 250, 80], tree: { k: 'acacia', x: 720, y: 660 },
      A: { girafa: [200, 910, 0.85, 1], leao: [610, 910, 1, -1], zebra: [240, 1180, 0.9, 1], rinoceronte: [650, 1180, 1, -1], avestruz: [140, 1460, 0.95, 1], hipopotamo: [580, 1440, 1, 1] }, as: 1.05,
    },
  },
  deserto: {
    thumb: 'camelo', fx: 'cacto', bg: bgDeserto, sky: [['#6ac0ff', '#ffe0a0'], ['#2a2a6a', '#7a4a7a']], tg: ['#f9dfa8', '#e8b870'],
    land: {
      w: 1600, h: 900, hz: 440, sun: [1150, 125], clouds: [[420, 110, 0.8]], pond: [1170, 790, 190, 55], tree: { k: 'coco', x: 1360, y: 770 },
      cactus: [[440, 570, 1], [1240, 530, 0.8]], rock: [880, 830], tumble: 600,
      A: { camelo: [720, 650, 1, 1], cascavel: [320, 800, 1, 1], suricato: [1000, 640, 1, -1], feneco: [560, 830, 1, 1], lagarto: [880, 794, 1, -1] },
    },
    port: {
      w: 900, h: 1600, hz: 620, sun: [660, 215], clouds: [[250, 160, 0.75]], pond: [540, 1430, 200, 60], tree: { k: 'coco', x: 760, y: 1410 },
      cactus: [[150, 790, 1], [790, 730, 0.8]], rock: [230, 1460], tumble: 770,
      A: { camelo: [440, 900, 1, 1], suricato: [770, 950, 1, -1], cascavel: [200, 1160, 1, 1], feneco: [610, 1180, 1, -1], lagarto: [230, 1424, 1, 1] }, as: 1.1,
    },
  },
  pantano: {
    thumb: 'jacare', fx: 'cogumelo', bfly: true, fire: true, bg: bgPantano, sky: [['#8ac8e8', '#d8eee0'], ['#1f2f5a', '#3f5a6a']], tg: ['#8ab86a', '#557f45'],
    land: {
      w: 1600, h: 900, hz: 410, sun: [1180, 115], clouds: [[400, 110, 0.8], [900, 85, 0.7]], pond: [900, 790, 560, 115], willows: [[160, 440], [1470, 440]], log: [560, 700],
      A: { capivara: [200, 660, 1, 1], tartaruga: [560, 700, 1, 1], libelula: [760, 540, 1, 1], jacare: [880, 815, 1, 1], sapo: [1230, 825, 1, -1], garca: [1420, 745, 1, -1] },
    },
    port: {
      w: 900, h: 1600, hz: 580, sun: [660, 200], clouds: [[200, 150, 0.8], [560, 100, 0.7]], pond: [450, 1320, 420, 165], willows: [[110, 610], [800, 610]], log: [290, 1190],
      A: { capivara: [250, 900, 1, 1], libelula: [620, 830, 1, -1], tartaruga: [290, 1190, 1, 1], jacare: [480, 1340, 1, 1], sapo: [720, 1370, 1, -1], garca: [770, 1170, 1, -1] }, as: 1.05,
    },
  },
  mar: {
    thumb: 'peixe', fx: 'concha', sea: true, bg: bgMar, sky: [['#6ac8ff', '#c7efff'], ['#24357e', '#5a5fb4']], tg: ['#4fd0ff', '#1f78c8'],
    land: {
      w: 1600, h: 900, surface: 150, hz: 770, sun: [1150, 66], clouds: [], chest: [1330, 812],
      weed: [[110, 800, 180], [240, 790, 140], [780, 795, 160], [1180, 800, 190], [1500, 795, 150]],
      A: { aguaviva: [300, 300, 1, 1], baleia: [820, 370, 1, 1], golfinho: [1300, 260, 0.9, -1], peixe: [480, 540, 1, 1], polvo: [600, 815, 1, 1], caranguejo: [1010, 845, 1, 1] },
    },
    port: {
      w: 900, h: 1600, surface: 190, hz: 1250, sun: [650, 100], clouds: [], chest: [760, 1300],
      weed: [[80, 1280, 170], [330, 1270, 130], [620, 1285, 160], [870, 1275, 150]],
      A: { aguaviva: [720, 440, 1, 1], golfinho: [300, 340, 0.85, 1], baleia: [450, 660, 0.8, 1], peixe: [420, 970, 1, 1], polvo: [200, 1305, 1, 1], caranguejo: [490, 1350, 1, 1] }, as: 1.1,
    },
  },
  polo: {
    thumb: 'pinguim', fx: 'boneco', snow: true, bg: bgPolo, sky: [['#8ad0ff', '#eaf7ff'], ['#15204a', '#2f3f7a']], tg: ['#ffffff', '#cfe6f7'],
    land: {
      w: 1600, h: 900, hz: 430, sun: [1160, 120], clouds: [[400, 110, 0.85], [880, 85, 0.7]], pond: [720, 850, 130, 38], igloo: [1330, 575], rock: [170, 585],
      A: { coruja: [170, 549, 1, 1], urso: [520, 670, 1, 1], pinguim: [870, 700, 1, -1], morsa: [1110, 710, 1, -1], foca: [330, 810, 1, 1] },
    },
    port: {
      w: 900, h: 1600, hz: 600, sun: [660, 210], clouds: [[220, 160, 0.8], [560, 110, 0.7]], pond: [470, 1450, 130, 38], igloo: [700, 770], rock: [150, 770],
      A: { coruja: [150, 734, 1, 1], urso: [300, 980, 1, 1], pinguim: [690, 1010, 1, -1], morsa: [260, 1230, 1, 1], foca: [650, 1250, 1, -1] }, as: 1.1,
    },
  },
};
const SCENE_ORDER = ['fazenda', 'selva', 'savana', 'deserto', 'pantano', 'mar', 'polo'];
for (const sc of Object.values(SCENES)) for (const k of ['land', 'port']) {
  const l = sc[k];
  l.gy = l.fence ? l.fence + 8 : sc.sea ? l.hz + 10 : l.hz + 30;
  if (l.fence) l.galoY = l.fence - 70;
}
Object.assign(DEF, {
  macaco: { hit: [0, -75, 82], mouth: [4, -96], top: [4, -150], sh: 50, mr: 10, dur: 1.1 },
  elefante: { hit: [25, -120, 128], mouth: [150, -160], top: [110, -200], sh: 100, mr: 3, dur: 1.3 },
  tigre: { hit: [15, -85, 112], mouth: [92, -84], top: [90, -160], sh: 95, mr: 4, dur: 1.35 },
  leao: { hit: [15, -90, 118], mouth: [92, -84], top: [90, -175], sh: 95, mr: 3, dur: 1.6 },
  papagaio: { hit: [0, -45, 58], mouth: [40, -64], top: [6, -92], sh: 0, mr: 12, dur: 0.9 },
  tucano: { hit: [14, -45, 60], mouth: [64, -60], top: [8, -90], sh: 0, mr: 10, dur: 0.8 },
  cobra: { hit: [6, -48, 62], mouth: [40, -96], top: [28, -120], sh: 45, mr: 14, dur: 1.0 },
  cascavel: { hit: [6, -48, 62], mouth: [40, -96], top: [28, -120], sh: 45, mr: 14, dur: 1.0 },
  girafa: { hit: [40, -200, 140], mouth: [92, -290], top: [88, -350], sh: 70, mr: 6, dur: 1.0 },
  zebra: { hit: [20, -140, 128], mouth: [114, -172], top: [112, -262], sh: 100, mr: 12, dur: 0.7 },
  hipopotamo: { hit: [25, -75, 112], mouth: [140, -70], top: [100, -140], sh: 95, mr: 5, dur: 0.9 },
  avestruz: { hit: [15, -150, 115], mouth: [78, -262], top: [52, -288], sh: 60, mr: 8, dur: 1.0 },
  rinoceronte: { hit: [20, -85, 112], mouth: [150, -80], top: [100, -158], sh: 95, mr: 6, dur: 1.0 },
  camelo: { hit: [25, -130, 132], mouth: [150, -205], top: [120, -248], sh: 85, mr: 4, dur: 1.35 },
  suricato: { hit: [0, -60, 52], mouth: [18, -96], top: [0, -124], sh: 24, mr: 18, dur: 0.5 },
  feneco: { hit: [0, -55, 62], mouth: [20, -68], top: [8, -145], sh: 38, mr: 14, dur: 0.6 },
  lagarto: { hit: [0, -16, 48], mouth: [54, -16], top: [36, -42], sh: 0, mr: 16, dur: 0.5 },
  jacare: { hit: [0, -22, 112], mouth: [150, -25], top: [62, -60], sh: 0, mr: 3, dur: 1.15 },
  garca: { hit: [10, -130, 82], mouth: [70, -204], top: [32, -228], sh: 0, mr: 9, dur: 0.6 },
  tartaruga: { hit: [5, -30, 58], mouth: [66, -24], top: [10, -64], sh: 0, mr: 8, dur: 0.5 },
  libelula: { hit: [0, 0, 54], mouth: [28, -4], top: [0, -28], sh: 0, mr: 20, dur: 0.8, swim: [130, 30, 0.45] },
  capivara: { hit: [10, -50, 88], mouth: [100, -52], top: [54, -110], sh: 80, mr: 12, dur: 0.85 },
  peixe: { hit: [0, 0, 50], mouth: [32, 4], top: [0, -28], sh: 0, mr: 12, dur: 0.5, swim: [190, 12, 0.32] },
  baleia: { hit: [0, 0, 140], mouth: [120, 14], top: [30, -72], sh: 0, mr: 2, dur: 1.9, swim: [90, 10, 0.12] },
  golfinho: { hit: [0, -6, 82], mouth: [94, 2], top: [0, -52], sh: 0, mr: 18, dur: 1.05, swim: [140, 22, 0.24] },
  polvo: { hit: [0, -58, 72], mouth: [0, -50], top: [0, -122], sh: 50, mr: 9, dur: 0.6 },
  caranguejo: { hit: [0, -32, 60], mouth: [0, -18], top: [0, -78], sh: 40, mr: 16, dur: 0.5, swim: [60, 0, 0.3] },
  aguaviva: { hit: [0, -8, 58], mouth: [0, -10], top: [0, -60], sh: 0, mr: 6, dur: 0.9, swim: [0, 32, 0.5] },
  pinguim: { hit: [0, -58, 62], mouth: [32, -86], top: [4, -122], sh: 34, mr: 14, dur: 0.5 },
  urso: { hit: [15, -82, 112], mouth: [130, -88], top: [90, -142], sh: 95, mr: 4, dur: 1.2 },
  foca: { hit: [12, -36, 84], mouth: [86, -36], top: [62, -78], sh: 75, mr: 12, dur: 0.75 },
  morsa: { hit: [10, -52, 96], mouth: [90, -50], top: [72, -112], sh: 85, mr: 4, dur: 1.2 },
  coruja: { hit: [0, -52, 58], mouth: [0, -66], top: [0, -112], sh: 0, mr: 5, dur: 1.4 },
});
DEF.pato.swim = [60, 0, 0.25];


// ================= Estado =================
let root, cv, g, bgCv, fenceCv, W = 0, H = 0, DPR = 1, K = 1, OX = 0, OY = 0, L = SCENES.fazenda.land, lname = '';
let sceneId = 'fazenda', scene = SCENES.fazenda, inMenu = true;
let vx0 = 0, vx1 = 1600, vy0 = 0, vy1 = 900;
let running = false, raf = 0, last = 0, T = 0, built = false;
let night = 0, nightTarget = 0, rainbow = 0, idle = 0, ambT = 6, fxT = 0;
let guess = null, lastGuess = '', stars = 0;
const timers = [];
const later = (s, fn) => timers.push({ at: T + s, fn });
const parts = [];
let animals = [], clouds = [], chicks = [], flowers = [], apples = [], drops = [], fishes = [], starsSky = [], cacti = [];
const nest = { x: 0, y: 0, eggs: [0, 1, 2].map(s => ({ s, taps: 0, wob: 0, pop: 1 })) };
const tractor = { x: 0, mode: 'park', v: 0, lap: false, rot: 0, puff: 0 };
const barn = { t: 9 }, chest = { t: 9 }, igloo = { t: 9 };
const tree = { t: 9, owl: 0, k: '', slots: [], regrow: [] };
const tumble = { x: 0, rot: 0, jy: 0, vy: 0 };
const butterflies = [0, 1, 2].map(i => ({ ph: i * 2.1, boost: 0, c: ['#ff7ab8', '#ffd23f', '#7fc8ff'][i] }));

function layoutScene() {
  const old = {}; for (const a of animals) old[a.id] = a;
  animals = Object.entries(L.A).map(([id, [x, y, sc, face]], i) => Object.assign(old[id] || { hop: 0, hopH: 1, talk: 0, blink: rr(1, 4), bl: 0, zz: rr(0, 3), ph: i * 1.7, happy: 0 },
    { id, x, y, bx: x, by: y, sc: sc * (L.as || 1), face, face0: face, def: DEF[id] }));
  const gl = animals.find(a => a.id === 'galo'); if (gl) { gl.y = gl.by = L.galoY; }
  if (L.nest) [nest.x, nest.y] = L.nest;
  if (L.chick) { const [cx0, cy0, cx1, cy1] = L.chick; for (const c of chicks) { c.x = clamp(c.x, cx0, cx1); c.y = clamp(c.y, cy0, cy1); c.tx = c.x; c.ty = c.y; } }
  tractor.x = L.tractor || 0; tractor.mode = 'park'; tractor.v = 0;
  clouds = (L.clouds || []).map(([x, y, s], i) => ({ x, y, s, sp: 8 + i * 4, rain: 0 }));
  flowers = []; apples = []; drops = []; fishes = []; parts.length = 0; rainbow = 0;
  const tk = L.tree ? L.tree.k : '';
  if (tree.k !== tk) { tree.k = tk; tree.slots = tk ? TREES[tk].slots.map(() => 1) : []; tree.regrow = tree.slots.map(() => 0); }
  cacti = (L.cactus || []).map(([x, y, s]) => ({ x, y, s, t: 9, fl: 0 }));
  tumble.x = vx0 + 200; tumble.jy = 0; tumble.vy = 0;
  starsSky = []; const sb = L.surface ? L.surface - 30 : L.hz - 150;
  for (let i = 0; i < 46; i++) starsSky.push({ x: vx0 + rnd(i + 3) * (vx1 - vx0), y: vy0 + 10 + rnd(i + 90) * (sb - vy0 - 10), s: 3 + rnd(i + 7) * 5, p: rnd(i) * 6 });
}

// ================= Partículas =================
const CONF = ['#ff5a5f', '#ffd23f', '#3ccf5a', '#4f8dff', '#b57cff', '#ff8a3d', '#ff7ab8'];
function add(kind, x, y, o = {}) { if (parts.length > 420) parts.shift(); parts.push(Object.assign({ kind, x, y, vx: 0, vy: 0, life: 1, max: 1, rot: 0, vr: 0, s: 1, c: pick(CONF), gr: 0 }, o)); }
function burst(x, y, n = 30, spread = 1) {
  for (let i = 0; i < n; i++) { const a = rr(-Math.PI, 0), v = rr(250, 650) * spread; add('conf', x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, gr: 900, life: rr(1.2, 2), vr: rr(-10, 10), s: rr(0.8, 1.4) }); }
}
function sparks(x, y, n = 8, c = '#ffe14d') { for (let i = 0; i < n; i++) { const a = rr(0, TAU), v = rr(80, 260); add('spark', x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rr(0.5, 0.9), c, s: rr(0.7, 1.3) }); } }
function bubbles(x, y, n = 6) { for (let i = 0; i < n; i++) add('bubble', x + rr(-14, 14), y + rr(-10, 10), { vy: -rr(60, 130), life: rr(1.5, 2.6), max: 2.6, s: rr(0.5, 1.3) }); }
function updParts(dt) {
  const top = L.surface || -9999;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
    p.vy += p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.kind === 'note' || p.kind === 'heart' || p.kind === 'zzz' || p.kind === 'bubble') p.x += Math.sin(T * 4 + p.s * 9) * 20 * dt;
    if (p.kind === 'flake') p.x += Math.sin(T * 1.5 + p.s * 7) * 25 * dt;
    if (p.kind === 'bubble' && p.y < top + 8) { parts.splice(i, 1); continue; }
    if (p.kind === 'conf') p.vx *= 0.99;
    if (p.kind === 'spark') { p.vx *= 0.94; p.vy *= 0.94; }
  }
}
function dHeart(s, c) { g.beginPath(); g.moveTo(0, 6 * s); g.bezierCurveTo(-14 * s, -4 * s, -8 * s, -16 * s, 0, -8 * s); g.bezierCurveTo(8 * s, -16 * s, 14 * s, -4 * s, 0, 6 * s); fs(c, 2.5, '#fff'); }
function dStar4(r, c) { g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rad = k % 2 ? r * 0.35 : r; g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } g.closePath(); g.fillStyle = c; g.fill(); }
function drawParts() {
  for (const p of parts) {
    const a = p.kind === 'flake' ? Math.min(1, p.life) : clamp(p.life / Math.min(p.max, 0.5), 0, 1);
    g.save(); g.globalAlpha = a; g.translate(p.x, p.y); g.rotate(p.rot);
    switch (p.kind) {
      case 'note': { const s = p.s * 1.3; E(0, 0, 8 * s, 6 * s, p.c, -0.4, 2.5); line([7 * s, -2 * s, 7 * s, -28 * s], 3.5 * s, p.c); g.beginPath(); g.moveTo(7 * s, -28 * s); g.quadraticCurveTo(18 * s, -22 * s, 16 * s, -12 * s); g.lineWidth = 3.5 * s; g.strokeStyle = p.c; g.stroke(); break; }
      case 'heart': dHeart(p.s * 1.4, '#ff5a8a'); break;
      case 'conf': g.fillStyle = p.c; g.fillRect(-7 * p.s, -4 * p.s, 14 * p.s, 8 * p.s); break;
      case 'coin': C(0, 0, 9 * p.s, '#ffd23f', 3); C(-2, -2, 3, '#fff3a0', 0); break;
      case 'spark': dStar4(12 * p.s, p.c); break;
      case 'zzz': { const s = p.s * 9; line([-s, -s, s, -s, -s, s, s, s], 5, '#2a3a7a'); line([-s, -s, s, -s, -s, s, s, s], 3, '#fff'); break; }
      case 'puff': { const s = 1 + (1 - p.life / p.max) * 1.6; C(0, 0, 12 * p.s * s, 'rgba(235,235,240,.9)', 0); break; }
      case 'ring': { const s = 1 + (1 - p.life / p.max) * 2.2; g.beginPath(); g.ellipse(0, 0, 20 * s * p.s, 6 * s * p.s, 0, 0, TAU); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); break; }
      case 'drip': C(0, 0, 4 * p.s, '#8fd3ff', 0); break;
      case 'bubble': C(0, 0, 8 * p.s, 'rgba(255,255,255,.18)', 0); g.beginPath(); g.arc(0, 0, 8 * p.s, 0, TAU); g.lineWidth = 2.5; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); C(-3 * p.s, -3 * p.s, 2 * p.s, '#fff', 0); break;
      case 'flake': C(0, 0, 4 * p.s, '#ffffff', 0); break;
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
  a.lastT = T; a.hop = 1; a.hopH = a.id === 'ovelha' || a.id === 'sapo' || a.id === 'suricato' || a.id === 'macaco' ? 1.6 : d.swim ? 0.6 : 1; a.happy = 2.5;
  a.talk = Math.min(3, say(a.id) || d.dur); a.dur = a.talk;
  const [mx, my] = world(a, d.mouth[0], d.mouth[1]), [tx, ty] = world(a, d.top[0], d.top[1]);
  if (scene.sea) bubbles(mx + a.face * 20, my, 8);
  else for (let i = 0; i < 3; i++) add('note', mx + a.face * 20, my - 10, { vx: a.face * rr(30, 90), vy: rr(-140, -90), life: rr(1.2, 1.7), max: 1.7, s: rr(0.8, 1.2) });
  for (let i = 0; i < 2; i++) add('heart', tx + rr(-20, 20), ty, { vy: rr(-110, -70), life: 1.3, max: 1.3, s: rr(0.8, 1.2) });
  if (a.id === 'galinha' && nest.eggs.length < 3) later(0.95, layEgg);
  if (a.id === 'pato' || a.id === 'jacare' || a.id === 'garca') for (let i = 0; i < 2; i++) add('ring', a.x, a.y + 2, { life: 1 + i * 0.3, max: 1.3, s: 1.4 });
  if (a.id === 'baleia') for (let i = 0; i < 14; i++) add('drip', tx, ty, { vx: rr(-90, 90), vy: rr(-380, -240), gr: 500, life: 1, max: 1, s: rr(1, 1.6) });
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
    const ids = animals.map(a => a.id); let id;
    do { id = pick(ids); } while (id === lastGuess && ids.length > 1);
    lastGuess = id; guess = { id, t: 0, hint: 4 };
  }
  const a = animals.find(b => b.id === guess.id); if (!a) { guess = null; return; }
  a.talk = 0; say(guess.id);
  root.querySelector('#fzEar').classList.add('on');
}
function toggleNight() {
  nightTarget = nightTarget > 0.5 ? 0 : 1;
  if (nightTarget) SND.noite();
  else later(0.9, () => { const gl = animals.find(b => b.id === 'galo'); if (gl) { gl.lastT = -9; react(gl, true); } else SND.passarinho(); });
}
function tapTractor() {
  if (tractor.mode === 'go') { SND.bibi(); return; }
  tractor.mode = 'go'; tractor.v = 0; tractor.lap = false;
  SND.trator((vx1 - vx0 + 440) / 400 + 0.8);
}
function tapBarn() { if (barn.t < 3) return; barn.t = 0; SND.rangido(); later(0.35, () => SND.rato()); later(1.3, () => SND.rato()); }
function tapIgloo() { if (igloo.t < 3) return; igloo.t = 0; later(0.25, () => SND.pinto()); later(1.2, () => SND.pinto()); const [x, y] = L.igloo; later(0.3, () => sparks(x + 80, y - 60, 6, '#cfe8ff')); }
function tapChest() {
  if (chest.t < 3.2) return; chest.t = 0; SND.tesouro();
  const [x, y] = L.chest;
  for (let i = 0; i < 12; i++) add('coin', x + rr(-30, 30), y - 60, { vx: rr(-120, 120), vy: -rr(220, 380), gr: 500, vr: rr(-6, 6), life: 1.3, max: 1.3, s: rr(0.8, 1.2) });
  sparks(x, y - 70, 10); bubbles(x, y - 70, 10);
}
function tapCactus(c) { c.t = 0; SND.boing(); if (c.fl >= 3) { c.fl = 0; burst(c.x, c.y - 200 * c.s, 20, 0.5); SND.chime(); } else { c.fl++; sparks(c.x, c.y - 200 * c.s, 8, '#ff9fd0'); } }
function tapTumble() { if (tumble.jy > 0) return; tumble.vy = 700; SND.boing(); }
function tapTree() {
  tree.t = 0;
  const tr = L.tree, kind = TREES[tr.k];
  if (tr.k === 'maca' && night > 0.5) { tree.owl = 1.4; SND.coruja(); return; }
  SND.folhas();
  for (let i = 0; i < 5; i++) add('leaf', tr.x + rr(-90, 90), tr.y - rr(180, 280), { vx: rr(-40, 40), vy: rr(20, 60), gr: 60, vr: rr(-3, 3), life: 2, max: 2, c: pick(['#3fae49', '#5cc95a', '#8bd85a']) });
  const full = tree.slots.map((v, i) => v ? i : -1).filter(i => i >= 0);
  if (!full.length) { SND.passarinho(); return; }
  const k = pick(full); tree.slots[k] = 0; tree.regrow[k] = 7;
  const [ax, ay] = kind.slots[k];
  apples.push({ k: tr.k, x: tr.x + ax, y: tr.y + ay, vy: 0, vx: rr(-40, 40), gy: tr.y + rr(18, 50), b: 0, life: 12, rot: 0 });
}
function tapCloud(c) { if (c.rain > 0) { SND.ding(); return; } c.rain = 2.8; if (scene.snow) SND.vento(); else SND.chuva(2.8); }
function tapPond(x, y) {
  SND.plop(); add('ring', x, y, { life: 1, max: 1, s: 1 });
  fishes.push({ x0: x, y0: y, t: 0, d: Math.random() < 0.5 ? -1 : 1, c: pick(scene.snow ? ['#7fa8d8', '#a8c8e8'] : ['#ff8a3d', '#ffd23f', '#ff5a5f']) });
}
function inPond(x, y) { if (!L.pond) return false; const [px, py, rx, ry] = L.pond; return ((x - px) / rx) ** 2 + ((y - py) / ry) ** 2 < 1; }
function addFlower(x, y, style = scene.fx) {
  if (flowers.length >= 45) flowers.shift();
  const pal = scene.pal || ['#ff5a8a', '#ffd23f', '#ffffff', '#b57cff', '#ff8a3d', '#4f8dff'];
  flowers.push({ x, y, t: 0, st: style, c: pick(pal), k: Math.random() < 0.5 ? 5 : 6, h: rr(18, 30), v: Math.random() < 0.5 });
}
function targets() {
  const list = [];
  if (night < 0.5) { const s = sunPos(); list.push({ x: s[0], y: s[1], r: 90, fn: toggleNight }); }
  else { const m = moonPos(); list.push({ x: m[0], y: m[1], r: 85, fn: toggleNight }); }
  for (const c of clouds) list.push({ x: c.x, y: c.y, r: 80 * c.s, fn: () => tapCloud(c) });
  if (scene.bfly && night < 0.5) for (const [i, b] of butterflies.entries()) { const p = bfPos(b, i); list.push({ x: p.x, y: p.y, r: 42, fn: () => { b.boost = 2; SND.chime(); sparks(p.x, p.y, 10, b.c); } }); }
  if (L.barn) list.push({ x: L.barn[0], y: L.barn[1] - 140, r: 145, fn: tapBarn });
  if (L.tree) for (const [hx, hy, r] of TREES[L.tree.k].hit) list.push({ x: L.tree.x + hx, y: L.tree.y + hy, r, fn: tapTree });
  if (L.tractor) list.push({ x: tractor.x, y: L.road - 75, r: 100, fn: tapTractor });
  if (L.igloo) list.push({ x: L.igloo[0] + 20, y: L.igloo[1] - 60, r: 125, fn: tapIgloo });
  if (L.chest) list.push({ x: L.chest[0], y: L.chest[1] - 40, r: 70, fn: tapChest });
  for (const c of cacti) list.push({ x: c.x, y: c.y - 120 * c.s, r: 100 * c.s, fn: () => tapCactus(c) });
  if (L.tumble) list.push({ x: tumble.x, y: L.tumble - 28 - tumble.jy, r: 44, fn: tapTumble });
  for (const a of animals) { const [hx, hy, r] = a.def.hit; const [x, y] = world(a, hx, hy); list.push({ x, y, r: r * a.sc * 1.08, fn: () => react(a) }); }
  if (L.nest) for (const e of nest.eggs) list.push({ x: nest.x + (e.s - 1) * 24, y: nest.y - 30, r: 24, w: 0.6, fn: () => tapEgg(e) });
  if (L.chick) for (const c of chicks) list.push({ x: c.x, y: c.y - 18, r: 30, w: 0.8, fn: () => { c.hop = 1; c.talk = 0.35; SND.pinto(); add('heart', c.x, c.y - 40, { vy: -90, life: 1, max: 1, s: 0.7 }); } });
  return list;
}
function onTap(cx, cy) {
  idle = 0;
  const x = (cx - OX) / K, y = (cy - OY) / K;
  let best = null, bd = 1;
  for (const t of targets()) { const d = Math.hypot(x - t.x, y - t.y) / t.r * (t.w || 1); if (d < bd) { bd = d; best = t; } }
  if (best) { best.fn(); return; }
  if (inPond(x, y)) return tapPond(x, y);
  if (y > L.gy) { addFlower(x, y); SND.ding(); sparks(x, y - 10, 5, '#fff'); return; }
  if (scene.sea && y > L.surface) { bubbles(x, y, 9); SND.bolhas(); return; }
  if (y < (L.surface || L.hz - 60)) {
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
  night += clamp(nightTarget - night, -dt / 1.8, dt / 1.8);
  vq = night > 0.5 ? 0.75 : 1;
  const sleepy = night > 0.6;
  for (const a of animals) {
    const d = a.def;
    a.hop = Math.max(0, a.hop - dt / 0.55); a.talk = Math.max(0, a.talk - dt); a.happy = Math.max(0, a.happy - dt);
    a.blink -= dt; if (a.blink < 0) { a.bl = 0.14; a.blink = rr(2.5, 5.5); } a.bl = Math.max(0, a.bl - dt);
    if (d.swim) {
      const [ax, ay, sp] = d.swim, ph = T * sp + a.ph;
      a.x = a.bx + Math.sin(ph) * ax; a.y = a.by + Math.sin(ph * 2.3) * ay;
      if (ax > 0 && a.id !== 'caranguejo') a.face = Math.cos(ph) >= 0 ? 1 : -1;
    }
    if (sleepy && a.talk <= 0) { a.zz -= dt; if (a.zz < 0) { a.zz = rr(2.2, 3.6); const [tx, ty] = world(a, d.top[0], d.top[1]); add('zzz', tx + a.face * 10, ty + 10, { vx: a.face * 18, vy: -40, life: 2.2, max: 2.2, s: rr(0.8, 1.3) }); } }
  }
  if (guess) {
    guess.t += dt;
    if (guess.t > guess.hint) { guess.hint += 3.2; const a = animals.find(b => b.id === guess.id); if (a) { if (a.hop <= 0) { a.hop = 1; a.hopH = 0.45; } const [x, y] = world(a, a.def.top[0], a.def.top[1]); sparks(x, y, 5); } }
  }
  if (idle > 10 && !guess) { idle = 3; const a = pick(animals); a.hop = 1; a.hopH = 0.4; const [x, y] = world(a, a.def.top[0], a.def.top[1]); sparks(x, y, 6); }
  if (L.nest) for (const e of nest.eggs) { e.wob = Math.max(0, e.wob - dt * 2.5); e.pop = Math.min(1, e.pop + dt * 3); }
  if (L.chick) {
    const [cx0, cy0, cx1, cy1] = L.chick;
    for (const c of chicks) {
      c.g = Math.min(1, c.g + dt * 2); c.hop = Math.max(0, c.hop - dt / 0.4); c.talk = Math.max(0, c.talk - dt);
      const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
      if (sleepy) c.moving = false;
      else if (d > 4) { const v = 55 * dt; c.x += dx / d * Math.min(v, d); c.y += dy / d * Math.min(v, d); c.face = dx >= 0 ? 1 : -1; c.step += dt * 14; c.moving = true; }
      else { c.moving = false; c.wait -= dt; if (c.wait < 0) { c.wait = rr(1, 3.5); c.tx = rr(cx0, cx1); c.ty = rr(cy0, cy1); } }
    }
  }
  if (L.tractor && tractor.mode === 'go') {
    const home = L.tractor;
    let target = 400; if (tractor.lap && home - tractor.x < 220) target = Math.max(30, (home - tractor.x) * 1.8);
    tractor.v += clamp(target - tractor.v, -500 * dt, 260 * dt);
    tractor.x += tractor.v * dt; tractor.rot += tractor.v * dt / 46;
    if (!tractor.lap && tractor.x > vx1 + 220) { tractor.x = vx0 - 220; tractor.lap = true; }
    if (tractor.lap && tractor.x >= home - 2) { tractor.x = home; tractor.mode = 'park'; tractor.v = 0; }
    tractor.puff -= dt; if (tractor.puff < 0) { tractor.puff = 0.14; add('puff', tractor.x + 57, L.road - 136, { vx: -tractor.v * 0.2 + rr(-10, 10), vy: -60, life: 0.9, max: 0.9, s: rr(0.6, 1) }); }
  }
  barn.t += dt; chest.t += dt; igloo.t += dt; tree.t += dt; tree.owl = Math.max(0, tree.owl - dt);
  for (const c of cacti) c.t += dt;
  if (L.tumble) {
    tumble.x += 55 * dt; tumble.rot += 55 * dt / 28; if (tumble.x > vx1 + 80) tumble.x = vx0 - 80;
    if (tumble.jy > 0 || tumble.vy > 0) { tumble.vy -= 1600 * dt; tumble.jy += tumble.vy * dt; tumble.rot += dt * 8; if (tumble.jy <= 0) { tumble.jy = 0; tumble.vy = 0; SND.pum(); } }
  }
  for (let i = 0; i < tree.slots.length; i++) if (!tree.slots[i]) { tree.regrow[i] -= dt; if (tree.regrow[i] < 0) tree.slots[i] = 1; }
  for (let i = apples.length - 1; i >= 0; i--) {
    const p = apples[i]; p.life -= dt; if (p.life < 0) { apples.splice(i, 1); continue; }
    if (p.b < 3) { p.vy += 1400 * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.rot += p.vx * dt * 0.05; if (p.y > p.gy) { p.y = p.gy; p.vy *= -0.4; p.b++; if (p.b === 1) SND.pum(); if (p.b >= 3) p.vy = 0; } }
  }
  for (const c of clouds) {
    c.x += c.sp * dt; if (c.x > vx1 + 160 * c.s) c.x = vx0 - 160 * c.s;
    if (c.rain > 0) {
      c.rain -= dt;
      for (let k = 0; k < 3; k++) if (Math.random() < 50 * dt / 3) {
        const x = c.x + rr(-70, 70) * c.s, gy = rr(L.gy + 6, vy1 - 10);
        drops.push({ x, y: c.y + 30 * c.s, vy: scene.snow ? rr(160, 240) : rr(600, 800), gy, snow: !!scene.snow });
      }
      if (c.rain <= 0 && !scene.snow) { rainbow = 6; later(0.3, () => SND.arco()); }
    }
  }
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i]; d.y += d.vy * dt; if (d.snow) d.x += Math.sin(T * 2 + i) * 20 * dt;
    if (d.y >= d.gy) {
      drops.splice(i, 1);
      if (inPond(d.x, d.y)) add('ring', d.x, d.y, { life: 0.6, max: 0.6, s: 0.5 });
      else { if (!d.snow) for (let k = 0; k < 2; k++) add('drip', d.x, d.y, { vx: rr(-60, 60), vy: rr(-120, -60), gr: 600, life: 0.35, max: 0.35, s: 0.8 }); if (Math.random() < (d.snow ? 0.06 : 0.13)) addFlower(d.x, d.y); }
    }
  }
  rainbow = Math.max(0, rainbow - dt);
  for (const f of flowers) f.t = Math.min(1, f.t + dt * 2.5);
  for (let i = fishes.length - 1; i >= 0; i--) {
    const f = fishes[i], old = f.t; f.t += dt / 0.8;
    if (f.t >= 1) { fishes.splice(i, 1); const x = f.x0 + f.d * 90; add('ring', x, f.y0, { life: 1, max: 1, s: 1 }); for (let k = 0; k < 5; k++) add('drip', x, f.y0, { vx: rr(-90, 90), vy: rr(-260, -120), gr: 900, life: 0.5, max: 0.5 }); SND.splash(); }
    else if (old === 0) for (let k = 0; k < 4; k++) add('drip', f.x0, f.y0, { vx: rr(-70, 70), vy: rr(-220, -100), gr: 900, life: 0.45, max: 0.45 });
  }
  for (const b of butterflies) { b.ph += dt * (0.5 + b.boost * 2.5); b.boost = Math.max(0, b.boost - dt); }
  fxT -= dt;
  if (fxT < 0) {
    if (scene.sea) { fxT = 0.25; const w = L.weed && pick(L.weed); bubbles(w ? w[0] + rr(-20, 20) : rr(vx0, vx1), w ? w[1] - rr(20, 120) : L.hz, 1); }
    else if (scene.snow) { fxT = 0.12; add('flake', rr(vx0, vx1), vy0 - 10, { vy: rr(40, 80), life: 14, max: 14, s: rr(0.6, 1.3) }); }
    else fxT = 1;
  }
  ambT -= dt;
  if (ambT < 0) {
    const n = night > 0.6;
    if (scene.sea) { SND.bolhas(); ambT = rr(6, 10); }
    else if (scene.snow) { SND.vento(); ambT = rr(8, 13); }
    else if (n) { (sceneId === 'pantano' ? SND.sapoLonge : SND.grilo)(); ambT = rr(4, 7); }
    else if (sceneId === 'selva') { SND.araraLonge(); ambT = rr(7, 12); }
    else if (sceneId === 'deserto') { SND.vento(); ambT = rr(9, 14); }
    else if (sceneId === 'pantano') { SND.sapoLonge(); ambT = rr(6, 10); }
    else { SND.passarinho(); ambT = rr(9, 15); }
  }
  updParts(dt);
}

// ================= Desenho do quadro =================
const NEUTRAL = { closed: false, mouth: 0, talkA: 0, happy: false, ph: 0, peck: 0 };
function drawAnimal(a) {
  const d = a.def, hp = a.hop > 0 ? Math.sin((1 - a.hop) * Math.PI) : 0;
  const hopY = hp * 42 * a.hopH, land = a.hop > 0 && a.hop < 0.25 ? (0.25 - a.hop) * 0.5 : 0;
  const sq = -hp * 0.06 * a.hopH + land, br = 1 + Math.sin(T * 2.2 + a.ph) * 0.012;
  if (d.sh) E(a.x, a.y, d.sh * a.sc * (1 - hp * 0.3), 13 * a.sc, 'rgba(0,0,0,.15)', 0, 0);
  const talking = a.talk > 0;
  const s = {
    closed: (a.bl > 0 || night > 0.6) && !talking,
    mouth: talking ? 0.5 + 0.5 * Math.abs(Math.sin(T * d.mr)) : 0,
    talkA: talking ? Math.min(1, a.talk * 4, ((a.dur || d.dur) - a.talk) * 8) : 0,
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
  switch (f.st) {
    case 'cacto':
      R(-8, -34, 16, 34, 8, '#4caf50', 3); R(-18, -26, 8, 16, 4, '#4caf50', 2.5); R(10, -30, 8, 16, 4, '#4caf50', 2.5);
      for (let k = 0; k < 5; k++) { const a = k * TAU / 5; E(Math.cos(a) * 6, -36 + Math.sin(a) * 6, 5, 5, f.c, 0, 2); } C(0, -36, 3.5, '#ffd23f', 0);
      break;
    case 'cogumelo':
      R(-6, -22, 12, 22, 5, '#fff7ea', 3);
      g.beginPath(); g.arc(0, -20, 20, Math.PI, TAU); g.closePath(); fs(f.v ? '#ff4b4b' : '#ff9a2e', 3.5);
      C(-8, -28, 3.5, '#fff', 0); C(6, -32, 3, '#fff', 0); C(10, -24, 2.5, '#fff', 0);
      break;
    case 'concha':
      if (f.v) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 7 : 17; g.lineTo(Math.cos(a) * r, -14 + Math.sin(a) * r); } g.closePath(); fs('#ff9a3c', 3); C(-3, -17, 2, '#fff', 0); C(3, -17, 2, '#fff', 0); }
      else { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 18, Math.PI * 1.1, Math.PI * 1.9); g.closePath(); fs('#ffb3d1', 3); g.lineWidth = 2; g.strokeStyle = '#d97aa0'; for (const a of [-2.6, -2.2, -1.57, -0.95, -0.55]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); g.stroke(); } }
      break;
    case 'boneco':
      C(0, -12, 13, '#fff', 3); C(0, -32, 10, '#fff', 3); C(-3, -34, 1.8, OL, 0); C(3, -34, 1.8, OL, 0); tri(0, -31, 10, -30, 0, -28, '#ff9a2e', 0);
      R(-7, -48, 14, 8, 2, '#3a3432', 0); R(-10, -41, 20, 3, 1, '#3a3432', 0); line([-9, -24, 9, -24], 3, '#ff5a5f');
      break;
    default:
      line([0, 0, 0, -f.h], 4, '#2f9e3e'); E(6, -f.h * 0.45, 7, 3.5, '#3fae49', -0.5, 0);
      g.translate(0, -f.h);
      for (let k = 0; k < f.k; k++) { const a = k * TAU / f.k; E(Math.cos(a) * 9, Math.sin(a) * 9, 7, 7, f.c, 0, 2.5); }
      C(0, 0, 6, f.c === '#ffd23f' ? '#ff8a3d' : '#ffd23f', 2.5);
  }
  g.restore();
}
function dFruit(p) { g.save(); g.globalAlpha = clamp(p.life, 0, 1); g.translate(p.x, p.y); g.rotate(p.rot); TREES[p.k].fruit(); g.restore(); }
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
function dAurora(a) {
  g.save(); g.globalAlpha = a;
  ['rgba(90,255,170,.55)', 'rgba(140,120,255,.45)', 'rgba(90,220,255,.4)'].forEach((c, k) => {
    const y0 = vy0 + 70 + k * 45; g.beginPath(); g.moveTo(vx0, y0);
    for (let x = vx0; x <= vx1 + 40; x += 40) g.lineTo(x, y0 + Math.sin(x * 0.006 + T * 0.4 + k) * 30);
    for (let x = vx1 + 40; x >= vx0; x -= 40) g.lineTo(x, y0 + 50 + Math.sin(x * 0.006 + T * 0.4 + k) * 30);
    g.closePath(); g.fillStyle = c; g.fill();
  });
  g.restore();
}
function glow(x, y, r, col, al) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace('A', al)); gr.addColorStop(1, col.replace('A', 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function setD() { g.setTransform(DPR * K, 0, 0, DPR * K, DPR * OX, DPR * OY); }
function render() {
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.lineJoin = 'round'; g.lineCap = 'round';
  const bell = scene.sea ? 0 : Math.sin(night * Math.PI) * 0.75, [dc, nc] = scene.sky;
  const top = mixA(mixA(dc[0], '#ff9a6a', bell * 0.35), nc[0], night), bot = mixA(mixA(dc[1], '#ffc27a', bell), nc[1], night);
  const sg = g.createLinearGradient(0, 0, 0, OY + (L.surface || L.hz) * K); sg.addColorStop(0, rgb(top)); sg.addColorStop(1, rgb(bot));
  g.fillStyle = sg; g.fillRect(0, 0, W, H);
  setD();
  if (night > 0.05) for (const [i, st] of starsSky.entries()) { g.save(); g.globalAlpha = night * (0.55 + 0.45 * Math.sin(T * 2.5 + st.p)); g.translate(st.x, st.y); dStar4(st.s * (i % 5 ? 1 : 1.6), '#fff8c8'); g.restore(); }
  if (scene.snow && night > 0.05) dAurora(night);
  if (rainbow > 0 && night < 0.9) dRainbow(Math.min(1, rainbow / 1.2, (6 - rainbow) / 1) * (1 - night));
  if (night < 0.999) { const [sx, sy] = sunPos(); dSun(sx, sy); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bgCv, 0, 0); setD();
  if (L.barn) dBarn();
  dTree();
  if (L.tractor) dTractor();
  if (L.igloo) dIgloo();
  for (const c of cacti) dCactus(c);
  if (L.tumble) dTumble(tumble);
  if (L.weed) dWeed();
  if (L.chest) dChest();
  if (scene.fence) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(fenceCv, 0, 0); setD(); }
  for (const f of flowers) dFlower(f);
  for (const p of apples) dFruit(p);
  const list = animals.map(a => ({ y: a.id === 'galo' ? -1 : a.y, f: () => drawAnimal(a) }));
  if (L.nest) list.push({ y: nest.y, f: () => dNest(nest) });
  if (L.chick) for (const c of chicks) list.push({ y: c.y, f: () => dPinto(c) });
  list.sort((a, b) => a.y - b.y); for (const it of list) it.f();
  for (const f of fishes) dFish(f);
  if (scene.bfly) butterflies.forEach(dButterfly);
  if (night > 0.01) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(22,26,78,${0.42 * night})`; g.fillRect(0, 0, cv.width, cv.height); setD(); }
  if (night > 0.01) { const [mx, my] = moonPos(); dMoon(mx, my, ease(night)); }
  const ff = scene.fire ? Math.max(night, 0.45) : (scene.sea || scene.snow ? 0 : night);
  if (ff > 0.05) for (let i = 0; i < 12; i++) {
    const x = vx0 + rnd(i + 500) * (vx1 - vx0) + Math.sin(T * 0.6 + i) * 40, y = L.gy + 20 + rnd(i + 600) * (vy1 - L.gy - 50) + Math.sin(T * 0.9 + i * 2) * 25;
    const al = ff * (0.35 + 0.65 * Math.max(0, Math.sin(T * 2 + i * 1.3)));
    glow(x, y, 18, 'rgba(230,255,140,A)', al); C(x, y, 3.5, `rgba(250,255,200,${al})`, 0);
  }
  if (scene.sea && night > 0.05) {
    for (const a of animals) if (a.id === 'aguaviva') glow(a.x, a.y - 20, 90, 'rgba(255,140,220,A)', 0.55 * night);
    for (let i = 0; i < 24; i++) { const x = vx0 + rnd(i + 800) * (vx1 - vx0), y = L.surface + 40 + rnd(i + 810) * (L.hz - L.surface - 60) + Math.sin(T + i) * 10; C(x, y, 2.5, `rgba(150,255,240,${night * (0.4 + 0.6 * Math.abs(Math.sin(T * 1.5 + i)))})`, 0); }
  }
  for (const c of clouds) dCloud(c);
  for (const d of drops) { if (d.snow) C(d.x, d.y, 5, '#fff', 0); else { g.lineWidth = 4; g.strokeStyle = 'rgba(120,190,255,.9)'; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - 2, d.y - 18); g.stroke(); } }
  drawParts();
}
function frame(now) {
  if (!running) return;
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  try { update(dt); render(); } catch (e) { if (!frame.err) { frame.err = 1; console.error(e); } }
}

// ================= Tela de escolha do cenário =================
function drawThumb(c, id, px) {
  const sc = SCENES[id], keep = g, keepT = T, keepN = night;
  c.width = c.height = Math.round(px * DPR);
  g = c.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.lineJoin = 'round'; g.lineCap = 'round'; night = 0;
  const gy = sc.sea ? px * 0.8 : px * 0.64;
  const sk = g.createLinearGradient(0, 0, 0, gy); sk.addColorStop(0, sc.sea ? sc.tg[0] : sc.sky[0][0]); sk.addColorStop(1, sc.sea ? sc.tg[1] : sc.sky[0][1]);
  g.fillStyle = sk; g.fillRect(0, 0, px, px);
  if (!sc.sea) { g.save(); g.translate(px * 0.82, px * 0.18); g.scale(px / 900, px / 900); dSun(0, 0); g.restore(); }
  const gg = g.createLinearGradient(0, gy, 0, px); gg.addColorStop(0, sc.sea ? '#f2d9a0' : sc.tg[0]); gg.addColorStop(1, sc.sea ? '#d9b878' : sc.tg[1]);
  g.fillStyle = gg; g.beginPath(); g.moveTo(0, px); g.lineTo(0, gy); g.quadraticCurveTo(px * 0.5, gy - px * 0.06, px, gy); g.lineTo(px, px); g.closePath(); g.fill();
  if (sc.sea) for (let i = 0; i < 6; i++) { const x = px * (0.15 + 0.14 * i), y = px * (0.2 + 0.1 * (i % 3)); g.beginPath(); g.arc(x, y, px * 0.025, 0, TAU); g.lineWidth = px * 0.01; g.strokeStyle = 'rgba(255,255,255,.8)'; g.stroke(); }
  const d = DEF[sc.thumb], k = px * 0.3 / d.hit[2];
  g.save(); g.translate(px * 0.5 - d.hit[0] * k, px * (sc.sea ? 0.5 : 0.56) - d.hit[1] * k); g.scale(k, k);
  if (d.sh) E(0, 0, d.sh, 13, 'rgba(0,0,0,.15)', 0, 0);
  T = 1.3; DRAW[sc.thumb](NEUTRAL);
  g.restore();
  g = keep; T = keepT; night = keepN;
}
function layoutMenu() {
  const tl = root.querySelector('#fzTiles'), n = SCENE_ORDER.length, gap = Math.max(10, Math.min(W, H) * 0.03);
  const aw = W - 32, ah = H - 100; let best = 0, bc = 1;
  for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min((aw - (c - 1) * gap) / c, (ah - (r - 1) * gap) / r); if (s > best) { best = s; bc = c; } }
  const ts = Math.floor(Math.min(best, 250));
  tl.style.setProperty('--ts', ts + 'px'); tl.style.gap = gap + 'px'; tl.style.maxWidth = (bc * ts + (bc - 1) * gap + 2) + 'px';
  [...tl.children].forEach(b => drawThumb(b.querySelector('canvas'), b.dataset.s, ts - 12));
}
function showMenu() {
  running = false; cancelAnimationFrame(raf); inMenu = true;
  guess = null; root.querySelector('#fzEar').classList.remove('on');
  root.classList.add('menu'); W = innerWidth; H = innerHeight; DPR = Math.min(2, window.devicePixelRatio || 1); layoutMenu();
}
function enterScene(id) {
  sceneId = id; scene = SCENES[id]; inMenu = false; lname = ''; guess = null; idle = 0;
  loadAllRec(Object.keys(SCENES[id].land.A));
  root.classList.remove('menu'); resize();
  running = true; cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame);
}

// ================= Tela, botões e ciclo =================
function bake() {
  const mk = c => { c = c || document.createElement('canvas'); c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); return c; };
  bgCv = mk(bgCv); fenceCv = mk(fenceCv);
  const keep = g;
  for (const [c, fn] of [[bgCv, scene.bg], [fenceCv, scene.fence]]) {
    g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    if (!fn) continue;
    setD(); g.lineJoin = 'round'; g.lineCap = 'round'; fn();
  }
  g = keep;
}
function resize() {
  W = innerWidth; H = innerHeight; DPR = Math.min(2, window.devicePixelRatio || 1);
  if (inMenu) { layoutMenu(); return; }
  const nl = H > W * 1.05 ? 'port' : 'land';
  L = scene[nl];
  K = Math.min(W / L.w, H / L.h); OX = (W - L.w * K) / 2; OY = (H - L.h * K) / 2;
  vx0 = -OX / K; vx1 = (W - OX) / K; vy0 = -OY / K; vy1 = (H - OY) / K;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  if (nl !== lname) { lname = nl; layoutScene(); }
  else { starsSky.forEach((s, i) => { s.x = vx0 + rnd(i + 3) * (vx1 - vx0); }); }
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
#fz canvas.main{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
#fz .fzb{position:absolute;width:clamp(56px,14vmin,78px);height:clamp(56px,14vmin,78px);border-radius:50%;border:4px solid #fff;display:grid;place-items:center;box-shadow:0 6px 0 rgba(0,0,0,.2);touch-action:manipulation;z-index:3}
#fz .fzb svg{width:62%;height:62%;pointer-events:none}
#fz .fzb:active{transform:translateY(4px);box-shadow:0 2px 0 rgba(0,0,0,.2)}
#fzHome,#fzHub{top:calc(12px + env(safe-area-inset-top));left:calc(14px + env(safe-area-inset-left));background:#fff}
#fzMute{top:calc(12px + env(safe-area-inset-top));right:calc(14px + env(safe-area-inset-right));background:rgba(255,255,255,.9)}
#fz #fzEar{top:calc(10px + env(safe-area-inset-top));left:50%;margin-left:calc(clamp(68px,17vmin,96px) / -2);width:clamp(68px,17vmin,96px);height:clamp(68px,17vmin,96px);background:#b57cff}
#fz #fzEar.on{animation:fzpulse .9s ease-in-out infinite}
@keyframes fzpulse{50%{transform:scale(1.13)}}
#fzStars{position:absolute;z-index:3;top:calc(18px + env(safe-area-inset-top) + clamp(68px,17vmin,96px));left:50%;transform:translateX(-50%);display:flex;gap:3px;pointer-events:none}
#fzStars svg{width:clamp(20px,5vmin,30px);height:clamp(20px,5vmin,30px);overflow:visible}
#fzStars .s{fill:rgba(255,255,255,.5);stroke:#fff;stroke-width:1.6;stroke-linejoin:round}
#fzStars .s.f{fill:#ffd23f;stroke:#e59a00}
#fzStars svg.pop{animation:fzpop .55s}
@keyframes fzpop{40%{transform:scale(1.7) rotate(20deg)}}
#fzMenu{position:absolute;inset:0;z-index:2;display:none;background:radial-gradient(circle at 85% 12%,#ffe37a 0 7vmin,transparent 7.2vmin),linear-gradient(#7fd0ff,#c7efff 58%,#8be874 58%,#4cc34f)}
#fz.menu #fzMenu{display:block}
#fz.menu #fzHome,#fz.menu #fzEar,#fz.menu #fzStars,#fz:not(.menu) #fzHub{display:none}
#fzTiles{position:absolute;left:50%;top:calc(50% + 30px);transform:translate(-50%,-50%);width:100%;display:flex;flex-wrap:wrap;justify-content:center;align-content:center}
#fzTiles .fzt{width:var(--ts);height:var(--ts);padding:0;border-radius:26%;border:6px solid #fff;overflow:hidden;box-shadow:0 8px 0 rgba(0,0,0,.2);animation:fzin .5s cubic-bezier(.3,1.6,.5,1) both;touch-action:manipulation}
#fzTiles .fzt canvas{display:block;width:100%;height:100%;pointer-events:none}
#fzTiles .fzt:active{transform:translateY(6px);box-shadow:0 2px 0 rgba(0,0,0,.2)}
#fzTiles .fzt.go{animation:fzgo .4s}
@keyframes fzin{from{transform:scale(.3) rotate(-8deg);opacity:0}}
@keyframes fzgo{40%{transform:scale(1.12) rotate(4deg)}}
`;
const ICON_HOME = '<svg viewBox="0 0 32 32"><path d="M4 15L16 5l12 10" fill="none" stroke="#e8524a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 14v13h16V14" fill="#ffefd0" stroke="#e8524a" stroke-width="3" stroke-linejoin="round"/><rect x="13" y="19" width="6" height="8" fill="#9b6a3c"/></svg>';
const ICON_HUB = '<svg viewBox="0 0 32 32"><rect x="5" y="5" width="9" height="9" rx="2.5" fill="#ff5a5f"/><rect x="18" y="5" width="9" height="9" rx="2.5" fill="#ffd23f"/><rect x="5" y="18" width="9" height="9" rx="2.5" fill="#3ccf5a"/><rect x="18" y="18" width="9" height="9" rx="2.5" fill="#4f8dff"/></svg>';
const ICON_MUTE = '<svg viewBox="0 0 32 32"><path d="M4 12h6l8-6v20l-8-6H4z" fill="#333"/><path class="wave" d="M22 11c2 1.5 3 3 3 5s-1 3.5-3 5" fill="none" stroke="#333" stroke-width="3" stroke-linecap="round"/><path class="xx" d="M21 12l8 8M29 12l-8 8" stroke="#333" stroke-width="3" stroke-linecap="round" style="display:none"/></svg>';
const ICON_EAR = '<svg viewBox="0 0 48 48"><path d="M12 21a12 12 0 0 1 24 0c0 6-3.5 8.5-6.5 11.5-2.5 2.5-2.5 7.5-7.5 8.5-4 .8-7-2-7-5" fill="#ffd9c0" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.5 21.5a5.5 5.5 0 0 1 11 0c0 3-2.5 4-3.5 5.5" fill="none" stroke="#e8926a" stroke-width="3" stroke-linecap="round"/><path d="M39.5 14a10 10 0 0 1 0 14M43.5 10a16 16 0 0 1 0 22" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';
function syncMuteIcon() {
  const b = root.querySelector('#fzMute');
  b.querySelector('.wave').style.display = muted ? 'none' : ''; b.querySelector('.xx').style.display = muted ? '' : 'none';
}
const go = fn => (window.wipe || (f => f()))(fn);
function build() {
  built = true;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  root = document.createElement('div'); root.id = 'fz'; root.className = 'menu';
  root.innerHTML = `<canvas class="main"></canvas><div id="fzMenu"><div id="fzTiles">${SCENE_ORDER.map(id => `<button class="fzt" data-s="${id}" aria-label="${id}"><canvas></canvas></button>`).join('')}</div></div>`
    + `<button class="fzb" id="fzHome" aria-label="Cenários">${ICON_HOME}</button><button class="fzb" id="fzHub" aria-label="Início">${ICON_HUB}</button>`
    + `<button class="fzb" id="fzEar" aria-label="Ouvir">${ICON_EAR}</button><div id="fzStars"></div><button class="fzb" id="fzMute" aria-label="Som">${ICON_MUTE}</button>`;
  document.body.appendChild(root);
  [...root.querySelectorAll('.fzt')].forEach((b, i) => { b.style.animationDelay = (i * 0.06) + 's'; });
  cv = root.querySelector('canvas.main'); g = cv.getContext('2d');
  cv.addEventListener('pointerdown', e => { e.preventDefault(); audio(); onTap(e.clientX, e.clientY); });
  for (const ev of ['touchend', 'click']) root.addEventListener(ev, () => audio(), { passive: true });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  const btn = (id, fn) => root.querySelector(id).addEventListener('click', e => { e.stopPropagation(); audio(); fn(e); });
  root.querySelector('#fzTiles').addEventListener('click', e => {
    const b = e.target.closest('.fzt'); if (!b || !inMenu) return; audio();
    const id = b.dataset.s; say(SCENES[id].thumb);
    b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
    setTimeout(() => { if (inMenu && root.classList.contains('menu')) go(() => enterScene(id)); }, 350);
  });
  btn('#fzHome', () => { SND.click(); go(showMenu); });
  btn('#fzHub', () => { SND.click(); go(() => (window.Hub ? window.Hub.show() : close())); });
  btn('#fzEar', () => { idle = 0; startGuess(); });
  btn('#fzMute', () => {
    const m1 = document.getElementById('mute1');
    if (m1) { m1.click(); readMute(); }
    else { muted = !muted; if (bus) bus.gain.value = muted ? 0 : 0.85; }
    syncMuteIcon(); if (!muted) SND.click();
  });
  addEventListener('resize', () => { if (document.body.classList.contains('app-fazendinha')) resize(); });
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
  showMenu();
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
window.Fazendinha = { open, close, _test: { onTap, enterScene, showMenu, get animals() { return animals; }, get scene() { return sceneId; }, get state() { return { scene: sceneId, inMenu, night, stars, guess, chicks: chicks.length, eggs: nest.eggs.length, flowers: flowers.length, tractor: tractor.mode, rainbow, parts: parts.length, apples: apples.length }; }, toXY: (x, y) => [OX + x * K, OY + y * K], get L() { return L; }, tractor, get clouds() { return clouds; }, get cacti() { return cacti; }, tumble } };
})();
