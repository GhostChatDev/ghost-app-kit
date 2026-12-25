# Task notes

Written by Ghost Code from the task's records after each save.

## Goal
Google and Apple buttons show only when enabled and stay hidden by default; Web and phone redirect/sign-in paths work with stand-ins and fail cleanly on cancel/error; Same-email users keep their saved data (verified/explained with tests and ONLINE.md); ONLINE.md has step-by-step setup for both Googl

## Done
- (nothing was ticked off yet when this was saved)

## Left
- Fix phone OAuth client (PKCE isolation), plugin bridge, and browser cancel detection (in progress: its work so far is in this save, not checked yet)
- Add URL-scheme registration helper and exact steps in scripts/phone.ts and ONLINE.md
- Update tests/oauth.test.ts for real plugin bridge, browser cancel, and separate PKCE client
- Run tests, commit, and verify check_ci passes

## Decisions
- Existing sign-in code changes may pause for user approval if flagged by Ghost Code
- No external packages added unless already in package.json
- Phone apps use a custom URL scheme redirect when running inside a native shell (we will check src/lib/where.ts)
- Use Supabase OAuth (signInWithOAuth / URL callback handling) matching the repo's existing online service pattern

## Files touched
- .env.example
- ONLINE.md
- PLAN.md
- scripts/phone.ts
- src/admin/Admin.tsx
- src/admin/Reports.tsx
- src/components/AccountSheet.tsx
- src/components/screens.tsx
- src/lib/phone.ts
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
