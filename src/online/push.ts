// Browser push client (part 4). Saves this browser's subscription in `push_devices`.
// One endpoint belongs to one account, including when people share a browser.
export type PushPreferences = { chat: boolean; bookings: boolean };
export const defaultPushPreferences: PushPreferences = { chat: false, bookings: false };
export const DEFAULT_PUSH_PREFERENCES = defaultPushPreferences;
export type PushClient = {
  auth: { getUser(): Promise<{ data: { user: { id: string } | null } }> };
  from(table: "push_devices"): any;
};
export type PushSupport = { supported: boolean; reason: string };
export function pushSupport(): PushSupport {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return { supported: false, reason: "no-service-worker" };
  if (typeof window === "undefined" || !("PushManager" in window)) return { supported: false, reason: "no-push-manager" };
  if (!("Notification" in window)) return { supported: false, reason: "no-notification" };
  return { supported: true, reason: "ok" };
}
export function pushPermission(): NotificationPermission | "unsupported" {
  if (!pushSupport().supported) return "unsupported";
  return Notification.permission;
}
export async function browserSubscription(): Promise<PushSubscription | null> {
  if (!pushSupport().supported) return null;
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}
export function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const text = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(text);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
const toBase64Url = (key: ArrayBuffer | null): string => {
  if (!key) throw new Error("push subscription has no keys");
  const bytes = new Uint8Array(key);
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const checked = async (call: PromiseLike<{ error?: { message?: string } | null }>): Promise<void> => {
  const result = await call;
  if (result?.error) throw new Error(result.error.message || "could not save push settings");
};
const signedInId = async (db: PushClient): Promise<string> => {
  const user = (await db.auth.getUser()).data.user;
  if (!user) throw new Error("sign in to turn on notifications");
  return user.id;
};
export async function enablePush(db: PushClient, vapidPublicKey: string, prefs: PushPreferences): Promise<"on" | "denied" | "unsupported"> {
  if (!pushSupport().supported) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission === "default") {
    const answer = await Notification.requestPermission();
    if (answer !== "granted") return "denied";
  }
  const person = await signedInId(db);
  const registration = await navigator.serviceWorker.ready;
  const subscription = (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) }));
  await checked(db.from("push_devices").upsert({
    person, platform: "web", endpoint: subscription.endpoint,
    p256dh: toBase64Url(subscription.getKey("p256dh")), auth: toBase64Url(subscription.getKey("auth")),
    chat: prefs.chat, bookings: prefs.bookings,
  }, { onConflict: "endpoint" }));
  return "on";
}
// The remembered endpoint removes the server row even if the browser subscription was cleared.
export async function disablePush(db: PushClient, endpoint?: string): Promise<void> {
  const user = (await db.auth.getUser()).data.user;
  if (!user) throw new Error("Sign in to turn off push messages.");
  const subscription = await browserSubscription(), current = endpoint ?? subscription?.endpoint;
  if (current) await checked(db.from("push_devices").delete().eq("endpoint", current).eq("person", user.id));
  await subscription?.unsubscribe();
}
// This browser stops getting messages, whoever asked for them.
export const quietBrowser = async (): Promise<void> => void (await (await browserSubscription())?.unsubscribe());
export async function savePushPreferences(db: PushClient, prefs: PushPreferences): Promise<void> {
  const person = await signedInId(db);
  await checked(db.from("push_devices").update({ chat: prefs.chat, bookings: prefs.bookings }).eq("person", person));
}
