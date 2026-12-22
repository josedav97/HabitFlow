/*
 * Service worker de HabitFlow.
 *
 * El build sustituye los marcadores inferiores por la lista real de recursos
 * generados. Precarga todo el shell para que la aplicación funcione sin
 * conexión desde la primera visita y sirve navegaciones con estrategia
 * network-first y respaldo en caché.
 */
const PRECACHE_URLS = __PRECACHE_URLS__;
const CACHE_NAME = 'habiflow-shell-' + __CACHE_VERSION__;
const APP_SHELL = __APP_SHELL__;
const SCOPE_PATH = new URL(self.registration.scope).pathname;

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(PRECACHE_URLS);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('habiflow-shell-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(APP_SHELL, response.clone());
          }
          return response;
        } catch {
          const cache = await caches.open(CACHE_NAME);
          const cached =
            (await cache.match(APP_SHELL)) ||
            (await cache.match(self.registration.scope)) ||
            (await cache.match(new URL('./index.html', self.registration.scope).href));
          return cached || Response.error();
        }
      })(),
    );
    return;
  }

  if (!url.pathname.startsWith(SCOPE_PATH)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      if (cached) return cached;

      try {
        const response = await fetch(request);
        if (response && response.ok) {
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        return cached || Response.error();
      }
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const allClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      for (const client of allClients) {
        if ('focus' in client) {
          await client.focus();
          return;
        }
      }
      if (self.clients.openWindow) {
        await self.clients.openWindow(new URL('./', self.registration.scope).href);
      }
    })(),
  );
});
