import { test } from "node:test";
import assert from "node:assert/strict";
import { registerNativePush, disableNativePush, type PushPlugin } from "../src/online/native-push.ts";

const plugin = (receive = "granted", token = "device-token"): PushPlugin => ({
  requestPermissions: async () => ({ receive }),
  register: async () => undefined,
  addListener: async (_name, fn) => { queueMicrotask(() => fn({ value: token })); return { remove: async () => undefined }; },
});
const db = (fail = false) => {
  const calls: unknown[] = [];
  const chain = { eq: (key: string, value: unknown) => (calls.push(["eq", key, value]), chain), then: (resolve: (x: unknown) => void) => resolve({ error: fail ? { message: "save failed" } : null }) };
  return { calls, client: { auth: { getUser: async () => ({ data: { user: { id: "person-1" } } }) }, from: (table: string) => (calls.push(["from", table]), { upsert: (row: unknown, options: unknown) => (calls.push(["upsert", row, options]), Promise.resolve({ error: fail ? { message: "save failed" } : null })), delete: () => chain }) } };
};

test("native push saves an iPhone token as APNs with this device's choices", async () => {
  const { calls, client } = db();
  assert.equal(await registerNativePush(plugin(), "ios", client, { chat: true, bookings: false }), "apns");
  const saved = calls.find((x) => Array.isArray(x) && x[0] === "upsert") as unknown[];
  assert.deepEqual(saved[1], { person: "person-1", platform: "apns", endpoint: "device-token", chat: true, bookings: false });
  assert.deepEqual(saved[2], { onConflict: "person,platform,endpoint" });
});

test("native push maps Android to FCM and refuses denied permission before saving", async () => {
  const android = db();
  assert.equal(await registerNativePush(plugin(), "android", android.client, { chat: false, bookings: true }), "fcm");
  await assert.rejects(registerNativePush(plugin("denied"), "android", android.client, { chat: true, bookings: true }), /does not allow/);
  assert.equal(android.calls.filter((x) => Array.isArray(x) && x[0] === "upsert").length, 1);
  await assert.rejects(registerNativePush(plugin(), "android", db(true).client, { chat: true, bookings: true }), /save failed/);
});

test("turning native push off removes only this person's native device rows", async () => {
  const { calls, client } = db();
  await disableNativePush("android", client);
  assert.deepEqual(calls, [["from", "push_devices"], ["eq", "person", "person-1"], ["eq", "platform", "fcm"]]);
});
