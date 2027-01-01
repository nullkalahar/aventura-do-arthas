// Aventura do Arthas: tela inicial com os minijogos.
// Para um minijogo novo: acrescente um item em GAMES com ready: true e um objeto global com open() e close().
{
const $ = id => document.getElementById(id);
const GAMES = [
  { id: 'colinas', ready: true, bg: '#7fd0ff', app: () => window.Colinas,
    icon: '<svg viewBox="0 0 100 100"><circle cx="78" cy="22" r="10" fill="#ffd23f"/><path d="M0 70Q30 45 55 62T100 55V100H0z" fill="#4cc34f"/><path d="M0 70Q30 45 55 62T100 55" fill="none" stroke="#7ee06a" stroke-width="4"/><g transform="rotate(-12 45 52)"><rect x="24" y="42" width="44" height="14" rx="6" fill="#ff5a5f"/><path d="M48 42l4-12h3l-3 12z" fill="#bfeaff"/><circle cx="41" cy="33" r="6" fill="#d99a5b"/><circle cx="36.5" cy="28.5" r="2.4" fill="#c98a4b"/><circle cx="45.5" cy="28.5" r="2.4" fill="#c98a4b"/><path d="M34 32a7 7 0 0 1 14 0" fill="none" stroke="#ffd23f" stroke-width="3"/><circle cx="32" cy="58" r="7" fill="#2d2d3a"/><circle cx="32" cy="58" r="3" fill="#e9e9f2"/><circle cx="60" cy="58" r="7" fill="#2d2d3a"/><circle cx="60" cy="58" r="3" fill="#e9e9f2"/></g></svg>' },
  { id: 'colorir', ready: false, bg: '#ffb3d1',
    icon: '<svg viewBox="0 0 100 100"><path d="M50 14c22 0 38 14 38 32 0 12-10 14-18 13-6-1-9 5-6 10 4 7-2 17-14 17-22 0-38-16-38-36S28 14 50 14z" fill="#fff"/><circle cx="32" cy="38" r="7" fill="#ff5a5f"/><circle cx="50" cy="28" r="7" fill="#ffd23f"/><circle cx="68" cy="36" r="7" fill="#3ccf5a"/><circle cx="30" cy="58" r="7" fill="#4f8dff"/><circle cx="48" cy="66" r="6" fill="#b57cff"/></svg>' },
  { id: 'fazendinha', ready: false, bg: '#ffe37a',
    icon: '<svg viewBox="0 0 100 100"><ellipse cx="50" cy="55" rx="30" ry="27" fill="#fff"/><circle cx="36" cy="44" r="9" fill="#333"/><circle cx="66" cy="58" r="8" fill="#333"/><ellipse cx="50" cy="70" rx="17" ry="11" fill="#ffb3c6"/><circle cx="44" cy="70" r="2.5" fill="#333"/><circle cx="56" cy="70" r="2.5" fill="#333"/><circle cx="39" cy="50" r="4" fill="#fff"/><circle cx="39" cy="50" r="2" fill="#333"/><circle cx="61" cy="50" r="4" fill="#fff"/><circle cx="61" cy="50" r="2" fill="#333"/><path d="M22 36l-8-10 14 4zM78 36l8-10-14 4z" fill="#e0b070"/></svg>' },
];

function render() {
  $('tiles').innerHTML = GAMES.map(g => `<button class="tile ${g.ready ? 'ready' : 'soon'}" data-g="${g.id}" style="background:${g.bg}" aria-label="${g.id}">${g.icon}</button>`).join('');
}
$('tiles').addEventListener('click', e => {
  const b = e.target.closest('.tile'); if (!b) return;
  const g = GAMES.find(x => x.id === b.dataset.g);
  const C = window.Colinas;
  C?.audio();
  if (!g.ready) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); C?.no(); return; }
  C?.click();
  (window.wipe || (f => f()))(() => g.app()?.open());
});
$('hubMute').addEventListener('click', e => { e.stopPropagation(); $('mute1').click(); });

window.Hub = {
  show() { for (const g of GAMES) if (g.ready) g.app()?.close(); document.body.classList.remove('app-colinas'); render(); },
};
render();

// PWA: guarda os arquivos para funcionar sem internet quando instalado na tela inicial.
// Visualizadores que bloqueiam isso apenas ignoram.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
}
}
