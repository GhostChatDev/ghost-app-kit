// Browser push client (part 4). Saves this browser's push subscription in
// `push_devices`, one row per person + platform + endpoint. The server sender
// (supabase/functions/push) reads those rows. Deliberately does NOT import
// service.ts: the caller passes its Supabase client in as a PushClient, so
// there is no import cycle and this file stays easy to test with a fake client.

export type PushPreferences = { chat: boolean; bookings: boolean };

// The default: both kinds on.
export const defaultPushPreferences: PushPreferences = { chat: false, bookings: false };
export const DEFAULT_PUSH_PREFERENCES = defaultPushPreferences;

// The least this file needs from the signed-in client (the real Supabase
// client satisfies this shape).
export type PushClient = {
  auth: {
    getUser(): Promise<{ data: { user: { id: string } | null } }>;
  };
  from(table: "push_devices"): any;
};

export type PushSupport = { supported: boolean; reason: string };

// Can this browser do push at all? `reason` is a short code for the screen to
// turn into plain words: "ok", "no-service-worker", "no-push-manager" or
// "no-notification".
export function pushSupport(): PushSupport {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return { supported: false, reason: "no-service-worker" };
  if (typeof window === "undefined" || !("PushManager" in window)) return { supported: false, reason: "no-push-manager" };
  if (!("Notification" in window)) return { supported: false, reason: "no-notification" };
  return { supported: true, reason: "ok" };
}

// "granted" | "denied" | "default" on a supporting browser, "unsupported" else.
export function pushPermission(): NotificationPermission | "unsupported" {
  if (!pushSupport().supported) return "unsupported";
  return Notification.permission;
}

// This browser's current subscription, or null when there is none (or push
// is not supported here).
export async function browserSubscription(): Promise<PushSubscription | null> {
  if (!pushSupport().supported) return null;
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

// Base64url (the VAPID public key) -> bytes the subscribe call expects.
export function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const text = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(text);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

// Subscription key bytes -> base64url text for the database row.
const toBase64Url = (key: ArrayBuffer | null): string => {
  if (!key) throw new Error("push subscription has no keys");
  const bytes = new Uint8Array(key);
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

// A database call that came back with an error: say so instead of pretending.
const checked = async (call: PromiseLike<{ error?: { message?: string } | null }>): Promise<void> => {
  const result = await call;
  if (result?.error) throw new Error(result.error.message || "could not save push settings");
};

const signedInId = async (db: PushClient): Promise<string> => {
  const user = (await db.auth.getUser()).data.user;
  if (!user) throw new Error("sign in to turn on notifications");
  return user.id;
};

// Turns push on for this browser and saves the row the server sends to.
// "on" = saved. "denied" = the person said no (now or before). "unsupported"
// = this browser cannot do push. Throws only when signed out or saving fails.
export async function enablePush(db: PushClient, vapidPublicKey: string, prefs: PushPreferences): Promise<"on" | "denied" | "unsupported"> {
  if (!pushSupport().supported) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  if (Notification.permission === "default") {
    const answer = await Notification.requestPermission();
    if (answer !== "granted") return "denied";
  }
  const person = await signedInId(db);
  const registration = await navigator.serviceWorker.ready;
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) }));
  await checked(
    db.from("push_devices").upsert(
      {
        person,
        platform: "web",
        endpoint: subscription.endpoint,
        p256dh: toBase64Url(subscription.getKey("p256dh")),
        auth: toBase64Url(subscription.getKey("auth")),
        chat: prefs.chat,
        bookings: prefs.bookings,
      },
      { onConflict: "endpoint" },
    ),
  );
  return "on";
}

// Turns push off for this browser: removes its server-side registration even when
// the browser subscription was already cleared, then drops the subscription itself.
export async function disablePush(db: PushClient, endpoint?: string): Promise<void> {
  const user = (await db.auth.getUser()).data.user;
  if (!user) throw new Error("Sign in to turn off push messages.");
  const subscription = await browserSubscription(), current = endpoint ?? subscription?.endpoint;
  if (current) await checked(db.from("push_devices").delete().eq("endpoint", current).eq("person", user.id));
  await subscription?.unsubscribe();
}

// Saves the chat/bookings choices on this person's device rows.
export async function savePushPreferences(db: PushClient, prefs: PushPreferences): Promise<void> {
  const person = await signedInId(db);
  await checked(db.from("push_devices").update({ chat: prefs.chat, bookings: prefs.bookings }).eq("person", person));
}
