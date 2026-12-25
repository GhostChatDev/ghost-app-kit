# Ghost App Kit: the plan

Goal: a finished kit for people who build websites and apps, with a real sign-in, a better look and more professional templates.

Words used here:
- **Door:** words, prices and lists kept where a small job can change them safely.
- **Guard test:** an automatic check that catches a slip in them.

## What you have today
- 27 templates (11 websites, 11 apps, 5 games) and 12 styles.
- Sign in, sign up, forgot password, change password and delete account are built. Google and Apple buttons are built too.
- Admin page, safer chat and push messages are built. None is fully tested on a real service yet.
- Your screens: the admin page asks you to sign in (correct). The Lists app opens.

## Guesses
- The kit is for people who build sites and apps for themselves or customers.
- No new games and no new studios (your PLAN.md says so).
- Sign-in stays optional in apps. Your promise is that nothing leaves the device unless the person asks.

## Order
1. Finish testing (T1 to T5)
2. Sign-in (B1)
3. Design (B2, B3)
4. New templates (B4 to B9)
5. Languages and launch (B10, B11)

## Phase 1: finish testing (with me, one step at a time)
- [ ] T1. Make your account and make yourself admin
- [ ] T2. Part 1: change words and prices, undo, messages, photos
- [ ] T3. Part 2: two test people, block, report, remove, new invite
- [ ] T4. Part 4: web push for a chat message and a booking
- [ ] T5. Write the results down. Each problem gets a test first, then the smallest repair

Not in this phase: Stripe payments and real phones (B11).

## Big jobs
One per session, in order. Ghost Architect, Think harder, Plan first on. Set 5,000 credits or more (an estimate).

### B1. Proper sign-in
```
Make my web app "Ghost App Kit" have a complete sign-in for people who use it.
- Read src/components/AccountSheet.tsx and src/online/ first and reuse them.
- Add a "Send the email again" button on the screen shown after making an account.
- Add a full account page: name, email, password, sign out, delete account.
- Add an app setting that asks for sign-in before the app opens. It is off by default.
- Keep every database rule and ownership check at least as strict as now.
- Add tests for the new setting and the new button.
Done when:
- With the setting off, the Lists app opens without an account.
- With the setting on, a signed-out person sees only the sign-in screen.
- The account page works on a phone, tablet and desktop, light and dark.
- npm test passes
```

### B2. Better look on every screen
```
Make my web app "Ghost App Kit" look more professional on wide screens and phones, for people who use it.
- Follow DESIGN.md and use only its tokens.
- Centre the empty screen of the Lists app on wide screens.
- Review the first screen of all 11 apps and 11 websites and improve the 3 biggest layout weaknesses in each group.
- Keep all words and rules as they are.
Done when:
- The empty Lists screen sits in the middle on a desktop.
- No sideways scrolling at 390, 820 and 1280 px.
- Before and after pictures are shown.
- npm test passes
```

### B3. Stronger app kit
```
Add to my web app "Ghost App Kit" three ready parts that app makers can reuse.
- A welcome screen with up to 3 steps, shown once.
- A settings screen with look, account and "delete my data" with a question first.
- A side menu on wide screens that becomes bottom tabs on phones.
- Use the parts already in src/components and add tests for the rules.
Done when:
- The three parts are shown in the kit under App screens.
- Each works with a keyboard and on a phone.
- npm test passes
```

### B4 to B9. Six professional templates
Do B4 and B7 first. They set the pattern. Look at them before making the rest.

```
Add to my web app "Ghost App Kit" a website template with id "clinic" for people who run a small health practice.
- Original name and words, clearly marked as sample.
- Sections: first screen, services with prices, the team, opening hours, questions, request form.
- Keep words and prices in lists in a separate file.
- Add it to src/catalog/templates.ts and add a test that checks the lists.
Done when:
- "clinic" shows under Websites in the kit and opens.
- It looks right on a phone, tablet and desktop, light and dark.
- npm test passes
```

```
Add to my web app "Ghost App Kit" a website template with id "hotel" for people who run a small guest house.
- Copy the file pattern of src/templates/clinic.
- Sections: first screen, rooms with prices, a page for each room, find us, request form.
- Original name and words, marked as sample.
Done when:
- "hotel" shows under Websites and every room page opens.
- npm test passes
```

```
Add to my web app "Ghost App Kit" a website template with id "studio-agency" for people who sell design or building work.
- Copy the file pattern of src/templates/clinic.
- Sections: first screen, work, a page for each project, prices, contact form.
- Original name and words, marked as sample.
Done when:
- "studio-agency" shows under Websites and every project page opens.
- npm test passes
```

```
Add to my web app "Ghost App Kit" an app template with id "invoices" for people who work for themselves.
- Lists of clients and invoices. Each invoice has lines, a tax percentage, a total and "paid" or "unpaid".
- Money sums go in logic.ts with tests. Add amounts in whole cents.
- A print view. No money is taken in the app.
- Saved on the device, and in the account when signed in, using what the kit already has.
Done when:
- An invoice with 2 lines and 10 percent tax shows the right total.
- The invoice is still there after a reload.
- npm test passes
```

```
Add to my web app "Ghost App Kit" an app template with id "clients" for people who keep track of customers.
- Copy the file pattern of src/templates/invoices.
- Contacts, notes, next action date, stages "new", "talking", "won", "lost", and search.
- Rules in logic.ts with tests. Undo for anything removed.
Done when:
- A contact past its next action date is marked late.
- Contacts are still there after a reload.
- npm test passes
```

```
Add to my web app "Ghost App Kit" an app template with id "stock" for people who run a small shop.
- Copy the file pattern of src/templates/invoices.
- Items with a count and a low level, buttons to add and take away, a low-stock list, spreadsheet export.
- Rules in logic.ts with tests. A count never goes below zero.
Done when:
- An item at or under its low level is in the low-stock list.
- npm test passes
```

### B10. More languages (your Part 5)
```
Add to my web app "Ghost App Kit" websites in several languages, for people who visit them.
- Follow Part 5 in PLAN.md, all six points.
- Start with English and one sample second language, marked as needing a human check.
Done when:
- Each language of a page has its own address.
- The language switch stays on the same page.
- npm test passes
```

### B11. The real thing and launch (your Part 6)
Done together, one step at a time: Stripe test card, then one real order; real Android phone and iPhone; Xcode build; screen reader; put the kit and one template online; new pictures and guides.

## Small jobs
Ghost Budget first. Quick answer, Plan first off, 1,000 to 2,000 credits. Any day.

### S1
```
Add to my web app "Ghost App Kit" two drinks in the cafe template.
- File: src/templates/cafe/index.tsx
- Add to DRINKS: "Hot chocolate" 4.00 and "Iced coffee" 4.20.
Done when:
- Both drinks show under "To drink".
Change no other file. If something is missing, stop and ask me.
```

### S2
```
Add to my web app "Ghost App Kit" one opening time in the cafe template.
- File: src/templates/cafe/index.tsx
- Add to HOURS: "Public holidays", "9 to 2".
Done when:
- The line shows under "Open".
Change no other file. If something is missing, stop and ask me.
```

### S3
```
Add to my web app "Ghost App Kit" one question in the service template.
- File: src/templates/service/index.tsx
- Question: "Is the price free?" Answer: "Yes. You decide after you see it."
Done when:
- The question opens and shows the answer.
Change no other file. If something is missing, stop and ask me.
```

### S4
```
Add to my web app "Ghost App Kit" one small job price in the service template.
- File: src/templates/service/index.tsx
- Add to "Small jobs": "Outside tap", "€65".
Done when:
- The price shows on the page.
Change no other file. If something is missing, stop and ask me.
```

## Only you can do
- Create accounts and type passwords. Never send a secret key in chat.
- A Google developer account and an Apple developer account (paid) for those buttons.
- An email sender for sign-up emails to real people.
- A Stripe account, real phones, a Mac with Xcode.
- Choose a licence before you share or sell the kit.
- Have a native speaker check each language.
