// Service Worker for ATS Resume Builder PWA
const CACHE_NAME = 'ehab-ats-v3';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // Let the browser handle all non-GET requests, API calls, and dynamic routes natively
  if (event.request.method !== 'GET' || event.request.url.includes('/api/')) {
    return;
  }
  // Always fetch live from network so the page opens immediately without requiring Ctrl+F5
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

