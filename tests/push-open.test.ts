// Tapping a notice opens the right place, also when the site lives in a folder (GitHub Pages).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { roomIn } from "../src/templates/chat/logic.ts";
import { START, book, isNew } from "../src/templates/booking/logic.ts";

function worker(scope: string, open: string[] = [], stuck = false) {
  const on: Record<string, (e: unknown) => void> = {}, went: string[] = [];
  const windows = open.map((url) => ({ url, focus: async () => undefined, navigate: async (to: string) => { if (stuck) throw new Error("not mine"); went.push(`moved ${url} to ${to}`); } }));
  const self = { addEventListener: (n: string, f: (e: unknown) => void) => (on[n] = f), registration: { scope }, clients: { matchAll: async () => windows, openWindow: async (to: string) => void went.push(`opened ${to}`) } };
  runInNewContext(readFileSync("public/sw.js", "utf8"), { self, location: new URL(scope), URL, caches: {} });
  return async (url: unknown) => { let done: Promise<unknown> = Promise.resolve(); on.notificationclick({ notification: { close() {}, data: { url } }, waitUntil: (p: Promise<unknown>) => (done = p) }); await done; return went; };
}

test("a notice opens inside the site's own folder", async () => {
  assert.deepEqual(await worker("https://me.example/")("/#/rooms/7"), ["opened https://me.example/#/rooms/7"]);
  assert.deepEqual(await worker("https://me.example/tea/")("/#/rooms/7"), ["opened https://me.example/tea/#/rooms/7"]);
  assert.deepEqual(await worker("https://me.example/tea/", ["https://me.example/other/"])("/"), ["opened https://me.example/tea/"], "another site on the same address is left alone");
  assert.deepEqual(await worker("https://me.example/tea/", ["https://me.example/tea/#/"])("/#/rooms/7"), ["moved https://me.example/tea/#/ to https://me.example/tea/#/rooms/7"]);
  assert.deepEqual(await worker("https://me.example/", ["https://me.example/"], true)("/"), ["opened https://me.example/"], "a window it can't move: a new one");
});

test("a notice never opens another website", async () => {
  for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", 5]) for (const w of await worker("https://me.example/tea/")(bad)) assert.match(w, /^opened https:\/\/me\.example\//, String(bad));
});

test("the chat screen knows the room in a notice's address", () => {
  const id = "0b8f8c1e-7f5c-4a55-9a51-2b6a0c9d1e2f";
  assert.equal(roomIn(`#/rooms/${id}`), id);
  for (const no of ["", "#/rooms/", "#/rooms/../x", "#/kit", `#/rooms/${id}/more`]) assert.equal(roomIn(no), "");
});

test("only a booking that wasn't there yet is a new one", () => {
  const b = { id: "1", who: "Kim", phone: "", service: "short", day: "2027-01-04", start: 600, minutes: 30, note: "" };
  assert.equal(isNew(START, b), true);
  assert.equal(isNew(book(START, b), { ...b, start: 660 }), false);
});
