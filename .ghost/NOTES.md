# Task notes

Written by Ghost Code from the task's records after each save.

## Goal
Part 4 is implemented; its tests, npm test, npm run build and npm run check -- --mine pass on the latest commit.

## Done
- Read Part 4 and the project rules
- Add push database, sender, browser and phone registration
- Connect booking notices to the server
- Add setup documentation and PLAN.md completion
- Run full checks and fix failures
- Commit and verify pull request #8

## Left
- Address the seven second-review findings (in progress: its work so far is in this save, not checked yet)

## Decisions
- I’ll keep the existing app style and avoid unrelated changes.
- Part 4 means the next section in PLAN.md, after the completed sign-in work.

## Files touched
- .env.example
- ONLINE.md
- public/sw.js
- scripts/phone.ts
- src/lib/phone.ts
- src/lib/push-settings.ts
- src/online/account.ts
- src/online/native-push.ts
- src/online/push.ts
- src/templates/chat/index.tsx
- src/templates/chat/logic.ts
- supabase/functions/push/push.ts
- supabase/push.sql
- tests/phone-parts.test.ts
- tests/push-review.test.ts
