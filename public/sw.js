const CACHE = "crittergrid-v20";
const PRECACHE = [
  "/",
  "/manifest.webmanifest",
  "/privacy.html",
  "/icons/icon-192.png",
  "/sounds/cat.mp3",
  "/sounds/dog.mp3",
  "/sounds/bear.mp3",
  "/sounds/fox.mp3",
  "/sounds/owl.mp3",
  "/sounds/frog.mp3",
  "/sounds/rooster.mp3",
  "/sounds/elephant.mp3",
  "/sounds/whale.mp3",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match("/"))),
  );
});
