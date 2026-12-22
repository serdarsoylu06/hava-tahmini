/* HavaLabSS servis işçisi: uygulamanın kendisini (sayfa, kod, stiller, yazı tipleri, yer listesi) saklar; internet yokken
 * de açılır. Tahmin verisi burada saklanmaz: veri istemcisi onu zaten tarayıcı veritabanında tutar ve ağ yoksa son
 * kaydı gösterir. Başka sitelere giden istekler (Open-Meteo, harita döşemeleri, radar) hiç ele alınmaz.
 *
 * - Sayfa açılışı: önce ağ (yeni sürüm hemen gelsin), ağ yoksa saklanan sayfa.
 * - /assets/*: adında içerik özeti var, hiç değişmez: önce saklanan.
 * - Öteki dosyalar (yer listesi, simgeler): saklanan hemen verilir, arkada tazelenir. */
const KAP = "havalab-kabuk-v1";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(KAP).then((c) => c.addAll(["/", "/manifest.webmanifest", "/simge.svg", "/yerlesimler.json"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((adlar) => Promise.all(adlar.filter((a) => a !== KAP).map((a) => caches.delete(a)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const url = new URL(r.url);
  if (url.origin !== self.location.origin) return;
  if (r.mode === "navigate") {
    e.respondWith(fetch(r).then((y) => { const k = y.clone(); caches.open(KAP).then((c) => c.put("/", k)); return y; })
      .catch(() => caches.match("/").then((y) => y || Response.error())));
    return;
  }
  if (url.pathname.startsWith("/assets/")) {
    e.respondWith(caches.match(r).then((s) => s || fetch(r).then((y) => { if (y.ok) { const k = y.clone(); caches.open(KAP).then((c) => c.put(r, k)); } return y; })));
    return;
  }
  e.respondWith(caches.match(r).then((s) => {
    const ag = fetch(r).then((y) => { if (y.ok) { const k = y.clone(); caches.open(KAP).then((c) => c.put(r, k)); } return y; }).catch(() => s || Response.error());
    return s || ag;
  }));
});
