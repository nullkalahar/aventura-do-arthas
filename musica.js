// Aventura do Arthas: minijogo "Música".
// Um palco com bichinhos tocando instrumentos enormes. Cada toque faz o bicho dançar
// e toca uma nota da escala pentatônica, que sempre soa bonita junto.
// Som todo sintetizado em WebAudio; respeita o botão de mudo da tela inicial.
// Autocontido: cria o próprio DOM e CSS. Expõe window.Musica com open() e close().
(function () {
'use strict';
const KEY = 'arthas-musica-v1';
const MUTE_KEY = 'arthas-colinas-v1';
let pref = { timbre: 'xilo' };
try { Object.assign(pref, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
function savePref() { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (e) {} }
function isMuted() { try { return !!JSON.parse(localStorage.getItem(MUTE_KEY) || '{}').muted; } catch (e) { return false; } }

// ================= Som =================
// Dó maior pentatônica: dó ré mi sol lá dó ré mi
const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
const TIMBRES = { xilo: 1, piano: 0.5, miau: 0.5, pato: 0.5 };
let ac = null, bus = null, beatBus = null, master = null, noiseBuf = null;
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
function audio() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = isMuted() ? 0 : 0.9;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    comp.connect(master); master.connect(ac.destination);
    // eco leve de palco
    const len = Math.floor(ac.sampleRate * 1.4), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const conv = ac.createConvolver(); conv.buffer = ir;
    const wet = ac.createGain(); wet.gain.value = 0.22; conv.connect(wet); wet.connect(comp);
    bus = ac.createGain(); bus.gain.value = 1; bus.connect(comp); bus.connect(conv);
    beatBus = ac.createGain(); beatBus.gain.value = 0.55; beatBus.connect(comp);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const b = ac.createBuffer(1, 1, 22050), s = ac.createBufferSource(); s.buffer = b; s.connect(master); s.start(0);
  } catch (e) { ac = null; }
}
function syncMute() { if (ac && master) master.gain.value = isMuted() ? 0 : 0.9; }
const now = () => ac.currentTime + 0.005;
function env(g, t, peak, a, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function osc(type, f, t, dur, out) {
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  o.connect(out); o.start(t); o.stop(t + dur + 0.05); return o;
}
function gain(out) { const g = ac.createGain(); g.connect(out || bus); return g; }
function noise(t, dur, out) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.connect(out);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02); return s;
}
function filt(type, f, q, out) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; b.connect(out); return b; }

const V = {
  xilo(f, t, v = 0.32) {
    const g1 = gain(); env(g1, t, v, 0.003, 1.1); osc('sine', f, t, 1.2, g1);
    const g2 = gain(); env(g2, t, v * 0.22, 0.002, 0.14); osc('sine', f * 4, t, 0.2, g2);
    const g3 = gain(); env(g3, t, v * 0.06, 0.001, 0.04); osc('sine', f * 9.8, t, 0.08, g3);
    const gn = gain(); env(gn, t, 0.05, 0.001, 0.02); noise(t, 0.04, filt('highpass', 2500, 0, gn));
  },
  piano(f, t, v = 0.3) {
    const lp = filt('lowpass', 3200, 0, bus);
    const g = ac.createGain(); g.connect(lp);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
    osc('triangle', f, t, 1.8, g);
    const g2 = ac.createGain(); g2.gain.value = 0.35; g2.connect(g); osc('sine', f * 2, t, 1.8, g2);
    const g3 = ac.createGain(); g3.gain.value = 0.12; g3.connect(g); osc('sine', f * 3, t, 1.8, g3);
  },
  miau(f, t, v = 0.9) {
    const d = 0.55, g = gain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.04);
    g.gain.setValueAtTime(v, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const f1 = filt('bandpass', 350, 5, g), f2 = filt('bandpass', 2200, 6, g);
    for (const [fl, a, b, c] of [[f1, 350, 850, 380], [f2, 2300, 1300, 800]]) {
      fl.frequency.setValueAtTime(a, t); fl.frequency.linearRampToValueAtTime(b, t + d * 0.35); fl.frequency.linearRampToValueAtTime(c, t + d);
    }
    const o = ac.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.92, t); o.frequency.linearRampToValueAtTime(f * 1.12, t + d * 0.3); o.frequency.linearRampToValueAtTime(f * 0.86, t + d);
    const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 7; vg.gain.value = f * 0.015; vib.connect(vg); vg.connect(o.frequency);
    o.connect(f1); o.connect(f2); o.start(t); o.stop(t + d + 0.05); vib.start(t); vib.stop(t + d + 0.05);
  },
  pato(f, t, v = 0.5) {
    const d = 0.26, g = gain(); env(g, t, v, 0.012, d);
    const lp = filt('lowpass', 2600, 0, g), bp = filt('bandpass', 1150, 2.2, lp);
    const o = ac.createOscillator(); o.type = 'square';
    o.frequency.setValueAtTime(f * 1.12, t); o.frequency.exponentialRampToValueAtTime(f * 0.82, t + d);
    o.connect(bp); o.start(t); o.stop(t + d + 0.05);
    bp.frequency.setValueAtTime(1500, t); bp.frequency.exponentialRampToValueAtTime(900, t + d);
  },
  tromba(f, t, v = 0.42) {
    const d = 0.8, g = gain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.06);
    g.gain.setValueAtTime(v * 0.9, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const lp = filt('lowpass', 500, 3, g);
    lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(2600, t + 0.12); lp.frequency.exponentialRampToValueAtTime(1100, t + d);
    const o = ac.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.75, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.1);
    o.frequency.setValueAtTime(f, t + d * 0.6); o.frequency.exponentialRampToValueAtTime(f * 1.06, t + d);
    const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 6; vg.gain.value = f * 0.025; vib.connect(vg); vg.connect(o.frequency);
    o.connect(lp); o.start(t); o.stop(t + d + 0.05); vib.start(t + 0.15); vib.stop(t + d + 0.05);
  },
  kick(t, out, v = 0.9) {
    const g = gain(out); env(g, t, v, 0.002, 0.42);
    const o = osc('sine', 160, t, 0.45, g); o.frequency.exponentialRampToValueAtTime(42, t + 0.35);
    const gc = gain(out); env(gc, t, 0.12 * v, 0.001, 0.02); noise(t, 0.03, filt('lowpass', 1800, 0, gc));
  },
  snare(t, out, v = 0.5) {
    const gn = gain(out); env(gn, t, v, 0.002, 0.2); noise(t, 0.25, filt('highpass', 1300, 0, gn));
    const gt = gain(out); env(gt, t, v * 0.6, 0.002, 0.1); const o = osc('triangle', 200, t, 0.12, gt); o.frequency.exponentialRampToValueAtTime(150, t + 0.1);
  },
  tom(t, out, v = 0.7) {
    const g = gain(out); env(g, t, v, 0.002, 0.34);
    const o = osc('sine', 240, t, 0.36, g); o.frequency.exponentialRampToValueAtTime(115, t + 0.3);
    const g2 = gain(out); env(g2, t, v * 0.25, 0.002, 0.15); osc('triangle', 360, t, 0.18, g2).frequency.exponentialRampToValueAtTime(180, t + 0.15);
  },
  hat(t, out, v = 0.12) { const g = gain(out); env(g, t, v, 0.001, 0.05); noise(t, 0.07, filt('highpass', 7500, 0, g)); },
  pand(t) {
    const gt = gain(); env(gt, t, 0.35, 0.002, 0.13); osc('sine', 190, t, 0.15, gt).frequency.exponentialRampToValueAtTime(120, t + 0.12);
    [0, 0.035, 0.075].forEach((dt, i) => {
      const g = gain(); env(g, t + dt, 0.36 - i * 0.08, 0.002, 0.11);
      noise(t + dt, 0.14, filt('bandpass', 7200, 1.2, g));
      const gm = gain(); env(gm, t + dt, 0.04, 0.001, 0.09); osc('sine', 5300 + i * 700, t + dt, 0.12, gm);
    });
  },
  shk(t) {
    [[0, 0.34], [0.13, 0.22]].forEach(([dt, v]) => {
      const g = gain(); g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(v, t + dt + 0.035); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.13);
      noise(t + dt, 0.16, filt('bandpass', 4800, 0.9, g));
    });
  },
  bass(f, t, out) {
    const g = gain(out); env(g, t, 0.42, 0.006, 0.3);
    osc('triangle', f, t, 0.35, filt('lowpass', 700, 0, g));
  },
};
function playNote(i, t) {
  const f = NOTES[i] * TIMBRES[pref.timbre];
  (V[pref.timbre] || V.xilo)(f, t);
}

// ================= Batida de fundo =================
const STEP = 60 / 100 / 2; // colcheias a 100 bpm
const BASS = [65.41, 55, 65.41, 49]; // dó, lá, dó, sol
let beatOn = false, nextT = 0, step = 0, timer = 0;
function schedule() {
  while (nextT < ac.currentTime + 0.12) {
    const s = step % 8, bar = Math.floor(step / 8) % 4, t = nextT;
    if (s === 0 || s === 4 || (s === 5 && bar === 3)) V.kick(t, beatBus, 0.8);
    if (s === 2 || s === 6) V.snare(t, beatBus, 0.3);
    V.hat(t, beatBus, s % 2 ? 0.05 : 0.1);
    if (s === 0 || s === 3 || s === 4 || s === 6) V.bass(BASS[bar] * (s === 6 ? 2 : 1), t, beatBus);
    if (s % 2 === 0) { const d = Math.max(0, (t - ac.currentTime) * 1000); setTimeout(() => onBeat(s === 0), d); }
    nextT += STEP; step++;
  }
}
function startBeat() {
  audio(); if (!ac) return;
  beatOn = true; step = 0; nextT = ac.currentTime + 0.08;
  schedule(); clearInterval(timer); timer = setInterval(schedule, 25);
  root && root.classList.add('mu-beat');
}
function stopBeat() {
  beatOn = false; clearInterval(timer); timer = 0;
  root && root.classList.remove('mu-beat');
}

// ================= Desenhos =================
const EYE = (x, y, r = 4.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + 0.6}" cy="${y + 0.6}" r="${r * 0.58}" fill="#2d2233"/><circle cx="${x + 1.6}" cy="${y - 0.9}" r="${r * 0.22}" fill="#fff"/>`;
const SHADOW = '<ellipse cx="60" cy="124" rx="44" ry="5" fill="rgba(0,0,0,.25)"/>';
const ST = {
  // Elefante: é quem toca o xilofone; tocar nele faz "tuuu" com a tromba
  ele: `<svg viewBox="0 0 120 130" preserveAspectRatio="xMidYMax meet">${SHADOW}
    <g class="bd" data-s="tromba">
      <rect x="40" y="100" width="12" height="22" rx="5" fill="#95a1b8"/><rect x="68" y="100" width="12" height="22" rx="5" fill="#95a1b8"/>
      <ellipse cx="60" cy="96" rx="30" ry="22" fill="#a9b4ca"/>
      <ellipse cx="60" cy="100" rx="17" ry="13" fill="#c5cde0"/>
      <g class="ear l"><ellipse cx="31" cy="55" rx="17" ry="21" fill="#95a1b8"/><ellipse cx="32" cy="56" rx="11" ry="14" fill="#f7b8cc"/></g>
      <g class="ear r"><ellipse cx="89" cy="55" rx="17" ry="21" fill="#95a1b8"/><ellipse cx="88" cy="56" rx="11" ry="14" fill="#f7b8cc"/></g>
      <circle cx="60" cy="54" r="24" fill="#b8c2d8"/>
      <path d="M50 28L60 6 70 28z" fill="#ff5a5f"/><path d="M53 21h14M56 14h8" stroke="#ffd23f" stroke-width="3"/><circle cx="60" cy="6" r="4" fill="#ffd23f"/>
      ${EYE(51, 50)}${EYE(69, 50)}
      <circle cx="44" cy="61" r="4" fill="#ff9ab8" opacity=".7"/><circle cx="76" cy="61" r="4" fill="#ff9ab8" opacity=".7"/>
      <g class="trunk"><path d="M60 62Q58 86 70 88Q79 88 79 79" fill="none" stroke="#b8c2d8" stroke-width="11" stroke-linecap="round"/>
        <path d="M79 79L90 66" stroke="#9b6a3c" stroke-width="3.5" stroke-linecap="round"/><circle cx="91" cy="64" r="5.5" fill="#ff5a5f"/></g>
    </g></svg>`,
  // Urso com três tambores
  urso: `<svg viewBox="0 0 120 130" preserveAspectRatio="xMidYMax meet">${SHADOW}
    <g class="bd" data-s="tom">
      <ellipse cx="60" cy="80" rx="24" ry="21" fill="#a9672f"/><ellipse cx="60" cy="84" rx="14" ry="13" fill="#e7b07a"/>
      <g class="arm l"><path d="M42 74L24 60" stroke="#a9672f" stroke-width="10" stroke-linecap="round"/><path d="M24 60L14 44" stroke="#9b6a3c" stroke-width="3.5" stroke-linecap="round"/><circle cx="13" cy="42" r="4.5" fill="#ffd23f"/></g>
      <g class="arm r"><path d="M78 74L96 60" stroke="#a9672f" stroke-width="10" stroke-linecap="round"/><path d="M96 60L106 44" stroke="#9b6a3c" stroke-width="3.5" stroke-linecap="round"/><circle cx="107" cy="42" r="4.5" fill="#ffd23f"/></g>
      <circle cx="43" cy="23" r="8" fill="#a9672f"/><circle cx="43" cy="23" r="4" fill="#e7b07a"/><circle cx="77" cy="23" r="8" fill="#a9672f"/><circle cx="77" cy="23" r="4" fill="#e7b07a"/>
      <circle cx="60" cy="40" r="21" fill="#b9773f"/>
      <ellipse cx="60" cy="48" rx="11" ry="8" fill="#e7b07a"/><ellipse cx="60" cy="45" rx="4.5" ry="3.2" fill="#3a2416"/><path d="M56 51q4 4 8 0" fill="none" stroke="#3a2416" stroke-width="2" stroke-linecap="round"/>
      ${EYE(51, 36, 3.8)}${EYE(69, 36, 3.8)}
    </g>
    <g class="ins" data-s="tom"><path d="M6 108v-10h30v10" fill="#3ccf5a"/><rect x="6" y="98" width="30" height="16" fill="#3ccf5a"/><path d="M6 100h30M6 112h30" stroke="#fff" stroke-width="2"/><ellipse cx="21" cy="98" rx="15" ry="5.5" fill="#f3f3fb" stroke="#2fa84f" stroke-width="2"/><path d="M10 114l-3 10M32 114l3 10" stroke="#777" stroke-width="2.5"/></g>
    <g class="ins" data-s="snare"><rect x="84" y="98" width="30" height="16" fill="#4f8dff"/><path d="M84 100h30M84 112h30" stroke="#fff" stroke-width="2"/><ellipse cx="99" cy="98" rx="15" ry="5.5" fill="#f3f3fb" stroke="#2a6bd1" stroke-width="2"/><path d="M88 114l-3 10M110 114l3 10" stroke="#777" stroke-width="2.5"/></g>
    <g class="ins" data-s="kick"><circle cx="60" cy="102" r="23" fill="#fff" stroke="#ff5a5f" stroke-width="7"/><circle cx="60" cy="102" r="15" fill="#fff3d6"/>
      <path d="M60,92L62.9,98.6L70,98.9L64.5,103.4L66.2,110.5L60,106.6L53.8,110.5L55.5,103.4L50,98.9L57.1,98.6Z" fill="#ffd23f"/></g>
  </svg>`,
  // Macaco com pandeiro
  maca: `<svg viewBox="0 0 120 130" preserveAspectRatio="xMidYMax meet">${SHADOW}
    <g class="bd" data-s="pand">
      <path d="M34 104q-22 4-18-14q3-10 12-5" fill="none" stroke="#7a4c2a" stroke-width="6" stroke-linecap="round"/>
      <rect x="42" y="102" width="11" height="20" rx="5" fill="#7a4c2a"/><rect x="60" y="102" width="11" height="20" rx="5" fill="#7a4c2a"/>
      <ellipse cx="56" cy="88" rx="19" ry="21" fill="#7a4c2a"/><ellipse cx="56" cy="92" rx="11" ry="13" fill="#f3c79c"/>
      <path d="M40 84L26 96" stroke="#7a4c2a" stroke-width="8" stroke-linecap="round"/>
      <path d="M72 80L88 62" stroke="#7a4c2a" stroke-width="8" stroke-linecap="round"/>
      <circle cx="33" cy="46" r="9" fill="#8a5a34"/><circle cx="33" cy="46" r="5" fill="#f3c79c"/><circle cx="79" cy="46" r="9" fill="#8a5a34"/><circle cx="79" cy="46" r="5" fill="#f3c79c"/>
      <circle cx="56" cy="46" r="21" fill="#8a5a34"/>
      <path d="M40 46c0-9 7-12 16-6 9-6 16-3 16 6 0 11-7 18-16 18s-16-7-16-18z" fill="#f3c79c"/>
      ${EYE(49, 44, 3.8)}${EYE(63, 44, 3.8)}
      <path d="M50 55q6 6 12 0" fill="none" stroke="#6b3d1e" stroke-width="2.4" stroke-linecap="round"/><circle cx="53" cy="51" r="1.2" fill="#6b3d1e"/><circle cx="59" cy="51" r="1.2" fill="#6b3d1e"/>
    </g>
    <g class="ins pd" data-s="pand"><circle cx="92" cy="54" r="19" fill="#fff7e0" stroke="#ffb300" stroke-width="7"/>
      <circle cx="92" cy="54" r="8" fill="none" stroke="#ff8a3d" stroke-width="2" stroke-dasharray="3 3"/>
      ${[0, 72, 144, 216, 288].map(a => { const r = a * Math.PI / 180; return `<circle cx="${(92 + Math.cos(r) * 19).toFixed(1)}" cy="${(54 + Math.sin(r) * 19).toFixed(1)}" r="4.6" fill="#e3e3ef" stroke="#a9a9bd" stroke-width="1.5"/>`; }).join('')}
      <circle cx="84" cy="64" r="5" fill="#8a5a34"/></g>
  </svg>`,
  // Pintinho com chocalhos
  pinto: `<svg viewBox="0 0 120 130" preserveAspectRatio="xMidYMax meet">${SHADOW}
    <g class="bd" data-s="shk">
      <path d="M50 110l-4 12M50 112l-9 8M50 112l0 10M70 110l4 12M70 112l9 8M70 112l0 10" stroke="#ff8a3d" stroke-width="3.5" stroke-linecap="round"/>
      <ellipse cx="60" cy="54" rx="5" ry="9" fill="#ffc400" transform="rotate(-20 60 54)"/><ellipse cx="66" cy="54" rx="4" ry="8" fill="#ffc400" transform="rotate(20 66 54)"/>
      <circle cx="60" cy="84" r="30" fill="#ffd23f"/><ellipse cx="60" cy="96" rx="18" ry="13" fill="#fff08a"/>
      ${EYE(50, 74, 4)}${EYE(70, 74, 4)}
      <path d="M53 83l7-5 7 5-7 6z" fill="#ff8a3d"/><path d="M53 83h14" stroke="#e0601c" stroke-width="1.2"/>
      <circle cx="43" cy="84" r="4" fill="#ff9ab8" opacity=".7"/><circle cx="77" cy="84" r="4" fill="#ff9ab8" opacity=".7"/>
    </g>
    <g class="ins mx l" data-s="shk"><ellipse cx="24" cy="86" rx="8" ry="12" fill="#f7b500" transform="rotate(-30 24 86)"/>
      <path d="M26 74L20 54" stroke="#9b6a3c" stroke-width="4" stroke-linecap="round"/><ellipse cx="17" cy="44" rx="12" ry="14" fill="#ff5a5f"/>
      <circle cx="13" cy="40" r="2.2" fill="#fff"/><circle cx="20" cy="47" r="2.2" fill="#ffd23f"/><circle cx="14" cy="50" r="2" fill="#fff"/></g>
    <g class="ins mx r" data-s="shk"><ellipse cx="96" cy="86" rx="8" ry="12" fill="#f7b500" transform="rotate(30 96 86)"/>
      <path d="M94 74L100 54" stroke="#9b6a3c" stroke-width="4" stroke-linecap="round"/><ellipse cx="103" cy="44" rx="12" ry="14" fill="#3ccf5a"/>
      <circle cx="99" cy="40" r="2.2" fill="#fff"/><circle cx="106" cy="47" r="2.2" fill="#ffd23f"/><circle cx="100" cy="50" r="2" fill="#fff"/></g>
  </svg>`,
};
const BAR_COLORS = ['#ff5a5f', '#ff8a3d', '#ffd23f', '#3ccf5a', '#2ec4b6', '#4f8dff', '#8b6bff', '#ff6fcf'];
const barFace = `<svg viewBox="0 0 40 40" class="face"><circle cx="13" cy="15" r="4.5" fill="#fff"/><circle cx="13.6" cy="15.6" r="2.6" fill="#2d2233"/><circle cx="27" cy="15" r="4.5" fill="#fff"/><circle cx="27.6" cy="15.6" r="2.6" fill="#2d2233"/>
  <path class="smile" d="M13 25q7 7 14 0" fill="none" stroke="#2d2233" stroke-width="2.6" stroke-linecap="round"/><ellipse class="oh" cx="20" cy="27" rx="4" ry="5" fill="#2d2233"/></svg>`;
const ICON = {
  home: '<svg viewBox="0 0 32 32"><path d="M4 15L16 5l12 10" fill="none" stroke="#e8524a" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 14v13h16V14" fill="#ffefd0" stroke="#e8524a" stroke-width="3" stroke-linejoin="round"/><rect x="13" y="19" width="6" height="8" fill="#9b6a3c"/></svg>',
  mute: '<svg viewBox="0 0 32 32"><path d="M4 12h6l8-6v20l-8-6H4z" fill="#333"/><path class="wave" d="M22 11c2 1.5 3 3 3 5s-1 3.5-3 5" fill="none" stroke="#333" stroke-width="3" stroke-linecap="round"/><path class="xx" d="M21 12l8 8M29 12l-8 8" stroke="#333" stroke-width="3" stroke-linecap="round" style="display:none"/></svg>',
  beat: '<svg viewBox="0 0 48 48"><rect x="4" y="14" width="40" height="26" rx="8" fill="#ff5a5f"/><rect x="14" y="8" width="20" height="8" rx="3" fill="none" stroke="#c43c42" stroke-width="3"/><circle class="cone" cx="15" cy="27" r="8" fill="#2d2233"/><circle cx="15" cy="27" r="3.5" fill="#ffd23f"/><circle class="cone" cx="33" cy="27" r="8" fill="#2d2233"/><circle cx="33" cy="27" r="3.5" fill="#ffd23f"/><rect x="20" y="17" width="8" height="4" rx="2" fill="#fff"/></svg>',
  xilo: '<svg viewBox="0 0 40 40"><rect x="4" y="9" width="6" height="22" rx="2" fill="#ff5a5f"/><rect x="12" y="11" width="6" height="18" rx="2" fill="#ffd23f"/><rect x="20" y="13" width="6" height="14" rx="2" fill="#3ccf5a"/><rect x="28" y="15" width="6" height="10" rx="2" fill="#4f8dff"/><path d="M30 34L38 24" stroke="#9b6a3c" stroke-width="2.5" stroke-linecap="round"/><circle cx="38" cy="23" r="3" fill="#ff5a5f"/></svg>',
  piano: '<svg viewBox="0 0 40 40"><rect x="4" y="8" width="32" height="24" rx="4" fill="#fff" stroke="#2d2233" stroke-width="2"/><path d="M12 8v24M20 8v24M28 8v24" stroke="#2d2233" stroke-width="1.5"/><rect x="9.5" y="8" width="5" height="14" rx="1" fill="#2d2233"/><rect x="17.5" y="8" width="5" height="14" rx="1" fill="#2d2233"/><rect x="25.5" y="8" width="5" height="14" rx="1" fill="#2d2233"/></svg>',
  miau: '<svg viewBox="0 0 40 40"><path d="M7 16L9 4l9 7M33 16L31 4l-9 7" fill="#ff9f43"/><circle cx="20" cy="22" r="14" fill="#ff9f43"/><circle cx="14" cy="20" r="2.6" fill="#2d2233"/><circle cx="26" cy="20" r="2.6" fill="#2d2233"/><path d="M18 25h4l-2 2z" fill="#ff5a8a"/><path d="M20 27q-3 3-6 1M20 27q3 3 6 1M5 24h8M5 28l8-2M35 24h-8M35 28l-8-2" fill="none" stroke="#2d2233" stroke-width="1.4" stroke-linecap="round"/></svg>',
  pato: '<svg viewBox="0 0 40 40"><circle cx="19" cy="20" r="14" fill="#fff" stroke="#c9d2e3" stroke-width="2.5"/><circle cx="15" cy="16" r="2.6" fill="#2d2233"/><circle cx="24" cy="16" r="2.6" fill="#2d2233"/><path d="M11 24q9-4 18 0q-9 8-18 0z" fill="#ff8a3d"/><path d="M11 24q9 2 18 0" stroke="#e0601c" stroke-width="1.2" fill="none"/><path d="M17 6q2-4 4 0" fill="none" stroke="#c9d2e3" stroke-width="3" stroke-linecap="round"/></svg>',
};
const NOTE_SVG = c => `<svg viewBox="0 0 24 30"><path d="M9 4l12-3v18" fill="none" stroke="${c}" stroke-width="3.2" stroke-linejoin="round"/><path d="M9 4v19" stroke="${c}" stroke-width="3.2"/><ellipse cx="5.5" cy="23" rx="5" ry="4" fill="${c}" transform="rotate(-20 5.5 23)"/><ellipse cx="17.5" cy="20" rx="5" ry="4" fill="${c}" transform="rotate(-20 17.5 20)"/></svg>`;

const CSS = `
#musica{position:fixed;inset:0;z-index:12;display:none;overflow:hidden;touch-action:none;font-family:ui-rounded,"Arial Rounded MT Bold",system-ui,sans-serif;
 background:radial-gradient(ellipse 60% 45% at 50% 38%,#8c4fd6 0%,#5b2a9c 55%,#2c1457 100%)}
#musica.on{display:grid;grid-template-rows:auto minmax(0,1fr) minmax(0,.78fr);animation:muIn .35s}
@keyframes muIn{from{opacity:0;transform:scale(1.03)}}
#musica .mu-val{position:absolute;left:0;right:0;top:0;height:7vmin;min-height:26px;background:radial-gradient(circle at 50% 0,#e8303f 0 68%,transparent 70%) 0 0/9vmin 100% repeat-x;filter:drop-shadow(0 3px 0 #a0182a);z-index:1;pointer-events:none}
#musica .mu-cur{position:absolute;top:0;bottom:22%;width:9vmin;max-width:70px;background:repeating-linear-gradient(90deg,#d8283a 0 2.2vmin,#b01b2c 2.2vmin 3vmin);pointer-events:none;z-index:1}
#musica .mu-cur.l{left:0;border-bottom-right-radius:60% 30%}#musica .mu-cur.r{right:0;border-bottom-left-radius:60% 30%}
#musica .mu-floor{position:absolute;left:0;right:0;bottom:0;height:46%;background:linear-gradient(#e0a060,#c4843f);pointer-events:none}
#musica .mu-floor::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 11vmin,rgba(0,0,0,.08) 11vmin 11.4vmin)}
#musica .mu-edge{position:absolute;left:0;right:0;bottom:46%;height:2vmin;background:#8a4f22;pointer-events:none}
#musica .mu-light{position:absolute;top:-10%;width:34vmin;height:95%;transform-origin:50% 0;pointer-events:none;opacity:.22;mix-blend-mode:screen;
 background:linear-gradient(rgba(255,255,255,.9),rgba(255,255,255,0));clip-path:polygon(44% 0,56% 0,100% 100%,0 100%);animation:muSweep 7s ease-in-out infinite alternate;transition:opacity .15s}
#musica .mu-light.a{left:8%;--c:#ffe37a;animation-delay:-2s}#musica .mu-light.b{left:calc(50% - 17vmin);animation-duration:9s}#musica .mu-light.c{right:8%;animation-delay:-5s}
@keyframes muSweep{from{transform:rotate(-14deg)}to{transform:rotate(14deg)}}
#musica.mu-beat .mu-light.flash{opacity:.45}
#musica .mu-top{position:relative;z-index:4;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:calc(8px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) 0 calc(12px + env(safe-area-inset-left))}
#musica .mu-r{display:flex;gap:10px;align-items:center}
#musica .mu-btn{width:clamp(48px,11vmin,64px);height:clamp(48px,11vmin,64px);border-radius:50%;background:rgba(255,255,255,.92);display:grid;place-items:center;box-shadow:0 5px 0 rgba(0,0,0,.25);flex:none}
#musica .mu-btn svg{width:58%;height:58%}
#musica .mu-btn:active{transform:translateY(4px);box-shadow:0 1px 0 rgba(0,0,0,.25)}
#musica .mu-home{width:clamp(56px,13vmin,76px);height:clamp(56px,13vmin,76px)}
#musica .mu-tim{display:flex;gap:clamp(6px,2vmin,14px);background:rgba(0,0,0,.18);padding:6px;border-radius:40px}
#musica .mu-tim .mu-btn{width:clamp(44px,10vmin,58px);height:clamp(44px,10vmin,58px);opacity:.7;box-shadow:0 4px 0 rgba(0,0,0,.25)}
#musica .mu-tim .mu-btn svg{width:72%;height:72%}
#musica .mu-tim .mu-btn.sel{opacity:1;outline:4px solid #ffd23f;transform:scale(1.08)}
#musica .mu-beatb{width:clamp(60px,14vmin,82px);height:clamp(60px,14vmin,82px);background:#fff}
#musica .mu-beatb svg{width:72%;height:72%}
#musica.mu-beat .mu-beatb{background:#ffd23f;outline:4px solid #fff}
#musica.mu-beat .mu-beatb.pulse{animation:muPulse .3s}
@keyframes muPulse{40%{transform:scale(1.14)}}
#musica .mu-stage{position:relative;z-index:2;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2vmin;padding:0 calc(9vmin + env(safe-area-inset-right)) 0 calc(9vmin + env(safe-area-inset-left));min-height:0;align-items:end}
#musica .mu-st{width:100%;height:100%;min-height:0;display:block;overflow:visible}
#musica .mu-st svg{width:100%;height:100%;overflow:visible;display:block}
#musica .mu-st .bd,#musica .mu-st .ins,#musica .mu-st .arm,#musica .mu-st .ear,#musica .mu-st .trunk{transform-box:fill-box;transform-origin:50% 100%}
#musica .mu-st .arm.l{transform-origin:100% 100%}#musica .mu-st .arm.r{transform-origin:0 100%}
#musica .mu-st .ear.l{transform-origin:100% 50%}#musica .mu-st .ear.r{transform-origin:0 50%}
#musica .mu-st .pd,#musica .mu-st .mx{transform-origin:50% 50%}
#musica .mu-st .trunk{transform-origin:0 0}
#musica .mu-xy{position:relative;z-index:3;height:100%;display:flex;align-items:center;justify-content:center;gap:clamp(4px,1.4vmin,12px);padding:1vmin calc(14px + env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left));min-height:0}
#musica .mu-rail{position:absolute;left:calc(10px + env(safe-area-inset-left));right:calc(10px + env(safe-area-inset-right));height:2.6vmin;min-height:10px;background:#6b3a16;border-radius:10px;box-shadow:0 3px 0 rgba(0,0,0,.25);pointer-events:none}
#musica .mu-rail.t{top:24%}#musica .mu-rail.b{bottom:calc(22% + env(safe-area-inset-bottom) / 2)}
#musica .mu-bar{position:relative;flex:1 1 0;max-width:120px;border-radius:clamp(10px,3vmin,22px);box-shadow:0 6px 0 rgba(0,0,0,.28),inset 0 -8px 0 rgba(0,0,0,.14),inset 0 6px 0 rgba(255,255,255,.35);display:grid;place-items:center;transition:transform .06s,filter .06s}
#musica .mu-bar::before,#musica .mu-bar::after{content:"";position:absolute;left:50%;width:clamp(7px,1.8vmin,12px);height:clamp(7px,1.8vmin,12px);margin-left:calc(clamp(7px,1.8vmin,12px) / -2);border-radius:50%;background:#e9e9f2;box-shadow:0 1px 0 rgba(0,0,0,.3)}
#musica .mu-bar::before{top:9%}#musica .mu-bar::after{bottom:9%}
#musica .mu-bar .face{width:min(80%,64px);height:auto;pointer-events:none}
#musica .mu-bar .oh{display:none}
#musica .mu-bar.on{transform:translateY(5px) scale(.96);filter:brightness(1.25);box-shadow:0 1px 0 rgba(0,0,0,.28),inset 0 -4px 0 rgba(0,0,0,.14),0 0 24px 6px var(--g)}
#musica .mu-bar.on .oh{display:block}#musica .mu-bar.on .smile{display:none}
#musica .mu-fx{position:absolute;inset:0;pointer-events:none;z-index:8;overflow:hidden}
#musica .mu-note{position:absolute;width:clamp(28px,7vmin,46px);height:clamp(34px,8.5vmin,56px);margin:-20px 0 0 -16px;filter:drop-shadow(0 2px 0 rgba(0,0,0,.25))}
#musica .mu-ring{position:absolute;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:5px solid #fff}
#musica .mu-conf{position:absolute;width:12px;height:16px;border-radius:3px}
@media (orientation:portrait){
 #musica.on{grid-template-rows:auto minmax(0,1.25fr) minmax(0,1fr)}
 #musica .mu-stage{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr));row-gap:3vmin;padding-top:3vmin}
 #musica .mu-floor{height:36%}#musica .mu-edge{bottom:36%}
 #musica .mu-tim .mu-btn{width:clamp(40px,10vmin,56px);height:clamp(40px,10vmin,56px)}
 #musica .mu-top{flex-wrap:wrap;row-gap:6px}
 #musica .mu-tim{order:3;margin:0 auto}
}
@media (prefers-reduced-motion:reduce){#musica .mu-light{animation:none}}
`;

// ================= Tela =================
let root = null, fx = null, built = false, taps = 0, lastTap = 0, idleT = 0, barEls = [];
const $q = s => root.querySelector(s);
function build() {
  if (built) return; built = true;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  root = document.createElement('div'); root.id = 'musica';
  root.innerHTML = `
    <i class="mu-floor"></i><i class="mu-edge"></i>
    <i class="mu-light a"></i><i class="mu-light b"></i><i class="mu-light c"></i>
    <i class="mu-cur l"></i><i class="mu-cur r"></i><i class="mu-val"></i>
    <div class="mu-top">
      <button class="mu-btn mu-home" data-u="home" aria-label="Início">${ICON.home}</button>
      <div class="mu-tim">${['xilo', 'piano', 'miau', 'pato'].map(k => `<button class="mu-btn" data-t="${k}" aria-label="${k}">${ICON[k]}</button>`).join('')}</div>
      <div class="mu-r"><button class="mu-btn mu-beatb" data-u="beat" aria-label="Batida">${ICON.beat}</button><button class="mu-btn" data-u="mute" aria-label="Som">${ICON.mute}</button></div>
    </div>
    <div class="mu-stage">${['ele', 'urso', 'maca', 'pinto'].map(k => `<div class="mu-st" data-a="${k}" data-s="${{ ele: 'tromba', urso: 'kick', maca: 'pand', pinto: 'shk' }[k]}">${ST[k]}</div>`).join('')}</div>
    <div class="mu-xy"><i class="mu-rail t"></i><i class="mu-rail b"></i>
      ${NOTES.map((_, i) => `<button class="mu-bar" data-b="${i}" aria-label="nota ${i + 1}" style="height:${96 - i * 4.5}%;background:linear-gradient(${BAR_COLORS[i]},${shade(BAR_COLORS[i])});--g:${BAR_COLORS[i]}">${barFace}</button>`).join('')}
    </div>
    <div class="mu-fx"></div>`;
  document.body.appendChild(root);
  fx = $q('.mu-fx');
  barEls = [...root.querySelectorAll('.mu-bar')];
  markTimbre();
  root.addEventListener('pointerdown', down, { passive: false });
  root.addEventListener('pointermove', move);
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) root.addEventListener(ev, e => held.delete(e.pointerId));
  // iOS antigo só libera o som no fim do toque
  root.addEventListener('touchend', () => { audio(); }, { passive: true });
  document.addEventListener('keydown', key);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stopBeat(); if (ac) ac.suspend().catch(() => {}); } });
  setInterval(idle, 1000);
}
function shade(hex) {
  const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.round(v * 0.78));
  return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
}
function markTimbre() { root.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('sel', b.dataset.t === pref.timbre)); }
function syncMuteIcon() {
  const m = isMuted();
  root.querySelectorAll('.wave').forEach(e => e.style.display = m ? 'none' : '');
  root.querySelectorAll('.xx').forEach(e => e.style.display = m ? '' : 'none');
}
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function anim(el, frames, opt) { try { return el && el.animate ? el.animate(frames, opt) : null; } catch (e) { return null; } }

const held = new Map();
function down(e) {
  e.preventDefault();
  audio();
  let t = e.target.closest('[data-u],[data-t],[data-b],[data-s]');
  if (!t) return;
  idleT = performance.now();
  if (t.classList.contains('mu-st')) t = t.querySelector(`.ins[data-s="${t.dataset.s}"]`) || t.querySelector(`[data-s="${t.dataset.s}"]`) || t;
  if (t.dataset.u === 'home') { click(); stopBeat(); (window.wipe || (f => f()))(() => { Musica.close(); window.Hub?.show(); }); return; }
  if (t.dataset.u === 'mute') {
    const m1 = document.getElementById('mute1');
    if (m1) m1.click(); else { try { const s = JSON.parse(localStorage.getItem(MUTE_KEY) || '{}'); s.muted = !s.muted; localStorage.setItem(MUTE_KEY, JSON.stringify(s)); } catch (err) {} }
    syncMute(); syncMuteIcon(); return;
  }
  if (t.dataset.u === 'beat') {
    if (beatOn) stopBeat(); else { startBeat(); confetti(e.clientX, e.clientY, 18); }
    anim(t, [{ transform: 'scale(1)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: 250 });
    return;
  }
  if (t.dataset.t) {
    pref.timbre = t.dataset.t; savePref(); markTimbre();
    if (ac) { playNote(0, now()); playNote(2, now() + 0.14); playNote(4, now() + 0.28); }
    anim(t, [{ transform: 'scale(1.08) rotate(0)' }, { transform: 'scale(1.25) rotate(-12deg)' }, { transform: 'scale(1.08) rotate(0)' }], { duration: 300 });
    dance('ele');
    return;
  }
  if (t.dataset.b != null) { hitBar(+t.dataset.b, e.clientX, e.clientY); held.set(e.pointerId, +t.dataset.b); return; }
  if (t.dataset.s) hitPerc(t.dataset.s, t, e.clientX, e.clientY);
}
function move(e) {
  if (!held.has(e.pointerId)) return;
  const el = document.elementFromPoint(e.clientX, e.clientY);
  const b = el && el.closest && el.closest('.mu-bar');
  if (!b) return;
  const i = +b.dataset.b;
  if (i !== held.get(e.pointerId)) { held.set(e.pointerId, i); hitBar(i, e.clientX, e.clientY); }
}
function key(e) {
  if (!root || !root.classList.contains('on') || e.repeat) return;
  audio();
  const i = '12345678'.indexOf(e.key); if (i < 0) { const m = { q: 'kick', w: 'snare', e: 'tom', r: 'pand', t: 'shk', y: 'tromba' }[e.key]; if (m) hitPerc(m, root.querySelector(`[data-s="${m}"]`)); return; }
  const r = barEls[i].getBoundingClientRect(); hitBar(i, r.left + r.width / 2, r.top + r.height / 2);
}
function click() { if (window.Colinas?.click) window.Colinas.click(); else if (ac) V.xilo(1568, now(), 0.12); }

function hitBar(i, x, y) {
  if (ac) playNote(i, now());
  const b = barEls[i];
  b.classList.add('on'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('on'), 140);
  note(x, y - 20, BAR_COLORS[i]);
  ring(x, y, BAR_COLORS[i]);
  dance('ele', i);
  tapped(x, y);
}
function hitPerc(s, el, x, y) {
  if (ac) {
    const t = now();
    if (s === 'kick') V.kick(t, bus); else if (s === 'snare') V.snare(t, bus); else if (s === 'tom') V.tom(t, bus);
    else if (s === 'pand') V.pand(t); else if (s === 'shk') V.shk(t);
    else if (s === 'tromba') V.tromba(NOTES[Math.floor(Math.random() * 5)] * 0.25, t);
  }
  const st = el && el.closest('.mu-st'); const a = st && st.dataset.a;
  if (x == null && st) { const r = st.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
  const ins = el && el.closest('.ins');
  if (ins) {
    if (ins.classList.contains('pd')) anim(ins, [{ transform: 'rotate(0)' }, { transform: 'rotate(-18deg)' }, { transform: 'rotate(14deg)' }, { transform: 'rotate(-8deg)' }, { transform: 'rotate(0)' }], { duration: 380 });
    else if (ins.classList.contains('mx')) st.querySelectorAll('.mx').forEach((m, k) => anim(m, [{ transform: 'rotate(0)' }, { transform: `rotate(${k ? 20 : -20}deg)` }, { transform: `rotate(${k ? -14 : 14}deg)` }, { transform: 'rotate(0)' }], { duration: 300 }));
    else anim(ins, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.12,.86)' }, { transform: 'scale(.96,1.04)' }, { transform: 'scale(1,1)' }], { duration: 260 });
  }
  if (a === 'urso') {
    const side = s === 'snare' ? 'r' : s === 'tom' ? 'l' : (Math.random() < 0.5 ? 'l' : 'r');
    const arm = st.querySelector('.arm.' + side);
    anim(arm, [{ transform: 'rotate(0)' }, { transform: `rotate(${side === 'l' ? -30 : 30}deg)` }, { transform: 'rotate(0)' }], { duration: 200 });
    if (s === 'kick') st.querySelectorAll('.arm').forEach((m, k) => anim(m, [{ transform: 'rotate(0)' }, { transform: `rotate(${k ? 30 : -30}deg)` }, { transform: 'rotate(0)' }], { duration: 220 }));
  }
  if (a === 'ele' && s === 'tromba') {
    anim(st.querySelector('.trunk'), [{ transform: 'rotate(0)' }, { transform: 'rotate(-28deg)' }, { transform: 'rotate(-22deg)' }, { transform: 'rotate(0)' }], { duration: 800 });
    for (let k = 0; k < 3; k++) setTimeout(() => note(x + 30 + k * 14, y - 30 - k * 10, '#fff'), k * 120);
  }
  const col = { kick: '#ff5a5f', snare: '#4f8dff', tom: '#3ccf5a', pand: '#ffb300', shk: '#ff6fcf', tromba: '#c5cde0' }[s] || '#fff';
  note(x, y - 30, col); ring(x, y, col);
  dance(a, s === 'kick' ? 2 : 0);
  tapped(x, y);
}
const DANCES = [
  [{ transform: 'translateY(0) scale(1,1)' }, { transform: 'translateY(0) scale(1.08,.9)' }, { transform: 'translateY(-14%) scale(.95,1.06)' }, { transform: 'translateY(0) scale(1.04,.96)' }, { transform: 'translateY(0) scale(1,1)' }],
  [{ transform: 'rotate(0)' }, { transform: 'rotate(-10deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(0)' }],
  [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-10%) rotate(8deg)' }, { transform: 'translateY(0) rotate(-6deg)' }, { transform: 'translateY(0) rotate(0)' }],
];
function dance(a, n) {
  if (!a || !root) return;
  const st = root.querySelector(`.mu-st[data-a="${a}"]`); if (!st) return;
  const bd = st.querySelector('.bd');
  const k = n == null ? Math.floor(Math.random() * DANCES.length) : n % DANCES.length;
  if (bd._a) bd._a.cancel();
  bd._a = anim(bd, DANCES[k], { duration: 420, easing: 'ease-out' });
  if (a === 'ele') st.querySelectorAll('.ear').forEach((e, j) => anim(e, [{ transform: 'rotate(0)' }, { transform: `rotate(${j ? 18 : -18}deg)` }, { transform: 'rotate(0)' }], { duration: 300 }));
}
function onBeat(down) {
  if (!beatOn || !root || !root.classList.contains('on')) return;
  root.querySelectorAll('.mu-st .bd').forEach((bd, i) => {
    if (bd._a && bd._a.playState === 'running') return;
    anim(bd, [{ transform: 'translateY(0) scale(1,1)' }, { transform: `translateY(-4%) scale(.98,1.03) rotate(${(i % 2 ? 1 : -1) * (down ? 4 : 2)}deg)` }, { transform: 'translateY(0) scale(1,1)' }], { duration: 260, easing: 'ease-out' });
  });
  const b = $q('.mu-beatb'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
  const ls = root.querySelectorAll('.mu-light'), l = ls[Math.floor(Math.random() * ls.length)];
  ls.forEach(x => x.classList.remove('flash')); l.classList.add('flash');
  if (down) barEls.forEach((el, i) => anim(el.querySelector('.face'), [{ transform: 'translateY(0)' }, { transform: `translateY(${i % 2 ? -8 : 8}%)` }, { transform: 'translateY(0)' }], { duration: 280 }));
}
function tapped(x, y) {
  taps++; lastTap = performance.now();
  if (taps % 30 === 0) party(x, y);
}
function party(x, y) {
  confetti(x, y, 36);
  if (ac) [0, 2, 4, 5, 7].forEach((n, k) => V.xilo(NOTES[n] * 2, now() + 0.05 + k * 0.07, 0.12));
  ['ele', 'urso', 'maca', 'pinto'].forEach((a, k) => setTimeout(() => dance(a, 0), k * 70));
}
function idle() {
  if (!root || !root.classList.contains('on') || beatOn) return;
  const t = performance.now();
  if (t - Math.max(lastTap, idleT) < 6000) return;
  idleT = t;
  const b = barEls[Math.floor(Math.random() * barEls.length)];
  anim(b, [{ transform: 'translateY(0)' }, { transform: 'translateY(-12%) rotate(-4deg)' }, { transform: 'translateY(0)' }, { transform: 'translateY(-5%) rotate(3deg)' }, { transform: 'translateY(0)' }], { duration: 700 });
  const sts = root.querySelectorAll('.mu-st'); dance(sts[Math.floor(Math.random() * sts.length)].dataset.a, 1);
}

// ================= Efeitos =================
function live(n) { return fx.childElementCount > n; }
function note(x, y, c) {
  if (!fx || live(50)) return;
  const d = document.createElement('div'); d.className = 'mu-note'; d.innerHTML = NOTE_SVG(c);
  d.style.left = x + 'px'; d.style.top = y + 'px'; fx.appendChild(d);
  const dx = (Math.random() - 0.5) * 90, up = 110 + Math.random() * 90;
  const a = anim(d, [
    { transform: 'translate(0,0) scale(.4) rotate(0)', opacity: 1 },
    { transform: `translate(${dx * 0.4}px,${-up * 0.4}px) scale(1.15) rotate(${dx > 0 ? 12 : -12}deg)`, opacity: 1, offset: 0.35 },
    { transform: `translate(${dx}px,${-up}px) scale(.9) rotate(${dx > 0 ? -8 : 8}deg)`, opacity: 0 },
  ], { duration: reduced() ? 500 : 1100, easing: 'ease-out' });
  if (a) a.onfinish = () => d.remove(); else setTimeout(() => d.remove(), 900);
}
function ring(x, y, c) {
  if (!fx || live(50)) return;
  const d = document.createElement('div'); d.className = 'mu-ring'; d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.borderColor = c; fx.appendChild(d);
  const a = anim(d, [{ transform: 'scale(.5)', opacity: 0.9 }, { transform: 'scale(5)', opacity: 0 }], { duration: 450, easing: 'ease-out' });
  if (a) a.onfinish = () => d.remove(); else setTimeout(() => d.remove(), 450);
}
function confetti(x, y, n) {
  if (!fx || reduced()) return;
  for (let i = 0; i < n && !live(120); i++) {
    const d = document.createElement('div'); d.className = 'mu-conf';
    d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.background = BAR_COLORS[i % BAR_COLORS.length];
    if (i % 3 === 0) d.style.borderRadius = '50%';
    fx.appendChild(d);
    const ang = Math.random() * Math.PI * 2, sp = 120 + Math.random() * 220;
    const dx = Math.cos(ang) * sp, dy = Math.sin(ang) * sp - 160;
    const a = anim(d, [
      { transform: 'translate(0,0) rotate(0)', opacity: 1 },
      { transform: `translate(${dx * 0.7}px,${dy * 0.7}px) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px,${dy + 320}px) rotate(${Math.random() * 720}deg)`, opacity: 0 },
    ], { duration: 1300 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.4,1)' });
    if (a) a.onfinish = () => d.remove(); else setTimeout(() => d.remove(), 1500);
  }
}

window.Musica = {
  open() {
    build();
    root.classList.add('on'); document.body.classList.add('app-musica');
    syncMuteIcon(); syncMute(); markTimbre();
    taps = 0; idleT = performance.now();
    if (ac && ac.state !== 'running') ac.resume().catch(() => {});
    ['ele', 'urso', 'maca', 'pinto'].forEach((a, k) => setTimeout(() => dance(a, 0), 250 + k * 110));
  },
  close() {
    if (!root) return;
    stopBeat(); held.clear();
    root.classList.remove('on'); document.body.classList.remove('app-musica');
    if (fx) fx.innerHTML = '';
    if (ac) ac.suspend().catch(() => {});
  },
};
})();
