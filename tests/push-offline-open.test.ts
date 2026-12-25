// Opening the app with no connection after the access token ran out: the sign-in service says "nobody" although
// the sign-in is still saved on the device. Push must stay on until that sign-in is really gone.
import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

registerHooks({
  load(url, context, nextLoad) {
    const loaded = nextLoad(url, context);
    if (url.endsWith("/src/online/service.ts")) return { ...loaded, source: "export const connect = () => globalThis.__service;" };
    if (url.endsWith("/src/lib/phone.ts")) return { ...loaded, source: String(loaded.source).replace("import.meta.glob", "(() => ({}))") };
    return loaded;
  },
});

test("an offline open keeps push on; it goes once the saved sign-in is removed", async () => {
  let unsubscribed = 0;
  let tell: (who: { id: string } | null, what: "") => void = () => undefined;
  const store = new Map<string, string>();
  const subscription = { endpoint: "https://push.example/1", unsubscribe: async () => void unsubscribed++ };
  const globals: Record<string, unknown> = {
    navigator: { onLine: false, serviceWorker: { ready: Promise.resolve({ pushManager: { getSubscription: async () => subscription } }) } },
    window: { PushManager: class {}, Notification: class {} },
    Notification: { permission: "granted" },
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
    __service: { watch: (on: typeof tell) => void (tell = on), pushClient: () => ({}) },
  };
  for (const [name, value] of Object.entries(globals)) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  const { getService, PUSH_KEY } = await import("../src/online/account.ts");
  const { SESSION_KEY } = await import("../src/online/config.ts");
  await getService();
  const signedOut = async () => { tell(null, ""); await new Promise((done) => setTimeout(done, 20)); };

  store.set(PUSH_KEY, JSON.stringify({ chat: true, bookings: false, endpoint: subscription.endpoint, person: "a" }));
  store.set(SESSION_KEY, "{}");
  await signedOut(); // the first word from the sign-in service: nobody, but the sign-in is still saved
  assert.equal(unsubscribed, 0, "offline is not signed out");
  store.delete(SESSION_KEY);
  await signedOut(); // back online, the sign-in turns out to be over and is removed
  assert.equal(unsubscribed, 1);
});
