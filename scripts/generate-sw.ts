import { readdirSync, statSync, writeFileSync } from "fs";
import { join, relative } from "path";

const OUT_DIR = join(process.cwd(), "out");

function walk(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...walk(full));
    } else {
      const rel = "/" + relative(OUT_DIR, full).replace(/\\/g, "/");
      if (rel !== "/sw.js" && rel !== "/icons/artha-logo.jpeg" && !rel.endsWith(".txt")) {
        results.push(rel);
      }
    }
  }
  return results;
}

const assets = Array.from(new Set(["/", ...walk(OUT_DIR)]));
const buildVersion = `artha-offline-${Date.now()}`;

const swSource = `// Auto-generated ARTHA Offline Service Worker
const CACHE_NAME = ${JSON.stringify(buildVersion)};
const PRECACHE_URLS = ${JSON.stringify(assets, null, 2)};

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(
        PRECACHE_URLS.map((url) =>
          cache.add(url).catch(() => undefined)
        )
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        const networkFetch = fetch(event.request)
          .then((res) => {
            if (res && res.status === 200) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
            }
            return res;
          })
          .catch(() => cached || caches.match("/"));
        return cached || networkFetch;
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(event.request, clone));
        }
        return res;
      });
    })
  );
});
`;

writeFileSync(join(OUT_DIR, "sw.js"), swSource, "utf8");
console.log("Generated out/sw.js with " + assets.length + " precached assets.");
