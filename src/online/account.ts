import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useStored } from "../lib/stored.ts";
import { phoneAuth, phonePush } from "../lib/phone.ts";
import { ONLINE, hasAccounts } from "./config.ts";
import { cancelPendingAuth, isAuthCallbackUrl, PENDING_KEY, stripAuthErrorUrl } from "./oauth.ts";
import { inTurn, PUSH_KEY, stopPush } from "./push-away.ts";
import { disablePush, quietBrowser } from "./push.ts";
import type { Person, Service } from "./service.ts";
import { forget, sync } from "./sync.ts";
import { callbackError } from "./words.ts";

// Who is signed in, and keeping what they saved the same on every device. Without a service (ONLINE.md) it does nothing.
type State = { who: Person | null; ready: boolean; saving: "ok" | "busy" | "offline" | "trouble"; open: "" | "account" | "new-password" | "old-link"; authError: string };
let state: State = { who: null, ready: false, saving: "ok", open: "", authError: "" };
const ears = new Set<() => void>();
const put = (c: Partial<State>) => { state = { ...state, ...c }; ears.forEach((f) => f()); };
export const useAccount = () => useSyncExternalStore((f) => (ears.add(f), () => ears.delete(f)), () => state, () => state);
export const openAccount = () => put({ open: "account", authError: "" });
export const closeAccount = () => put({ open: "", authError: "" });
export const clearAuthError = () => put({ authError: "" });

let service: Promise<Service> | null = null;
export const getService = () => (service ??= import("./service.ts").then(({ connect }) => {
  const s = connect();
  s.watch((who, what) => {
    const other = who?.id !== state.who?.id;
    put({ who, ready: true, ...(what ? { open: what } : {}) });
    if (who && other) setTimeout(() => (void syncAll(), void endPush(false, who.id).catch(() => undefined))); // never inside the service's own callback: it would wait for itself
  });
  return s;
}));

// ---- Keeping things the same
const kept = new Map<string, { revive: (raw: unknown) => unknown; again: () => void }>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
let line: Promise<unknown> = Promise.resolve(); // one at a time
const failed = new Map<string, "offline" | "trouble">(); // what isn't in the account yet, and why
function syncOne(key: string): Promise<boolean> {
  const run = async () => {
    const k = kept.get(key), who = state.who;
    if (!k || !who) return true;
    put({ saving: "busy" });
    try {
      if (await sync({ box: localStorage, key, who: who.id, saves: (await getService()).saves(who.id), revive: k.revive })) k.again();
      failed.delete(key);
      put({ saving: [...failed.values()][0] ?? "ok" });
      return true;
    } catch (e) {
      const why = !navigator.onLine || (e as Error).message === "offline" ? "offline" : "trouble";
      failed.set(key, why);
      put({ saving: why });
      return false;
    }
  };
  const next = line.then(run, run);
  line = next;
  return next;
}
export const syncAll = async () => (await Promise.all([...kept.keys()].map(syncOne))).every(Boolean);

// This device stops getting the messages of whoever is signed in (or was: `keep` is the person whose own choices stay).
async function endPush(row: boolean, keep?: string) {
  const native = await phonePush();
  await inTurn(() => stopPush(localStorage, {
    ...(row ? { row: async (endpoint: string) => { const db = (await getService()).pushClient(); await (native ? native.disable(db, endpoint) : disablePush(db, endpoint)); } } : {}),
    quiet: () => (native ? native.quiet() : quietBrowser()),
  }, keep));
}
// Leaves the account. `clean` also takes what is saved off this device, but only once the account really has it all.
export async function leave(clean: boolean) {
  if (clean && !(await syncAll())) throw new Error("unsaved");
  await endPush(true); // while the account may still take its own device out
  await (await getService()).signOut();
  if (clean) for (const [key, k] of kept) (forget(localStorage, key, true), k.again());
}
// The account is gone, so what is on this device belongs to nobody's account any more. It stays here.
export async function removeAccount() {
  await (await getService()).remove();
  await endPush(false).catch(() => undefined);
  localStorage.removeItem(PUSH_KEY); // its rows went with the account
  for (const key of kept.keys()) forget(localStorage, key, false);
}

let started = false;
function start() {
  if (started || !hasAccounts) return;
  started = true;
  // A link from an email or OAuth sign-in that failed or was cancelled comes back with the reason in the address.
  const cbErr = callbackError(location.href);
  if (cbErr) {
    history.replaceState(null, "", stripAuthErrorUrl(location.href));
    put(cbErr === "otp_expired" ? { open: "old-link", authError: "" } : { open: "account", authError: cbErr });
  }
  void phoneAuth().then((auth) => {
    if (!auth) return;
    let handlingCallback = false;
    void auth.onUrl((d) => {
      if (!d?.url || !isAuthCallbackUrl(d.url, ONLINE.redirectScheme)) return;
      handlingCallback = true;
      void auth.close().catch(() => undefined);
      void getService().then((s) => s.finishOAuth(d.url!)).then(() => put({ authError: "" })).catch((e) => put({ open: "account", authError: (e as Error).message || "oauth_failed" })).finally(() => { handlingCallback = false; });
    });
    void auth.onBrowserClosed(() => {
      if (handlingCallback) return;
      const err = (() => { try { return cancelPendingAuth(localStorage.getItem(PENDING_KEY), () => localStorage.removeItem(PENDING_KEY)); } catch { return ""; } })();
      if (err) put({ open: "account", authError: err });
    });
  });
  void getService().catch(() => put({ saving: "trouble" }));
  const look = () => document.visibilityState === "visible" && state.who && void syncAll();
  document.addEventListener("visibilitychange", look);
  addEventListener("online", look);
  setInterval(look, 60_000);
}

// Like useStored, and the same on every device once someone signs in. Use it for what people make, not for small settings.
export function useSaved<T>(key: string, revive: (raw: unknown) => T) {
  const { value, set: keep, saved, again } = useStored(key, revive);
  const [ok] = useState(() => revive);
  useEffect(() => {
    if (!hasAccounts) return;
    start();
    kept.set(key, { revive: ok, again });
    if (state.who) void syncOne(key);
    const other = (e: StorageEvent) => e.key === key && again(); // the same app in another tab
    addEventListener("storage", other);
    return () => (kept.delete(key), removeEventListener("storage", other));
  }, [key, ok, again]);
  const set = useCallback((next: T) => {
    keep(next);
    if (!state.who) return;
    clearTimeout(timers.get(key));
    timers.set(key, setTimeout(() => void syncOne(key), 800));
  }, [key, keep]);
  return { value, set, saved };
}
