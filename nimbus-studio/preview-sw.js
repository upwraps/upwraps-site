// Serves project files written to the Cache API by the IDE, so the preview
// behaves like a real web server: relative paths, ES modules, fetch(), etc.
const CACHE = 'nimbus-preview';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  event.respondWith(serve(url));
});

async function serve(url) {
  const cache = await caches.open(CACHE);
  let path = url.pathname;
  if (path.endsWith('/')) path += 'index.html';
  const candidates = [path, path + '.ts', path + '.tsx', path + '.js', path + '.mjs', path + '/upwraps-site/index.html', path + '/index.ts', path + '/index.js'];
  for (const c of candidates) {
    const hit = await cache.match(url.origin + c);
    if (hit) return hit;
  }
  return new Response(`404 — ${decodeURIComponent(path)} is not part of this project`, {
    status: 404,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
