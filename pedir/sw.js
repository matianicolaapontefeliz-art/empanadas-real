// Página de pedidos instalada en el teléfono.
// Con internet siempre trae la versión nueva; sin internet abre la última guardada.
const CACHE = 'er-pedir-4';
const BASE = ['./', 'manifest.json', '../logo.png', '../iconos/icono-192.png', '../iconos/icono-512.png', '../fuentes/nunito-latin.woff2', '../fuentes/nunito-latin-ext.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.map(a => new Request(a, { cache: 'reload' })))).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('er-pedir-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // los pedidos y el menú van directo al servidor
  if (url.pathname.endsWith('/version.json')) return; // la versión siempre se pregunta a internet
  const nav = req.mode === 'navigate', clave = nav ? './' : req;
  e.respondWith(
    fetch(nav ? req.url : req, nav ? { cache: 'no-cache', credentials: 'same-origin' } : undefined).then(res => {
      if (res.ok && res.type === 'basic') { const copia = res.clone(); caches.open(CACHE).then(c => c.put(clave, copia)); }
      return res;
    }).catch(() => caches.match(clave, { ignoreSearch: true }).then(r => r || caches.match('./')))
  );
});
