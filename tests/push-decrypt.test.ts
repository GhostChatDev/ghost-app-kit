// What the sender encrypts is opened here the way a browser opens it (RFC 8291), with the browser's own private key.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createDecipheriv, createECDH, hkdfSync, randomBytes } from "node:crypto";
import { apnsAuthorization, encryptWebPush, sendApns, sendWeb, type Env } from "../supabase/functions/push/push.ts";

function open(body: Uint8Array, browser: ReturnType<typeof createECDH>, auth: Buffer): string {
  const b = Buffer.from(body), salt = b.subarray(0, 16), size = b.readUInt32BE(16), keyLength = b[20];
  assert.equal(keyLength, 65, "the sender's key follows the header");
  const sender = b.subarray(21, 21 + keyLength), sealed = b.subarray(21 + keyLength);
  assert.ok(size >= 18 && sealed.length <= size, "one record, inside the size it names");
  const info = Buffer.concat([Buffer.from("WebPush: info\0"), browser.getPublicKey(), sender]);
  const secret = Buffer.from(hkdfSync("sha256", browser.computeSecret(sender), auth, info, 32));
  const key = Buffer.from(hkdfSync("sha256", secret, salt, "Content-Encoding: aes128gcm\0", 16)), nonce = Buffer.from(hkdfSync("sha256", secret, salt, "Content-Encoding: nonce\0", 12));
  const d = createDecipheriv("aes-128-gcm", key, nonce);
  d.setAuthTag(sealed.subarray(-16));
  const plain = Buffer.concat([d.update(sealed.subarray(0, -16)), d.final()]);
  assert.equal(plain.at(-1), 2, "marked as the last record");
  return plain.subarray(0, -1).toString("utf8");
}

test("a browser opens the message with its own private key", async () => {
  const browser = createECDH("prime256v1"), auth = randomBytes(16);
  browser.generateKeys();
  for (const words of [JSON.stringify({ title: "Tea", text: "Tea at five? ☕" }), "x".repeat(3_500)]) {
    const { body } = await encryptWebPush(words, browser.getPublicKey("base64url"), auth.toString("base64url"));
    assert.equal(open(body, browser, auth), words);
  }
});

test("a device that was off gets the message for a day, not for a minute", async () => {
  const browser = createECDH("prime256v1"), server = createECDH("prime256v1");
  browser.generateKeys(); server.generateKeys();
  let ttl = 0;
  const env: Env = { VAPID_PUBLIC_KEY: server.getPublicKey("base64url"), VAPID_PRIVATE_KEY: server.getPrivateKey().toString("base64url").padStart(43, "A"), VAPID_SUBJECT: "mailto:push@example.com" };
  const web = (async (_: unknown, init?: RequestInit) => ((ttl = Number((init!.headers as Record<string, string>).TTL)), new Response(null, { status: 201 }))) as typeof fetch;
  await sendWeb({ id: "1", platform: "web", endpoint: "https://push.example/1", keys: { p256dh: browser.getPublicKey("base64url"), auth: randomBytes(16).toString("base64url") } }, "{}", env, web);
  assert.equal(ttl, 86_400);
});

test("Apple's pass is made once and used again for 40 minutes, also for many phones at the same moment", async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
  const label = ["PRIVATE", "KEY"].join(" "), key = `-----BEGIN ${label}-----\n${Buffer.from(await crypto.subtle.exportKey("pkcs8", pair.privateKey)).toString("base64")}\n-----END ${label}-----`;
  const env: Env = { APNS_KEY_ID: "one", APNS_TEAM_ID: "team", APNS_PRIVATE_KEY: key }, now = 1_800_000_000_000, minute = 60_000;
  const used = new Set<string>();
  const web = (async (_: unknown, init?: RequestInit) => (used.add((init!.headers as Record<string, string>).authorization), new Response(null))) as typeof fetch;
  const notice = { id: "n", kind: "chat", title: "Tea", text: "Hello", url: "/" } as const;
  await Promise.all([1, 2, 3].map((n) => sendApns({ id: `${n}`, platform: "apns", endpoint: `phone${n}`, keys: {} }, notice, env, web, now)));
  assert.equal(used.size, 1);
  const first = await apnsAuthorization(env, now);
  assert.equal(await apnsAuthorization(env, now + 39 * minute), first);
  assert.notEqual(await apnsAuthorization(env, now + 41 * minute), first, "Apple refuses one older than an hour");
  assert.notEqual(await apnsAuthorization({ ...env, APNS_KEY_ID: "two" }, now + 41 * minute), await apnsAuthorization(env, now + 41 * minute), "another key has its own");
});
