// Aventura do Arthas: tela inicial com os minijogos.
// Para um minijogo novo: acrescente um item em GAMES com ready: true e um objeto global com open() e close().
{
const $ = id => document.getElementById(id);
const GAMES = [
  { id: 'colinas', ready: true, bg: '#7fd0ff', app: () => window.Colinas,
    icon: '<svg viewBox="0 0 100 100"><circle cx="78" cy="22" r="10" fill="#ffd23f"/><path d="M0 70Q30 45 55 62T100 55V100H0z" fill="#4cc34f"/><path d="M0 70Q30 45 55 62T100 55" fill="none" stroke="#7ee06a" stroke-width="4"/><g transform="rotate(-12 45 52)"><rect x="24" y="42" width="44" height="14" rx="6" fill="#ff5a5f"/><path d="M48 42l4-12h3l-3 12z" fill="#bfeaff"/><circle cx="41" cy="33" r="6" fill="#d99a5b"/><circle cx="36.5" cy="28.5" r="2.4" fill="#c98a4b"/><circle cx="45.5" cy="28.5" r="2.4" fill="#c98a4b"/><path d="M34 32a7 7 0 0 1 14 0" fill="none" stroke="#ffd23f" stroke-width="3"/><circle cx="32" cy="58" r="7" fill="#2d2d3a"/><circle cx="32" cy="58" r="3" fill="#e9e9f2"/><circle cx="60" cy="58" r="7" fill="#2d2d3a"/><circle cx="60" cy="58" r="3" fill="#e9e9f2"/></g></svg>' },
  { id: 'colorir', ready: true, bg: '#ffb3d1', app: () => window.Colorir,
    icon: '<svg viewBox="0 0 100 100"><path d="M50 14c22 0 38 14 38 32 0 12-10 14-18 13-6-1-9 5-6 10 4 7-2 17-14 17-22 0-38-16-38-36S28 14 50 14z" fill="#fff"/><circle cx="32" cy="38" r="7" fill="#ff5a5f"/><circle cx="50" cy="28" r="7" fill="#ffd23f"/><circle cx="68" cy="36" r="7" fill="#3ccf5a"/><circle cx="30" cy="58" r="7" fill="#4f8dff"/><circle cx="48" cy="66" r="6" fill="#b57cff"/></svg>' },
  { id: 'fazendinha', ready: true, bg: '#ffe37a', app: () => window.Fazendinha,
    icon: '<svg viewBox="0 0 100 100"><ellipse cx="50" cy="55" rx="30" ry="27" fill="#fff"/><circle cx="36" cy="44" r="9" fill="#333"/><circle cx="66" cy="58" r="8" fill="#333"/><ellipse cx="50" cy="70" rx="17" ry="11" fill="#ffb3c6"/><circle cx="44" cy="70" r="2.5" fill="#333"/><circle cx="56" cy="70" r="2.5" fill="#333"/><circle cx="39" cy="50" r="4" fill="#fff"/><circle cx="39" cy="50" r="2" fill="#333"/><circle cx="61" cy="50" r="4" fill="#fff"/><circle cx="61" cy="50" r="2" fill="#333"/><path d="M22 36l-8-10 14 4zM78 36l8-10-14 4z" fill="#e0b070"/></svg>' },
  { id: 'bolhas', ready: true, bg: '#c9b3ff', app: () => window.Bolhas,
    icon: '<svg viewBox="0 0 100 100"><circle cx="50" cy="52" r="34" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="4"/><path d="M26 40a28 28 0 0 1 14-15" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="55" r="19" fill="#ffe45c"/><path d="M48 37q0-6 3-9M52 37q3-5 7-6" stroke="#ffd21f" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="43" cy="52" r="3.4" fill="#2d2d3a"/><circle cx="57" cy="52" r="3.4" fill="#2d2d3a"/><circle cx="44" cy="51" r="1.2" fill="#fff"/><circle cx="58" cy="51" r="1.2" fill="#fff"/><path d="M46 58h8l-4 6z" fill="#ff9a2e"/><circle cx="38" cy="60" r="3" fill="#ff7eb6" fill-opacity=".5"/><circle cx="62" cy="60" r="3" fill="#ff7eb6" fill-opacity=".5"/><circle cx="84" cy="21" r="9" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="3"/><circle cx="16" cy="83" r="7" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="3"/><circle cx="86" cy="82" r="5" fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="2.5"/><path d="M15 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffd23f"/></svg>' },
  { id: 'musica', ready: true, bg: '#c6a4ff', app: () => window.Musica,
    icon: '<svg viewBox="0 0 100 100"><g transform="rotate(14 50 70)"><path d="M8 60H84M8 76H84" stroke="#8a4f22" stroke-width="5" stroke-linecap="round"/><rect x="12" y="50" width="11" height="34" rx="4" fill="#ff5a5f"/><rect x="26" y="52" width="11" height="30" rx="4" fill="#ffd23f"/><rect x="40" y="54" width="11" height="26" rx="4" fill="#3ccf5a"/><rect x="54" y="56" width="11" height="22" rx="4" fill="#4f8dff"/><rect x="68" y="58" width="11" height="18" rx="4" fill="#ff6fcf"/></g><path d="M62 46L80 30" stroke="#9b6a3c" stroke-width="4" stroke-linecap="round"/><circle cx="82" cy="28" r="6" fill="#ff5a5f"/><g fill="#fff"><path d="M22 14l14-4v20" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><path d="M22 14v22" stroke="#fff" stroke-width="4"/><ellipse cx="17" cy="36" rx="6.5" ry="5" transform="rotate(-20 17 36)"/><ellipse cx="31" cy="31" rx="6.5" ry="5" transform="rotate(-20 31 31)"/><path d="M52 12v16" stroke="#ffd23f" stroke-width="4"/><ellipse cx="47.5" cy="29" rx="6" ry="4.6" fill="#ffd23f" transform="rotate(-20 47.5 29)"/><path d="M52 12q8 2 8 10" fill="none" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/></g></svg>' },
  { id: 'quebracabeca', ready: true, bg: '#c3b1ff', app: () => window.QuebraCabeca,
    icon: '<svg viewBox="0 0 100 100"><g stroke="#fff" stroke-width="3.5" stroke-linejoin="round"><path d="M14 14H48V25a7 7 0 1 1 0 12V48H37a7 7 0 1 1-12 0H14Z" fill="#ff5a5f"/><path d="M52 14H86V48H75a7 7 0 1 1-12 0H52V37a7 7 0 1 0 0-12Z" fill="#ffd23f"/><path d="M14 52H25a7 7 0 1 0 12 0H48V63a7 7 0 1 1 0 12V86H14Z" fill="#3ccf5a"/><path d="M58 60H69a7 7 0 1 0 12 0H92V94H58V83a7 7 0 1 0 0-12Z" fill="rgba(0,0,0,.18)" stroke="none" transform="rotate(14 75 77)"/><path d="M56 56H67a7 7 0 1 0 12 0H90V90H56V79a7 7 0 1 0 0-12Z" fill="#4f8dff" transform="rotate(14 73 73)"/></g><circle cx="26" cy="28" r="3.2" fill="#fff"/><circle cx="38" cy="28" r="3.2" fill="#fff"/><circle cx="26.6" cy="28.6" r="1.6" fill="#3b2a24"/><circle cx="38.6" cy="28.6" r="1.6" fill="#3b2a24"/><path d="M26 36q6 5 12 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M90 44l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/></svg>' },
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
