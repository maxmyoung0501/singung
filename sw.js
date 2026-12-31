// 인터넷이 되면 새 판을, 3초 안에 안 오거나 끊기면 저장해 둔 판을 연다
const C = "singung-v2-65", F = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-180.png"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(F))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("singung-") && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url), root = new URL("./", self.location).pathname; if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const p = u.pathname === root || u.pathname === root + "index.html" ? "./" : u.pathname.slice(root.length); if (!F.includes(p)) return;
  const net = fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); return caches.open(C).then(c => c.put(p, k)).then(() => r, () => r); } return r; }); e.waitUntil(net.catch(() => { }));
  e.respondWith((async () => { const old = await caches.match(p, { cacheName: C }); if (!old) return net; return Promise.race([net.catch(() => old), new Promise(r => setTimeout(() => r(old), 3000))]); })());
});
