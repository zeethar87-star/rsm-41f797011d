// Service Worker لموقع ماستر دراسات نفسية للأطفال: يشتغل أوفلاين، ومايكسرش تسجيل الدخول بجوجل.
const CACHE_NAME = "rsm-v13";
const CORE_SHELL = [
  "./",
  "index.html",
  "css/style.css?v=20261221-v13",
  "js/awake.js?v=20261221-v13",
  "js/keepawake.js?v=20261221-v13",
  "js/gate.js?v=20261221-v13",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        CORE_SHELL.map((url) =>
          fetch(url, { cache: "no-cache" }).then((res) => {
            if (res && res.ok) return cache.put(url, res);
          })
        )
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith("rsm-") && k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // أي حاجة بره موقعنا (جوجل للدخول) أو فيديو أو Range تعدّي مباشرة للشبكة
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/") || req.headers.has("range") || /\.(mp4|webm|m3u8|apk)$/i.test(url.pathname)) return;
  // الملفات الثابتة: تفتح فورًا من الكاش وتتحدّث في الخلفية
  if (req.mode === "navigate" || /\.(html|js|css|json|svg)$/i.test(url.pathname) || url.pathname === "/") {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req, { ignoreSearch: false }).then((cached) => {
          const net = fetch(req).then((res) => {
            if (res && res.ok) cache.put(req, res.clone());
            return res;
          }).catch(() => cached || (req.mode === "navigate" ? cache.match("index.html") : undefined));
          return cached || net;
        })
      )
    );
  }
});
