/**
 * Service Worker de AstroMate
 * Estrategia: Cache-First para assets locales y Network-First para peticiones externas (Supabase/Fonts).
 */
const CACHE_NAME = 'astromate-v1.0.1';

const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/icons/icon.svg',
  './assets/icons/icon-maskable.svg',
  './css/variables.css',
  './css/base.css',
  './css/components.css',
  './css/animations.css',
  './css/views.css',
  './js/app.js',
  './js/core/router.js',
  './js/core/state.js',
  './js/core/audioEngine.js',
  './js/core/effects.js',
  './js/services/config.js',
  './js/services/dbService.js',
  './js/modules/registry.js',
  './js/modules/multiplicaciones/config.js',
  './js/modules/multiplicaciones/engine.js',
  './js/views/onboardingView.js',
  './js/views/worldsView.js',
  './js/views/tablesGridView.js',
  './js/views/learnView.js',
  './js/views/challengeView.js',
  './js/views/summaryView.js',
  './js/views/adminView.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Las peticiones de datos a Supabase o APIs externas nunca se cachean
  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(request).catch(() => caches.match(request))
    );
    return;
  }

  // Assets locales: Cache-First con actualización silenciosa
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
