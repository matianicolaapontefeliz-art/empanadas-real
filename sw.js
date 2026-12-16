// Guarda la app en la laptop para que abra sin internet.
// Con internet siempre busca la versión nueva primero.
const CACHE = 'empanadas-real-v3';
const ARCHIVOS = [
  './', 'index.html', 'manifest.json', 'logo.png', 'libs/three.min.js',
  'fuentes/nunito-latin.woff2', 'fuentes/nunito-latin-ext.woff2', 'fuentes/dancing-script-latin.woff2',
  'iconos/icono-192.png', 'iconos/icono-512.png', 'iconos/icono-mask-192.png', 'iconos/icono-mask-512.png', 'iconos/qr-instalar.svg'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
