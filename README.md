# Ghost App Kit

Project files for **any** app: 12 complete styles, 89 app ideas in 17 genres, and a picker that chooses for you.
Pick a look and an idea (or press **Surprise me**), and the kit writes your app's brief, colours, fonts and name.
Then Ghost Code builds it from those files. A working example app (**Lists**) shows how it all fits.

![The kit's style gallery](design/screens/kit-styles.png)

## Start
You need Node 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Open the address it prints and add `/#/kit` to the end (or press the palette button in the demo). The kit has three tabs:

- **Styles:** 12 looks, each with light and dark. Tap one to try it on everything.
- **Ideas:** 89 apps people use every week, by genre, with search.
- **Your app:** your picks (genre, idea, style, twist, who it's for), dice to re-roll any one, and your PRODUCT.md to copy or download.

## Let it choose (or choose yourself) from the command line

```bash
npm run pick
```

Chooses everything at random and writes the files. Name what you want and it chooses the rest:

```bash
npm run pick -- --genre money
```

```bash
npm run pick -- --idea budget --style luxe
```

```bash
npm run pick -- --seed 42 --dry
```

`--dry` only prints the brief. The same `--seed` always gives the same pick. See every genre, style, twist and
audience with `npm run ideas`, or one genre's ideas with `npm run ideas -- money`.

`npm run pick` writes: `PRODUCT.md` (the brief), `src/app.config.ts` (name, idea, style), the style block in
`src/styles/tokens.css` (colours, fonts, corners), and the name and colours in `index.html` and the web app manifest.

## Then build it
Ask Ghost Code (the kit's "Your app" tab copies this prompt for you):

> Read PRODUCT.md, DESIGN.md and AGENTS.md first. Build version 1 of my app in this project.

More prompts, including ones that have an AI invent new ideas or a new style, are in `AI-PROMPTS.md`.

## The styles

| Style | `id` | Mood |
|---|---|---|
| Warm Editorial | `warm` | Cream paper, deep teal, coral ticks. Calm and bookish. |
| Clean Minimal | `clean` | White space, one blue, nothing extra. Fast and clear. |
| Midnight Neon | `neon` | Dark first, electric violet and cyan glow. Night-time energy. |
| Playful Pastel | `pastel` | Soft candy colours, round shapes, friendly bounce. |
| Bold Brutalist | `bold` | Black outlines, hard shadows, loud yellow. Confident and fun. |
| Earthy Calm | `nature` | Moss greens, clay and linen, a classic serif. Slow and grounded. |
| Luxe Mono | `luxe` | Ivory and ink with a thin gold line. Quiet and premium. |
| Soft Glass | `glass` | Airy blue-violet and frosted cards. Modern and light. |
| Retro Terminal | `retro` | Monospace, phosphor green on near-black. Hacker cosy. |
| Pro Dashboard | `pro` | Slate and indigo, tight spacing, numbers first. Serious work. |
| Sunny Kids | `sunny` | Sunshine yellow, sky blue, chunky rounded type. Happy and safe. |
| Fresh Ocean | `ocean` | Sea-glass teals and sandy whites. Fresh, open, outdoorsy. |

![The demo app in six styles](design/screens/demo-styles.png)

## The genres
Productivity · Money · Health · Fitness · Food & Cooking · Travel · Learning · Home & Family · Shopping ·
Social & Community · Entertainment · Creative · Work & Career · Kids & School · Pets · Events · Everyday Tools.
Every idea is in `IDEAS.md`.

## What's inside
| File | What it is |
|---|---|
| `PRODUCT.md` | What the app is, for whom, what's in and out. `npm run pick` writes it. |
| `DESIGN.md` | The design system: what the tokens mean, and 10 rules. |
| `AGENTS.md` | Rules for anyone (or any AI) building it. |
| `IDEAS.md` | All 89 ideas, twists and audiences. |
| `AI-PROMPTS.md` | Prompts for Ghost Chat and Ghost Code: pick, invent ideas, make a style, build. |
| `src/catalog/` | The styles, genres and ideas, and the picker. Add your own there. |
| `src/app.config.ts` | Your app's name, idea and style. `showKit: false` before you ship. |
| `src/styles/tokens.css` | Every colour and size, light and dark (the style block is written by `npm run pick`). |
| `src/components/` | Button, Sheet, Toast, EmptyState: accessible and ready to reuse. |
| `src/kit/` | The kit's screens. A separate bundle: your app never loads it. |
| `tests/` | The catalog, the picker, and a design test that keeps every colour in every style readable. |
| `design/screens/` | How the kit and the demo should look. |

## Build it with Ghost Code
Make this repository a template on GitHub (Settings, then **Template repository**), and start each new app with **Use this template**. Connect the new repository to Ghost Code and say what to build: it reads AGENTS.md, PRODUCT.md and DESIGN.md first, every time.

## Keys and secrets
Never put an API key in the code or in a file that is saved to git. Put it in your host's settings, or in a `.env.local` file on your own computer: git ignores `.env`, `.env.*`, `*.pem` and `*.key`. Write the names your app needs (no values) in `.env.example`. `npm test` fails if a secret file or a key is found in the project.

## Before you ship

```bash
npm test
```

```bash
npm run build
```

Set `showKit: false` in `src/app.config.ts`. The built app is in `dist/`: put it on any static host (Vercel, Netlify, GitHub Pages).

## Built in
- 12 styles × light and dark, every text colour checked for readability by a test.
- Light and dark mode remembered, no flash on load.
- Works offline; data stays on the device. Installs to a phone's home screen.
- Keyboard, screen-reader and reduced-motion friendly. 44 px touch targets.
- React 19, TypeScript, Vite. All fonts bundled with the app; no outside calls.
