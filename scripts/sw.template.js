/* 오보에 운지법 배우기: 한 번 연 뒤에는 인터넷 없이도 모든 음이 열리게 한다. scripts/generate-sw.mjs 가 빌드 때 sw.js 로 만든다 */
/* global self, caches, URL, Request, fetch */
const ROOT = new URL(self.registration.scope);
const PREFIX = `oboe-fingering:${ROOT.pathname}:`;
const CACHE = `${PREFIX}__VERSION__`;
const FILES = __FILES__;

self.addEventListener('install', (event) => {
  // 처음 한 번에 다 받는다(3D 자료, 음마다의 그림). 하나라도 못 받으면 다음에 다시 한다.
  // no-cache: 서버에 바뀌었는지만 묻는다. 화면을 열며 방금 받은 파일을 다시 내려받지 않고, 옛 판의 파일이 섞이지도 않는다
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((url) => new Request(url, { cache: 'no-cache' })))));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== ROOT.origin || !url.pathname.startsWith(ROOT.pathname)) return;
  // 받아 둔 것부터 쓴다. 한 판의 파일이 섞이지 않게, 새 판은 통째로 바뀐다. /?mode=quiz 처럼 뒤에 붙은 말은 빼고 찾는다
  const page = request.mode === 'navigate' && (url.pathname === ROOT.pathname || url.pathname === ROOT.pathname + 'index.html');
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(page ? ROOT.href : request, { ignoreVary: true }))
    .then((kept) => kept ?? fetch(request)));
});
