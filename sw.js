/* This app is closed (28 December 2026). This file removes the installed copy, so the closing page shows. Undo: revert the commit, then raise VERSION above the old one. */
const PREFIXES = ['scanner-', 'test-scanner-'];
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((keys) => Promise.all(keys.filter((k) => PREFIXES.some((p) => k.startsWith(p))).map((k) => caches.delete(k))))
  .then(() => self.registration.unregister())
  .then(() => self.clients.matchAll({ type: 'window' }))
  .then((list) => { list.forEach((c) => { if (c.url.startsWith(self.registration.scope)) c.navigate(c.url).catch(() => {}); }); })));
