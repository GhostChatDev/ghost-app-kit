# Task notes

Written by Ghost Code from the task's records after each save.

## Goal
Part 4 is implemented; its tests, npm test, npm run build and npm run check -- --mine pass on the latest commit.

## Done
- Read Part 4 and the project rules
- Add push database, sender, browser and phone registration

## Left
- Connect booking notices to the server (in progress: its work so far is in this save, not checked yet)
- Add setup documentation and PLAN.md completion
- Run full checks and fix failures
- Commit and verify pull request #8

## Decisions
- I’ll keep the existing app style and avoid unrelated changes.
- Part 4 means the next section in PLAN.md, after the completed sign-in work.

## Files touched
- .env.example
- .github/workflows/ghost-screenshots.yml
- ONLINE.md
- PLAN.md
- scripts/phone.ts
- src/admin/Admin.tsx
- src/admin/Reports.tsx
- src/components/AccountSheet.tsx
- src/components/AppShell.tsx
- src/components/PushChoices.tsx
- src/components/screens.tsx
- src/lib/phone.ts
- src/lib/push-settings.ts
- src/lib/where.ts
- src/online/account.ts
- src/online/config.ts
- src/online/native-push.ts
- src/online/oauth.ts
- src/online/service.ts
- src/online/words.ts
- src/templates/booking/index.tsx
- src/templates/chat/index.tsx
- src/templates/chat/logic.ts
- supabase/chat-push.sql
- supabase/chat-safety.sql
- supabase/push.sql
- tests/chat-safety.test.ts
- tests/native-push.test.ts
- tests/oauth.test.ts
- tests/push-data.test.ts
- tests/push-server.test.ts
