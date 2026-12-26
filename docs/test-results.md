# Test results on the real test Supabase project

What has really been checked so far. "Not checked" means nobody has seen it
work on the real project. Automatic tests use a stand-in, so they are listed
apart and do not count here.

## Part 1: admin page and photos

| Check | Result |
|---|---|
| Database has the Part 1 tables and photo boxes | Seen |
| Messages on the admin page | Worked on the owner's screen |
| Running `setup.sql` again after `admin.sql` | Problem found: admins lost access to messages. Fixed, with `tests/admin-rerun.test.ts` |
| Finding the admin page from the website | Problem found: no link. Added "Owner sign in", with `tests/owner-link.test.ts`. Not yet seen on the owner's screen |
| Change a price or words, save, see it on the website | Not checked |
| Bring back an earlier version | Not checked |
| Add a photo | Not checked |
| Safety rules (who can read and change what) | Read from the database: all 5 tables are locked by rules, and the rules match what is intended. Not yet tried with real sign-ins |
| Photo boxes (size and kind) | Read from the database: 1 MB limit; WebP, JPEG, PNG only; app photos are private |
| Anything saved from the admin page so far | No: 0 saved websites, 0 earlier versions, 0 photos (1 admin) |

## Part 2: safer chat

Not checked. Chat was not set up in the database when last looked at.

## Part 4: web push messages

Not checked. Push was not set up in the database when last looked at.
Real phones, Firebase and Apple are left for later.
