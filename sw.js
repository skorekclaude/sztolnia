// Władca Sztolni 3D jako aplikacja: pracownik w tle (service worker). Wzór; buduj.js wstawia w miejsce __WERSJA__ skrót plików gry.
// Przy instalacji zapisuje w pamięci telefonu grę, modele, ikony, three.js z dodatkami i czcionki, więc po pierwszym uruchomieniu z internetem
// gra działa także bez niego. Pliki biorę najpierw z pamięci; nowa wersja gry to nowy skrót, nowy pracownik i nowa pamięć (stara jest kasowana).
const WERSJA = "sztolnia-bd333cd75e6c";
// adres katalogu („./”) nie idzie do listy: nie każdy serwer go podaje, a jeden brakujący plik przerywa instalację; wejście na „./” bez sieci dostaje index.html
const SWOJE = ["./index.html", "./manifest.webmanifest", "./modele.js", "./ikona-180.png", "./ikona-192.png", "./ikona-512.png"];
const OBCE = ["https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js",
  "https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/SkeletonUtils.js"];
const CZCIONKI = "https://fonts.googleapis.com/css2?family=Grenze+Gotisch:wght@500;700&family=Alegreya+Sans:wght@400;500;700&display=swap";
const ZAUFANE = ["cdnjs.cloudflare.com", "cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(WERSJA);
  await c.addAll(SWOJE);                                   // bez własnych plików nie ma aplikacji: tu błąd przerywa instalację
  for (const u of OBCE) { try { const r = await fetch(u); if (r.ok) await c.put(u, r); } catch (err) {} }
  try { const r = await fetch(CZCIONKI); if (r.ok){ const css = await r.clone().text(); await c.put(CZCIONKI, r);
    for (const m of css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)) { try { const f = await fetch(m[1]); if (f.ok) await c.put(m[1], f); } catch (err) {} } } } catch (err) {}
  await self.skipWaiting();
})()));

self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== WERSJA && k.startsWith("sztolnia-")) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener("fetch", e => {
  const q = e.request; if (q.method !== "GET") return;
  const u = new URL(q.url), swoj = u.origin === self.location.origin;
  if (!swoj && !ZAUFANE.includes(u.hostname)) return;
  e.respondWith((async () => {
    const c = await caches.open(WERSJA), z = await c.match(q, { ignoreSearch: swoj }) || (q.mode === "navigate" && swoj && u.pathname.endsWith("/") ? await c.match("./index.html") : undefined);
    if (z) return z;
    try { const r = await fetch(q); if (r.ok) c.put(q, r.clone()); return r; }
    catch (err) { if (q.mode === "navigate") return (await c.match("./index.html")) || Response.error(); return Response.error(); }
  })());
});
