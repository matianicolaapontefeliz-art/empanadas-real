// Página de pedidos instalada en el teléfono.
// Con internet siempre trae la versión nueva; sin internet abre la última guardada.
const CACHE = 'er-pedir-32';
const BASE = ['./', 'manifest.json', 'legal.css', '../logo.png', '../iconos/logo-cabecera-58.png', '../iconos/logo-cabecera-116.png', '../iconos/logo-cabecera-174.png', '../iconos/logo-ig-192.png', '../iconos/logo-ig-512.png', '../fuentes/nunito-latin.woff2', '../fuentes/nunito-latin-ext.woff2'];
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
  /* La pantalla principal se guarda como './'; las otras páginas (privacidad, borrar cuenta) con su propio nombre */
  const nav = req.mode === 'navigate', raiz = nav && /\/(index\.html)?$/.test(url.pathname);
  const clave = raiz ? './' : nav ? url.origin + url.pathname : req;
  e.respondWith(
    fetch(nav ? req.url : req, nav ? { cache: 'no-cache', credentials: 'same-origin' } : undefined).then(res => {
      if (res.ok && res.type === 'basic') { const copia = res.clone(); caches.open(CACHE).then(c => c.put(clave, copia)); }
      return res;
    }).catch(() => caches.match(clave, { ignoreSearch: true }).then(r => r || (nav ? caches.match('./') : undefined)))
  );
});

/* Avisos del pedido: llegan aunque la página esté cerrada */
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil((async () => {
    /* La notificación sale SIEMPRE (el iPhone la exige en cada aviso); si la página está abierta, además se actualiza */
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    cs.filter(c => new URL(c.url).pathname.includes('/pedir/')).forEach(c => c.postMessage({ tipo: 'aviso', ...m }));
    await self.registration.showNotification(m.title || 'Empanadas Real', {
      body: m.body || 'Tu pedido cambió.', tag: m.tag || 'pedido', renotify: true, lang: 'es',
      icon: '../iconos/logo-ig-192.png', badge: '../iconos/insignia-96.png', vibrate: [80, 60, 80],
      data: { url: m.url || './', codigo: m.codigo || '', version: m.version || '', gasto: m.gasto || 0 },
    });
  })());
});
/* Un aviso solo puede abrir páginas de esta misma app: si trajera un enlace externo, se ignora */
const urlPropia = u => { try { const x = new URL(u, self.registration.scope); return x.origin === self.location.origin && x.pathname.startsWith(new URL(self.registration.scope).pathname) ? x.href : new URL(self.registration.scope).href; } catch (e) { return new URL(self.registration.scope).href; } };
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const d = e.notification.data || {};
  e.waitUntil((async () => {
    const base = new URL('./', self.registration.scope).pathname;
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = cs.find(x => new URL(x.url).pathname.startsWith(base));
    if (c) { await c.focus(); c.postMessage({ tipo: 'abrir', codigo: d.codigo, version: d.version, gasto: d.gasto }); return; }
    await self.clients.openWindow(urlPropia(d.url || './'));
  })());
});
