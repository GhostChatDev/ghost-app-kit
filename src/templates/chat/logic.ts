import type { Line } from "#src/components/index.ts";
import type { Room } from "#src/online/service.ts";
export type { Room } from "#src/online/service.ts";

// Without a service this is a practice room on this device. With one (supabase/chat.sql), rooms are shared with other people.
type Raw = { id: number; person: string; name: string; text: string; sent_at: string };
export const linesOf = (raw: Raw[], me: string): Line[] => raw.map((m) => ({ id: String(m.id), who: m.name, mine: m.person === me, text: m.text, at: Date.parse(m.sent_at) }));
// The invite people get: only the code, or a whole message with the code in it.
export const codeIn = (t: string) => t.toLowerCase().match(/(?:^|[^a-z0-9])([a-hj-km-np-z2-9]{12})(?![a-z0-9])/)?.[1] ?? "";
export const invite = (room: Pick<Room, "name" | "code">, address: string) => `Join “${room.name}”: open ${address} and use this code: ${room.code}`;
export const revive = (raw: unknown): Line[] => (Array.isArray(raw) ? raw.filter((l) => l && typeof l.id === "string" && typeof l.text === "string" && typeof l.at === "number").map((l) => ({ id: l.id, who: String(l.who ?? ""), mine: Boolean(l.mine), text: l.text, at: l.at })) : []);
// The room in the address a push message opens (supabase/chat-push.sql).
export const roomIn = (hash: string) => hash.match(/^#\/rooms\/([0-9a-f-]{36})$/)?.[1] ?? "";
export const ownerName = (people: readonly { person: string; name: string }[], ownerId: string | null) => people.find((p) => p.person === ownerId)?.name ?? "";
