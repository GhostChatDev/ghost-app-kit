// Notes: newest first, pinned on top, found by any words in any order.
export type Note = { id: string; text: string; pinned: boolean; at: number };
export const titleOf = (n: Note) => n.text.split("\n").find((l) => l.trim())?.trim().slice(0, 80) || "Empty note";
export const restOf = (n: Note) => n.text.split("\n").filter((l) => l.trim()).slice(1).join(" ").slice(0, 120);
export const save = (ns: Note[], id: string, text: string, now: number): Note[] => (ns.some((n) => n.id === id) ? ns.map((n) => (n.id === id && n.text !== text ? { ...n, text, at: now } : n)) : [...ns, { id, text, pinned: false, at: now }]);
export const pin = (ns: Note[], id: string) => ns.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n));
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
export function find(ns: Note[], q: string): Note[] {
  const words = fold(q).split(/\s+/).filter(Boolean);
  return ns.filter((n) => words.every((w) => fold(n.text).includes(w))).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at - a.at);
}
export const tidy = (ns: Note[]) => ns.filter((n) => n.text.trim());
export const revive = (raw: unknown): Note[] => (Array.isArray(raw) ? raw.filter((n) => n && typeof n.id === "string" && typeof n.text === "string").map((n) => ({ id: n.id, text: n.text, pinned: Boolean(n.pinned), at: Number(n.at) || 0 })) : []);
