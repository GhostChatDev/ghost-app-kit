# Put it online

## 1. Before
- [ ] `showKit: false` in `src/app.config.ts`
- [ ] No sample words, prices, links or email addresses left in `src/app/`
- [ ] Your own `public/share.png` (1200 by 630), the picture people see when a link is shared
- [ ] These three are clean:

```bash
npm test
```

```bash
npm run build
```

```bash
npm run check -- --mine
```

- [ ] Accounts or forms connected? `npm run online` says **Ready**, and you made an account and sent a form yourself ([ONLINE.md](ONLINE.md))
- [ ] You used it on a real phone, with one hand
- [ ] A website that takes names or email addresses says what it does with them. Rules differ by country: ask someone who knows yours.

## 2. Online
The finished files are in `dist/`. Any host for static files works.

| Host | Build command | Folder |
|---|---|---|
| Vercel, Netlify, Cloudflare Pages | `npm run build` | `dist` |
| GitHub Pages | Actions, then **Put it online (GitHub Pages)**, then **Run workflow** | done for you |

For GitHub Pages, first open Settings, **Pages**, and choose **GitHub Actions** as the source.

Two settings the build understands:

| Name | When | Example |
|---|---|---|
| `SITE_URL` | Always for a website: sitemap, link previews | `https://example.com` |
| `BASE_PATH` | When it lives in a folder | `/my-repo/` |

## 3. On a phone
**Without a store:** open the address on the phone and choose "Add to Home Screen". It gets its icon and opens without a connection after the first visit.

**In the App Store and Google Play:** [Capacitor](https://capacitorjs.com/docs) puts the same project in a real app. This kit has not been tested with it, so follow its own guide. You need Android Studio for Android, a Mac with Xcode for iPhone, and a paid developer account at each store. Stores refuse apps that are only a website: yours must be useful as an app.

```bash
npm install @capacitor/core @capacitor/cli
```

```bash
npx cap init
```

Choose `dist` as the web folder.

## 4. After
- [ ] Open the real address on a phone and do the main thing
- [ ] Turn on flight mode and open it again
- [ ] Send yourself the link: is the preview right?
- [ ] Keys are in the host's settings, never in the code. Everything in a website can be read by its visitors.
