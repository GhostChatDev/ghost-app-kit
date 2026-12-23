// Makes the finished app open without a connection (public/sw.js). Only in the built app, never while you develop.
export function keepOffline() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
      const ready = await navigator.serviceWorker.ready;
      // The files this first visit already loaded are kept too, so the very next visit works offline.
      const files = () => performance.getEntriesByType("resource").map((r) => r.name).filter((u) => u.startsWith(location.origin));
      ready.active?.postMessage({ keep: [location.href.split("#")[0], ...files()] });
    } catch {
      /* no offline copy in this browser: the app still works online */
    }
  });
}
