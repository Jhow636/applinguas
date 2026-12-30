// Busca a versão nova na rede; sem rede (ou se demorar mais de 3 s), usa a cópia guardada.
const CACHE = "duas-linguas-v1";
const AUDIO = "duas-linguas-audio"; // nomes de áudio mudam com o conteúdo, então valem para sempre
const FILES = ["./", "./app.js", "./style.css", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith("duas-linguas-") && k !== CACHE && k !== AUDIO).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("message", (e) => {
  if (!Array.isArray(e.data?.audio)) return;
  e.waitUntil((async () => {
    const cache = await caches.open(AUDIO), want = new Set(e.data.audio.map((u) => new URL(u, location).href));
    const have = new Set((await cache.keys()).map((r) => r.url));
    for (const u of have) if (!want.has(u)) await cache.delete(u);
    for (const u of want) if (!have.has(u)) await cache.add(u).catch(() => {});
  })());
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  if (request.url.includes("/audio/")) {
    e.respondWith(caches.match(request).then((hit) => hit || fetch(request)));
    return;
  }
  // Pelo ngrok grátis, sem este cabeçalho a página de aviso poderia ser guardada no lugar do app.
  const network = fetch(location.hostname.includes("ngrok") ? new Request(request.url, { headers: { "ngrok-skip-browser-warning": "1" } }) : request).then(async (res) => {
    if (res.ok) await (await caches.open(CACHE)).put(request, res.clone());
    return res;
  });
  e.waitUntil(network.catch(() => {}));
  e.respondWith((async () => {
    const cached = await caches.match(request, { ignoreSearch: true });
    if (!cached) return network;
    const timeout = new Promise((r) => setTimeout(() => r(cached), 3000));
    return Promise.race([network.catch(() => cached), timeout]);
  })());
});
