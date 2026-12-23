// npm run new                                        : lists the ready templates
// npm run new -- --template cafe                     : makes the café website your project
// npm run new -- --template budget --name "Penny" --style ocean
// It copies the template into src/app (yours to change), and writes the name, look, icons and PRODUCT.md.
// If src/app already holds your work it stops; --replace starts over on purpose.
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { templateBrief } from "../src/catalog/pick.ts";
import { STYLES } from "../src/catalog/styles.ts";
import { KINDS, TEMPLATES, templateOf } from "../src/catalog/templates.ts";
import { icons } from "./icons.ts";
import { opts, writeProject } from "./write.ts";

const args = process.argv.slice(2);
const opt = opts(args);
const dir = opt("dir") ?? process.cwd();
const kit = join(dirname(fileURLToPath(import.meta.url)), "..");
const id = opt("template") ?? (args[0]?.startsWith("--") ? undefined : args[0]);

const list = () => KINDS.map(([k, name]) => `${name}\n${TEMPLATES.filter((t) => t.kind === k).map((t) => `  ${t.id.padEnd(10)} ${t.use}`).join("\n")}`).join("\n\n");
const stop = (text: string) => (console.error(text), process.exit(1));

if (!id) {
  console.log(`${list()}\n\nStart one:  npm run new -- --template cafe --name "My Café" --style warm\nStyles:     ${STYLES.map((s) => s.id).join(", ")}`);
  process.exit(0);
}
const t = templateOf(id) ?? stop(`No template “${id}”.\n\n${list()}`);
const style = STYLES.find((s) => s.id === (opt("style") ?? t.style)) ?? stop(`No style “${opt("style")}”. Styles: ${STYLES.map((s) => s.id).join(", ")}`);
const name = opt("name")?.trim() || t.name;

const app = join(dir, "src/app");
const untouched = !existsSync(join(app, "index.tsx")) || (readdirSync(app).length === 1 && /^export \{ default \} from "#src\/templates\/lists\/index\.tsx";$/m.test(readFileSync(join(app, "index.tsx"), "utf8")));
if (!untouched && !args.includes("--replace")) stop("src/app already holds a project. Nothing was changed.\nTo start over and lose what is in src/app, add --replace (save your work in git first).");

rmSync(app, { recursive: true, force: true });
cpSync(join(kit, "src/templates", t.id), app, { recursive: true });
const own = (f: string, change: (s: string) => string) => writeFileSync(join(app, f), change(readFileSync(join(app, f), "utf8")));
own("index.tsx", (s) => s.replace(/^const NAME = ".*";$/m, () => `const NAME = ${JSON.stringify(name)};`).replace(/(<(?:CanvasGame|GameFrame)[^>]*? name=)"[^"]*"/g, (_, a) => `${a}{${JSON.stringify(name)}}`));
writeProject(dir, { name, oneLine: t.oneLine, idea: t.id, template: t.id, style });
writeFileSync(join(dir, "PRODUCT.md"), templateBrief(t, name, style));
let drawn = "public/ icons";
try {
  await icons(dir, style, t.kind);
} catch {
  drawn = "(the icons were not made: run npm install, then npm run icons)";
}
console.log(`${name} is ready: ${t.use.toLowerCase()}, in ${style.name}.

Written: src/app, PRODUCT.md, src/app.config.ts, src/styles/tokens.css, index.html, ${drawn}
See it:  npm run dev
Change:  src/app/index.tsx (${t.edit})
Look:    npm run pick -- --style <id>
Then ask Ghost Code: "Read AGENTS.md and PRODUCT.md, then change ... "`);
