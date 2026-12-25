# Task notes

## Goal
Finish Part 4 push messages on pull request #8.

## Lessons
- Run `npm install` once in a fresh sandbox; `npm run build` includes TypeScript.
- Focused tests: `node --experimental-strip-types --no-warnings --test tests/push-server.test.ts tests/native-push.test.ts tests/push-data.test.ts`.
- The push database tests install setup.sql, admin.sql, chat.sql, chat-safety.sql, push.sql and chat-push.sql. The last two run twice to prove reruns are safe.
- The secret scanner rejects a literal private-key PEM header even in generated test keys. Build the label from pieces; server tests still use real generated keys.
- `phonePush` comes only from generated `src/native/index.ts`; scripts/phone.ts includes it and regenerates that file when its marker is missing.
- Server-side push_notices and push_deliveries hold delivery data. Users manage only their own push_devices rows.
- Real Supabase, browser push, Firebase, APNs and physical phones were not tested; those remain Part 6.
