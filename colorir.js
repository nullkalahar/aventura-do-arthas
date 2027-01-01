// Aventura do Arthas > Colorir: desenhos grandes de contorno para pintar tocando. Sem anúncios, sem compras, sem textos.
// Toca numa cor e depois numa parte do desenho: ela se enche de cor. Também tem pincel grosso (que não sai da parte onde começou),
// carimbos, borracha, desfazer e lixeira (que também dá para desfazer). Os desenhos pintados ficam guardados no aparelho.
// Tudo (desenhos e sons) é feito aqui no código. Expõe window.Colorir com open() e close().
{
const TAU = Math.PI * 2, W = 1200, H = 900;

// ================= Desenhos (contornos em SVG, num papel de 1200 x 900) =================
//<DRAW>
const f1 = n => Math.round(n * 10) / 10;
const C = (x, y, r) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`;
const E = (x, y, rx, ry) => `M${f1(x - rx)} ${f1(y)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(2 * rx)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-2 * rx)} 0Z`;
const P = (...p) => 'M' + p.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L') + 'Z';
const R = (x, y, w, h, r = 0) => r ? `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z` : `M${x} ${y}h${w}v${h}h${-w}Z`;
function STAR(cx, cy, ro, ri, n = 5, rot = -Math.PI / 2) {
  const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, r = i % 2 ? ri : ro; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return P(...p);
}
// nuvem/arbusto: contorno com ondinhas
function SCAL(cx, cy, rx, ry, n, bulge = 0.35, flat = false) {
  const pts = []; for (let i = 0; i < n; i++) { const a = Math.PI + i * (flat ? Math.PI : 2 * Math.PI) / (flat ? n - 1 : n); pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  const m = flat ? n - 1 : n;
  for (let i = 0; i < m; i++) {
    const a = pts[i], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const ox = mx - cx, oy = my - cy, L = Math.hypot(ox, oy) || 1, seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    d += `Q${f1(mx + ox / L * seg * bulge * 1.4)} ${f1(my + oy / L * seg * bulge * 1.4)} ${f1(b[0])} ${f1(b[1])}`;
  }
  return d + 'Z';
}
function rays(cx, cy, r1, r2, n, half, off = 0) {
  const out = []; for (let i = 0; i < n; i++) { const a = off + i * 2 * Math.PI / n;
    out.push(P([cx + Math.cos(a - half) * r1, cy + Math.sin(a - half) * r1], [cx + Math.cos(a) * r2, cy + Math.sin(a) * r2], [cx + Math.cos(a + half) * r1, cy + Math.sin(a + half) * r1])); }
  return out;
}
const L = (d, w) => ({ d, w });           // traço solto (não precisa fechar)
const MIR = x => Object.assign(typeof x === 'string' ? { d: x } : x, { m: 1 }); // desenha também espelhado
const CLIP = (d, clip, w) => ({ d, clip, w });

const DRAWINGS = [
  { id: 'sol', bg: '#ffe37a', items: [
    C(600, 450, 185), ...rays(600, 450, 222, 330, 12, 0.13),
    C(535, 405, 30), C(665, 405, 30), C(480, 495, 26), C(720, 495, 26),
    L('M515 500Q600 585 685 500'),
    SCAL(170, 170, 120, 55, 7, 0.32), SCAL(1020, 760, 130, 60, 7, 0.32),
  ] },
  { id: 'casa', bg: '#9fe3a0', items: [
    L('M-20 740H360'), L('M840 740H1220'),
    R(360, 420, 480, 320), P([330, 420], [600, 200], [870, 420]),
    P([705, 280], [705, 190], [765, 190], [765, 326]),
    R(550, 570, 100, 170, 14), C(628, 660, 11),
    R(400, 480, 115, 100, 8), L('M457 480V580M400 530H515', 9),
    R(685, 480, 115, 100, 8), L('M742 480V580M685 530H800', 9),
    C(600, 335, 42),
    C(150, 140, 62), ...rays(150, 140, 82, 120, 8, 0.2),
    SCAL(960, 130, 125, 55, 7, 0.32),
    R(145, 590, 50, 150, 6), SCAL(170, 500, 115, 105, 9, 0.3),
    C(300, 800, 26), C(960, 810, 26), C(1090, 790, 22), L('M300 826V880M960 836V890M1090 812V880', 9),
  ] },
  { id: 'peixe', bg: '#8fd8ff', items: [
    L('M-20 790Q150 750 300 790T600 790T900 790T1220 790'),
    E(560, 450, 260, 170),
    P([812, 450], [1010, 300], [975, 450], [1010, 600]),
    P([470, 293], [560, 185], [665, 300]),
    P([520, 600], [560, 690], [640, 605]),
    CLIP('M560 270Q615 450 560 630M680 290Q730 450 680 610', E(560, 450, 260, 170)),
    C(395, 410, 42), C(385, 412, 17),
    L('M312 490Q338 512 362 492'),
    C(210, 260, 32), C(170, 170, 22), C(215, 100, 15),
    'M120 790Q70 690 125 600Q150 560 140 520Q195 600 165 690Q150 740 175 790Z',
    'M1060 790Q1020 700 1070 640Q1110 700 1100 790Z',
    C(700, 850, 30), C(420, 860, 22),
  ] },
  { id: 'carro', bg: '#ffb0a8', items: [
    L('M-20 714H1220'),
    'M175 625L195 490Q210 455 270 455L385 455L470 330Q490 310 530 310L760 310Q800 310 822 340L905 455L1000 465Q1045 475 1045 525L1045 600Q1045 625 1020 625Z',
    P([420, 445], [495, 350], [585, 350], [585, 445]),
    P([625, 350], [750, 350], [820, 445], [625, 445]),
    L('M605 322V625'), R(645, 485, 55, 16, 8), R(495, 485, 55, 16, 8),
    C(330, 632, 80), C(330, 632, 32), C(870, 632, 80), C(870, 632, 32),
    E(1015, 520, 16, 26), R(175, 520, 40, 40, 8),
    SCAL(230, 150, 120, 52, 7, 0.32), SCAL(900, 170, 100, 45, 6, 0.32),
    C(1080, 110, 55),
  ] },
  { id: 'gato', bg: '#ffd3a8', items: [
    L('M-20 845H1220'),
    'M790 730Q980 760 960 570Q955 500 1000 480Q1040 490 1020 540Q995 600 1005 660Q1000 820 760 790Z',
    E(600, 620, 195, 215),
    E(600, 665, 110, 135),
    P([468, 262], [470, 120], [575, 192]), P([495, 225], [495, 162], [545, 196]),
    P([732, 262], [730, 120], [625, 192]), P([705, 225], [705, 162], [655, 196]),
    C(600, 330, 150),
    E(545, 310, 24, 32), E(655, 310, 24, 32),
    P([583, 362], [617, 362], [600, 382]),
    L('M600 382Q585 412 558 400M600 382Q615 412 642 400'),
    L('M520 372L420 352M520 390L420 400M680 372L780 352M680 390L780 400', 8),
    E(515, 820, 65, 34), E(685, 820, 65, 34),
  ] },
  { id: 'borboleta', bg: '#e3c6ff', items: [
    MIR('M585 370Q440 120 260 190Q150 250 225 395Q290 470 585 445Z'),
    MIR('M585 475Q360 470 305 600Q285 720 430 705Q560 690 590 565Z'),
    MIR(C(345, 290, 48)), MIR(C(430, 610, 42)), MIR(C(470, 370, 22)),
    E(600, 470, 32, 190),
    C(600, 245, 48),
    MIR(L('M582 205Q555 125 505 105')), MIR(C(497, 100, 17)),
    C(583, 238, 9), C(617, 238, 9),
    SCAL(180, 800, 110, 50, 6, 0.32), SCAL(1030, 790, 120, 52, 7, 0.32),
  ] },
  { id: 'tartaruga', bg: '#b7f0b0', items: [
    L('M-20 690H1220'),
    'M885 560Q930 470 1015 478Q1090 495 1085 560Q1075 615 1000 615Q925 615 890 595Z',
    E(390, 642, 58, 46), E(800, 642, 58, 46),
    P([308, 575], [225, 610], [305, 605]),
    'M290 600Q310 330 600 320Q890 330 910 600Z',
    CLIP(P([540, 470], [600, 430], [660, 470], [660, 540], [600, 580], [540, 540]) + 'M540 470L430 380M660 470L770 380M660 540L800 610M540 540L400 610M600 430L600 300M600 580L600 620', 'M290 600Q310 330 600 320Q890 330 910 600Z', 10),
    C(1032, 535, 14), L('M1035 580Q1055 592 1072 578', 9),
    C(1060, 150, 75), ...rays(1060, 150, 98, 140, 9, 0.18),
    SCAL(230, 160, 120, 50, 7, 0.32),
  ] },
  { id: 'sorvete', bg: '#ffc2dd', items: [
    P([470, 520], [730, 520], [600, 845]),
    CLIP('M420 560L760 900M440 640L760 960M500 520L340 680M600 520L400 720M700 520L460 760M800 520L520 800', P([470, 520], [730, 520], [600, 845]), 9),
    'M455 535Q430 385 600 372Q770 385 745 535Q700 565 650 532Q600 575 550 532Q500 565 455 535Z',
    C(600, 285, 122),
    C(600, 135, 38), L('M606 98Q625 50 672 38'),
    L('M520 250L540 230M650 220L675 235M560 320L585 312M680 305L700 325M520 450L545 440M640 430L660 450M700 470L725 462', 11),
    STAR(230, 250, 70, 32), STAR(970, 200, 60, 27), STAR(960, 650, 75, 34), STAR(230, 680, 55, 25),
  ] },
  { id: 'foguete', bg: '#9fb2ff', items: [
    MIR('M480 520L370 700L482 660Z'),
    'M520 650Q530 770 600 840Q670 770 680 650Z', 'M560 650Q568 730 600 770Q632 730 640 650Z',
    'M600 110Q722 240 722 450L722 655L478 655L478 450Q478 240 600 110Z',
    CLIP('M400 255H800', 'M600 110Q722 240 722 450L722 655L478 655L478 450Q478 240 600 110Z'),
    C(600, 390, 62), C(600, 390, 38),
    L('M520 560H680', 9),
    STAR(210, 180, 52, 22), STAR(1010, 330, 42, 18), STAR(290, 640, 36, 15), STAR(900, 110, 30, 13),
    'M1000 615A105 105 0 1 0 1085 790A85 85 0 1 1 1000 615Z',
    C(200, 420, 70), L('M90 440Q200 370 310 400', 11),
  ] },
  { id: 'flor', bg: '#ffd9a0', items: [
    L('M-20 760H1220'),
    'M600 400Q585 520 605 640', 
    'M603 560Q700 470 790 500Q720 600 603 580Z', 'M600 500Q500 420 420 450Q480 540 598 522Z',
    P([450, 640], [750, 640], [715, 845], [485, 845]), R(430, 610, 340, 60, 14),
    ...Array.from({ length: 6 }, (_, i) => C(600 + Math.cos(i * Math.PI / 3 - Math.PI / 2) * 140, 300 + Math.sin(i * Math.PI / 3 - Math.PI / 2) * 140, 60)),
    C(600, 300, 78),
    C(570, 285, 12), C(630, 285, 12), L('M565 320Q600 350 635 320', 10),
    C(190, 560, 40), C(190, 560, 14), L('M190 600V760', 10),
    C(1010, 560, 40), C(1010, 560, 14), L('M1010 600V760', 10),
    C(1060, 140, 60), ...rays(1060, 140, 80, 115, 8, 0.2),
  ] },
  { id: 'dino', bg: '#a8f0d8', items: [
    L('M-20 790H1220'),
    'M450 640L440 790L530 790L545 650Z', 'M700 630L705 790L795 790L790 610Z',
    'M120 560Q260 600 360 520Q460 430 600 440Q700 445 760 390Q800 340 800 260Q800 170 885 160Q985 155 1000 235Q1010 300 935 310Q860 318 860 370Q862 520 810 600Q740 690 560 680Q380 680 300 640Q210 610 120 560Z',
    CLIP('M380 600Q560 650 800 560', 'M120 560Q260 600 360 520Q460 430 600 440Q700 445 760 390Q800 340 800 260Q800 170 885 160Q985 155 1000 235Q1010 300 935 310Q860 318 860 370Q862 520 810 600Q740 690 560 680Q380 680 300 640Q210 610 120 560Z', 10),
    P([300, 552], [330, 470], [380, 510]), P([410, 475], [450, 385], [495, 445]), P([530, 440], [585, 355], [630, 440]), P([655, 425], [720, 350], [745, 405]),
    C(900, 220, 18), L('M930 280Q955 290 975 275', 9),
    C(350, 580, 20), C(560, 560, 26), C(700, 520, 18),
    SCAL(1020, 560, 110, 90, 8, 0.3), R(995, 640, 50, 150, 8),
    SCAL(230, 170, 120, 50, 7, 0.32),
  ] },
  { id: 'pato', bg: '#fff0a0', items: [
    'M250 440Q320 480 365 505Q450 440 600 450Q820 460 860 565Q880 690 650 720Q420 740 320 650Q262 590 250 440Z',
    L('M-20 690Q150 660 300 690T600 690T900 690T1220 690'),
    'M450 565Q560 505 680 545Q650 645 500 635Z',
    C(720, 350, 110),
    'M815 335Q905 330 930 358Q900 392 818 385Z', L('M822 360H905', 8),
    C(752, 318, 19), C(758, 314, 7),
    C(180, 170, 70), ...rays(180, 170, 92, 130, 9, 0.18),
    SCAL(980, 140, 120, 50, 7, 0.32),
    C(1050, 800, 24), C(150, 810, 30), C(300, 850, 18),
  ] },
];
//</DRAW>

// ================= Cores, ferramentas e carimbos =================
const COLORS = ['#ff4b4b', '#ff9a1f', '#ffd93b', '#8be04e', '#22b35e', '#5ecbff', '#2f6bff', '#9d63ff', '#ff79c6', '#a86a3d', '#ffffff', '#34343f', 'magic'];
const MAGIC = ['#ff4b4b', '#ff9a1f', '#ffd93b', '#8be04e', '#22b35e', '#5ecbff', '#2f6bff', '#9d63ff', '#ff79c6'];
const STAMPS = ['estrela', 'coracao', 'flor', 'bolha', 'pata', 'lua'];
const LINE = '#2b2b3a';
const BRUSH_W = 46;
const KEY = 'arthas-colorir-v1';
const $c = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const hex2rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// ================= Som (usa o som da corrida, que já respeita o mudo) =================
const S = () => window.Colinas;
const tone = (...a) => S()?.tone?.(...a);
const NOTES = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319, 1397, 1568, 1760];
const snd = {
  pick(i) { const n = NOTES[i % NOTES.length]; tone(n, 0, 0.14, 'triangle', 0.2); tone(n * 2, 0.04, 0.1, 'sine', 0.07); },
  fill(i) { const n = NOTES[i % NOTES.length] / 2; tone(n * 0.6, 0, 0.22, 'sine', 0.32, n * 1.6); tone(n * 2, 0.09, 0.16, 'triangle', 0.12, n * 3); tone(n * 3, 0.16, 0.12, 'sine', 0.06); },
  dab() { tone(380 + Math.random() * 380, 0, 0.07, 'sine', 0.06); },
  rub() { tone(700 + Math.random() * 300, 0, 0.06, 'triangle', 0.04, 350); },
  stamp() { tone(420, 0, 0.09, 'square', 0.07, 900); tone(1250, 0.05, 0.14, 'sine', 0.13); },
  tool() { tone(660, 0, 0.07, 'sine', 0.15); tone(990, 0.05, 0.08, 'sine', 0.1); },
  undo() { tone(760, 0, 0.12, 'triangle', 0.16, 420); },
  clear() { for (let i = 0; i < 6; i++) tone(1200 - i * 150, i * 0.04, 0.1, 'triangle', 0.1); },
  yay() { S()?.yay?.(); [1047, 1319, 1568, 2093].forEach((n, i) => tone(n, 0.5 + i * 0.08, 0.2, 'sine', 0.1)); },
  click() { S()?.click?.(); },
  no() { S()?.no?.(); },
  open() { [523, 784, 1047].forEach((n, i) => tone(n, i * 0.06, 0.14, 'triangle', 0.14)); },
};

// ================= Ícones =================
const ICON = {
  home: '<svg viewBox="0 0 64 64"><path d="M10 31L32 11l22 20" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 29v22h11V39h8v12h11V29L32 16z" fill="#fff"/></svg>',
  grid: '<svg viewBox="0 0 64 64"><rect x="9" y="9" width="20" height="20" rx="5" fill="#fff"/><rect x="35" y="9" width="20" height="20" rx="5" fill="#ffe37a"/><rect x="9" y="35" width="20" height="20" rx="5" fill="#9fe3a0"/><rect x="35" y="35" width="20" height="20" rx="5" fill="#ffb3d1"/></svg>',
  fill: '<svg viewBox="0 0 64 64"><path d="M14 26l18-14 20 20-18 16z" fill="#fff" stroke="#34343f" stroke-width="4" stroke-linejoin="round"/><path d="M14 26l20 20" stroke="#34343f" stroke-width="4"/><path class="tint" d="M14 26c-4 6-6 12-6 16a5 5 0 0 0 10 0c0-4-2-10-4-16z" style="fill:var(--cur)" stroke="#34343f" stroke-width="3"/><path class="tint" d="M34 46l-20-20 22 2 14 6z" style="fill:var(--cur)" opacity=".9"/></svg>',
  brush: '<svg viewBox="0 0 64 64"><rect x="33" y="6" width="12" height="30" rx="5" transform="rotate(35 39 21)" fill="#c98a4b" stroke="#34343f" stroke-width="3"/><path d="M26 34l10 7-3 5c-3 5-9 8-17 9 2-6 3-12 7-16z" class="tint" style="fill:var(--cur)" stroke="#34343f" stroke-width="3" stroke-linejoin="round"/><rect x="26" y="29" width="13" height="8" rx="2" transform="rotate(35 32 33)" fill="#ccc" stroke="#34343f" stroke-width="3"/></svg>',
  stamp: '<svg viewBox="0 0 64 64"><path d="M32 7l7 15 16 2-12 11 3 16-14-8-14 8 3-16L9 24l16-2z" class="tint" style="fill:var(--cur)" stroke="#34343f" stroke-width="4" stroke-linejoin="round"/><circle cx="26" cy="27" r="3" fill="#fff" opacity=".8"/></svg>',
  eraser: '<svg viewBox="0 0 64 64"><path d="M8 40l22-24 24 20-16 17H20z" fill="#ff9ecf" stroke="#34343f" stroke-width="4" stroke-linejoin="round"/><path d="M8 40l12 13h18l4-4-21-18z" fill="#fff" stroke="#34343f" stroke-width="4" stroke-linejoin="round"/><path d="M40 57h16" stroke="#34343f" stroke-width="4" stroke-linecap="round"/></svg>',
  undo: '<svg viewBox="0 0 64 64"><path d="M22 22h20a13 13 0 0 1 0 26H26" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M26 8L10 22l16 14z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>',
  trash: '<svg viewBox="0 0 64 64"><path d="M14 20h36l-4 34H18z" fill="#fff"/><rect x="10" y="12" width="44" height="8" rx="4" fill="#fff"/><rect x="25" y="6" width="14" height="8" rx="3" fill="#fff"/><path d="M26 28v18M38 28v18" stroke="#ff6b6b" stroke-width="4" stroke-linecap="round"/></svg>',
  party: '<svg viewBox="0 0 64 64"><path d="M32 5l8 17 18 2-13 12 4 18-17-9-17 9 4-18L6 24l18-2z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><circle cx="26" cy="30" r="3.5" fill="#34343f"/><circle cx="38" cy="30" r="3.5" fill="#34343f"/><path d="M25 38q7 6 14 0" fill="none" stroke="#34343f" stroke-width="3.5" stroke-linecap="round"/></svg>',
};

// ================= Carimbos (desenhados em vetor) =================
function stampPath(g, k, s) {
  g.beginPath();
  if (k === 'estrela') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * 0.45 : s; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }
  else if (k === 'coracao') { g.moveTo(0, s * 0.9); g.bezierCurveTo(-s * 1.3, 0, -s * 0.7, -s * 1.05, 0, -s * 0.45); g.bezierCurveTo(s * 0.7, -s * 1.05, s * 1.3, 0, 0, s * 0.9); g.closePath(); }
  else if (k === 'flor') { for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - Math.PI / 2; g.moveTo(Math.cos(a) * s * 0.55 + s * 0.45, Math.sin(a) * s * 0.55); g.arc(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, s * 0.45, 0, TAU); } }
  else if (k === 'bolha') { g.arc(0, 0, s * 0.8, 0, TAU); }
  else if (k === 'pata') { g.ellipse(0, s * 0.3, s * 0.5, s * 0.42, 0, 0, TAU); for (const [x, y] of [[-0.6, -0.25], [-0.22, -0.62], [0.22, -0.62], [0.6, -0.25]]) { g.moveTo(x * s + s * 0.22, y * s); g.arc(x * s, y * s, s * 0.22, 0, TAU); } }
  else if (k === 'lua') { g.arc(0, 0, s * 0.85, Math.PI * 0.35, Math.PI * 1.65, false); g.arc(s * 0.35, -s * 0.1, s * 0.62, Math.PI * 1.45, Math.PI * 0.55, true); g.closePath(); }
}
function drawStamp(g, st, sc = 1) {
  g.save(); g.translate(st.x, st.y); g.rotate(st.r || 0); g.scale(sc, sc);
  stampPath(g, st.k, st.s);
  g.fillStyle = st.c; g.fill();
  g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = LINE; g.stroke();
  if (st.k === 'flor') { g.beginPath(); g.arc(0, 0, st.s * 0.32, 0, TAU); g.fillStyle = st.c === '#ffd93b' ? '#ff9a1f' : '#ffd93b'; g.fill(); g.stroke(); }
  g.beginPath(); g.ellipse(-st.s * 0.28, -st.s * 0.3, st.s * 0.16, st.s * 0.09, -0.6, 0, TAU); g.fillStyle = 'rgba(255,255,255,.6)'; g.fill();
  g.restore();
}
function stampIcon(k) {
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
  drawStamp(g, { k, x: 48, y: 50, s: 36, c: '#fff' }); return c;
}

// ================= Desenho do contorno =================
const norm = it => typeof it === 'string' ? { d: it } : it;
const pathCache = new Map();
const P2 = d => { let p = pathCache.get(d); if (!p) { p = new Path2D(d); pathCache.set(d, p); } return p; };
function strokeArt(g, dr, color) {
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = color;
  const one = (it, m) => { g.save(); if (m) { g.translate(W, 0); g.scale(-1, 1); } if (it.clip) g.clip(P2(it.clip)); g.lineWidth = it.w || 12; g.stroke(P2(it.d)); g.restore(); };
  for (let it of dr.items) { it = norm(it); one(it, 0); if (it.m) one(it, 1); }
}
function artSVG(dr) {
  let defs = '', body = '', n = 0;
  for (let it of dr.items) {
    it = norm(it);
    let cp = '';
    if (it.clip) { const id = `cc${dr.id}${n++}`; defs += `<clipPath id="${id}"><path d="${it.clip}"/></clipPath>`; cp = ` clip-path="url(#${id})"`; }
    const p = `<path d="${it.d}" stroke-width="${it.w || 12}"${cp}/>`;
    body += p; if (it.m) body += `<g transform="matrix(-1 0 0 1 ${W} 0)">${p}</g>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}"><defs>${defs}</defs><g fill="none" stroke="${LINE}" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
}

// ================= Regiões (as partes que se enchem de cor) =================
function buildRegions(dr) {
  const lc = document.createElement('canvas'); lc.width = W; lc.height = H;
  const g = lc.getContext('2d', { willReadFrequently: true });
  strokeArt(g, dr, '#000');
  const a = g.getImageData(0, 0, W, H).data, N = W * H;
  const lab = new Int32Array(N);
  for (let p = 0; p < N; p++) if (a[p * 4 + 3] >= 110) lab[p] = -1;
  const st = new Int32Array(N); let id = 0; const area = [0], box = [null];
  for (let p0 = 0; p0 < N; p0++) {
    if (lab[p0] !== 0) continue;
    id++; let n = 0, top = 0, x0 = W, y0 = H, x1 = 0, y1 = 0;
    st[top++] = p0; lab[p0] = id;
    while (top) {
      const q = st[--top], x = q % W, y = (q - x) / W; n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (x > 0 && lab[q - 1] === 0) { lab[q - 1] = id; st[top++] = q - 1; }
      if (x < W - 1 && lab[q + 1] === 0) { lab[q + 1] = id; st[top++] = q + 1; }
      if (y > 0 && lab[q - W] === 0) { lab[q - W] = id; st[top++] = q - W; }
      if (y < H - 1 && lab[q + W] === 0) { lab[q + W] = id; st[top++] = q + W; }
    }
    area.push(n); box.push([x0, y0, x1, y1]);
  }
  // pedacinhos minúsculos viram parte do traço
  for (let p = 0; p < N; p++) { const l = lab[p]; if (l > 0 && area[l] < 80) lab[p] = -1; }
  // cada ponto do traço fica com a parte mais próxima (assim a cor chega por baixo da linha e o toque na linha funciona)
  let qh = 0, qt = 0;
  for (let p = 0; p < N; p++) {
    if (lab[p] <= 0) continue; const x = p % W;
    if ((x > 0 && lab[p - 1] < 0) || (x < W - 1 && lab[p + 1] < 0) || (p >= W && lab[p - W] < 0) || (p < N - W && lab[p + W] < 0)) st[qt++] = p;
  }
  while (qh < qt) {
    const q = st[qh++], l = lab[q], x = q % W, y = (q - x) / W, b = box[l];
    const push = r => { lab[r] = l; st[qt++] = r; const rx = r % W, ry = (r - rx) / W; if (rx < b[0]) b[0] = rx; if (rx > b[2]) b[2] = rx; if (ry < b[1]) b[1] = ry; if (ry > b[3]) b[3] = ry; };
    if (x > 0 && lab[q - 1] < 0) push(q - 1);
    if (x < W - 1 && lab[q + 1] < 0) push(q + 1);
    if (y > 0 && lab[q - W] < 0) push(q - W);
    if (y < H - 1 && lab[q + W] < 0) push(q + W);
  }
  // as partes que contam para "terminou de pintar": as grandes, menos o fundo (que toca a borda)
  const edge = new Set(); for (let x = 0; x < W; x++) { edge.add(lab[x]); edge.add(lab[N - W + x]); } for (let y = 0; y < H; y++) { edge.add(lab[y * W]); edge.add(lab[y * W + W - 1]); }
  const main = []; for (let l = 1; l <= id; l++) if (area[l] >= 2500 && !edge.has(l)) main.push(l);
  return { lab, box, area, n: id, main };
}

// ================= Estado do desenho aberto =================
let cur = null;           // { dr, R, acts, colors, fillC, fillG, fillImg, paintC, paintG, stamps, done }
const masks = new Map();  // região -> canvas do tamanho da caixa da região
function maskOf(r) {
  let m = masks.get(r); if (m) { masks.delete(r); masks.set(r, m); return m; }
  const b = cur.R.box[r], w = b[2] - b[0] + 1, h = b[3] - b[1] + 1, lab = cur.R.lab;
  m = document.createElement('canvas'); m.width = w; m.height = h;
  const g = m.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) { let p = (b[1] + y) * W + b[0], o = y * w * 4; for (let x = 0; x < w; x++, p++, o += 4) if (lab[p] === r) { d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = 255; } }
  g.putImageData(im, 0, 0);
  masks.set(r, m);
  if (masks.size > 14) masks.delete(masks.keys().next().value);
  return m;
}
const regionAt = (x, y) => cur.R.lab[Math.max(0, Math.min(H - 1, y | 0)) * W + Math.max(0, Math.min(W - 1, x | 0))];

function paintRegionPixels(r, color) {
  const b = cur.R.box[r], lab = cur.R.lab, d = cur.fillImg.data;
  const [R0, G0, B0] = color ? hex2rgb(color) : [0, 0, 0], A = color ? 255 : 0;
  for (let y = b[1]; y <= b[3]; y++) { let p = y * W + b[0]; for (let x = b[0]; x <= b[2]; x++, p++) if (lab[p] === r) { const o = p * 4; d[o] = R0; d[o + 1] = G0; d[o + 2] = B0; d[o + 3] = A; } }
  cur.fillG.putImageData(cur.fillImg, 0, 0, b[0], b[1], b[2] - b[0] + 1, b[3] - b[1] + 1);
}
function rebuildFill() {
  const lab = cur.R.lab, d = cur.fillImg.data, N = W * H, rgb = new Map();
  for (const [r, c] of cur.colors) rgb.set(r, hex2rgb(c));
  d.fill(0);
  for (let p = 0; p < N; p++) { const c = rgb.get(lab[p]); if (c) { const o = p * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } }
  cur.fillG.putImageData(cur.fillImg, 0, 0);
}
function eraseRegionPaint(r) {
  const b = cur.R.box[r], g = cur.paintG;
  g.save(); g.globalCompositeOperation = 'destination-out'; g.drawImage(maskOf(r), b[0], b[1]); g.restore();
}
// traço do pincel recortado na região onde começou
const scratch = document.createElement('canvas');
function strokeInto(sg, s, ox, oy) {
  const p = s.p; sg.save(); sg.translate(-ox, -oy);
  sg.lineCap = 'round'; sg.lineJoin = 'round'; sg.lineWidth = s.w; sg.strokeStyle = s.c; sg.fillStyle = s.c;
  if (p.length <= 2) { sg.beginPath(); sg.arc(p[0], p[1], s.w / 2, 0, TAU); sg.fill(); }
  else {
    sg.beginPath(); sg.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length - 2; i += 2) sg.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
    sg.lineTo(p[p.length - 2], p[p.length - 1]); sg.stroke();
  }
  sg.restore();
}
function clippedStroke(s) {
  const b = cur.R.box[s.r], w = b[2] - b[0] + 1, h = b[3] - b[1] + 1;
  if (scratch.width !== w || scratch.height !== h) { scratch.width = w; scratch.height = h; } else scratch.getContext('2d').clearRect(0, 0, w, h);
  const sg = scratch.getContext('2d');
  strokeInto(sg, s, b[0], b[1]);
  sg.globalCompositeOperation = 'destination-in'; sg.drawImage(maskOf(s.r), 0, 0); sg.globalCompositeOperation = 'source-over';
  return scratch;
}
function commitStroke(s) { const c = clippedStroke(s), b = cur.R.box[s.r]; cur.paintG.drawImage(c, b[0], b[1]); if (s.e) eraseStamps(s); }
function eraseStamps(s) {
  const p = s.p, rr = s.w / 2;
  cur.stamps = cur.stamps.filter(st => { for (let i = 0; i < p.length; i += 2) if (Math.hypot(p[i] - st.x, p[i + 1] - st.y) < rr + st.s * 0.6) return false; return true; });
}

// ações: {t:'f',x,y,c} encher; {t:'s',r,c,w,p,e} pincel/borracha; {t:'k',k,c,x,y,s,r} carimbo; {t:'x'} limpar tudo
function apply(a, live) {
  if (a.t === 'f') {
    const r = regionAt(a.x, a.y); if (r <= 0) return;
    if (a.c === '#ffffff') cur.colors.delete(r); else cur.colors.set(r, a.c);
    if (live) paintRegionPixels(r, a.c === '#ffffff' ? null : a.c);
    eraseRegionPaint(r);
  } else if (a.t === 's') { a.r = regionAt(a.p[0], a.p[1]); if (a.r > 0) commitStroke(a); }
  else if (a.t === 'k') cur.stamps.push(a);
  else if (a.t === 'x') { cur.colors.clear(); cur.paintG.clearRect(0, 0, W, H); cur.stamps = []; if (live) rebuildFill(); }
}
function replay() {
  cur.colors.clear(); cur.paintG.clearRect(0, 0, W, H); cur.stamps = [];
  for (const a of cur.acts) apply(a, false);
  rebuildFill();
}
function isDone() { return cur.R.main.length > 0 && cur.R.main.every(r => cur.colors.has(r)); }

// ================= Guardar no aparelho =================
function loadActs(id) { try { const v = JSON.parse(localStorage.getItem(KEY + ':' + id) || 'null'); return Array.isArray(v?.a) ? v.a : []; } catch (e) { return []; } }
const STAR_BADGE = '<svg class="star" viewBox="0 0 64 64"><path d="M32 4l8 18 19 2-14 13 4 19-17-10-17 10 4-19L5 24l19-2z" fill="#ffd23f" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg>';
function loadDone(id) { try { return localStorage.getItem(KEY + ':d:' + id) === '1'; } catch (e) { return false; } }
function loadThumb(id) { try { return localStorage.getItem(KEY + ':t:' + id) || ''; } catch (e) { return ''; } }
let saveT = 0;
function saveSoon() { clearTimeout(saveT); saveT = setTimeout(saveNow, 700); }
function saveNow() {
  clearTimeout(saveT); if (!cur) return;
  const acts = cur.acts.map(a => a.t === 's' ? { t: 's', c: a.c, w: a.w, p: a.p, e: a.e } : a);
  try { localStorage.setItem(KEY + ':' + cur.dr.id, JSON.stringify({ a: acts })); } catch (e) {}
}
function saveThumb() {
  if (!cur) return;
  const t = document.createElement('canvas'); t.width = 360; t.height = 270; const g = t.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 360, 270);
  g.drawImage(cur.fillC, 0, 0, 360, 270); g.drawImage(cur.paintC, 0, 0, 360, 270);
  g.save(); g.scale(0.3, 0.3); strokeArt(g, cur.dr, LINE); for (const st of cur.stamps) drawStamp(g, st); g.restore();
  const empty = !cur.acts.length || !cur.colors.size && !cur.stamps.length && cur.acts[cur.acts.length - 1].t === 'x';
  try { if (empty) localStorage.removeItem(KEY + ':t:' + cur.dr.id); else localStorage.setItem(KEY + ':t:' + cur.dr.id, t.toDataURL('image/jpeg', 0.8)); } catch (e) {}
  try { if (cur.done) localStorage.setItem(KEY + ':d:' + cur.dr.id, '1'); else localStorage.removeItem(KEY + ':d:' + cur.dr.id); } catch (e) {}
}

// ================= Tela =================
const CSS = `
#clr{position:fixed;inset:0;z-index:12;display:none;font-family:inherit;touch-action:none;-webkit-user-select:none;user-select:none}
#clr.on{display:block}
#clr .cb{border:0;padding:0;background:none;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;display:grid;place-items:center}
#clr .big{width:var(--bs);height:var(--bs);border-radius:30%;border:4px solid #fff;box-shadow:0 5px 0 rgba(0,0,0,.2);transition:transform .12s}
#clr .big svg{width:70%;height:70%}
#clr .big:active{transform:translateY(4px) scale(.95);box-shadow:0 1px 0 rgba(0,0,0,.2)}
#clr .pop{animation:clrPop .35s cubic-bezier(.3,1.7,.5,1)}
@keyframes clrPop{40%{transform:scale(1.25)}}
#clr .shake{animation:clrShake .35s}
@keyframes clrShake{25%{translate:-7px}50%{translate:7px}75%{translate:-4px}}
#clrPick{position:absolute;inset:0;display:grid;grid-template-rows:auto minmax(0,1fr);gap:8px;--bs:clamp(52px,13vmin,76px);
  padding:calc(10px + env(safe-area-inset-top)) calc(14px + env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) calc(14px + env(safe-area-inset-left));
  background:radial-gradient(circle at 20% 30%,rgba(255,255,255,.35) 0 3vmin,transparent 3.2vmin) 0 0/18vmin 18vmin,radial-gradient(circle at 70% 75%,rgba(255,255,255,.25) 0 2vmin,transparent 2.2vmin) 0 0/14vmin 14vmin,linear-gradient(160deg,#ffb3d1,#ffd9a0 55%,#ffe37a)}
#clrPick .top{display:flex;justify-content:space-between;align-items:center}
#clrPick .pal{display:flex;gap:1.4vmin}
#clrPick .pal i{width:4.2vmin;height:4.2vmin;border-radius:50%;border:3px solid #fff;box-shadow:0 3px 0 rgba(0,0,0,.15);animation:clrBob 2s ease-in-out infinite}
@keyframes clrBob{50%{transform:translateY(-6px)}}
#clrGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(8px,2.4vmin,18px);overflow:hidden;align-content:center;justify-content:center;padding:4px 4px 10px;min-height:0}
#clrGrid .pic{position:relative;aspect-ratio:4/3;border-radius:18px;background:#fff;border:5px solid var(--bg);box-shadow:0 6px 0 rgba(0,0,0,.16);overflow:hidden;animation:clrIn .45s cubic-bezier(.3,1.6,.5,1) both}
#clrGrid .pic svg,#clrGrid .pic img{position:absolute;inset:4%;width:92%;height:92%;object-fit:contain;pointer-events:none}
#clrGrid .pic img{inset:0;width:100%;height:100%}
#clrGrid .pic:active{transform:translateY(5px) scale(.97);box-shadow:0 1px 0 rgba(0,0,0,.16)}
#clrGrid .pic svg.star{inset:auto;right:3%;top:3%;width:24%;height:auto;filter:drop-shadow(0 2px 0 rgba(0,0,0,.25))}
@keyframes clrIn{from{transform:scale(.4) rotate(-6deg);opacity:0}}
#clrDraw{position:absolute;inset:0;display:none;--bs:clamp(44px,min(11.5vh,12vw),84px);
  grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr);grid-template-areas:"tools paper colors";gap:clamp(6px,1.6vmin,14px);
  padding:calc(8px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left));
  background:linear-gradient(160deg,#8fd8ff,#bfeaff 60%,#d8f5ff)}
#clr.drawing #clrPick{display:none}
#clr.drawing #clrDraw{display:grid}
#clrTools{grid-area:tools;display:flex;flex-direction:column;justify-content:space-between;gap:6px;min-height:0}
#clrTools .grp{display:flex;flex-direction:column;gap:clamp(5px,1.3vh,10px)}
#clrPaper{grid-area:paper;position:relative;min-width:0;min-height:0;display:grid;place-items:center}
#clrCv{background:#fff;border-radius:16px;box-shadow:0 0 0 5px #fff,0 9px 0 5px rgba(0,0,0,.14);touch-action:none}
#clrColors{grid-area:colors;display:grid;grid-template-columns:repeat(3,var(--bs));grid-auto-rows:var(--bs);gap:clamp(4px,1vh,8px) clamp(5px,1vh,9px);align-content:center;min-height:0}
#clrColors .sw{width:100%;height:100%;border-radius:50%;border:4px solid #fff;box-shadow:0 4px 0 rgba(0,0,0,.2),inset 0 -5px 0 rgba(0,0,0,.12);position:relative;transition:transform .15s}
#clrColors .sw::after{content:"";position:absolute;left:20%;top:14%;width:28%;height:20%;border-radius:50%;background:rgba(255,255,255,.55);transform:rotate(-30deg)}
#clrColors .sw.sel{transform:scale(1.14);border-color:#ffd23f;box-shadow:0 0 0 4px #fff,0 6px 0 4px rgba(0,0,0,.18)}
#clrColors .sw.magic{background:conic-gradient(#ff4b4b,#ff9a1f,#ffd93b,#8be04e,#5ecbff,#9d63ff,#ff79c6,#ff4b4b)}
#clrColors .act{display:contents}
#clrTools .tool{background:#fff}
#clrTools .tool.sel{background:#ffd23f;transform:scale(1.1);border-color:#fff8d6}
#clrUndo{background:#4f8dff}#clrTrash{background:#ff8a3d}#clrParty{background:#ff79c6}
#clrBack{background:#9d63ff}#clrHome,#clrHome2{background:#3ccf5a}
#clrStamps{position:absolute;display:none;gap:clamp(6px,1.4vmin,12px);padding:clamp(6px,1.4vmin,12px);background:rgba(255,255,255,.95);border-radius:22px;box-shadow:0 6px 0 rgba(0,0,0,.15);z-index:2;left:6px;top:50%;transform:translateY(-50%);grid-template-columns:repeat(2,var(--bs))}
#clrStamps.on{display:grid;animation:clrIn .3s cubic-bezier(.3,1.6,.5,1)}
#clrStamps .stp{width:var(--bs);height:var(--bs);border-radius:24%;background:#f1f1f7;border:3px solid transparent}
#clrStamps .stp.sel{border-color:#ffd23f;background:#fff6cc}
#clrStamps canvas{width:82%;height:82%}
#clr.pt #clrDraw{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"tools" "paper" "colors";--bs:clamp(44px,min(11vw,8.5vh),84px)}
#clr.pt #clrTools{flex-direction:row}
#clr.pt #clrTools .grp{flex-direction:row}
#clr.pt #clrColors{grid-template-columns:repeat(7,var(--bs));grid-auto-rows:var(--bs);justify-content:center}
#clr.pt #clrStamps{left:50%;top:6px;transform:translateX(-50%);grid-template-columns:repeat(6,var(--bs))}
`;

let root, cv, cg, cw = 0, ch = 0, dpr = 1, lineD = null, tool = 'fill', colorI = 0, stampI = 0, lastMagic = -1;
const anims = [], parts = [], pops = [];
let raf = 0, live = null, lastDab = 0, trashT = 0;

function ui() {
  if (root) return;
  const style = $c('style'); style.textContent = CSS; document.head.appendChild(style);
  root = $c('div'); root.id = 'clr';
  root.innerHTML = `
  <div id="clrPick">
    <div class="top"><button class="cb big" id="clrHome" aria-label="casa">${ICON.home}</button>
      <div class="pal">${MAGIC.slice(0, 6).map((c, i) => `<i style="background:${c};animation-delay:${i * 0.15}s"></i>`).join('')}</div>
      <span style="width:var(--bs)"></span></div>
    <div id="clrGrid"></div>
  </div>
  <div id="clrDraw">
    <div id="clrTools">
      <div class="grp"><button class="cb big" id="clrBack" aria-label="desenhos">${ICON.grid}</button></div>
      <div class="grp">
        <button class="cb big tool" data-t="fill" aria-label="balde">${ICON.fill}</button>
        <button class="cb big tool" data-t="brush" aria-label="pincel">${ICON.brush}</button>
        <button class="cb big tool" data-t="stamp" aria-label="carimbo">${ICON.stamp}</button>
        <button class="cb big tool" data-t="eraser" aria-label="borracha">${ICON.eraser}</button>
      </div>
      <div class="grp"><button class="cb big" id="clrHome2" aria-label="casa">${ICON.home}</button></div>
    </div>
    <div id="clrPaper"><canvas id="clrCv"></canvas><div id="clrStamps"></div></div>
    <div id="clrColors">
      ${COLORS.map((c, i) => `<button class="cb sw${c === 'magic' ? ' magic' : ''}" data-i="${i}" style="${c === 'magic' ? '' : 'background:' + c}" aria-label="cor"></button>`).join('')}
      <button class="cb big" id="clrUndo" aria-label="desfazer">${ICON.undo}</button>
      <button class="cb big" id="clrTrash" aria-label="limpar">${ICON.trash}</button>
      <button class="cb big" id="clrParty" aria-label="festa">${ICON.party}</button>
    </div>
  </div>`;
  document.body.appendChild(root);
  cv = root.querySelector('#clrCv'); cg = cv.getContext('2d');
  const st = root.querySelector('#clrStamps');
  STAMPS.forEach((k, i) => { const b = $c('button', 'cb stp'); b.dataset.k = i; b.appendChild(stampIcon(k)); st.appendChild(b); });

  const press = fn => e => { S()?.audio?.(); fn(e); };
  root.querySelector('#clrHome').addEventListener('click', press(goHub));
  root.querySelector('#clrHome2').addEventListener('click', press(goHub));
  root.querySelector('#clrBack').addEventListener('click', press(() => { snd.click(); wipe(showPick); }));
  root.querySelector('#clrGrid').addEventListener('click', press(e => { const b = e.target.closest('.pic'); if (!b) return; snd.open(); wipe(() => openDrawing(+b.dataset.i)); }));
  root.querySelector('#clrTools').addEventListener('click', press(e => {
    const b = e.target.closest('.tool'); if (!b) return;
    const t = b.dataset.t;
    if (t === 'stamp' && tool === 'stamp') { st.classList.toggle('on'); snd.tool(); return; }
    setTool(t); snd.tool(); bump(b);
    st.classList.toggle('on', t === 'stamp');
  }));
  st.addEventListener('click', press(e => { const b = e.target.closest('.stp'); if (!b) return; stampI = +b.dataset.k; snd.stamp(); bump(b); renderStamps(); setTimeout(() => st.classList.remove('on'), 180); }));
  root.querySelector('#clrColors').addEventListener('click', press(e => {
    const b = e.target.closest('.sw'); if (!b) return;
    colorI = +b.dataset.i; snd.pick(colorI); bump(b); renderColors();
    if (tool === 'eraser') setTool('fill');
  }));
  root.querySelector('#clrUndo').addEventListener('click', press(e => undo(e.currentTarget)));
  root.querySelector('#clrParty').addEventListener('click', press(e => { bump(e.currentTarget); celebrate(true); }));
  // lixeira: segure um pouquinho (e dá para desfazer)
  const tr = root.querySelector('#clrTrash');
  tr.addEventListener('pointerdown', e => { S()?.audio?.(); tr.classList.add('hold'); tr.style.transition = 'transform .6s'; tr.style.transform = 'scale(1.25) rotate(-10deg)'; trashT = setTimeout(() => { trashT = 0; clearAll(); resetTrash(); }, 600); });
  const resetTrash = () => { if (trashT) { clearTimeout(trashT); trashT = 0; bump(tr); tone(500, 0, 0.08, 'sine', 0.1); } tr.style.transition = ''; tr.style.transform = ''; };
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) tr.addEventListener(ev, resetTrash);

  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(ev, up);
  root.addEventListener('contextmenu', e => e.preventDefault());
  const onResize = () => { if (!root.classList.contains('on')) return; orient(); requestAnimationFrame(root.classList.contains('drawing') ? layout : fitPick); };
  addEventListener('resize', onResize); addEventListener('orientationchange', () => setTimeout(onResize, 250));
  renderColors(); setTool('fill');
}
const bump = b => { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); };
const shake = b => { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); };
const wipe = fn => (window.wipe || (f => f()))(fn);
const curColor = () => COLORS[colorI] === 'magic' ? null : COLORS[colorI];
function pickMagic() { let i; do i = Math.floor(Math.random() * MAGIC.length); while (i === lastMagic); lastMagic = i; return MAGIC[i]; }
function setTool(t) {
  tool = t;
  root.querySelectorAll('#clrTools .tool').forEach(b => b.classList.toggle('sel', b.dataset.t === t));
}
function renderColors() {
  root.querySelectorAll('#clrColors .sw').forEach(b => b.classList.toggle('sel', +b.dataset.i === colorI));
  root.style.setProperty('--cur', curColor() || '#ff79c6');
  renderStamps();
}
function renderStamps() { root.querySelectorAll('#clrStamps .stp').forEach(b => b.classList.toggle('sel', +b.dataset.k === stampI)); }

function orient() { root.classList.toggle('pt', innerHeight > innerWidth * 1.1); }
// escolhe quantas colunas de desenhos cabem sem precisar rolar
function fitPick() {
  const grid = root.querySelector('#clrGrid'), r = grid.getBoundingClientRect();
  const gap = parseFloat(getComputedStyle(grid).columnGap) || 12, w = r.width - 8, h = r.height - 14, n = DRAWINGS.length;
  if (w < 50 || h < 50) return;
  let best = 4, bw = 0;
  for (let cols = 2; cols <= 6; cols++) {
    const rows = Math.ceil(n / cols);
    const tw = Math.min((w - (cols - 1) * gap) / cols, ((h - (rows - 1) * gap) / rows) / 0.75);
    if (tw > bw) { bw = tw; best = cols; }
  }
  grid.style.gridTemplateColumns = `repeat(${best},${Math.floor(bw)}px)`;
}
function goHub() { snd.click(); wipe(() => window.Hub?.show()); }
function showPick() {
  leaveDrawing();
  root.classList.remove('drawing');
  const grid = root.querySelector('#clrGrid');
  grid.innerHTML = '';
  DRAWINGS.forEach((dr, i) => {
    const b = $c('button', 'cb pic'); b.dataset.i = i; b.style.setProperty('--bg', dr.bg); b.style.animationDelay = (i * 0.04) + 's';
    b.setAttribute('aria-label', dr.id);
    const th = loadThumb(dr.id);
    if (th) { const im = new Image(); im.src = th; im.alt = ''; b.appendChild(im); } else b.innerHTML = artSVG(dr);
    if (loadDone(dr.id)) b.insertAdjacentHTML('beforeend', STAR_BADGE);
    grid.appendChild(b);
  });
  requestAnimationFrame(fitPick);
}
function leaveDrawing() {
  if (!cur) return;
  if (live) up({ pointerId: live.id });
  saveNow(); saveThumb();
  cur = null; masks.clear(); anims.length = parts.length = pops.length = 0; lineD = null;
  cancelAnimationFrame(raf); raf = 0;
}
function openDrawing(i) {
  leaveDrawing();
  const dr = DRAWINGS[i];
  const R = buildRegions(dr);
  const fillC = document.createElement('canvas'); fillC.width = W; fillC.height = H;
  const paintC = document.createElement('canvas'); paintC.width = W; paintC.height = H;
  const fillG = fillC.getContext('2d');
  cur = { dr, R, acts: loadActs(dr.id), colors: new Map(), fillC, fillG, fillImg: fillG.createImageData(W, H), paintC, paintG: paintC.getContext('2d'), stamps: [], done: false };
  replay(); cur.done = isDone();
  root.classList.add('drawing');
  root.querySelector('#clrStamps').classList.remove('on');
  if (tool === 'stamp') setTool('fill');
  requestAnimationFrame(layout);
}

// ajusta a folha ao espaço (sempre 4:3)
function layout() {
  if (!cur) return;
  orient();
  const colors = root.querySelector('#clrColors');
  if (root.classList.contains('pt')) colors.style.gridTemplateColumns = '';
  else {
    // no deitado: tantas colunas de cores quantas precisar para caber na altura
    const sw = colors.querySelector('.sw'), bs = sw ? sw.offsetHeight : 0, gap = parseFloat(getComputedStyle(colors).rowGap) || 6, hh = colors.clientHeight;
    if (bs > 10 && hh > 10) { const rows = Math.max(1, Math.floor((hh + gap) / (bs + gap))); colors.style.gridTemplateColumns = `repeat(${Math.ceil(colors.children.length / rows)},var(--bs))`; }
  }
  const box = root.querySelector('#clrPaper').getBoundingClientRect();
  const s = Math.min((box.width - 14) / W, (box.height - 18) / H);
  const w = Math.max(100, Math.floor(W * s)), h = Math.max(75, Math.floor(H * s));
  dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cw = cv.width; ch = cv.height;
  lineD = document.createElement('canvas'); lineD.width = cw; lineD.height = ch;
  const g = lineD.getContext('2d'); g.scale(cw / W, ch / H); strokeArt(g, cur.dr, LINE);
  draw();
}

// ================= Toques na folha =================
function toPaper(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
function down(e) {
  if (!cur || live) return;
  S()?.audio?.();
  e.preventDefault();
  root.querySelector('#clrStamps').classList.remove('on');
  const [x, y] = toPaper(e);
  if (tool === 'fill') return doFill(x, y);
  if (tool === 'stamp') return doStamp(x, y);
  const r = regionAt(x, y); if (r <= 0) return;
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  const er = tool === 'eraser';
  live = { id: e.pointerId, s: { t: 's', r, c: er ? '#ffffff' : (curColor() || pickMagic()), w: er ? BRUSH_W * 1.3 : BRUSH_W, p: [Math.round(x), Math.round(y)], e: er ? 1 : 0 }, dist: 0 };
  er ? snd.rub() : snd.dab();
  kick();
}
function move(e) {
  if (!live || e.pointerId !== live.id) return;
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of (evs.length ? evs : [e])) {
    const [x, y] = toPaper(ev), p = live.s.p, lx = p[p.length - 2], ly = p[p.length - 1], d = Math.hypot(x - lx, y - ly);
    if (d < 5) continue;
    p.push(Math.round(x), Math.round(y)); live.dist += d;
    if (live.dist > 90) { live.dist = 0; live.s.e ? snd.rub() : snd.dab(); }
  }
  kick();
}
function up(e) {
  if (!live || e.pointerId !== live.id) return;
  const s = live.s; live = null;
  cur.acts.push(s); commitStroke(s); saveSoon();
  if (!s.e) sparkle(s.p[s.p.length - 2], s.p[s.p.length - 1], s.c, 6);
  kick();
}
function doFill(x, y) {
  const r = regionAt(x, y); if (r <= 0) return;
  const c = curColor() || pickMagic(), white = c === '#ffffff';
  const a = { t: 'f', x: Math.round(x), y: Math.round(y), c };
  cur.acts.push(a); saveSoon();
  snd.fill(white ? 10 : (COLORS.indexOf(c) + 13) % 13);
  // a cor se espalha como uma onda a partir do dedo
  const b = cur.R.box[r], m = maskOf(r), w = m.width, h = m.height;
  const ov = document.createElement('canvas'); ov.width = w; ov.height = h; const og = ov.getContext('2d');
  og.drawImage(m, 0, 0); og.globalCompositeOperation = 'source-in'; og.fillStyle = c; og.fillRect(0, 0, w, h);
  const maxR = Math.max(Math.hypot(x - b[0], y - b[1]), Math.hypot(x - b[2], y - b[1]), Math.hypot(x - b[0], y - b[3]), Math.hypot(x - b[2], y - b[3])) + 10;
  const an = { ov, b, x, y, t: 0, dur: Math.min(0.55, 0.18 + maxR / 2400), maxR, done: () => { apply(a, true); } };
  // se outra onda da mesma região ainda corre, termina ela antes
  for (let i = anims.length - 1; i >= 0; i--) if (anims[i].b === b) { anims[i].done(); anims.splice(i, 1); }
  anims.push(an);
  sparkle(x, y, white ? '#ffd23f' : c, 14);
  const wasDone = cur.done;
  // "terminou?" é calculado como se a cor já estivesse lá
  if (white) cur.colors.delete(r); else cur.colors.set(r, c);
  cur.done = isDone();
  if (cur.done && !wasDone) setTimeout(() => celebrate(false), 450);
  kick();
}
function doStamp(x, y) {
  const st = { t: 'k', k: STAMPS[stampI], c: curColor() || pickMagic(), x: Math.round(x), y: Math.round(y), s: Math.round(62 + Math.random() * 18), r: Math.round((Math.random() - 0.5) * 60) / 100 };
  cur.acts.push(st); cur.stamps.push(st); saveSoon();
  pops.push({ st, t: 0 }); snd.stamp(); sparkle(x, y, st.c, 8);
  kick();
}
function undo(btn) {
  if (!cur || !cur.acts.length) { shake(btn); snd.no(); return; }
  bump(btn);
  for (const an of anims) an.done(); anims.length = 0;
  cur.acts.pop(); replay(); cur.done = isDone(); saveSoon();
  snd.undo(); kick();
}
function clearAll() {
  if (!cur) return;
  const last = cur.acts[cur.acts.length - 1];
  if (!cur.acts.length || last.t === 'x') { snd.no(); return; }
  for (const an of anims) an.done(); anims.length = 0;
  const a = { t: 'x' }; cur.acts.push(a); apply(a, true); cur.done = false; saveSoon();
  snd.clear();
  for (let i = 0; i < 24; i++) parts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 300, vy: -200 - Math.random() * 300, c: '#ffffff', r: 10 + Math.random() * 14, life: 0.9, t: 0, g: 900, bub: 1 });
  kick();
}

// ================= Efeitos =================
function sparkle(x, y, c, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = 150 + Math.random() * 380;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, c: i % 3 ? c : '#ffffff', r: 6 + Math.random() * 9, life: 0.55 + Math.random() * 0.35, t: 0, g: 900, star: i % 4 === 0 });
  }
}
function celebrate(small) {
  if (!cur) return;
  snd.yay();
  const n = small ? 60 : 130;
  for (let i = 0; i < n; i++) {
    parts.push({ x: Math.random() * W, y: -30 - Math.random() * (small ? 200 : 500), vx: (Math.random() - 0.5) * 160, vy: 120 + Math.random() * 220, c: MAGIC[i % MAGIC.length], r: 8 + Math.random() * 10, life: 3 + Math.random(), t: 0, g: 260, conf: 1, spin: Math.random() * TAU, vs: (Math.random() - 0.5) * 12 });
  }
  if (!small) { const p = root.querySelector('#clrParty'); bump(p); }
  kick();
}

// ================= Desenho na tela =================
let lastT = 0;
function kick() { if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); } }
function frame(now) {
  raf = 0;
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; a.t += dt; if (a.t >= a.dur) { a.done(); anims.splice(i, 1); } }
  for (let i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > 0.35) pops.splice(i, 1); }
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.life || p.y > H + 60) { parts.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.conf) { p.vx *= 0.99; p.spin += p.vs * dt; } }
  draw();
  if (anims.length || pops.length || parts.length || live) raf = requestAnimationFrame(frame);
}
function draw() {
  if (!cur || !lineD) return;
  const g = cg, sx = cw / W, sy = ch / H;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#fff'; g.fillRect(0, 0, cw, ch);
  g.imageSmoothingEnabled = true;
  g.drawImage(cur.fillC, 0, 0, cw, ch);
  g.drawImage(cur.paintC, 0, 0, cw, ch);
  if (live) { const c = clippedStroke(live.s), b = cur.R.box[live.s.r]; g.drawImage(c, b[0] * sx, b[1] * sy, c.width * sx, c.height * sy); }
  for (const a of anims) {
    const k = a.t / a.dur, e = 1 - Math.pow(1 - k, 3);
    g.save(); g.beginPath(); g.arc(a.x * sx, a.y * sy, Math.max(1, a.maxR * e * sx), 0, TAU); g.clip();
    g.drawImage(a.ov, a.b[0] * sx, a.b[1] * sy, a.ov.width * sx, a.ov.height * sy); g.restore();
  }
  g.drawImage(lineD, 0, 0);
  g.save(); g.scale(sx, sy);
  for (const st of cur.stamps) { const pp = pops.find(p => p.st === st); let sc = 1; if (pp) { const k = pp.t / 0.35; sc = k < 0.6 ? 1.3 * k / 0.6 : 1.3 - 0.3 * (k - 0.6) / 0.4; } drawStamp(g, st, Math.max(0.05, sc)); }
  for (const p of parts) {
    const fade = Math.max(0, 1 - Math.max(0, p.t - p.life * 0.6) / (p.life * 0.4));
    g.globalAlpha = fade; g.fillStyle = p.c;
    if (p.conf) { g.save(); g.translate(p.x, p.y); g.rotate(p.spin); g.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9); g.restore(); }
    else if (p.bub) { g.strokeStyle = '#9fd8ff'; g.lineWidth = 4; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); g.stroke(); }
    else if (p.star) { g.save(); g.translate(p.x, p.y); g.rotate(p.t * 6); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? p.r * 0.4 : p.r * 1.3; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore(); }
    else { g.beginPath(); g.arc(p.x, p.y, p.r * (1 - p.t / p.life * 0.5), 0, TAU); g.fill(); if (p.c === '#ffffff') { g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 2; g.stroke(); } }
  }
  g.globalAlpha = 1; g.restore();
}

window.Colorir = {
  open() { ui(); root.classList.add('on'); orient(); document.body.classList.add('app-colorir'); showPick(); },
  close() { if (!root) return; leaveDrawing(); root.classList.remove('on', 'drawing'); document.body.classList.remove('app-colorir'); },
};
// se o app for para o fundo, guarda na hora
addEventListener('pagehide', () => { if (cur) { saveNow(); saveThumb(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && cur) { saveNow(); saveThumb(); } });
}
