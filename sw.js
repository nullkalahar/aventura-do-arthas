// Guarda o app no aparelho para abrir sem internet.
const CACHE = 'arthas-v11';
const FILES = ['./', './index.html', './colinas.js', './hub.js', './bolhas.js', './musica.js', './colorir.js', './quebracabeca.js', './fazendinha.js', './sons/baleia.mp3', './sons/cachorro.mp3', './sons/cavalo.mp3', './sons/elefante.mp3', './sons/feneco.mp3', './sons/galo.mp3', './sons/garca.mp3', './sons/gato.mp3', './sons/jacare.mp3', './sons/leao.mp3', './sons/ovelha.mp3', './sons/pato.mp3', './sons/porco.mp3', './sons/sapo.mp3', './sons/tigre.mp3', './sons/urso.mp3', './sons/vaca.mp3', './planck.min.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
    if (res.ok && new URL(e.request.url).origin === location.origin) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return res;
  })).catch(() => caches.match('./index.html')));
});
