# Task notes

Written by Ghost Code from the task's records after each save.

## Goal
Each Part 1, 2 and 4 check has your real result; every failure has a failing test and a small fix; nothing is merged

## Done
- Connect the project (ONLINE.md steps 2 to 6)

## Left
- Test Part 1: admin page and photos (in progress: its work so far is in this save, not checked yet)
- Test Part 2: safer chat
- Test Part 4: web push messages

## Decisions
- Part 4 is tested in a web browser only; real phones, Firebase and Apple wait for later
- Payments (Stripe) are not part of this test
- The Supabase project has no real people's data

## Files touched
- ADMIN.md
- docs/next-plan.md
- docs/test-results.md
- src/app.config.ts
- src/web/index.tsx
- supabase/setup.sql
- tests/admin-rerun.test.ts
- tests/owner-link.test.ts
