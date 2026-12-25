# Task notes

Written by Ghost Code from the task's records after each save.

## Goal
After phone sign-in no logout call is made and getUser and refresh still work; chat notices go with their message, room or sender and all notices go after one day; booking notices show the person's own time zone with summer time; the server limits chat and booking sending per minute with a plain mes

## Done
- (nothing was ticked off yet when this was saved)

## Left
- Second review 1, 2 and 5: push only when set up, no 'New booking' on edits (in progress: its work so far is in this save, not checked yet)
- Second review 3 and 4: old notices removed, tapped message always opens
- Tests fail without each fix, build and GitHub checks pass

## Decisions
- I’ll keep the existing app style and avoid unrelated changes.
- Part 4 means the next section in PLAN.md, after the completed sign-in work.

## Files touched
- .env.example
- ONLINE.md
- PLAN.md
- public/sw.js
- scripts/phone.ts
- src/components/PushChoices.tsx
- src/lib/phone.ts
- src/lib/push-settings.ts
- src/online/account.ts
- src/online/native-push.ts
- src/online/oauth.ts
- src/online/push.ts
- src/online/service.ts
- src/online/words.ts
- src/templates/booking/index.tsx
- src/templates/chat/index.tsx
- src/templates/chat/logic.ts
- supabase/chat-push.sql
- supabase/functions/push/push.ts
- supabase/push.sql
- tests/phone-parts.test.ts
- tests/push-fixes.test.ts
- tests/push-goal.test.ts
- tests/push-review.test.ts
- tests/push-server.test.ts
- tests/push-setup.test.ts
