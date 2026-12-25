// A notice holds words from a private room: it goes when the words go, and never stays long. Also how the sender is called.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const id = (n: string) => `00000000-0000-0000-0000-00000000000${n}`;
async function start(before = "") {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth; grant usage on schema public, auth to anon, authenticated;
    create table auth.users (id uuid primary key); insert into auth.users values ('${id("a")}'), ('${id("b")}'), ('${id("c")}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.who', true), '')::uuid $$; ${before}`);
  for (const f of ["setup", "admin", "chat", "chat-safety", "push", "chat-push", "push", "chat-push"]) await db.exec(readFileSync(`supabase/${f}.sql`, "utf8"));
  const as = async (who: string, sql: string, v: unknown[] = []) => {
    await db.exec(`reset role; set app.who = '${id(who)}'; set role authenticated`);
    try { return (await db.query<Record<string, unknown>>(sql, v)).rows; } finally { await db.exec("reset role"); }
  };
  const words = async () => (await db.query<{ text: string }>("select text from push_notices order by text")).rows.map((r) => r.text);
  const room = async () => {
    const r = (await as("a", "select make_room('Tea', 'Ann') as id"))[0].id as string;
    await as("b", "select join_room((select code from rooms limit 1), 'Bob')").catch(async () => {
      const code = (await db.query<{ code: string }>("select code from rooms where id = $1", [r])).rows[0].code;
      await as("b", "select join_room($1, 'Bob')", [code]);
    });
    await as("a", "select say($1, 'my secret')", [r]);
    assert.deepEqual(await words(), ["Ann: my secret"]);
    return r;
  };
  return { db, as, words, room };
}

test("taking a message back takes its notice too", async () => {
  const { db, as, words, room } = await start();
  await room();
  await as("a", "delete from messages where person = auth.uid()");
  assert.deepEqual(await words(), []);
  await db.close();
});

test("the last person leaving takes every notice of the room", async () => {
  const { db, as, words, room } = await start(), r = await room();
  await as("b", "select leave_room($1)", [r]);
  await as("a", "select leave_room($1)", [r]);
  assert.deepEqual(await words(), []);
  await db.close();
});

test("deleting the writer's account takes the notices other people got", async () => {
  const { db, as, words, room } = await start();
  await room();
  await as("a", "select delete_me()");
  assert.deepEqual(await words(), []);
  await db.close();
});

test("a notice nobody could send is gone after an hour, with the next one; a fresh one stays", async () => {
  const { db, as, words } = await start();
  await as("a", "select booking_push('Old', now())");
  await db.exec("update push_notices set made_at = now() - interval '61 minutes'");
  await as("a", "select booking_push('Fresh', now())");
  const left = await words();
  assert.equal(left.length, 1);
  assert.match(left[0], /^Fresh/);
  await db.close();
});

test("a chat notice from before this rule, which nothing could ever delete, is cleared by running the file again", async () => {
  const { db, words } = await start();
  await db.exec(`insert into push_notices (person, kind, title, text, url) values ('${id("b")}', 'chat', 'Tea', 'old words', '/')`);
  await db.exec(readFileSync("supabase/chat-push.sql", "utf8"));
  assert.deepEqual(await words(), []);
  await db.close();
});

test("a booking says the time on the person's own clock, and UTC by name when the place is unknown", async () => {
  const { db, as, words } = await start();
  await as("a", "select booking_push('Alex', '2027-01-02T10:30:00Z', '/', 'America/New_York')");
  assert.deepEqual(await words(), ["Alex · 2027-01-02 05:30"]);
  await db.exec("delete from push_notices");
  await as("a", "select booking_push('Alex', '2027-01-02T10:30:00Z', '/', 'Nowhere/Land')");
  assert.deepEqual(await words(), ["Alex · 2027-01-02 10:30 UTC"]);
  await db.close();
});

test("the sender may read, take out a dead device and clear a sent notice, on a project that grants nothing by itself", async () => {
  const { db, as, words } = await start("create role service_role bypassrls; grant usage on schema public to service_role;");
  await as("a", "insert into push_devices (person, platform, endpoint) values (auth.uid(), 'fcm', 'a-token')");
  await as("a", "select booking_push('Alex', now())");
  await db.exec("set role service_role");
  const [row] = (await db.query<{ id: string; notice_id: string }>("select * from push_deliveries")).rows;
  await db.query("delete from push_deliveries where id = $1", [row.id]);
  await db.query("delete from push_notices where id = $1", [row.notice_id]);
  await db.exec("reset role");
  assert.deepEqual(await words(), []);
  assert.equal((await db.query("select 1 from push_devices")).rows.length, 0);
  await db.close();
});

const NET = `create schema net; create table net.calls (url text, headers jsonb, body jsonb);
  create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds integer default 5000) returns bigint language sql as $$ insert into net.calls values (url, headers, body); select 1::bigint $$;`;
const VAULT = `create schema vault; create table vault.decrypted_secrets (name text, decrypted_secret text);`;

test("the sender's address and secret come from Supabase's Vault, and the reader's id isn't sent along", async () => {
  const { db, as } = await start(NET + VAULT);
  const calls = async () => (await db.query<{ url: string; headers: Record<string, string>; body: { type: string; record: Record<string, unknown> } }>("select * from net.calls")).rows;
  await as("a", "select booking_push('Before', now())");
  assert.equal((await calls()).length, 0, "nothing is called while it isn't set up");
  await db.exec("insert into vault.decrypted_secrets values ('push_webhook_url', 'https://fn.example/push'), ('push_webhook_secret', 'hook')");
  await as("a", "select booking_push('Alex', now())");
  const [call] = await calls();
  assert.equal(call.url, "https://fn.example/push");
  assert.equal(call.headers["x-webhook-secret"], "hook");
  assert.equal(call.body.type, "INSERT");
  assert.ok(call.body.record.id && !("person" in call.body.record));
  await db.close();
});

test("without Vault the database settings still work, and a sender that breaks never stops the message itself", async () => {
  const { db, as, words } = await start(NET);
  await db.exec("set app.push_webhook_url = 'https://fn.example/set'; set app.push_webhook_secret = 'hook'");
  await as("a", "select booking_push('Alex', now())");
  assert.equal((await db.query<{ url: string }>("select url from net.calls")).rows[0].url, "https://fn.example/set");
  await db.exec("drop table net.calls");
  await as("a", "select booking_push('Kim', now())");
  assert.equal((await words()).length, 2);
  await db.close();
});
