# Rules for anyone building this app (people and AI)

Read PRODUCT.md and DESIGN.md first, every time.

1. **Small changes.** One change does one thing. Keep it under 400 lines of code (tests don't count).
2. **Tests first.** Write the test, see it fail, then make it pass. Never weaken or delete a test to get green.
3. **Logic out of screens.** Rules live in `src/lib/` as plain functions with tests; components only show and call them.
4. **Design from tokens only** (DESIGN.md rules 1 to 10). No new colours, sizes or fonts outside the tokens.
5. **The style is chosen, not hand-edited.** Change colours in `src/catalog/styles.ts`, then `npm run pick -- --style <id>`. Never edit the `@style` block in tokens.css by hand.
6. **Every screen has its states:** empty, loading, error, full. An error says what happened and what to do next.
7. **Before you say it's done:** `npm test` and `npm run build` pass, and you looked at it at 390, 820 and 1280 px, light and dark.
8. **Plain words** on screen and in reports. Say "not checked" rather than guess.
9. **The promises in PRODUCT.md are never broken.**
10. **Ship without the kit:** set `showKit: false` in `src/app.config.ts` when the app goes live.
11. **Secrets stay out.** Never read, print, copy or commit a `.env` file (`.env.local` too), a key file (`.pem`, `.key`) or any API key or token. Secrets go in the host's settings or in `.env.local`, which git ignores. Only `.env.example` (names, no values) is saved. The test `tests/secrets.test.ts` checks this.
