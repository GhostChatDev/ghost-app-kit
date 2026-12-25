# Task notes

Written by Ghost Code from the task's records after each save.

## Goal
An admin can edit words, prices, products and posts, preview a draft, Save, and undo to an earlier version; Non-admins and strangers are refused by the database, shown by real Postgres tests; Visitors see saved changes without a new build, and the last built version if the service is down; An admin 

## Done
- PLAN.md and its README link: bring them in from your other branch
- supabase/admin.sql + tests/admin.test.ts: admins, drafts, versions, messages
- supabase/photos.sql + tests/photos.test.ts: public and private photo rules
- src/online/content.ts + tests/content.test.ts: load saved words, fall back to built ones
- src/online/admin.ts: admin calls to the service
- supabase/functions/pay + tests/pay-saved.test.ts: saved prices reach the payment server
- ADMIN.md, skills/admin/SKILL.md, skill list: the guide

## Left
- src/admin/Editor.tsx: edit words, prices, products, posts (in progress)
- src/admin/Messages.tsx: read, mark done, delete
- src/admin/Admin.tsx: sign-in gate, draft, Save, undo
- src/online/photos.ts + PhotoButton: upload with a description
- src/main.tsx, shop and blog templates: open the admin page and show saved content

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
- skills/admin/SKILL.md
- src/admin/Admin.tsx
- src/admin/Editor.tsx
- src/admin/Messages.tsx
- src/admin/admin.css
- src/components/screens.tsx
- src/main.tsx
- src/online/content.ts
- src/online/fetch-live.ts
- src/studio/Fields.tsx
- src/studio/View.tsx
- src/templates/blog/index.tsx
- src/templates/shop/index.tsx
- src/web/built.tsx
- src/web/design.ts
- supabase/admin.sql
- supabase/functions/pay/index.ts
- supabase/functions/pay/pay.ts
- supabase/photos.sql
- tests/admin.test.ts
- tests/content.test.ts
- tests/pay-saved.test.ts
