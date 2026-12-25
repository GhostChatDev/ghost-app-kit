# Task notes

Written by Ghost Code from the task's records after each save.

## Goal
Google and Apple buttons show only when enabled and stay hidden by default; Web and phone redirect/sign-in paths work with stand-ins and fail cleanly on cancel/error; Same-email users keep their saved data (verified/explained with tests and ONLINE.md); ONLINE.md has step-by-step setup for both Googl

## Done
- Read PLAN.md, ONLINE.md, online auth files, and tests
- Update config, words, and redirect/OAuth service logic
- Add Google and Apple buttons to AccountSheet and callback handling
- Update ONLINE.md and tick Part 3 in PLAN.md

## Left
- Add tests for config flags, error wording, redirect, and account linking (in progress: its work so far is in this save, not checked yet)
- Commit, verify checks pass, and review line count

## Decisions
- Existing sign-in code changes may pause for user approval if flagged by Ghost Code
- No external packages added unless already in package.json
- Phone apps use a custom URL scheme redirect when running inside a native shell (we will check src/lib/where.ts)
- Use Supabase OAuth (signInWithOAuth / URL callback handling) matching the repo's existing online service pattern

## Files touched
- .env.example
- ONLINE.md
- PLAN.md
- src/admin/Admin.tsx
- src/admin/Reports.tsx
- src/components/AccountSheet.tsx
- src/components/screens.tsx
- src/lib/where.ts
- src/online/account.ts
- src/online/config.ts
- src/online/oauth.ts
- src/online/service.ts
- src/online/words.ts
- src/templates/chat/index.tsx
- src/templates/chat/logic.ts
- supabase/chat-safety.sql
- tests/chat-safety.test.ts
- tests/oauth.test.ts
