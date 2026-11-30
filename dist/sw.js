const version = 'rentify-v3';
const files = [
  '/',
  '/styles.css',
  '/assets/fonts/dm-sans-latin-wght-italic.woff2',
  '/assets/fonts/dm-sans-latin-wght-normal.woff2',
  '/assets/fonts/playfair-display-latin-wght-italic.woff2',
  '/assets/fonts/playfair-display-latin-wght-normal.woff2',

  '/app.js',
  '/components.mjs',
  '/workspace.mjs',
  '/market.mjs',
  '/assets/hero.webp',
  '/assets/gulabi.webp',
  '/assets/haldi.webp',
  '/assets/noor.webp',
  '/assets/meher.webp',
  '/assets/atelier.webp',
  '/assets/sangeet-edit.webp',
  '/assets/craft-zari.webp',
  '/assets/icon.png',
  '/assets/icon-large.png',
  '/manifest.webmanifest'
];
self.addEventListener('install', event => event.waitUntil(caches.open(version).then(cache => cache.addAll(files))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('rentify-') && key !== version).map(key => caches.delete(key))))));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request).then(cached => cached || (event.request.mode === 'navigate' ? caches.match('/') : Response.error()))));
});
