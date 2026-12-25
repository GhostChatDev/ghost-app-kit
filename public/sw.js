// Keeps a copy of the app on the device so it opens without a connection. Pages come from the network first (you always
// get the newest version when online); built files have a new name each time they change, so their copy is used first.
const CACHE = "app-1";
const MAX = 150;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("message", (e) => {
  if (!Array.isArray(e.data?.keep)) return;
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all([...new Set(e.data.keep)].map((u) => c.add(u).catch(() => undefined)))));
});

const keep = async (req, res) => {
  if (!res.ok || res.type !== "basic") return res;
  const c = await caches.open(CACHE);
  await c.put(req, res.clone());
  const all = await c.keys();
  await Promise.all(all.slice(0, Math.max(0, all.length - MAX)).map((k) => c.delete(k)));
  return res;
};

// Only a same-origin relative path ("/…", no "//host") may become a link.
const safeUrl = (url) => (typeof url === "string" && url.startsWith("/") && !url.startsWith("//") ? url : "/");

self.addEventListener("push", (e) => {
  let data = null;
  try {
    data = e.data?.json();
  } catch {
    data = null; // not JSON: say nothing rather than show a broken notice
  }
  if (!data || typeof data !== "object") return;
  const { id, title, text, url } = data;
  if (typeof title !== "string" || !title || typeof text !== "string") return;
  e.waitUntil(
    self.registration.showNotification(title, {
      body: text,
      tag: typeof id === "string" && id ? id : undefined,
      data: { url: safeUrl(url) },
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(`.${safeUrl(e.notification.data?.url)}`, self.registration.scope).href; // also right when the app lives in a folder
  e.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const sameOrigin = windows.find((c) => {
        try {
          return new URL(c.url).origin === location.origin;
        } catch {
          return false;
        }
      });
      if (sameOrigin) {
        if ("focus" in sameOrigin) await sameOrigin.focus();
        if ("navigate" in sameOrigin) {
          try {
            await sameOrigin.navigate(url);
          } catch {
            /* closed mid-click: open a fresh window below */
          }
        }
        return;
      }
      await self.clients.openWindow(url);
    })(),
  );
});

self.addEventListener("fetch", (e) => {
  const { request: req } = e;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.includes("/assets/")) e.respondWith(caches.match(req).then((hit) => hit ?? fetch(req).then((r) => keep(req, r))));
  else e.respondWith(fetch(req).then((r) => keep(req, r)).catch(async () => (await caches.match(req)) ?? (req.mode === "navigate" ? ((await caches.match(self.registration.scope)) ?? Response.error()) : Response.error())));
});
