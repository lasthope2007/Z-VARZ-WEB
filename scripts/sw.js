const prefix = "z-varz:" + self.registration.scope + ":",
  key = prefix + version;
const paths = new Set(
  core.map((x) => new URL(x, self.registration.scope).href),
);
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(key);
      await cache.addAll(
        [...paths].map((url) => new Request(url, { cache: "reload" })),
      );
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const old of await caches.keys())
        if (old.startsWith(prefix) && old !== key) await caches.delete(old);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (
    request.method !== "GET" ||
    !request.url.startsWith(self.registration.scope)
  )
    return;
  const url = new URL(request.url);
  url.hash = "";
  if (url.pathname === new URL(self.registration.scope).pathname) {
    url.pathname += "index.html";
    url.search = "";
  }
  const media = url.href.startsWith(self.registration.scope + "media/");
  if (!paths.has(url.href) && !media) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(key);
      const hit = await cache.match(url.href);
      if (hit) return hit;
      const response = await fetch(request);
      if (
        response.ok &&
        response.type === "basic" &&
        (!media || response.headers.get("Content-Type")?.startsWith("image/"))
      ) {
        try {
          await cache.put(url.href, response.clone());
        } catch {}
      }
      return response;
    })(),
  );
});
