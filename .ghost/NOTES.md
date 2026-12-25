# Task notes

Written by Ghost Code from the task's records after each save.

## Goal
Block a person hides words both ways in Postgres and UI; Report a message with reason and admins can view/remove message or remove person in Admin; Room owner can kick and ban a person from a room; Room owner can generate a new invite code and old code fails; Room shows who runs it and ownership pas

## Done
- Write supabase/chat-safety.sql and tests/chat-safety.test.ts
- Update src/online/service.ts, words.ts, and Thread component

## Left
- Build chat safety UI and Admin Reports tab (parallel helpers) (in progress)
- Wire Admin Reports tab, update ONLINE.md, PLAN.md, and check docs
- Commit, run check_ci, review diff and line count, fix any issues

## Decisions
- Admin "remove the person" removes them from that room and keeps them out (bans them from that room) and keeps reports visible in a new Reports tab in /#/admin
- New database rules go in supabase/chat-safety.sql (run after setup.sql, admin.sql, chat.sql) so supabase/chat.sql and the locked tests/chat.test.ts stay intact
- No real Supabase project is connected here, so checks run against PGlite Postgres and browser stand-ins
- Total code changes (excluding tests and docs) are kept under 400 lines in one pull request

## Files touched
- ONLINE.md
- PLAN.md
- src/admin/Admin.tsx
- src/admin/Reports.tsx
- src/components/screens.tsx
- src/online/service.ts
- src/online/words.ts
- src/templates/chat/index.tsx
- src/templates/chat/logic.ts
- supabase/chat-safety.sql
- tests/chat-safety.test.ts
