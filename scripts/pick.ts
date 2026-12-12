// npm run pick                      : chooses everything at random
// npm run pick -- --genre money     : a money app; the idea, style, twist and audience are chosen for you
// npm run pick -- --idea budget --style luxe --twist 3 --audience 5
// npm run pick -- --seed 42         : the same seed always gives the same pick
// npm run pick -- --dry             : only print the brief; change no file
// Writes PRODUCT.md, src/app.config.ts (your app's name, idea, style), the style block in src/styles/tokens.css,
// and the name and colours in index.html and public/manifest.webmanifest.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { withStyle } from "../src/catalog/css.ts";
import { brief, command, pick, type Choice } from "../src/catalog/pick.ts";

const args = process.argv.slice(2);
const opt = (name: string) => {
  const n = args.indexOf(`--${name}`);
  return n >= 0 ? args[n + 1] : undefined;
};
const num = (name: string) => (opt(name) === undefined ? undefined : Number(opt(name)));
const dir = opt("dir") ?? process.cwd(); // the project folder (tests point it at a copy)

try {
  const c: Choice = { genre: opt("genre"), idea: opt("idea"), style: opt("style"), twist: num("twist"), audience: num("audience"), seed: num("seed") };
  const p = pick(c);
  const md = brief(p);
  if (args.includes("--dry")) {
    console.log(md);
    process.exit(0);
  }
  const edit = (file: string, change: (s: string) => string) => {
    const path = join(dir, file);
    writeFileSync(path, change(readFileSync(path, "utf8")));
  };
  const name = p.idea.name;
  const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
  writeFileSync(join(dir, "PRODUCT.md"), md);
  edit("src/app.config.ts", (s) =>
    s.replace(/name: ".*?",/, `name: ${JSON.stringify(name)},`).replace(/idea: ".*?",/, `idea: ${JSON.stringify(p.idea.id)},`).replace(/style: ".*?",/, `style: ${JSON.stringify(p.style.id)},`),
  );
  edit("src/styles/tokens.css", (s) => withStyle(s, p.style));
  edit("index.html", (s) =>
    s.replace(/<title>.*?<\/title>/, `<title>${esc(name)}</title>`)
      .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(p.idea.oneLine)}`)
      .replace(/(<meta name="theme-color" content=")[^"]*(" media="\(prefers-color-scheme: light\)")/, `$1${p.style.light.bg}$2`)
      .replace(/(<meta name="theme-color" content=")[^"]*(" media="\(prefers-color-scheme: dark\)")/, `$1${p.style.dark.bg}$2`),
  );
  edit("public/manifest.webmanifest", (s) => {
    const m = JSON.parse(s);
    Object.assign(m, { name, short_name: name.slice(0, 12), description: p.idea.oneLine, background_color: p.style.light.bg, theme_color: p.style.light.primary });
    return JSON.stringify(m, null, 2) + "\n";
  });
  console.log(`${p.genre.emoji}  ${name}: ${p.idea.oneLine}
   Style: ${p.style.name} · For: ${p.audience} · Twist: ${p.twist}

Written: PRODUCT.md, src/app.config.ts, src/styles/tokens.css, index.html, public/manifest.webmanifest
Pick this again: ${command(p)}
Next: npm run dev, then ask Ghost Code: "Read PRODUCT.md and build version 1."`);
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
