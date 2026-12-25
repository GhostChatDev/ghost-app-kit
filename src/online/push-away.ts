import type { Box } from "./sync.ts";

// One push job at a time: a switch that is still saving is finished before signing out looks at what it saved.
let last: Promise<unknown> = Promise.resolve();
export function inTurn<T>(job: () => Promise<T>): Promise<T> {
  const now = last.then(job, job);
  last = now.catch(() => undefined);
  return now;
}
// Push choices belong to one person on one device. Signing out ends them, so the next person never sees someone else's messages.
export const PUSH_KEY = "push:v1";
export type Saved = { owner?: string; chat: boolean; bookings: boolean; endpoint?: string };
export function revivePush(raw: unknown): Saved {
  const v = (raw && typeof raw === "object" ? raw : {}) as Partial<Saved>, words = (x: unknown) => (typeof x === "string" && x ? x : undefined);
  return { owner: words(v.owner), chat: Boolean(v.chat), bookings: Boolean(v.bookings), endpoint: words(v.endpoint) };
}
export function choicesOf(raw: unknown, who: string | undefined) {
  const { owner, chat, bookings, endpoint } = revivePush(raw);
  return who && owner === who ? { chat, bookings, endpoint } : { chat: false, bookings: false, endpoint: undefined };
}

// `row` takes this device out of the database (only its owner may); `quiet` makes the device itself stop, and gives
// false when it can't be sure it did (Android doesn't say). One certain answer is enough: a stopped device's row is removed the next time something is sent. `keep`: this person's own choices stay.
export async function stopPush(box: Box, device: { row?: (endpoint: string) => Promise<void>; quiet: () => Promise<boolean | void> }, keep?: string) {
  let saved: Saved;
  try { saved = revivePush(JSON.parse(box.getItem(PUSH_KEY) ?? "null")); } catch { saved = revivePush(null); }
  if (!saved.endpoint || (keep && saved.owner === keep)) return;
  let done = false;
  if (device.row) await device.row(saved.endpoint).then(() => (done = true), () => undefined);
  await device.quiet().then((sure) => (done ||= sure !== false), () => undefined);
  if (!done) throw new Error("push_still_on");
  box.removeItem(PUSH_KEY);
}
