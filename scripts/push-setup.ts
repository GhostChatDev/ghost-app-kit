// npm run push-setup -- you@example.com : sets up the web push sender in your Supabase project (ONLINE.md).
// Run `npx supabase@3.8.0 login` once first. New secrets are made here and never printed; only the public key is
// written to .env.local. Android and iPhone need their own Firebase and Apple keys: not done here.
import { spawnSync } from "node:child_process";
import { createECDH, randomBytes } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export type Run = (args: string[]) => { ok: boolean; output: string };
type Options = { dir: string; email: string; run: Run; log: (text: string) => void; fresh?: boolean };

const setting = (env: string, name: string) => env.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1].trim().replace(/^["']|["']$/g, "") ?? "";

export function setup({ dir, email, run, log, fresh = false }: Options): boolean {
  const stop = (text: string) => { log(text); return false; };
  const envFile = join(dir, ".env.local");
  const env = existsSync(envFile) ? readFileSync(envFile, "utf8") : "";
  const ref = setting(env, "VITE_SUPABASE_URL").match(/^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/)?.[1];
  if (!/^[^\s@'"]+@[^\s@'"]+\.[^\s@'"]+$/.test(email)) return stop("Add your contact email: npm run push-setup -- you@example.com");
  if (!ref) return stop("VITE_SUPABASE_URL in .env.local must be your project's address, like https://abc.supabase.co (ONLINE.md).");
  if (setting(env, "VITE_PUSH_PUBLIC_KEY") && !fresh) return stop("Push is already set up (.env.local has VITE_PUSH_PUBLIC_KEY). To make new keys, add --new: every device then has to switch messages on again.");

  const pair = createECDH("prime256v1");
  pair.generateKeys();
  const publicKey = pair.getPublicKey("base64url");
  // A private key can start with zero bytes, which Node leaves off: it must be 32 bytes.
  const raw = pair.getPrivateKey();
  const privateKey = Buffer.concat([Buffer.alloc(32 - raw.length), raw]).toString("base64url");
  const secret = randomBytes(32).toString("base64url");
  const vault = (name: string, value: string) => `  select id into found from vault.secrets where name = '${name}';
  if found is null then perform vault.create_secret('${value}', '${name}');
  else perform vault.update_secret(found, '${value}'); end if;`;

  const temp = mkdtempSync(join(tmpdir(), "push-setup-"));
  try {
    const secrets = join(temp, "secrets.env"), sql = join(temp, "vault.sql");
    writeFileSync(secrets, `PUSH_WEBHOOK_SECRET=${secret}\nVAPID_PUBLIC_KEY=${publicKey}\nVAPID_PRIVATE_KEY=${privateKey}\nVAPID_SUBJECT=mailto:${email}\n`, { mode: 0o600 });
    writeFileSync(sql, `create extension if not exists pg_net;\ndo $$ declare found uuid; begin\n${vault("push_webhook_url", `https://${ref}.supabase.co/functions/v1/push`)}\n${vault("push_webhook_secret", secret)}\nend $$;\n`, { mode: 0o600 });
    const steps: [string, string[]][] = [
      ["Saving the sender's secrets", ["secrets", "set", "--env-file", secrets, `--remote=${ref}`]],
      ["Putting the sender online", ["functions", "deploy", "push", "--no-verify-jwt", "--use-api", `--remote=${ref}`]],
      ["Connecting the database to the sender", ["db", "query", "--file", sql, `--remote=${ref}`, "--yes"]],
    ];
    for (const [what, args] of steps) {
      log(`${what}...`);
      const done = run(args);
      if (!done.ok) {
        const safe = [secret, privateKey].reduce((text, hidden) => text.replaceAll(hidden, "(hidden)"), done.output);
        return stop(`${safe.trim()}\n\nSTOPPED while: ${what.toLowerCase()}. Signed in? Run: npx supabase@3.8.0 login. Then run this again.`);
      }
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  const kept = env.replace(/^VITE_PUSH_PUBLIC_KEY=.*\n?/m, "");
  writeFileSync(envFile, `${kept}${kept && !kept.endsWith("\n") ? "\n" : ""}VITE_PUSH_PUBLIC_KEY=${publicKey}\n`);
  log("Done. Stop the app (Control + C), run `npm run dev` again, then switch messages on in Settings.\nOn a live website, also add VITE_PUSH_PUBLIC_KEY from .env.local to your host's settings.");
  return true;
}

// Windows needs a shell to start npx, and the shell splits a path at its spaces unless it is quoted.
export const forShell = (args: string[], platform: string) => (platform === "win32" ? args.map((a) => (/[\s&()^|<>]/.test(a) ? `"${a}"` : a)) : args);

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const run: Run = (args) => {
    const done = spawnSync("npx", ["-y", "supabase@3.8.0", ...forShell(args, process.platform)], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], shell: process.platform === "win32" });
    return { ok: done.status === 0, output: `${done.stdout ?? ""}${done.stderr ?? ""}${done.error?.message ?? ""}` };
  };
  const words = process.argv.slice(2);
  process.exitCode = setup({ dir: process.cwd(), email: words.find((w) => !w.startsWith("--")) ?? "", run, log: console.log, fresh: words.includes("--new") }) ? 0 : 1;
}
