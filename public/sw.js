self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open("plot-" + self.registration.scope);
      const response = await fetch("./");
      const html = await response.clone().text();
      await cache.addAll(
        [...html.matchAll(/"(.\/assets\/[^"]+)"/g)].map((match) => match[1]),
      );
      await cache.put("./", response);
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  if (event.request.method === "GET")
    event.respondWith(
      fetch(event.request).catch(() =>
        caches.match(event.request, { ignoreSearch: true }),
      ),
    );
});
