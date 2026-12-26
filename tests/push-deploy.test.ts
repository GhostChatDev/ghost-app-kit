// The database calls the push function with its own secret and no sign-in token, so a plain deploy must let it in.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { answer, type Env } from "../supabase/functions/push/push.ts";

test("a plain deploy turns the sign-in check off for the push function", () => {
  const section = readFileSync("supabase/config.toml", "utf8").split(/^(?=\[)/m).find((part) => part.startsWith("[functions.push]"));
  assert.match(section ?? "", /^verify_jwt = false$/m);
});

test("without that check the function still refuses everyone who lacks the webhook secret", async () => {
  const env: Env = { SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_ROLE_KEY: "service-key", PUSH_WEBHOOK_SECRET: "hook-secret" };
  const never = (async () => { throw new Error("must not be called"); }) as typeof fetch;
  const body = JSON.stringify({ type: "INSERT", record: { id: "1", kind: "chat", title: "Tea", text: "Hello", url: "/" } });
  for (const headers of [{}, { "x-webhook-secret": "" }, { "x-webhook-secret": "guess" }, { Authorization: "Bearer service-key" }] as Record<string, string>[]) {
    assert.equal((await answer(new Request("https://fn.example", { method: "POST", headers, body }), env, never)).status, 401);
  }
  for (const secret of [undefined, "", "  "]) {
    const unset = await answer(new Request("https://fn.example", { method: "POST", headers: { "x-webhook-secret": secret ?? "" }, body }), { ...env, PUSH_WEBHOOK_SECRET: secret }, never);
    assert.equal(unset.status, 503, "not set up: nobody gets in");
  }
});
