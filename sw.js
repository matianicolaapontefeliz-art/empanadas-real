// Guarda la app en el aparato para que abra sin internet.
// Con internet siempre busca la versión nueva primero.
// Al publicar una versión nueva, cambiar CACHE al mismo número que version.json.
const CACHE = 'empanadas-real-1.17';
const ARCHIVOS = [
  './', 'index.html', 'manifest.json', 'logo.png', 'libs/three.min.js',
  'fuentes/nunito-latin.woff2', 'fuentes/nunito-latin-ext.woff2', 'fuentes/dancing-script-latin.woff2',
  'iconos/logo-ig-192.png', 'iconos/logo-ig-512.png', 'iconos/logo-ig-mask-192.png', 'iconos/logo-ig-mask-512.png', 'iconos/qr-instalar.svg'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('empanadas-real-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.endsWith('/version.json')) return; // siempre directo del servidor, sin guardar
  if (url.pathname.includes('/pedir/')) return; // la página de los clientes no es parte de la app
  const esApp = req.mode === 'navigate' && /\/(index\.html)?$/.test(url.pathname);
  const clave = esApp ? 'index.html' : req;
  e.respondWith(
    fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(clave, copia)); }
      return res;
    }).catch(() => caches.match(clave, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
