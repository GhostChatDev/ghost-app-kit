# Task notes

Written by Ghost Code from the task's records after each save.

## Goal
Part 4 is implemented; its tests, npm test, npm run build and npm run check -- --mine pass on the latest commit.

## Done
- Read Part 4 and the project rules

## Left
- Add push database, sender, browser and phone registration (in progress: its work so far is in this save, not checked yet)
- Connect chat and booking notices to the server
- Add tests and setup documentation
- Run checks and fix any failures
- Commit and verify the pull request checks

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
- src/online/oauth.ts
- src/online/service.ts
- src/online/words.ts
- src/templates/chat/index.tsx
- src/templates/chat/logic.ts
- supabase/chat-push.sql
- supabase/chat-safety.sql
- supabase/push.sql
- tests/chat-safety.test.ts
- tests/oauth.test.ts
- tests/push-server.test.ts
