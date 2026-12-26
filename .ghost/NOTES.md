# Task notes

Written by Ghost Code from the task's records after each save.

## Goal
Each Part 1, 2 and 4 check has your real result; every failure has a failing test and a small fix; nothing is merged

## Done
- Check the database files are safe to install
- Install safer chat (Part 2) and push tables (Part 4) on App Kit
- Check the safety rules on the real database
- Add the one-command push sender setup (tested with a stand-in, checks passed)

## Left
- Guide the clicks only you can do (Part 1 tries, push sender setup) (in progress: its work so far is in this save, not checked yet)

## Decisions
- Part 4 is tested in a web browser only; real phones, Firebase and Apple wait for later
- Payments (Stripe) are not part of this test
- The Supabase project has no real people's data

## Files touched
- ADMIN.md
- docs/next-plan.md
- docs/test-results.md
- scripts/push-setup.ts
- src/admin/Editor.tsx
- src/app.config.ts
- src/lib/site.tsx
- src/main.tsx
- src/online/words.ts
- src/studio/Languages.tsx
- src/studio/Studio.tsx
- src/web/built.tsx
- src/web/design.ts
- src/web/index.tsx
- src/web/languages.ts
- src/web/more.tsx
- src/web/say.ts
- supabase/setup.sql
- tests/admin-rerun.test.ts
- tests/email-link.test.ts
- tests/language-words.test.ts
- tests/languages.test.ts
- tests/owner-link.test.ts
- tests/push-sender.test.ts
