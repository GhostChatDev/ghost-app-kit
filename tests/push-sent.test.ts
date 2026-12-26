// A notice holds someone's words: it goes once it is sent, and stays while it may still need sending again.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { answer, type Env } from "../supabase/functions/push/push.ts";

const person = "00000000-0000-0000-0000-00000000000a";
test("a sent notice is deleted at once; one that failed somewhere stays and can be sent again", async () => {
  const db = new PGlite();
  // As on Supabase: the service role passes row security, but has only the grants the files give it.
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth;
    grant usage on schema public, auth to anon, authenticated, service_role;
    create table auth.users (id uuid primary key); insert into auth.users values ('${person}');
    create function auth.uid() returns uuid language sql stable as $$ select '${person}'::uuid $$;`);
  for (const f of ["setup", "push", "push"]) await db.exec(readFileSync(`supabase/${f}.sql`, "utf8"));
  const keys = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
  const label = ["PRIVATE", "KEY"].join(" "), text = Buffer.from(await crypto.subtle.exportKey("pkcs8", keys.privateKey)).toString("base64");
  const env: Env = {
    SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_ROLE_KEY: "service-key", PUSH_WEBHOOK_SECRET: "hook-secret",
    APNS_KEY_ID: "key-id", APNS_TEAM_ID: "team-id", APNS_PRIVATE_KEY: `-----BEGIN ${label}-----\n${text}\n-----END ${label}-----`,
  };
  const asService = async <T>(sql: string, v: unknown[]) => {
    await db.exec("set role service_role");
    try { return (await db.query<T>(sql, v)).rows; } finally { await db.exec("reset role"); }
  };
  const status = new Map<string, number>(); // what Apple answers for each phone
  const web = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    if (url.hostname !== "db.example") return new Response(null, { status: status.get(url.pathname.split("/").pop()!) ?? 200 });
    const table = url.pathname.split("/").pop()!, column = table === "push_notices" ? "id" : url.searchParams.has("id") ? "id" : "notice_id";
    const value = url.searchParams.get(column)!.slice("eq.".length);
    if (init?.method === "DELETE") return await asService(`delete from ${table} where ${column} = $1`, [value]), new Response(null, { status: 204 });
    return Response.json(await asService(`select id, platform, endpoint, keys from ${table} where ${column} = $1`, [value]));
  }) as typeof fetch;
  const notice = async () => (await db.query<{ id: string }>(`insert into push_notices (person, kind, title, text, url) values ('${person}', 'chat', 'Tea', 'Secret words', '/') returning id`)).rows[0].id;
  const send = async (id: string) => (await answer(new Request("https://fn.example", {
    method: "POST", headers: { "x-webhook-secret": "hook-secret" },
    body: JSON.stringify({ type: "INSERT", record: { id, kind: "chat", title: "Tea", text: "Secret words", url: "/" } }),
  }), env, web)).json();
  const kept = async (id: string) => (await db.query("select 1 from push_notices where id = $1", [id])).rows.length;

  const nobody = await notice();
  await send(nobody);
  assert.equal(await kept(nobody), 0, "no device wants it");
  await db.exec(`insert into push_devices (person, platform, endpoint) values ('${person}', 'apns', 'one'), ('${person}', 'apns', 'two')`);
  const sent = await notice();
  assert.deepEqual(await send(sent), { sent: 2, failed: 0, deleted: 0 });
  assert.equal(await kept(sent), 0, "sent");
  status.set("two", 500);
  const half = await notice();
  assert.deepEqual(await send(half), { sent: 1, failed: 1, deleted: 0 });
  assert.equal(await kept(half), 1, "one phone did not get it");
  status.set("two", 410);
  assert.deepEqual(await send(half), { sent: 1, failed: 0, deleted: 1 });
  assert.equal(await kept(half), 0, "sent on the second try, and the dead phone is gone");
  await db.close();
});
