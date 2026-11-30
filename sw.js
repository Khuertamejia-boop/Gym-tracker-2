// Service worker: permite usar la app sin conexión en el gym.
// Archivos propios: primero la copia guardada (abre al instante en el gym);
// cada versión nueva cambia CACHE y se descarga completa al instalarse.
// Librerías del CDN: primero la copia guardada (nunca cambian de versión).
// Las peticiones a Supabase (datos y sesión) nunca se guardan en caché.
const CACHE = 'gymtrack-v67';
const SHELL = [
  './', 'index.html', 'css/styles.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png',
  'js/app.js', 'js/store.js', 'js/charts.js', 'js/cloud.js', 'js/config.js',
  'js/data/exercises.js', 'js/data/templates.js', 'js/data/muscles.js', 'js/body.js', 'js/share.js',
  'js/vendor/muscle-map/index.js', 'js/vendor/muscle-map/chunk-CGKLCEZK.js',
  ...['male', 'female'].flatMap((g) => ['front', 'back'].flatMap((v) => ['light', 'dark'].map((t) => `js/vendor/muscle-map/bodies/${g}-${v}-${t}.webp`))),
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' evita que el navegador use copias viejas de GitHub Pages al instalar.
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      // Solo borra versiones viejas de esta app (la web de macros en macros/ tiene su propia caché).
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('gymtrack-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const timeout = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const sameOrigin = url.origin === self.location.origin;
  const cdn = url.hostname === 'cdn.jsdelivr.net';
  if (!sameOrigin && !cdn) return; // Supabase y demás: directo a la red
  if (sameOrigin && url.pathname.includes('/r/')) return; // página del enlace de rutina: siempre la versión publicada
  if (sameOrigin && url.pathname.endsWith('/moderar.html')) return; // página de moderación (solo administrador): siempre la versión publicada
  if (sameOrigin && /\/macros(\/|$)/.test(url.pathname)) return; // web de macros: tiene su propio service worker

  if (cdn) {
    e.respondWith(caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    }));
    return;
  }

  // Archivos de la app: primero la copia guardada, así abre al instante aunque no haya señal.
  // Las versiones nuevas llegan al instalarse un service worker nuevo (cambia CACHE).
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await Promise.race([fetch(e.request, { cache: 'no-cache' }), timeout(8000)]);
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    } catch {
      return Response.error();
    }
  }));
});
