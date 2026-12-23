/*
 * sw.js — Sinulog Tour of Duty Scanner: the offline file.
 * Keeps a copy of the scanner's own files on the phone so it opens with no signal, even after a restart.
 * Never stores roster data or scans (those live in the page's own storage) and never touches the tracker's address.
 *
 * WHEN YOU CHANGE ANY SCANNER FILE: raise the number in VERSION below (for example to 1.3), then upload. Phones show
 * "A new version of the scanner is ready" the next time they open the app with signal.
 *
 *  scanner-1.6.3 24 Dec 2026 The old copy erases itself, and an open old page reloads at once, so one opening is enough.
 *  scanner-1.6.2 24 Dec 2026 Moved: this old address sends people to the group's own address.
 *  scanner-1.6.1 23 Dec 2026 Moving notice: this old address is locked while the apps move to the group's accounts.
 *  scanner-1.6  22 Dec 2026  Back on duty: any number of returns a day; scans say In or Out.
 *  scanner-1.5  22 Dec 2026  Lookup: Timed out filter and time; no second Manual Time In on the same day.
 *  scanner-1.4  22 Dec 2026  Sex field (optional) in walk-in sign-up, Update details and Lookup.
 *  scanner-1.3.3 15 Dec 2026 Scans and sign-ups sent together at most every 20 seconds.
 *  scanner-1.3.2 14 Dec 2026 Everything in English (own pop-ups, sign-in button).
 *  scanner-1.3.1 14 Dec 2026 Timed in list shows people not on the phone's roster yet.
 *  scanner-1.3  14 Dec 2026  Opening intro; app icons redrawn with the logo centred (Android trims icons into a circle).
 *  scanner-1.2  13 Dec 2026  Works in the test folder too, with its own saved copy.
 *  scanner-1.1  13 Dec 2026  Pause after each scan; SLSCI Sinulog ToD title; logo and uniform colours (logo.png added).
 *  scanner-1.0  13 Dec 2026  First version.
 */
const PREFIX = /\/test\//.test(self.location.pathname) ? 'test-scanner-' : 'scanner-';   // the test folder keeps its own copy
const VERSION = PREFIX + '1.6.3';
const FILES = ['./', 'index.html', 'privacy.html', 'jsQR.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'logo.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();   // the moving notice must appear without a tap
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
    .then(() => self.clients.matchAll({ type: 'window' }))
    .then((list) => { list.forEach((c) => { if (c.url.startsWith(self.registration.scope)) c.navigate(c.url).catch(() => {}); }); }));   // shows this version now, not at the next opening
});

self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;   // Google sign-in and the tracker: always live
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).catch(() =>
      req.mode === 'navigate' ? caches.match('index.html') : Response.error()))
  );
});
