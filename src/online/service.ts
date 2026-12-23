import { createClient, type User } from "@supabase/supabase-js";
import type { Saves } from "./sync.ts";
import { ONLINE } from "./config.ts";

// The only file that knows which service is used. Another service? Write these same functions for it.
export type Person = { id: string; email: string; name: string };
export type Service = {
  watch(on: (who: Person | null, what: "" | "new-password") => void): void;
  signUp(email: string, password: string, name: string): Promise<"in" | "mail">;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  forgot(email: string): Promise<void>;
  setPassword(password: string): Promise<void>;
  rename(name: string): Promise<void>;
  remove(): Promise<void>;
  saves: (owner: string) => Saves;
};
// Every problem leaves here as a short code; words.ts turns it into a sentence.
export class Trouble extends Error {}
type Err = { code?: string; status?: number; name?: string; message?: string } | null;
const ok = <T extends { error: Err }>(r: T): T => {
  if (!r.error) return r;
  const net = r.error.name === "AuthRetryableFetchError" || /fetch|network|load failed/i.test(r.error.message ?? "");
  throw new Trouble(net ? "offline" : (r.error.code ?? "unknown"));
};

export function connect(): Service {
  const db = createClient(ONLINE.url, ONLINE.key, { auth: { storageKey: "account", flowType: "implicit" }, db: { retry: false } }); // account.ts tries again by itself
  const person = (u?: User | null): Person | null => (u ? { id: u.id, email: u.email ?? "", name: String(u.user_metadata?.name ?? "") } : null);
  const home = location.origin + import.meta.env.BASE_URL;
  return {
    watch: (on) => void db.auth.onAuthStateChange((event, s) => on(person(s?.user), event === "PASSWORD_RECOVERY" ? "new-password" : "")),
    signUp: async (email, password, name) => (ok(await db.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: home } })).data.session ? "in" : "mail"),
    signIn: async (email, password) => void ok(await db.auth.signInWithPassword({ email, password })),
    signOut: async () => void ok(await db.auth.signOut({ scope: "local" })),
    forgot: async (email) => void ok(await db.auth.resetPasswordForEmail(email, { redirectTo: home })),
    setPassword: async (password) => void ok(await db.auth.updateUser({ password })),
    rename: async (name) => void ok(await db.auth.updateUser({ data: { name } })),
    remove: async () => { ok(await db.rpc("delete_me")); await db.auth.signOut({ scope: "local" }); },
    saves: (owner) => ({
      get: async (app) => ok(await db.from("saves").select("data, rev").eq("owner", owner).eq("app", app).maybeSingle()).data,
      add: async (app, data) => { const r = await db.from("saves").insert({ app, data }); return r.error?.code === "23505" ? false : (ok(r), true); },
      set: async (app, data, rev) => ok(await db.from("saves").update({ data, rev: rev + 1 }).eq("owner", owner).eq("app", app).eq("rev", rev).select("rev")).data!.length > 0,
    }),
  };
}
