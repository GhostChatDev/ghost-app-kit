// The small part of Capacitor's push plugin this kit needs. The real plugin is injected,
// so registration and failures can be tested without a phone or a real push account.
export type PushPlugin = {
  requestPermissions(): Promise<{ receive: string }>;
  register(): Promise<void>;
  addListener(name: "registration", fn: (event: { value: string }) => void): Promise<{ remove(): Promise<void> }>;
};
export type PushPlatform = "ios" | "android" | "web";
export type PushDb = {
  auth: { getUser(): Promise<{ data: { user: { id: string } | null } }> };
  from(table: "push_devices"): any;
};

const personOf = async (db: PushDb) => {
  const person = (await db.auth.getUser()).data.user;
  if (!person) throw new Error("Sign in to turn on push messages.");
  return person.id;
};
const checked = async (call: PromiseLike<{ error?: { message?: string } | null }>) => {
  const result = await call;
  if (result?.error) throw new Error(result.error.message || "Could not save push messages.");
};

// A new token can arrive when the phone rotates it. Keep only the current one.
export async function registerNativePush(plugin: PushPlugin, platform: PushPlatform, db: PushDb, prefs: { chat: boolean; bookings: boolean }): Promise<"fcm" | "apns"> {
  const permission = await plugin.requestPermissions();
  if (permission.receive !== "granted") throw new Error("This phone does not allow push messages. You can change that in its settings.");
  const person = await personOf(db), kind = platform === "ios" ? "apns" : "fcm";
  const token = new Promise<string>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("The phone did not return a push registration. Check its push setup and try again.")), 15_000);
    void plugin.addListener("registration", ({ value }) => { clearTimeout(timeout); resolve(value); }).catch((e) => { clearTimeout(timeout); reject(e); });
  });
  await plugin.register();
  const endpoint = await token;
  if (!endpoint) throw new Error("The phone returned an empty push registration.");
  await checked(db.from("push_devices").upsert({ person, platform: kind, endpoint, chat: prefs.chat, bookings: prefs.bookings }, { onConflict: "person,platform,endpoint" }));
  return kind;
}

export async function disableNativePush(platform: PushPlatform, db: PushDb): Promise<void> {
  const person = await personOf(db), kind = platform === "ios" ? "apns" : "fcm";
  await checked(db.from("push_devices").delete().eq("person", person).eq("platform", kind));
}
