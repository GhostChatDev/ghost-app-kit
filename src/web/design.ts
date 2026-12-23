import { STYLES } from "../catalog/styles.ts";

// A website as plain data: what the studio edits, and what <Built> (built.tsx) draws. It is saved as src/app/site.json.
export type Art = { art: string; src?: string; alt: string };
export type Item = { title: string; price: string; text: string; picture: Art | null };
export type Tone = "plain" | "soft" | "sage" | "main" | "ink";
export type Kind = "hero" | "words" | "prices" | "steps" | "points" | "plans" | "questions" | "gallery" | "goods" | "times" | "strip" | "contact";
export type Section = { id: string; kind: Kind; tone: Tone; layout: string; menu: string; title: string; text: string; button: string; to: string; button2: string; to2: string; picture: Art | null; items: Item[] };
export type Design = { version: 1; id: string; template: string; name: string; description: string; email: string; foot: string; style: string; colour: string | null; sections: Section[] };

type Part = "title" | "text" | "picture" | "button" | "button2" | "tone" | "layout" | "menu" | "items";
type About = { name: string; hint: string; has: Part[]; item?: { name: string; title: string; price?: string; text?: string; long?: boolean; picture?: boolean } };
// What each section is called, which parts it has, and what its list holds. The editor is made from this.
export const KINDS: Record<Kind, About> = {
  hero: { name: "First screen", hint: "What it is, for whom, and one button", has: ["title", "text", "button", "button2", "picture", "layout", "tone"] },
  words: { name: "Words and a picture", hint: "A short story beside a picture", has: ["title", "text", "picture", "button", "tone", "menu"] },
  prices: { name: "Price list", hint: "A menu, prices or opening hours", has: ["title", "text", "items", "tone", "menu"], item: { name: "Line", title: "Name", price: "Price or time", text: "Small note" } },
  steps: { name: "Steps", hint: "How it works, in order", has: ["title", "text", "items", "tone", "menu"], item: { name: "Step", title: "Step", text: "What happens", long: true } },
  points: { name: "Reasons", hint: "What it does, one line each", has: ["title", "text", "items", "tone", "menu"], item: { name: "Reason", title: "In a few words", text: "One more sentence", long: true } },
  plans: { name: "Tickets or plans", hint: "Two or three choices with a price", has: ["title", "text", "items", "button", "tone", "menu"], item: { name: "Choice", title: "Name", price: "Price", text: "What you get, one on each line", long: true } },
  questions: { name: "Questions", hint: "Real questions, short answers", has: ["title", "text", "items", "tone", "menu"], item: { name: "Question", title: "Question", text: "Answer", long: true } },
  gallery: { name: "Gallery", hint: "Your work, in pictures", has: ["title", "text", "items", "tone", "menu"], item: { name: "Picture", title: "Name", text: "Small note", picture: true } },
  goods: { name: "Things to buy", hint: "Products with a price; people order by email", has: ["title", "text", "items", "button", "tone", "menu"], item: { name: "Product", title: "Name", price: "Price", text: "One line", picture: true } },
  times: { name: "Programme", hint: "What happens when", has: ["title", "text", "items", "tone", "menu"], item: { name: "Time", title: "What", price: "Time", text: "Small note" } },
  strip: { name: "Moving row", hint: "Names or words passing by", has: ["items", "tone"], item: { name: "Word", title: "Word" } },
  contact: { name: "Contact form", hint: "Opens the visitor's own email app", has: ["title", "text", "button", "tone", "menu"] },
};
export const TONES: [Tone, string][] = [["plain", "Plain"], ["soft", "Soft"], ["sage", "Calm"], ["main", "Main colour"], ["ink", "Dark"]];
export const LAYOUTS: [string, string][] = [["split", "Side by side"], ["poster", "Over the picture"], ["type", "Big words"], ["under", "Picture below"]];
export const MOST = { sections: 24, items: 40, text: 4000 };

// ---- Always good data -------------------------------------------------------------------------------------------
const text = (v: unknown, most = MOST.text) => (typeof v === "string" ? v.slice(0, most) : "");
const rec = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
// Pictures come from the kit's drawings, from this project (pictures/...), or are carried inside the design itself.
export const goodSrc = (s: string) => /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s) || /^pictures\/[a-z0-9-]+\.(webp|png|jpg)$/.test(s);
export function picture(v: unknown): Art | null {
  const o = rec(v), src = typeof o.src === "string" && goodSrc(o.src) ? o.src : undefined;
  if (!src && typeof o.art !== "string") return null;
  return { art: text(o.art, 20), ...(src ? { src } : {}), alt: text(o.alt, 200) };
}
// Where a button may go: a place on the page, a web address, an email or a phone number. Never a script.
export function goodLink(to: string): string {
  const t = to.trim();
  if (/^#[a-z0-9-]+$/i.test(t) || /^(https?:\/\/|mailto:|tel:)\S+$/i.test(t)) return t;
  if (/^[^\s@/:]+@[^\s@/:]+\.[a-z]{2,}$/i.test(t)) return `mailto:${t}`;
  if (/^\+?[\d\s()-]{5,}$/.test(t)) return `tel:${t.replace(/[^\d+]/g, "")}`;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(t)) return `https://${t}`;
  return "";
}
export const item = (v: unknown = {}): Item => { const o = rec(v); return { title: text(o.title), price: text(o.price, 60), text: text(o.text), picture: picture(o.picture) }; };
export function section(kind: Kind, id: string, v: unknown = {}): Section {
  const o = rec(v);
  return {
    id, kind, tone: TONES.some(([t]) => t === o.tone) ? (o.tone as Tone) : "plain", layout: LAYOUTS.some(([l]) => l === o.layout) ? String(o.layout) : "split",
    menu: text(o.menu, 40), title: text(o.title), text: text(o.text), button: text(o.button, 60), to: text(o.to, 500), button2: text(o.button2, 60), to2: text(o.to2, 500),
    picture: picture(o.picture), items: (Array.isArray(o.items) ? o.items : []).slice(0, MOST.items).map(item),
  };
}
export const goodColour = (v: unknown): string | null => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : null);
// Turns anything (an old file, a broken one) into a design, or null when it isn't one.
export function revive(v: unknown): Design | null {
  const o = rec(v);
  if (o.version !== 1 || !Array.isArray(o.sections)) return null;
  const seen = new Set<string>();
  const sections = o.sections.filter((s) => Object.hasOwn(KINDS, String(rec(s).kind))).slice(0, MOST.sections).map((s) => {
    const { kind, id } = rec(s) as { kind: Kind; id: unknown };
    const keep = typeof id === "string" && /^[a-z][a-z0-9-]{0,40}$/.test(id) && id !== "content" && id !== "root" && !seen.has(id) ? id : freeId([...seen], kind);
    seen.add(keep);
    return section(kind, keep, s);
  });
  return { version: 1, id: text(o.id, 60) || "site", template: text(o.template, 20) || "cafe", name: text(o.name, 80).trim() || "My website", description: text(o.description, 300), email: text(o.email, 120), foot: text(o.foot, 300), style: STYLES.some((s) => s.id === o.style) ? String(o.style) : STYLES[0].id, colour: goodColour(o.colour), sections };
}

// ---- Changes ----------------------------------------------------------------------------------------------------
export function freeId(ids: string[], kind: string) { let n = 1; while (ids.includes(`${kind}-${n}`)) n++; return `${kind}-${n}`; }
export const change = (d: Design, id: string, c: Partial<Section>): Design => ({ ...d, sections: d.sections.map((s) => (s.id === id ? { ...s, ...c } : s)) });
export const drop = <T,>(xs: T[], at: number) => xs.filter((_, n) => n !== at);
export function shift<T>(xs: T[], at: number, by: -1 | 1): T[] {
  const to = at + by;
  if (to < 0 || to >= xs.length) return xs;
  const out = [...xs];
  [out[at], out[to]] = [out[to], out[at]];
  return out;
}
// Puts a new section after another one (or at the end), with words that say what goes there.
export function add(d: Design, kind: Kind, after?: string): Design {
  if (d.sections.length >= MOST.sections) return d;
  const k = KINDS[kind], n = (d.sections.findIndex((s) => s.id === after) + 1) || d.sections.length;
  const some = k.item ? [1, 2, 3].map((i) => item({ title: `${k.item!.name} ${i}`, price: k.item!.price ? (kind === "times" ? `${17 + i}:00` : "€10") : "", text: k.item!.text ? "Write one line here" : "", picture: k.item!.picture ? { art: ["lamp", "cup", "vase"][i - 1], alt: "" } : null })) : [];
  const s = section(kind, freeId(d.sections.map((x) => x.id), kind), { title: k.has.includes("title") ? k.name : "", text: kind === "words" || kind === "hero" ? "Write two or three sentences here." : "", button: kind === "contact" ? "Send" : kind === "goods" ? "Order by email" : "", picture: k.has.includes("picture") ? { art: "hills", alt: "" } : null, tone: kind === "strip" ? "main" : "plain", items: some });
  return { ...d, sections: [...d.sections.slice(0, n), s, ...d.sections.slice(n)] };
}
export function copy(d: Design, id: string): Design {
  const n = d.sections.findIndex((s) => s.id === id);
  if (n < 0 || d.sections.length >= MOST.sections) return d;
  const s = { ...structuredClone(d.sections[n]), id: freeId(d.sections.map((x) => x.id), d.sections[n].kind), menu: "" };
  return { ...d, sections: [...d.sections.slice(0, n + 1), s, ...d.sections.slice(n + 1)] };
}
// What is still missing, in words, before it goes online. Each says which section it is about.
export function missing(d: Design): { id?: string; text: string }[] {
  const out: { id?: string; text: string }[] = [], ids = d.sections.map((s) => `#${s.id}`);
  if (d.sections.some((s) => s.kind === "contact" || s.kind === "goods") && (!goodLink(d.email).startsWith("mailto:") || /@example\./.test(d.email))) out.push({ text: "Put your real email in Details: the form writes to it." });
  if (!d.description.trim()) out.push({ text: "Write one line about your website in Details. Search engines show it." });
  if (d.sections.filter((s) => s.kind === "hero").length !== 1) out.push({ text: "Use exactly one First screen: it holds the main heading." });
  for (const s of d.sections) {
    const has = (p: Part) => KINDS[s.kind].has.includes(p), name = s.title || KINDS[s.kind].name;
    for (const [b, to] of [["button", "to"], ["button2", "to2"]] as const)
      if (has(b) && s.kind !== "contact" && s.kind !== "goods" && s[b] && (!goodLink(s[to]) || /example\./.test(s[to]) || (s[to].startsWith("#") && !ids.includes(s[to])))) out.push({ id: s.id, text: `“${s[b]}” in “${name}” doesn't go anywhere yet.` });
    if (s.picture?.src && has("picture") && !s.picture.alt.trim()) out.push({ id: s.id, text: `Say what the picture in “${name}” shows, for people who can't see it.` });
    if (has("title") && !s.title.trim()) out.push({ id: s.id, text: `“${KINDS[s.kind].name}” has no heading.` });
  }
  return out;
}

// ---- Undo -------------------------------------------------------------------------------------------------------
export type Past = { now: Design; back: Design[]; next: Design[]; key: string };
export const begin = (now: Design): Past => ({ now, back: [], next: [], key: "" });
// Typing in one field counts as one step (`key` names the field); everything else is a step of its own.
export const put = (p: Past, now: Design, key = ""): Past => (now === p.now ? p : key && key === p.key ? { ...p, now, next: [] } : { now, back: [...p.back, p.now].slice(-100), next: [], key });
export const undo = (p: Past): Past => (p.back.length ? { now: p.back[p.back.length - 1], back: p.back.slice(0, -1), next: [p.now, ...p.next], key: "" } : p);
export const redo = (p: Past): Past => (p.next.length ? { now: p.next[0], back: [...p.back, p.now], next: p.next.slice(1), key: "" } : p);
