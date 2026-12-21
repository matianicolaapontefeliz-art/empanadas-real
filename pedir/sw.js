/* El nombre cambió a Nova: este service worker viejo se borra solo y lleva a la app nueva. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    try { for (const k of await caches.keys()) await caches.delete(k); } catch (x) {}
    try { await self.registration.unregister(); } catch (x) {}
    try { for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate('/nova/'); } catch (x) {}
  })());
});
self.addEventListener('fetch', function () {});
