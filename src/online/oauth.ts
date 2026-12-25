import { callbackError } from "./words.ts";

export type Provider = "google" | "apple";

export type AuthCallback =
  | { kind: "none" }
  | { kind: "error"; code: string }
  | { kind: "tokens"; access_token: string; refresh_token: string }
  | { kind: "code"; code: string };

const SAFE_URL = /^https:\/\//i;
const cleanScheme = (s: string) => s.trim().toLowerCase().replace(/:\/.*$/, "").replace(/:$/, "");

export function providerLabel(provider: Provider): string {
  return provider === "google" ? "Continue with Google" : "Continue with Apple";
}

export function isAuthCallbackUrl(href: string, phoneScheme = ""): boolean {
  const s = cleanScheme(phoneScheme);
  if (s && href.toLowerCase().startsWith(`${s}://auth-callback`)) return true;
  return Boolean(callbackError(href)) || /[?&#](access_token|refresh_token|code)=/.test(href);
}

export function parseAuthCallback(href: string): AuthCallback {
  const err = callbackError(href);
  if (err) return { kind: "error", code: err };
  let u: URL;
  try { u = new URL(href); } catch { return { kind: "none" }; }
  const hash = new URLSearchParams(u.hash.replace(/^#/, ""));
  const access_token = (hash.get("access_token") ?? "").trim();
  const refresh_token = (hash.get("refresh_token") ?? "").trim();
  if (access_token && refresh_token) return { kind: "tokens", access_token, refresh_token };
  const code = (u.searchParams.get("code") ?? "").trim();
  if (code) return { kind: "code", code };
  return { kind: "none" };
}

export function oauthErrorCode(err: { code?: string; name?: string; message?: string }): string {
  const raw = `${err.code ?? ""} ${err.message ?? ""}`;
  if (err.name === "AuthRetryableFetchError" || /fetch|network|load failed/i.test(err.message ?? "")) return "offline";
  if (/provider.*(not enabled|disabled)/i.test(raw)) return "provider_disabled";
  if (/cancel|access_denied/i.test(raw)) return "auth_cancelled";
  if (/already.*(linked|exists)|different.*user|identity.*already/i.test(raw)) return "identity_already_exists";
  if (/email.*(exists|conflict|not verified|unverified)/i.test(raw)) return "email_conflict";
  return err.code || "oauth_failed";
}

export async function startOAuth({
  provider,
  phone,
  scheme,
  redirectTo,
  authorize,
  openUrl,
}: {
  provider: Provider;
  phone: boolean;
  scheme: string;
  redirectTo: string;
  authorize: (p: Provider, opts: { redirectTo: string; skipBrowserRedirect: boolean }) => Promise<{ url?: string | null; error?: { code?: string; name?: string; message?: string } | null }>;
  openUrl: (url: string) => Promise<void>;
}): Promise<void> {
  if (phone && !cleanScheme(scheme)) throw new Error("phone_redirect_missing");
  const r = await authorize(provider, { redirectTo, skipBrowserRedirect: phone });
  if (r.error) throw new Error(oauthErrorCode(r.error));
  if (!phone) return;
  if (!r.url || !SAFE_URL.test(r.url)) throw new Error("oauth_failed");
  await openUrl(r.url);
}

export async function finishOAuth({
  href,
  setSession,
  exchangeCode,
}: {
  href: string;
  setSession: (t: { access_token: string; refresh_token: string }) => Promise<void>;
  exchangeCode: (code: string) => Promise<void>;
}): Promise<void> {
  const parsed = parseAuthCallback(href);
  if (parsed.kind === "error") throw new Error(parsed.code);
  if (parsed.kind === "tokens") return setSession({ access_token: parsed.access_token, refresh_token: parsed.refresh_token });
  if (parsed.kind === "code") return exchangeCode(parsed.code);
  throw new Error("bad_oauth_callback");
}

// Removes OAuth error params from the address bar while keeping valid hash routes (like #/admin).
export function stripAuthErrorUrl(href: string): string {
  try {
    const u = new URL(href);
    for (const k of ["error", "error_code", "error_description"]) u.searchParams.delete(k);
    const keepHash = u.hash.startsWith("#/") ? u.hash : "";
    return `${u.pathname}${u.search}${keepHash}`;
  } catch {
    return "/";
  }
}
