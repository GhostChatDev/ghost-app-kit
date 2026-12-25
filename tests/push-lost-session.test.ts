// A sign-in that ends on its own (expired or revoked) never runs the app's sign-out: messages must still stop.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { PGlite } from "@electric-sql/pglite";

// Stand-ins for the sign-in service and the phone part, so the real account.ts runs.
registerHooks({
  load(url, context, nextLoad) {
    const loaded = nextLoad(url, context);
    if (url.endsWith("/src/online/service.ts")) return { ...loaded, source: "export const connect = () => globalThis.__service;" };
    if (!url.endsWith("/src/lib/phone.ts")) return loaded;
    const native = `(() => ({ native: async () => ({ connect: () => ({ get push() { return globalThis.__phone; } }) }) }))`;
    return { ...loaded, source: String(loaded.source).replace("import.meta.glob", native) };
  },
});

const person = "00000000-0000-0000-0000-00000000000a";
test("the server sends nothing to a device whose sign-in was ended or has run out", async () => {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth;
    grant usage on schema public, auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key); insert into auth.users values ('${person}');
    create table auth.sessions (id uuid primary key, not_after timestamptz);
    create function auth.uid() returns uuid language sql stable as $$ select '${person}'::uuid $$;`);
  for (const f of ["setup", "push", "push"]) await db.exec(readFileSync(`supabase/${f}.sql`, "utf8"));
  const session = (n: number) => `00000000-0000-0000-0000-0000000000f${n}`;
  // The app saves its registration the way Supabase runs it: signed in, with the sign-in's id in the request.
  const save = async (n: number) => {
    await db.exec(`insert into auth.sessions (id) values ('${session(n)}') on conflict do nothing;
      set request.jwt.claims = '{"session_id":"${session(n)}"}'; set role authenticated;
      insert into push_devices (person, platform, endpoint) values ('${person}', 'fcm', 'phone') on conflict (endpoint) do update set chat = excluded.chat;
      reset role; reset request.jwt.claims;`);
  };
  const reached = async () => {
    await db.exec("set role service_role");
    try { return (await db.query("select * from push_deliveries")).rows.length; } finally { await db.exec("reset role"); }
  };
  await save(1);
  await db.exec(`insert into push_notices (person, kind, title, text, url) values ('${person}', 'chat', 'Tea', 'Hello', '/')`);
  assert.equal(await reached(), 1);
  await db.exec("delete from auth.sessions");
  assert.equal(await reached(), 0, "signed out from elsewhere, or revoked");
  await save(2);
  assert.equal(await reached(), 1, "signing in again on the device turns it back on");
  await db.exec("update auth.sessions set not_after = now() - interval '1 minute'");
  assert.equal(await reached(), 0, "run out");
  // A project whose database may not read its sign-ins keeps sending, as before this check, instead of going silent.
  await db.exec("create role stranger; grant usage, create on schema public to stranger; alter function public.push_signed_in(uuid) owner to stranger");
  assert.equal(await reached(), 1, "no access to the sign-ins: messages still go out");
  await db.close();
});

// Last: it makes this file look like a browser.
test("a device stops getting a person's messages when their sign-in ends without signing out", async () => {
  let unsubscribed = 0, dropped = 0;
  let tell: (who: { id: string } | null, what: "") => void = () => undefined;
  const store = new Map<string, string>();
  const subscription = { endpoint: "https://push.example/1", unsubscribe: async () => void unsubscribed++ };
  const globals: Record<string, unknown> = {
    navigator: { onLine: true, serviceWorker: { ready: Promise.resolve({ pushManager: { getSubscription: async () => subscription } }) } },
    window: { PushManager: class {}, Notification: class {} },
    Notification: { permission: "granted" },
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
    __service: { watch: (on: typeof tell) => void (tell = on), pushClient: () => ({}) },
  };
  for (const [name, value] of Object.entries(globals)) Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  const { getService, PUSH_KEY } = await import("../src/online/account.ts");
  await getService();
  const becomes = async (who: string | null) => { tell(who ? { id: who } : null, ""); await new Promise((done) => setTimeout(done, 20)); };
  const saved = JSON.stringify({ chat: true, bookings: false, endpoint: subscription.endpoint, person: "a" });

  store.set(PUSH_KEY, saved);
  await becomes(null); // the app opens and the sign-in has expired
  assert.equal(unsubscribed, 1, "expired while the app was closed");
  assert.equal(store.get(PUSH_KEY), saved, "their choice stays for when they sign in again");
  await becomes("a");
  assert.equal(unsubscribed, 1, "their own sign-in keeps it");
  await becomes(null);
  assert.equal(unsubscribed, 2, "revoked while the app was open");
  await becomes("b");
  assert.equal(unsubscribed, 3, "someone else signed in");

  (globalThis as { __phone?: unknown }).__phone = { drop: async () => void dropped++ };
  await becomes(null);
  assert.equal(dropped, 1, "a phone app forgets its registration too");
  store.delete(PUSH_KEY);
  await becomes("b");
  await becomes(null);
  assert.equal(dropped, 1, "nothing saved, nothing to do");
});
