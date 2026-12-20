// GAPE · Service Worker
// Sube el número de versión cada vez que cambies index.html, iconos o manifest.json.
const CACHE_NAME = "gape-cache-v6";
const ASSETS_OFFLINE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
];

// Extensiones que sí se guardan en caché (todo lo demás va siempre a la red)
const EXT_CACHEABLES = /\.(?:html|css|js|json|svg|png|jpg|jpeg|webp|gif|ico|woff2?|ttf)$/i;

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      // Si un archivo falla no se cancela toda la instalación
      Promise.allSettled(ASSETS_OFFLINE.map(url => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function guardarEnCache(request, response) {
  if (response && response.ok) {
    const clone = response.clone();
    caches.open(CACHE_NAME).then(cache => cache.put(request, clone)).catch(() => {});
  }
  return response;
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  // 1) El API NUNCA pasa por el service worker: va directo al Worker (D1)
  if (url.pathname.startsWith("/api")) return;

  // 2) Nunca interceptar otros orígenes (Google Fonts, etc.)
  if (url.origin !== self.location.origin) return;

  const esNavegacion = event.request.mode === "navigate" ||
    (event.request.headers.get("accept") || "").includes("text/html");

  if (esNavegacion) {
    // HTML: red primero (siempre la versión más nueva); si tarda más de 4 s o no hay red, usa la copia guardada
    event.respondWith((async () => {
      const desdeCache = () =>
        caches.match(event.request, { ignoreSearch: true }).then(c => c || caches.match("./index.html"));
      try {
        const red = fetch(event.request).then(res => guardarEnCache(event.request, res));
        const limite = new Promise((_, rechazar) => setTimeout(() => rechazar(new Error("timeout")), 4000));
        return await Promise.race([red, limite]);
      } catch (e) {
        const guardada = await desdeCache();
        return guardada || fetch(event.request);
      }
    })());
    return;
  }

  // 3) Solo los archivos estáticos conocidos: caché primero y se actualiza en segundo plano
  if (!EXT_CACHEABLES.test(url.pathname)) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      const red = fetch(event.request)
        .then(res => guardarEnCache(event.request, res))
        .catch(() => cached);
      return cached || red;
    })
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const urlDestino = event.notification.data?.url || "./";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(clients => {
      for (const client of clients) {
        if ("focus" in client) {
          client.navigate(urlDestino);
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(urlDestino);
    })
  );
});
