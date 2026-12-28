/* Mis macros · funciona sin conexión.
   Abre siempre desde la copia guardada. Cada versión se descarga completa y de una vez,
   así que para publicar un cambio hay que subir VERSION aquí y APP_VERSION en app.js (el mismo número). */
const VERSION = 6;
const CACHE = `mis-macros-v${VERSION}`;
const ASSETS = [
  './', 'index.html', 'styles.css', 'data.js', 'app.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];
// Hasta la v3 la página no sabía recargarse sola al llegar una versión nueva.
const SIN_RECARGA = ['mis-macros-v1', 'mis-macros-v2', 'mis-macros-v3'];

self.addEventListener('install', e => {
  // cache: 'reload' = pedirlo a internet, no a la memoria del navegador (podría dar archivos viejos).
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    // Solo borra cachés viejas de esta web: Gym Tracker y otras webs del mismo dominio tienen las suyas.
    const old = (await caches.keys()).filter(k => k.startsWith('mis-macros-') && k !== CACHE);
    await Promise.all(old.map(k => caches.delete(k)));
    await self.clients.claim();
    if (old.some(k => SIN_RECARGA.includes(k))) {
      const wins = await self.clients.matchAll({ type: 'window' });
      wins.forEach(w => { w.navigate(w.url).catch(() => {}); }); // sin esperar: la recarga necesita que esto termine
    }
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.cache === 'no-store') return; // comprobación de versión: siempre a internet
  e.respondWith(
    caches.open(CACHE)
      .then(c => c.match(req, { ignoreSearch: true }))
      .then(hit => hit || fetch(req))
  );
});
