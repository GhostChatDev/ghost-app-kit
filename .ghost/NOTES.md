# Task notes

Written by Ghost Code from the task's records after each save.

## Goal
Google and Apple buttons show only when enabled and stay hidden by default; Web and phone redirect/sign-in paths work with stand-ins and fail cleanly on cancel/error; Same-email users keep their saved data (verified/explained with tests and ONLINE.md); ONLINE.md has step-by-step setup for both Googl

## Done
- (nothing was ticked off yet when this was saved)

## Left
- Fix OAuth callback state/PKCE binding and repeated error clearing (in progress: its work so far is in this save, not checked yet)
- Check provider enabled status before redirecting via /auth/v1/settings
- Document/wire Capacitor App & Browser plugins for phone OAuth
- Replace hard-coded same-email test with real account-linking behaviour test
- Run tests, build, and check_ci; report each review point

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
