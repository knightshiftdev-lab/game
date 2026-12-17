// Knight Shift service worker: lets the installed game open without a connection. NETWORK FIRST: every file of the game is asked from
// the server each time (past the browser's own cache), and the copy kept here is used only when the server cannot be reached, so nobody
// is left playing an old version. Only GETs for this folder's own files are answered; Firebase, Google sign-in, the fonts and every
// other address pass through untouched and are never kept.
const CACHE = 'knight-shift-v1'; // raise the number to throw every kept file away
const HOME = self.registration.scope; // https://…/game/
const FILES = ['./', 'firebase-config.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));

// only this game's old caches go: other sites on the same github.io address keep theirs
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('knight-shift-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(HOME)) return; // not ours: the browser handles it as if this worker were not here
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => {
    if (res.ok && !res.redirected) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(r, copy))) }
    return res;
  }, async () => (await caches.match(r)) || (r.mode === 'navigate' && await caches.match(HOME)) || Response.error()));
});
