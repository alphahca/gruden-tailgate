/* Gridiron Beef — service worker (compliance cleanup build)
   Purpose: ensure returning/repeat visitors are NEVER served a previously
   cached copy of the site. A prior service worker may have cached an older
   version of index.html; this build purges all caches, takes control of open
   tabs, forces them to reload fresh from the network, serves only live network
   content, and then unregisters itself so nothing caches the site going forward.
   Trade-off: this disables the offline/"install app" (PWA) caching. That can be
   rebuilt later; right now the priority is that no stale content survives. */

self.addEventListener('install', (event) => {
  self.skipWaiting(); // replace any existing worker immediately
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // 1) delete every cache stored for this site
    const names = await caches.keys();
    await Promise.all(names.map((n) => caches.delete(n)));
    // 2) take control of all open tabs now
    await self.clients.claim();
    // 3) force every open page to reload fresh from the network
    const clients = await self.clients.matchAll({ type: 'window' });
    for (const client of clients) {
      try { client.navigate(client.url); } catch (e) {}
    }
    // 4) remove this worker so the site is no longer cached by any worker
    await self.registration.unregister();
  })());
});

self.addEventListener('fetch', (event) => {
  // always go to the network; never serve a cached response
  event.respondWith(fetch(event.request));
});
