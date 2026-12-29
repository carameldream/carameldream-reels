// 내용을 바꾸면 이 버전도 바꿔 주세요. 그래야 휴대폰이 새 파일을 받아요.
const CACHE = 'reels-2027-01-v2';
const FILES = ['./', 'style.css', 'locked.js', 'app.js', 'manifest.webmanifest', 'fonts/text.woff2', 'fonts/display.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('reels-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c =>
    (await c.match(e.request.mode === 'navigate' ? './' : e.request, {ignoreSearch: true})) || fetch(e.request)));
});
