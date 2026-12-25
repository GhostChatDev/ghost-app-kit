// Signing out on a shared device: the next person never sees the first person's messages.
import { test } from "node:test";
import assert from "node:assert/strict";
import { PUSH_KEY, choicesOf, stopPush } from "../src/online/push-away.ts";

const box = (saved?: unknown) => {
  const m = new Map<string, string>(saved ? [[PUSH_KEY, JSON.stringify(saved)]] : []);
  return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};
const ann = { owner: "ann", chat: true, bookings: false, endpoint: "https://push.example/1" };
const device = (fail: { row?: boolean; quiet?: boolean } = {}) => {
  const did: string[] = [];
  return { did, row: async (e: string) => { did.push(`row ${e}`); if (fail.row) throw new Error("offline"); }, quiet: async () => { did.push("quiet"); if (fail.quiet) throw new Error("no"); } };
};

test("signing out takes this device's row, stops the device and forgets the choices", async () => {
  const b = box(ann), d = device();
  await stopPush(b, d);
  assert.deepEqual(d.did, ["row https://push.example/1", "quiet"]);
  assert.equal(b.m.size, 0);
});

test("nobody turned push on here: nothing is asked of the server or the device", async () => {
  const d = device();
  await stopPush(box(), d);
  await stopPush(box({ owner: "ann", chat: false, bookings: false }), d);
  assert.deepEqual(d.did, []);
});

test("the server can't be reached: the device itself still stops, and signing out goes on", async () => {
  const b = box(ann), d = device({ row: true });
  await stopPush(b, d);
  assert.deepEqual(d.did, ["row https://push.example/1", "quiet"]);
  assert.equal(b.m.size, 0);
});

test("neither works: signing out says so and keeps the note, so it can be tried again", async () => {
  const b = box(ann);
  await assert.rejects(stopPush(b, device({ row: true, quiet: true })), /push_still_on/);
  assert.equal(b.m.size, 1);
});

test("the row is gone but the device can't be stopped: that is enough", async () => {
  const b = box(ann);
  await stopPush(b, device({ quiet: true }));
  assert.equal(b.m.size, 0);
});

test("choices belong to the account that made them; someone else starts with everything off", () => {
  assert.deepEqual(choicesOf(ann, "ann"), { chat: true, bookings: false, endpoint: "https://push.example/1" });
  assert.deepEqual(choicesOf(ann, "bob"), { chat: false, bookings: false, endpoint: undefined });
  assert.deepEqual(choicesOf(ann, undefined), { chat: false, bookings: false, endpoint: undefined });
  assert.deepEqual(choicesOf({ chat: true }, "ann"), { chat: false, bookings: false, endpoint: undefined }, "saved before accounts were kept apart");
});

test("another person signed in without a sign-out: the first one's push on this device is stopped, their own is left", async () => {
  const b = box(ann), d = device();
  await stopPush(b, d, "ann");
  assert.deepEqual(d.did, []);
  await stopPush(b, { quiet: d.quiet }, "bob");
  assert.deepEqual(d.did, ["quiet"]);
  assert.equal(b.m.size, 0);
});
