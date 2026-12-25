# Task notes

Written by Ghost Code from the task's records after each save.

## Goal
After phone sign-in no logout call is made and getUser and refresh still work; chat notices go with their message, room or sender and all notices go after one day; booking notices show the person's own time zone with summer time; the server limits chat and booking sending per minute with a plain mes

## Done
- Check the newest commit and get starting test and build numbers
- Fixes 1, 5 and 6: phone sign-in, known push services, open room
- Fixes 2, 3 and 4: notice clean-up, booking time zone, sending limits

## Left
- Fix 7 and wording in ONLINE.md and PLAN.md (in progress: its work so far is in this save, not checked yet)
- Take each fix out, show its test fails, put it back
- Whole test suite, build and GitHub checks on the newest commit

## Decisions
- I’ll keep the existing app style and avoid unrelated changes.
- Part 4 means the next section in PLAN.md, after the completed sign-in work.

## Files touched
- .env.example
- ONLINE.md
- PLAN.md
- public/sw.js
- scripts/phone.ts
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
- tests/push-review.test.ts
- tests/push-server.test.ts
