/*
 * CertForge service worker.
 *
 * 1. Push notifications: shows them and opens the right page when one is clicked.
 * 2. Offline study: study pages you open while online (home, lessons, glossary, flashcards, plan, progress,
 *    certifications) are saved on this device, newest copy first, so they still open without a connection.
 *    Anything else shows the offline page. Admin, settings, sign-in, API calls and form submissions are never
 *    saved or intercepted. Saved pages are deleted on sign-out (the app sends "clear-offline").
 */
const VERSION = "v1";
const PAGES = `certforge-pages-${VERSION}`;
const STATIC = `certforge-static-${VERSION}`;
const OFFLINE_URL = "/offline";
const STATIC_MAX_ENTRIES = 400;
const PAGES_MAX_ENTRIES = 150;
const NETWORK_TIMEOUT_MS = 6000;

/** Pages that are useful offline. Everything else goes straight to the network. */
const SAVEABLE = [/^\/dashboard$/, /^\/learn(\/.*)?$/, /^\/glossary$/, /^\/flashcards$/, /^\/plan$/, /^\/progress$/, /^\/certifications(\/[^/]+)?$/];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      // Save the offline page and the files it needs, so it works on the very first offline visit.
      const cache = await caches.open(STATIC);
      try {
        const res = await fetch(OFFLINE_URL, { cache: "no-store" });
        if (res.ok) {
          const html = await res.clone().text();
          await cache.put(OFFLINE_URL, res);
          const assets = [...html.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]);
          await Promise.all([...new Set(assets)].map((a) => cache.add(a).catch(() => {})));
        }
      } catch {
        // Installed while offline: the offline page is saved on a later visit.
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith("certforge-") && name !== PAGES && name !== STATIC) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "clear-offline") event.waitUntil(caches.delete(PAGES));
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}

async function offlineFallback() {
  return (await caches.match(OFFLINE_URL)) || new Response("You're offline.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

/** Saveable page: network first; a good, signed-in response is saved; offline, the saved copy is served. */
async function savedPage(request) {
  const cache = await caches.open(PAGES);
  try {
    const res = await withTimeout(fetch(request), NETWORK_TIMEOUT_MS);
    const finalPath = new URL(res.url || request.url).pathname;
    // Only save real pages: not errors, and not a redirect to sign-in or setup (signed out, session expired).
    if (res.ok && res.type === "basic" && !res.redirected && finalPath === new URL(request.url).pathname) {
      await cache.put(request, res.clone());
      trim(PAGES, PAGES_MAX_ENTRIES);
    }
    return res;
  } catch {
    return (await cache.match(request)) || offlineFallback();
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Build output: file names change with each build, so a saved copy is always right.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      (async () => {
        const hit = await caches.match(request);
        if (hit) return hit;
        const res = await fetch(request);
        if (res.ok) {
          const cache = await caches.open(STATIC);
          await cache.put(request, res.clone());
          trim(STATIC, STATIC_MAX_ENTRIES);
        }
        return res;
      })(),
    );
    return;
  }

  if (request.mode !== "navigate") return;
  if (SAVEABLE.some((re) => re.test(url.pathname))) {
    event.respondWith(savedPage(request));
    return;
  }
  // Other pages: network only, with the offline page when there is no connection.
  event.respondWith(fetch(request).catch(() => offlineFallback()));
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "CertForge", body: event.data ? event.data.text() : "" };
  }
  const title = typeof data.title === "string" ? data.title : "CertForge";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: typeof data.body === "string" ? data.body : "",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      data: { url: typeof data.url === "string" ? data.url : "/" },
      tag: "certforge",
      renotify: true,
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const raw = (event.notification.data && event.notification.data.url) || "/";
  // Only ever open pages of this CertForge instance.
  const target = new URL(raw, self.location.origin);
  const url = target.origin === self.location.origin ? target.href : self.location.origin + "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const w of windows) {
        if (w.url.startsWith(self.location.origin) && "focus" in w) {
          w.navigate(url);
          return w.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
