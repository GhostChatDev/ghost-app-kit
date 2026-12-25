// Part 3: Google and Apple sign-in config flags, error wording, web/phone redirects, and same-email data preservation.
import { test } from "node:test";
import assert from "node:assert/strict";
import { authProviders, providersFrom } from "../src/online/config.ts";
import { finishOAuth, isAuthCallbackUrl, oauthErrorCode, parseAuthCallback, providerLabel, startOAuth, stripAuthErrorUrl } from "../src/online/oauth.ts";
import { callbackError, sayWhy } from "../src/online/words.ts";
import { authRedirect } from "../src/lib/where.ts";
import { sync, type Saves } from "../src/online/sync.ts";

test("providers stay hidden by default and appear only when switched on", () => {
  assert.deepEqual(providersFrom({}), { google: false, apple: false, redirectScheme: "" });
  assert.deepEqual(authProviders(providersFrom({})), []);
  assert.deepEqual(authProviders(providersFrom({ VITE_AUTH_GOOGLE: "false", VITE_AUTH_APPLE: "0" })), []);
  assert.deepEqual(authProviders(providersFrom({ VITE_AUTH_GOOGLE: "true" })), ["google"]);
  assert.deepEqual(authProviders(providersFrom({ VITE_AUTH_APPLE: "1" })), ["apple"]);
  assert.deepEqual(authProviders(providersFrom({ VITE_AUTH_GOOGLE: "yes", VITE_AUTH_APPLE: "ON", VITE_AUTH_REDIRECT_SCHEME: "Com.MyApp.Lists://" })), ["google", "apple"]);
  assert.equal(providersFrom({ VITE_AUTH_REDIRECT_SCHEME: "Com.MyApp.Lists://" }).redirectScheme, "com.myapp.lists");
  assert.equal(providersFrom({ VITE_AUTH_REDIRECT_SCHEME: "javascript:alert(1)" }).redirectScheme, "");
  assert.equal(providersFrom({ VITE_AUTH_REDIRECT_SCHEME: "https://evil.example" }).redirectScheme, "");
  assert.equal(providersFrom({ VITE_AUTH_REDIRECT_SCHEME: "123bad" }).redirectScheme, "");
  assert.equal(providerLabel("google"), "Continue with Google");
  assert.equal(providerLabel("apple"), "Continue with Apple");
});

test("phone redirect uses a custom URL scheme; web falls back cleanly", () => {
  assert.equal(authRedirect(true, "com.kim.lists"), "com.kim.lists://auth-callback");
  assert.equal(authRedirect(true, "COM.KIM.LISTS://"), "com.kim.lists://auth-callback");
  assert.equal(isAuthCallbackUrl("com.kim.lists://auth-callback#access_token=a&refresh_token=b", "com.kim.lists"), true);
  assert.equal(isAuthCallbackUrl("https://evil.example/other", "com.kim.lists"), false);
  assert.equal(isAuthCallbackUrl("https://app.example/?error=access_denied"), true);
  assert.equal(stripAuthErrorUrl("https://app.example/?error=access_denied&keep=1#access_token=x"), "/?keep=1");
  assert.equal(stripAuthErrorUrl("https://app.example/?error=access_denied#/admin"), "/#/admin");
});

test("error wording covers cancellation, disabled providers, conflicts, and expired links", () => {
  assert.equal(callbackError("https://app.example/#error=access_denied&error_description=User+cancelled"), "auth_cancelled");
  assert.equal(callbackError("https://app.example/?error_code=otp_expired"), "otp_expired");
  assert.equal(callbackError("https://app.example/#error=server_error&error_description=Identity+is+already+linked+to+another+user"), "identity_already_exists");
  assert.equal(callbackError("https://app.example/#error=server_error&error_description=Email+already+exists+for+unverified+account"), "email_conflict");
  assert.equal(callbackError("https://app.example/#error=unknown_thing"), "oauth_failed");
  assert.equal(callbackError("https://app.example/"), "");
  assert.equal(oauthErrorCode({ message: "Unsupported provider: provider is not enabled" }), "provider_disabled");
  assert.equal(oauthErrorCode({ name: "AuthRetryableFetchError", message: "fetch failed" }), "offline");
  for (const code of ["auth_cancelled", "access_denied", "provider_disabled", "identity_already_exists", "email_conflict", "bad_oauth_callback", "bad_oauth_state", "oauth_failed", "phone_redirect_missing"]) {
    assert.match(sayWhy(code), /\.$/);
  }
});

test("web and phone OAuth start/finish work with stand-ins and fail cleanly on cancel or bad URL", async () => {
  const opened: string[] = [];
  let webOpts: { redirectTo: string; skipBrowserRedirect: boolean } | null = null;
  await startOAuth({
    provider: "google",
    phone: false,
    scheme: "",
    redirectTo: "https://app.example/",
    authorize: async (_p, opts) => ((webOpts = opts), { url: "https://auth.example/google" }),
    openUrl: async (u) => void opened.push(u),
  });
  assert.deepEqual(webOpts, { redirectTo: "https://app.example/", skipBrowserRedirect: false });
  assert.deepEqual(opened, []);

  await startOAuth({
    provider: "apple",
    phone: true,
    scheme: "com.kim.lists",
    redirectTo: "com.kim.lists://auth-callback",
    authorize: async () => ({ url: "https://auth.example/apple" }),
    openUrl: async (u) => void opened.push(u),
  });
  assert.deepEqual(opened, ["https://auth.example/apple"]);

  await assert.rejects(
    startOAuth({
      provider: "google",
      phone: true,
      scheme: "",
      redirectTo: "https://app.example/",
      authorize: async () => ({ url: "https://auth.example/google" }),
      openUrl: async (u) => void opened.push(u),
    }),
    /phone_redirect_missing/,
  );
  await assert.rejects(
    startOAuth({
      provider: "google",
      phone: true,
      scheme: "com.kim.lists",
      redirectTo: "com.kim.lists://auth-callback",
      authorize: async () => ({ url: "javascript:alert(1)" }),
      openUrl: async (u) => void opened.push(u),
    }),
    /oauth_failed/,
  );
  await assert.rejects(
    startOAuth({
      provider: "apple",
      phone: false,
      scheme: "",
      redirectTo: "https://app.example/",
      authorize: async () => ({ error: { message: "User cancelled" } }),
      openUrl: async () => undefined,
    }),
    /auth_cancelled/,
  );

  assert.deepEqual(parseAuthCallback("com.kim.lists://auth-callback#access_token=t1&refresh_token=r1"), { kind: "tokens", access_token: "t1", refresh_token: "r1" });
  assert.deepEqual(parseAuthCallback("com.kim.lists://auth-callback?code=c1"), { kind: "code", code: "c1" });
  assert.deepEqual(parseAuthCallback("https://app.example/"), { kind: "none" });

  let gotTokens: { access_token: string; refresh_token: string } | null = null;
  let gotCode = "";
  await finishOAuth({
    href: "com.kim.lists://auth-callback#access_token=t1&refresh_token=r1",
    setSession: async (t) => { gotTokens = t; },
    exchangeCode: async (c) => { gotCode = c; },
  });
  assert.deepEqual(gotTokens, { access_token: "t1", refresh_token: "r1" });

  await finishOAuth({
    href: "com.kim.lists://auth-callback?code=c1",
    setSession: async () => undefined,
    exchangeCode: async (c) => { gotCode = c; },
  });
  assert.equal(gotCode, "c1");

  await assert.rejects(
    finishOAuth({ href: "com.kim.lists://auth-callback#error=access_denied", setSession: async () => undefined, exchangeCode: async () => undefined }),
    /auth_cancelled/,
  );
  await assert.rejects(
    finishOAuth({ href: "https://app.example/", setSession: async () => undefined, exchangeCode: async () => undefined }),
    /bad_oauth_callback/,
  );
});

test("same-email linked identity keeps the same user id and all saved data", async () => {
  const m = new Map<string, string>();
  const box = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  let row: { data: unknown; rev: number } | null = null;
  const saves: Saves = {
    get: async () => structuredClone(row),
    add: async (_app, data) => (row ? false : ((row = { data, rev: 1 }), true)),
    set: async (_app, data, rev) => (row?.rev === rev ? ((row = { data, rev: rev + 1 }), true) : false),
  };
  const revive = (raw: unknown) => (Array.isArray(raw) ? raw : []);
  // Person signs in first with email/password ("user-1") and saves items.
  box.setItem("lists", JSON.stringify([{ id: "item-1", text: "Milk" }]));
  await sync({ box, key: "lists", who: "user-1", saves, revive });
  // Later signs in with Google/Apple using the same verified email; Supabase links identities to the same "user-1".
  await sync({ box, key: "lists", who: "user-1", saves, revive });
  assert.deepEqual(JSON.parse(box.getItem("lists")!), [{ id: "item-1", text: "Milk" }]);
  assert.deepEqual(row?.data, [{ id: "item-1", text: "Milk" }]);
});
