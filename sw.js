/* keeps the stems on the device so repeat visits don't download 64 MB again.
   replaced an audio file under the same name? change VERSION. */
const VERSION = 'stems-v1';
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !new URL(e.request.url).pathname.includes('/assets/audio/')) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => {
    if (r.status === 200) c.put(e.request, r.clone()).catch(() => {});
    return r;
  }))));
});
