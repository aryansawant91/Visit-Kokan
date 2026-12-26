// Cache only the public reader shell. Never cache account, API or Next.js responses.
const version = "vk-reader-1";
const files = ["/offline.html", "/offline.js", "/icons/icon-192.png", "/icons/icon-512.png"];
self.addEventListener("install", event => event.waitUntil(
  caches.open(version).then(cache => cache.addAll(files)).then(() => self.skipWaiting())
));
self.addEventListener("activate", event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith("vk-reader-") && key !== version) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener("push", event => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || "Visit Kokan";
  const body = data.body || "New updates from Visit Kokan.";
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
    })
  );
});
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/my-trips"));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin) return;
  if (files.includes(url.pathname)) {
    event.respondWith(caches.match(url.pathname, {cacheName:version}).then(hit => hit || fetch(request)));
  } else if (request.mode === "navigate" && /^\/(?:$|my-trips|saved|destinations|treks|trip-planner|map)(?:\/|$)/.test(url.pathname)) {
    event.respondWith(fetch(request).catch(() => caches.match("/offline.html", {cacheName:version})));
  }
});
