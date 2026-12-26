/*
 * sw.js — Sinulog Tour of Duty base dashboard: the offline file.
 * Keeps a copy of the dashboard's own files on the laptop so it opens with no internet, even after a restart.
 * Never stores roster data (that lives in the page's own storage) and never touches the tracker's address.
 *
 * WHEN YOU CHANGE ANY DASHBOARD FILE: raise the number in VERSION below (for example to 0.2), then upload.
 * The laptop shows "A new version of the dashboard is ready" the next time it opens with internet.
 *
 *  dashboard-0.12  27 Dec 2026 One-day laptop pass and the offer to take over (needs back end v0.25). Someone else signing in erases the last person's copy.
 *  dashboard-0.11  24 Dec 2026 Left column: the top stays, two tabs. Summary and Check List (needs back end v0.23).
 *  dashboard-0.10  24 Dec 2026 Manage: the main Incident Commander, picked by name (needs back end v0.22).
 *  dashboard-0.9   24 Dec 2026 Manage: officers, waivers, corrections and Spare ID cards in hand (needs back end v0.21).
 *  dashboard-0.8   23 Dec 2026 Moved to the group's own accounts (new address, new tracker).
 *  dashboard-0.7.1 22 Dec 2026 Cancel button on the rule pop-up.
 *  dashboard-0.7   22 Dec 2026 Back on duty (any number of returns), Time in and deploy, late time out notifications.
 *  dashboard-0.6   22 Dec 2026 Volunteers list: everyone, with the phone's filters and colours.
 *  dashboard-0.5.1 22 Dec 2026 Sex field hidden until the tracker is on back end v0.15.
 *  dashboard-0.5   22 Dec 2026 Step 3c: Base roles (one person, one role), runner runs, Sex field.
 *  dashboard-0.4.4 22 Dec 2026 Notifications kept in the tracker, Spare ID cards (returned, lost, found), chairs and beds kept with the layout.
 *  dashboard-0.4.3 15 Dec 2026 Live view first and batch submissions; Standby Team deploy and roles; chairs and beds on the card; walk-ins need a Spare ID.
 *  dashboard-0.4.1 15 Dec 2026 Faster updates, markup resize, one walk-in button, named layout to today, chairs and beds counters.
 *  dashboard-0.4   15 Dec 2026 Step 3b: places and descriptions, markups, pin rings, TV view with its own settings and read-only cards.
 *  dashboard-0.3.1 15 Dec 2026 Fritz's review: pin symbols, smaller pins, labels, legend highlight, one action at a time per place, fixed card spots.
 *  dashboard-0.3   15 Dec 2026 Step 3a: Edit Mode (placing pins, levels, daily and named layouts) and up to 3 place cards.
 *  dashboard-0.2.1 14 Dec 2026 Test round 1 fixes: place pop-up, Spare ID list, Set as Standby Team, Working…, English pop-ups, pin rule.
 *  dashboard-0.2   14 Dec 2026 Step 2: actions (time in / out, walk-ins, deploying, statuses, Standby Teams).
 *  dashboard-0.1.2 14 Dec 2026 Opening intro.
 *  dashboard-0.1.1 14 Dec 2026 Search finds people timed in today who aren't on the roster yet.
 *  dashboard-0.1  14 Dec 2026  First version (Phase 4, Step 1: live view).
 */
const PREFIX = /\/test\//.test(self.location.pathname) ? 'test-dashboard-' : 'dashboard-';
const VERSION = PREFIX + '0.12';
const FILES = ['./', 'index.html', 'map.svg', 'manifest.webmanifest', '../logo.png', '../icon-192.png', '../icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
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
