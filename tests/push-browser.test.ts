// Push messages in a real browser, against a stand-in service: what signing out, a booking and a tapped notice really do.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { chromium, type Browser, type Page } from "playwright";

const start = async (): Promise<Browser | null> => {
  for (const way of [{}, { channel: "chrome" }]) {
    try { return await chromium.launch(way); } catch { /* try the next one */ }
  }
  return null;
};
const user = { id: "u1", email: "ann@example.com", user_metadata: { name: "Ann" }, aud: "authenticated" };
const ROOM = { id: "0b8f8c1e-7f5c-4a55-9a51-2b6a0c9d1e2f", name: "Tea club", code: "abcdefghjkmn", owner: "u1" };

test("push messages in a browser, against a stand-in service", { timeout: 180_000 }, async (t) => {
  const browser = await start();
  if (!browser) {
    assert.ok(!process.env.CI, "the check machine needs a browser for this test");
    return t.skip("no browser here: npx playwright install chromium");
  }
  const { build, preview } = await import("vite");
  // An app made from one template, and a page in it. `log` is what the service was asked, in order.
  const app = async (template: string) => {
    const out = mkdtempSync(join(tmpdir(), "push-")), file = resolve(`src/templates/${template}/index.tsx`);
    Object.assign(process.env, { VITE_SUPABASE_URL: "http://stand.test", VITE_SUPABASE_KEY: "sb_publishable_sample", VITE_PUSH_PUBLIC_KEY: "QUJD" });
    await build({ logLevel: "error", build: { outDir: out, emptyOutDir: true }, plugins: [{ name: "as-project", enforce: "pre", resolveId: (id: string) => (id.endsWith("app/index.tsx") ? file : null) }] });
    const server = await preview({ logLevel: "error", build: { outDir: out }, preview: { port: 4329, strictPort: false } });
    const open = async (signedIn: boolean, keep: Record<string, string> = {}, slow = 0) => {
      const c = await browser.newContext({ viewport: { width: 390, height: 800 }, timezoneId: "America/New_York" }), log: string[] = [];
      await c.route("http://stand.test/**", async (route) => {
        const q = route.request(), u = new URL(q.url()), p = u.pathname.split("/").at(-1)!;
        const send = (body: unknown) => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }, body: JSON.stringify(body) });
        if (q.method() === "OPTIONS") return send({});
        if (p === "push_devices" && q.method() === "POST" && slow) await new Promise((r) => setTimeout(r, slow));
        if (["push_devices", "booking_push", "logout"].includes(p)) log.push(`${q.method()} ${p}${u.searchParams.get("endpoint") ?? ""}${p === "booking_push" ? ` ${(q.postDataJSON() as { zone: string }).zone}` : ""}`);
        if (p === "rooms" && !signedIn) return route.fulfill({ status: 401, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ code: "42501", message: "permission denied" }) });
        return send(p === "user" ? user : p === "rooms" ? [ROOM] : p === "members" ? [{ person: "u1", name: "Ann" }] : p === "logout" ? {} : []);
      });
      const session = { access_token: "a.b.c", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user };
      await c.addInitScript(([saved]) => {
        if (!sessionStorage.getItem("once")) for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, v);
        sessionStorage.setItem("once", "1");
        let on: unknown = null;
        const sub = { endpoint: "https://push.example/new", getKey: () => new Uint8Array(16).buffer, unsubscribe: async () => ((on = null), true) };
        const ready = Promise.resolve({ active: null, pushManager: { getSubscription: async () => on, subscribe: async () => (on = sub) } });
        Object.defineProperty(navigator, "serviceWorker", { value: { ready, register: async () => undefined, addEventListener() {} } });
        Object.defineProperty(Notification, "permission", { get: () => "granted" });
      }, [{ ...(signedIn ? { account: JSON.stringify(session) } : {}), ...keep }] as const);
      return { page: await c.newPage(), log };
    };
    return { url: server.resolvedUrls!.local[0], open, end: async () => { await new Promise((done) => server.httpServer.close(done)); rmSync(out, { recursive: true, force: true }); } };
  };
  const button = (p: Page, name: string) => p.getByRole("button", { name, exact: true });
  const toAccount = async (p: Page) => { await button(p, "Settings").click(); await button(p, "Account").click(); await button(p, "Sign out").click(); };
  const signedOut = (p: Page) => p.getByLabel("Email").first().waitFor();
  const saved = (p: Page) => p.evaluate(() => localStorage.getItem("push:v1"));
  const ends: (() => Promise<void>)[] = [];
  try {
    const book = await app("booking");
    ends.push(book.end);
    const on = { "booking:welcome": "true", "push:v1": JSON.stringify({ owner: "u1", chat: true, bookings: true, endpoint: "https://push.example/1" }) };
    {
      const { page, log } = await book.open(true, on);
      await page.goto(book.url);
      // A day far enough ahead to be open and free: the first Monday two weeks on.
      const d = new Date(Date.now() + 14 * 86_400_000);
      while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1);
      await page.getByRole("button", { name: "Book", exact: true }).first().click();
      await page.getByLabel("Who?").fill("Kim");
      await page.getByLabel("Day", { exact: true }).fill(d.toISOString().slice(0, 10));
      await page.locator('button[form="book"]').click();
      await page.getByText(/^\d\d:\d\d Kim$/).click();
      await page.getByLabel("Note, if you like").fill("Window seat");
      await page.locator('button[form="book"]').click();
      await page.getByText(/Window seat/).waitFor();
      assert.deepEqual(log.filter((x) => x.includes("booking_push")), ["POST booking_push America/New_York"], "a changed booking is not a new one, and the time is this person's");
      await toAccount(page);
      await button(page, "Sign out").click();
      await signedOut(page);
      assert.deepEqual(log.slice(-2), ["DELETE push_deviceseq.https://push.example/1", "POST logout"], "this device is taken out while the account still may");
      assert.equal(await saved(page), null);
    }
    {
      const { page, log } = await book.open(true, { "booking:welcome": "true" }, 1_500);
      await page.goto(book.url);
      await button(page, "Settings").click();
      await page.getByRole("switch", { name: "New bookings" }).click();
      await page.getByText("Saving your choices…").waitFor();
      await button(page, "Account").click();
      await button(page, "Sign out").click();
      await button(page, "Sign out").click();
      await signedOut(page);
      await page.waitForTimeout(500);
      assert.deepEqual(log, ["POST push_devices", "DELETE push_deviceseq.https://push.example/new", "POST logout"], "a switch still saving is finished, then undone");
      assert.equal(await saved(page), null);
    }
    {
      const { page } = await book.open(true, { ...on, "push:v1": on["push:v1"].replace("u1", "someone-else") });
      await page.goto(book.url);
      await page.waitForFunction(() => localStorage.getItem("push:v1") === null);
      await button(page, "Settings").click();
      assert.equal(await page.getByRole("switch", { name: "Chat messages" }).getAttribute("aria-checked"), "false", "someone else's choices are not this person's");
    }
    const chat = await app("chat");
    ends.push(chat.end);
    {
      const { page } = await chat.open(true);
      await page.goto(`${chat.url}#/rooms/${ROOM.id}`);
      await page.getByRole("heading", { name: ROOM.name }).waitFor();
      await page.evaluate(() => { location.hash = "#/"; });
      await page.reload();
      await page.getByRole("heading", { name: "Rooms" }).waitFor();
      await page.evaluate((id) => { location.hash = `#/rooms/${id}`; }, ROOM.id);
      await page.getByRole("heading", { name: ROOM.name }).waitFor();
    }
    {
      const { page } = await chat.open(false);
      await page.goto(chat.url);
      await page.getByText("Sign in to talk").waitFor();
      await page.evaluate((id) => { location.hash = `#/rooms/${id}`; }, ROOM.id);
      await page.waitForTimeout(500);
      assert.ok(await page.getByText("Sign in to talk").isVisible(), "a notice tapped while signed out still offers signing in");
    }
  } finally {
    await browser.close();
    for (const end of ends) await end();
  }
});
