# Task notes

Written by Ghost Code from the task's records after each save.

## Goal
An admin can edit words, prices, products and posts, preview a draft, Save, and undo to an earlier version; Non-admins and strangers are refused by the database, shown by real Postgres tests; Visitors see saved changes without a new build, and the last built version if the service is down; An admin 

## Done
- PLAN.md and its README link
- Database rules for admins and photos, with real Postgres tests
- Saved words load on the website; payment server uses saved prices
- Admin page, messages, photo descriptions, shop and blog
- Guide and skill
- Try the admin page in a browser against a stand-in; phone, tablet, desktop, light and dark
- Tick the Part 1 box in PLAN.md and report

## Left
- (none)

## Decisions
- The admin page can edit studio-made websites, shop products and blog posts, not words typed into other ready templates' code
- The admin page is at /#/admin and stays off until Supabase is connected
- This task is Part 1 only; Part 2 starts after you merge
- Visitors see saved changes right away; search engines see them after the next build (the guide explains optional auto-rebuild)

## Files touched
- .github/workflows/ghost-screenshots.yml
- ADMIN.md
- AGENTS.md
- PLAN.md
- README.md
- ghost-scratch/try.mjs
- skills/admin/SKILL.md
- src/admin/Admin.tsx
- src/admin/Editor.tsx
- src/admin/Messages.tsx
- src/admin/admin.css
- src/components/screens.tsx
- src/main.tsx
- src/online/content.ts
- src/online/fetch-live.ts
- src/online/remove.ts
- src/online/service.ts
- src/online/words.ts
- src/studio/Fields.tsx
- src/studio/View.tsx
- src/templates/blog/index.tsx
- src/templates/notes/Photo.tsx
- src/templates/notes/index.tsx
- src/templates/notes/trash.ts
- src/templates/shop/index.tsx
- src/web/built.tsx
- src/web/design.ts
- supabase/admin.sql
- supabase/functions/pay/index.ts
- supabase/functions/pay/pay.ts
- supabase/photos.sql
- tests/admin-browser.test.ts
- tests/admin.test.ts
- tests/content.test.ts
- tests/note-trash.test.ts
- tests/pay-saved.test.ts
- tests/remove-account.test.ts
