// What people read when something about their account isn't right: what happened, and what to do.
export type Entry = { email: string; password: string };
export function accountProblems(e: Partial<Entry>): Partial<Entry> {
  const p: Partial<Entry> = {};
  if (e.email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.email.trim())) p.email = "Write your full email, like sam@example.com.";
  if (e.password !== undefined && e.password.length < 8) p.password = "Use at least 8 characters. Three words you remember work well.";
  return p;
}
const WHY: Record<string, string> = {
  invalid_credentials: "That email and password don't go together. Try again, or press “Forgot password”.",
  email_not_confirmed: "Open the email we sent you and press the link first. Then sign in.",
  user_already_exists: "There is already an account with this email. Sign in instead.",
  email_exists: "There is already an account with this email. Sign in instead.",
  weak_password: "That password is too easy to guess. Make it longer.",
  same_password: "That is the password you had. Choose another one.",
  email_address_invalid: "This email address isn't accepted. Check it, or use another one.",
  otp_expired: "This link is too old or was used already. Press “Forgot password” to get a new one.",
  signup_disabled: "New accounts are closed at the moment.",
  over_email_send_rate_limit: "Too many emails were sent. Wait an hour and try again.",
  over_request_rate_limit: "Too many tries. Wait a few minutes and try again.",
  email_address_not_authorized: "The email couldn't be sent. The owner of this app still has to set up its email (ONLINE.md, step 5).",
  offline: "There's no connection. Check it and try again.",
  half_deleted: "Your account is still here, but some of its photos may already be deleted. Press “Delete my account” again to finish.",
  P0002: "There is no room with this code. Ask for the invite again.",
  banned: "You can't join this room.",
  no_message: "That message is no longer there.",
  PGRST205: "Chat isn't set up yet. The owner of this app still has to run supabase/chat.sql and supabase/chat-safety.sql (ONLINE.md).",
  unsaved: "Not everything is saved to your account yet, so nothing was removed. Check your connection and try again.",
};
export const sayWhy = (code: string) => WHY[code] ?? "Something went wrong and nothing was changed. Try again in a minute.";

// Everything in a website can be read by its visitors: only the public key may be in it. "" means it is fine.
export function wrongKey(key: string): string {
  let role = "";
  try {
    role = String(JSON.parse(atob((key.split(".")[1] ?? "").replace(/-/g, "+").replace(/_/g, "/"))).role ?? "");
  } catch { /* not that kind of key */ }
  return key.startsWith("sb_secret_") || role === "service_role" ? "VITE_SUPABASE_KEY holds a secret key. Everyone who visits could read it and open your whole database. Use the publishable key (sb_publishable_...), and make a new secret key if this one was ever online." : "";
}
