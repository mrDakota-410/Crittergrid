const CACHE = "crittergrid-v16";
const SOUND_VERSION = "6";
const PRECACHE = [
  "/",
  "/manifest.webmanifest",
  "/privacy.html",
  "/icons/icon-192.png",
  `/sounds/cat.mp3?v=${SOUND_VERSION}`,
  `/sounds/dog.mp3?v=${SOUND_VERSION}`,
  `/sounds/bear.mp3?v=${SOUND_VERSION}`,
  "/sounds/fox.mp3?v=8",
  `/sounds/owl.mp3?v=${SOUND_VERSION}`,
  `/sounds/frog.mp3?v=${SOUND_VERSION}`,
  `/sounds/rooster.mp3?v=${SOUND_VERSION}`,
  `/sounds/elephant.mp3?v=${SOUND_VERSION}`,
  `/sounds/whale.mp3?v=${SOUND_VERSION}`,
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
