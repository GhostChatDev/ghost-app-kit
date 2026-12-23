import { isPhone } from "../lib/where.ts";
import { wrongKey } from "./words.ts";

// Filled in from .env.local or your host's settings (ONLINE.md). Empty: the app keeps everything on the device, as before.
const env = import.meta.env;
const url = (env.VITE_SUPABASE_URL ?? "").trim().replace(/\/+$/, ""), key = (env.VITE_SUPABASE_KEY ?? "").trim();
export const ONLINE = { url, key, form: (env.VITE_FORM_URL ?? "").trim(), pay: isPhone ? "" : (env.VITE_PAY_URL ?? "").trim() }; // your payment server only answers your website;
export const hasAccounts = Boolean(url && key && !wrongKey(key));
