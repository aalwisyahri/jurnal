const C = "jt-v5",
  F = [
    "./",
    "index.html",
    "css/styles.css",
    "js/app.js",
    "js/sync.js",
    "js/install.js",
    "js/firebase-config.js",
    "manifest.json",
    "img/icon.svg",
    "img/icon-192.png",
    "img/icon-512.png",
  ];
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(C).then((c) => c.addAll(F))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((k) =>
        Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x))),
      ),
  ),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.method !== "GET" ||
    new URL(e.request.url).origin !== location.origin
  )
    return;
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
});
