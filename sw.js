// Guarda la app en el aparato para que abra sin internet.
// Con internet siempre busca la versión nueva primero.
// Al publicar una versión nueva, cambiar CACHE al mismo número que version.json.
const CACHE = 'empanadas-real-1.52';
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

/* Aviso de pedido nuevo: llega a este aparato aunque la app esté cerrada */
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil((async () => {
    /* La notificación sale SIEMPRE: el iPhone la exige en cada aviso (si no, deja de mandarlos)
       y una app en segundo plano puede parecer abierta. Si la app está abierta, además se actualiza sola. */
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    cs.filter(c => !new URL(c.url).pathname.includes('/pedir/')).forEach(c => c.postMessage({ tipo: 'pedido-nuevo', ...m }));
    await self.registration.showNotification(m.title || 'Pedido nuevo', {
      body: m.body || 'Llegó un pedido en línea.', tag: m.tag || 'pedido-nuevo', renotify: true, lang: 'es',
      icon: 'iconos/logo-ig-192.png', badge: 'iconos/insignia-96.png', vibrate: [150, 80, 150, 80, 150],
      data: { url: m.url || './?vista=enlinea', version: m.version || '' },
    });
  })());
});
/* Un aviso solo puede abrir páginas de esta misma app: si trajera un enlace externo, se ignora */
const urlPropia = u => { try { const x = new URL(u, self.registration.scope); return x.origin === self.location.origin && x.pathname.startsWith(new URL(self.registration.scope).pathname) ? x.href : new URL(self.registration.scope).href; } catch (e) { return new URL(self.registration.scope).href; } };
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data || {}).url || './?vista=enlinea', self.registration.scope).href;
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = cs.find(x => !new URL(x.url).pathname.includes('/pedir/'));
    if (c) { await c.focus(); c.postMessage({ tipo: (e.notification.data || {}).version ? 'abrir-version' : 'abrir-enlinea' }); return; }
    await self.clients.openWindow(urlPropia(url));
  })());
});
