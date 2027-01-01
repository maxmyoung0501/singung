const C = "singung-v3-65";
const root = new URL("./", self.location);
const files = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-180.png"];

self.addEventListener("install", e => e.waitUntil((async () => {
  const cache = await caches.open(C);
  await cache.addAll(files.map(p => new Request(new URL(p, root), { cache: "reload" })));
  await self.skipWaiting();
})()));

self.addEventListener("activate", e => e.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.startsWith("singung-") && k !== C).map(k => caches.delete(k)));
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) return;
  const name = u.pathname.slice(root.pathname.length);
  const key = !name || name === "index.html" ? "./" : name;
  if (!files.includes(key)) return;

  // 응답이 시작되면 바로 열고, 복사본은 다운로드가 끝날 때까지 따로 저장한다.
  let saving;
  const net = fetch(e.request, { cache: "no-cache" }).then(response => {
    if (response.status === 200) {
      const copy = response.clone();
      saving = caches.open(C).then(cache => cache.put(key, copy));
    }
    return response;
  });
  e.waitUntil(net.then(() => saving).catch(() => {}));

  // 8초 동안 응답이 없거나 연결이 끊기면 마지막으로 저장한 판을 연다.
  e.respondWith((async () => {
    let timer;
    const timeout = new Promise(resolve => { timer = setTimeout(resolve, 8000); });
    const response = await Promise.race([net.catch(() => null), timeout]);
    clearTimeout(timer);
    if (response && response.status < 500) return response;
    const old = await caches.match(key, { cacheName: C }).catch(() => null);
    return old || response || net;
  })());
});
