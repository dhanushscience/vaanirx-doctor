// Offline-first shell for the doctor/desk/pharmacy site. Same-origin only: API calls (Supabase) never touch this cache.
// Hashed files in assets/ never change, so they come from the cache; the page itself is network-first so a deploy shows at once.
const CACHE = 'vaanirx-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/assets/')) {
    e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(req)) ?? fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; })));
  } else if (req.mode === 'navigate') {
    // fresh page when online (3 s cap), last saved page when offline or slow
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const net = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; });
      const old = await c.match(req, { ignoreSearch: true });
      if (!old) return net;
      return Promise.race([net, new Promise((r) => setTimeout(() => r(old), 3000))]).catch(() => old);
    }));
  }
});
