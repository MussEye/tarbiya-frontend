/**
 * Minimal PWA service worker — installability + a resilient app shell, NOT
 * a general offline-data layer. Tarbiya's own backend explicitly has no
 * offline sync story yet (tarbiya/CLAUDE.md §0 item 5: "Sync offline
 * absente"), so this worker is scoped accordingly:
 *
 *  - Caches the app shell (start_url + manifest + icons) at install.
 *  - Same-origin static assets (Metro's hashed web bundle output — JS/CSS/
 *    images/fonts) are served cache-first, since a hashed filename only
 *    ever refers to one immutable version.
 *  - Navigation requests (loading a route) are network-first, falling back
 *    to the cached shell if offline, so the app still opens (Expo Router
 *    then handles client-side routing from there) rather than showing the
 *    browser's own offline error page.
 *  - Anything that is NOT a same-origin GET, or carries an Authorization
 *    header, is passed straight through to the network and never cached —
 *    that covers every call to the Tarbiya API (auth/tutor/billing/etc.):
 *    caching an authenticated JSON response would risk serving stale or
 *    cross-account data, which is worse than no offline support at all.
 */

const CACHE_NAME = 'tarbiya-shell-v1';
const SHELL_URLS = ['/', '/manifest.json', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  const isSameOrigin = new URL(request.url).origin === self.location.origin;
  const hasAuth = request.headers.has('Authorization');

  if (request.method !== 'GET' || !isSameOrigin || hasAuth) {
    return; // let the browser handle it normally — no caching, no interception
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/').then((cached) => cached ?? Response.error()))
    );
    return;
  }

  const isStaticAsset = /\.(js|css|png|jpg|jpeg|svg|ico|woff2?|ttf)$/.test(new URL(request.url).pathname);
  if (!isStaticAsset) return;

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ??
        fetch(request).then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
    )
  );
});
