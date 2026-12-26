// npm run push-setup: one command sets up the web push sender. Supabase's tool is a stand-in here.
import assert from "node:assert/strict";
import { createECDH } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { forShell, setup, type Run } from "../scripts/push-setup.ts";

test("on Windows a file path with a space stays in one piece", () => {
  const path = "C:\\Users\\Alex Smith\\AppData\\Local\\Temp\\push-setup-1\\secrets.env";
  assert.deepEqual(forShell(["secrets", "set", "--env-file", path], "win32"), ["secrets", "set", "--env-file", `"${path}"`]);
  assert.deepEqual(forShell(["--env-file", path], "darwin"), ["--env-file", path]); // no shell there: quotes would be part of the name
});

const project = (env: string) => {
  const dir = mkdtempSync(join(tmpdir(), "push-"));
  writeFileSync(join(dir, ".env.local"), env);
  return dir;
};
const ENV = "VITE_SUPABASE_URL=https://abcdefgh.supabase.co\nVITE_SUPABASE_KEY=sb_publishable_example\n";

function standIn(failOn = "") {
  const calls: { args: string[]; file: string; path: string }[] = [], said: string[] = [];
  const run: Run = (args) => {
    const path = args.find((_, i) => args[i - 1] === "--env-file" || args[i - 1] === "--file") ?? "";
    const file = path ? readFileSync(path, "utf8") : "";
    calls.push({ args, file, path });
    const failed = Boolean(failOn) && args.join(" ").startsWith(failOn);
    return { ok: !failed, output: failed ? `it broke near ${file}` : "done" };
  };
  return { calls, said, run, log: (t: string) => void said.push(t) };
}

test("sets the secrets, deploys, fills the Vault and keeps only the public key in the project", () => {
  const dir = project(ENV), s = standIn();
  assert.equal(setup({ dir, email: "alex@example.com", run: s.run, log: s.log }), true);
  assert.deepEqual(s.calls.map((c) => c.args.slice(0, 2).join(" ")), ["secrets set", "functions deploy", "db query"]);
  for (const c of s.calls) assert.ok(c.args.includes("--remote=abcdefgh"), c.args.join(" "));
  assert.ok(s.calls[1].args.includes("--no-verify-jwt"));

  const secrets = Object.fromEntries(s.calls[0].file.trim().split("\n").map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
  assert.equal(secrets.VAPID_SUBJECT, "mailto:alex@example.com");
  const pair = createECDH("prime256v1");
  pair.setPrivateKey(Buffer.from(secrets.VAPID_PRIVATE_KEY, "base64url"));
  assert.equal(pair.getPublicKey("base64url"), secrets.VAPID_PUBLIC_KEY);
  assert.equal(Buffer.from(secrets.VAPID_PRIVATE_KEY, "base64url").length, 32);
  assert.ok(secrets.PUSH_WEBHOOK_SECRET.length >= 32);
  assert.ok(s.calls[2].file.includes("https://abcdefgh.supabase.co/functions/v1/push"));
  assert.ok(s.calls[2].file.includes(secrets.PUSH_WEBHOOK_SECRET));

  assert.equal(readFileSync(join(dir, ".env.local"), "utf8"), `${ENV}VITE_PUSH_PUBLIC_KEY=${secrets.VAPID_PUBLIC_KEY}\n`);
  // Secrets are never printed, never on a command line, and the temporary files are gone.
  const shown = s.said.join("\n") + s.calls.map((c) => c.args.join(" ")).join("\n");
  for (const hidden of [secrets.VAPID_PRIVATE_KEY, secrets.PUSH_WEBHOOK_SECRET]) assert.ok(!shown.includes(hidden));
  for (const c of s.calls) if (c.path) assert.equal(existsSync(c.path), false);
});

test("a failed step stops, hides the secrets and leaves .env.local alone", () => {
  const dir = project(ENV), s = standIn("db query");
  assert.equal(setup({ dir, email: "alex@example.com", run: s.run, log: s.log }), false);
  assert.equal(readFileSync(join(dir, ".env.local"), "utf8"), ENV);
  const secret = s.calls[2].file.match(/'([A-Za-z0-9_-]{40,})'/)![1];
  assert.ok(s.said.join("\n").includes("it broke"));
  assert.ok(!s.said.join("\n").includes(secret));
});

test("does nothing without an email, a project, or when push is already set up", () => {
  for (const [env, email] of [[ENV, ""], ["", "alex@example.com"], [`${ENV}VITE_PUSH_PUBLIC_KEY=abc\n`, "alex@example.com"]]) {
    const dir = project(env), s = standIn();
    assert.equal(setup({ dir, email, run: s.run, log: s.log }), false);
    assert.equal(s.calls.length, 0);
    assert.equal(readFileSync(join(dir, ".env.local"), "utf8"), env);
  }
});
