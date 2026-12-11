/**
 * sw.js — Pixel Ardcade Service Worker
 * Strategy: Cache First for static assets, Network First for HTML
 */

const CACHE_NAME = 'pixel-arcade-v1';
const OFFLINE_URL = './index.html';

// Files to pre-cache on install
const PRECACHE_ASSETS = [
  './index.html',
  './style.css',
  './enhancements.css',
  './main.js',
  './particles.js',
  './enhancements.js',
  './game-click.js',
  './game-guess.js',
  './game-memory.js',
  './game-word.js',
  './game-sudoku.js',
  './game-tetris.js',
  // Google Fonts (will fail offline but that's okay — fallback fonts used)
];

// ── Install: pre-cache core assets ──────────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      console.log('[SW] Pre-caching assets...');
      // Use individual adds so one failure doesn't block the rest
      return Promise.allSettled(
        PRECACHE_ASSETS.map(url => cache.add(url).catch(() => {
          console.warn('[SW] Failed to cache:', url);
        }))
      );
    }).then(() => {
      console.log('[SW] Install complete');
      return self.skipWaiting();
    })
  );
});

// ── Activate: clean old caches ───────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => {
          console.log('[SW] Deleting old cache:', k);
          return caches.delete(k);
        })
      )
    ).then(() => {
      console.log('[SW] Activated, claiming clients...');
      return self.clients.claim();
    })
  );
});

// ── Fetch: serve from cache, fallback to network ─────────────
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET, chrome-extension, and external requests we can't cache
  if (request.method !== 'GET') return;
  if (!url.protocol.startsWith('http')) return;

  // HTML: Network-first so updates get through, fallback to cache
  if (request.headers.get('accept')?.includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then(response => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
          return response;
        })
        .catch(() => caches.match(request).then(r => r || caches.match(OFFLINE_URL)))
    );
    return;
  }

  // Google Fonts & other external CDN: Network-first, cache on success
  if (url.origin !== location.origin) {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Local assets: Cache-first (JS, CSS, images)
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;

      return fetch(request).then(response => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, clone));
        }
        return response;
      }).catch(() => {
        // For missing non-critical assets, just fail silently
        return new Response('', { status: 404 });
      });
    })
  );
});

// ── Background Sync: could be used for score syncing later ───
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
