const VERSION = 'eleven-revanche-v26';
const PREFIX = 'eleven-revanche-';
const CORE = [
  './',
  './index.html',
  './app/style.css',
  './app/spectacle.css',
  './app/arena.css',
  './app/spectacle.js',
  './app/main.js',
  './app/media.js',
  './app/dispatch.js',
  './app/rotation.js',
  './app/dispatch.css',
  './app/runtime.js',
  './app/city.js',
  './app/profiles.js',
  './app/campaign.js',
  './app/register.js',
  './content/lines.js',
  './content/plans.js',
  './games/arcade.js',
  './games/echo.js',
  './games/grid.js',
  './games/maze.js',
  './games/motion.js',
  './games/signals.js',
  './games/stick.js',
  './games/vfx.js',
  './assets/fonts/fonts.css',
  './assets/fonts/rajdhani-500.woff2',
  './assets/fonts/rajdhani-600.woff2',
  './assets/fonts/rajdhani-700.woff2',
  './assets/fonts/share-tech-mono.woff2',
  './assets/show/sky.webp',
  './assets/show/arcade.webp',
  './assets/show/red.webp',
  './assets/show/blue.webp',
  './assets/show/green.webp',
  './assets/show/eye.webp',
  './assets/show/broccoli.webp',
  './assets/show/arena-pong.webp',
  './assets/show/arena-data.webp',
  './assets/show/arena-reflex.webp',
  './assets/show/arena-echo.webp',
  './assets/show/arena-energy.webp',
  './assets/show/arena-quick.webp',
  './assets/show/arena-catch.webp',
  './assets/show/arena-balance.webp',
  './assets/show/arena-net.webp'
];

const cacheName = () => VERSION + ':' + self.registration.scope;

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(cacheName()).then(cache => cache.addAll(CORE))
  );
});

self.addEventListener('activate', event => {
  const current = cacheName();
  const suffix = ':' + self.registration.scope;
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k.startsWith(PREFIX) && k.endsWith(suffix) && k !== current)
          .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (request.headers.has('range')) return;
  event.respondWith(
    caches.open(cacheName()).then(async cache => {
      const hit = await cache.match(request, { ignoreSearch: false });
      if (hit) return hit;
      try {
        const res = await fetch(request);
        if (res.ok && res.type === 'basic') cache.put(request, res.clone()).catch(() => {});
        return res;
      } catch {
        if (request.mode === 'navigate') {
          const fallback = await cache.match('./index.html');
          if (fallback) return fallback;
        }
        return new Response('', { status: 503, statusText: 'Offline' });
      }
    })
  );
});
