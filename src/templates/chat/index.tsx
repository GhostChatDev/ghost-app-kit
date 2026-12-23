import { useCallback, useEffect, useState, type FormEvent } from "react";
import { MessageCircle, Plus } from "lucide-react";
import { AppShell, Button, EmptyState, Field, Row, Sheet, Thread, Trouble, useToast, Waiting, type Line } from "#src/components/index.ts";
import { useStored } from "#src/lib/stored.ts";
import { getService, openAccount, useAccount } from "#src/online/account.ts";
import { hasAccounts } from "#src/online/config.ts";
import { sayWhy } from "#src/online/words.ts";
import { codeIn, invite, linesOf, revive, type Room } from "./logic.ts";

// Private rooms for people who have the invite code. Without a service it is a practice room only you can see.
const NAME = "Round Table";
const SCREENS = [{ id: "rooms", name: "Rooms", icon: MessageCircle }] as const;

export default function Chat() { return hasAccounts ? <Rooms /> : <Practice />; }

function Practice() {
  const { value: lines, set, saved } = useStored<Line[]>("chat:practice", revive);
  const add = (text: string, who = "You") => ({ id: `${Date.now()}-${lines.length}-${text.length}`, who, mine: who === "You", text, at: Date.now() });
  return (
    <AppShell name={NAME} screens={SCREENS} at="rooms" onGo={() => undefined} saved={saved} data={lines} onDelete={() => set([])}>
      <h1>Practice room</h1><p className="muted">Only you can see this. To talk with other people, connect accounts and chat (ONLINE.md).</p>
      {lines.length ? null : <EmptyState title="Say something" text="Write a line below to see how a room looks." action={<Button onClick={() => set([add("Shall we eat outside on Saturday?", "Kim (sample)"), add("Yes! I'll bring the bread."), add("Then I'll bring a lemon cake and the big blanket.", "Sam (sample)")])}>Try with examples</Button>} />}
      <Thread label="Practice room" lines={lines} onSend={(t) => (set([...lines, add(t)]), true)} onRemove={(id) => set(lines.filter((l) => l.id !== id))} />
    </AppShell>
  );
}

function Rooms() {
  const { who, ready } = useAccount();
  const [rooms, setRooms] = useState<Room[] | null>(null), [at, setAt] = useState(""), [wrong, setWrong] = useState(""), [adding, setAdding] = useState(false);
  const [close] = useState(() => () => setAdding(false));
  const { say, toast } = useToast();
  const load = useCallback(async () => {
    try { setRooms(await (await getService()).rooms.mine()); setWrong(""); } catch (e) { setWrong(sayWhy((e as Error).message)); }
  }, []);
  const id = who?.id;
  useEffect(() => { void getService().catch((e) => setWrong(sayWhy((e as Error).message))); }, []);
  useEffect(() => { setRooms(null); setAt(""); if (id) void load(); }, [id, load]);
  const room = rooms?.find((r) => r.id === at);
  const share = async (r: Room) => {
    const text = invite(r, location.href.split("#")[0]);
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); say("Invite copied. Send it to someone you trust."); } } catch (e) { if ((e as Error).name !== "AbortError") say(`The code is ${r.code}`); }
  };
  const leave = async (r: Room) => { try { await (await getService()).rooms.leave(r.id); setAt(""); await load(); say(`You left ${r.name}`); } catch (e) { say(sayWhy((e as Error).message)); } };
  return (
    <AppShell name={NAME} screens={SCREENS} at="rooms" onGo={() => undefined} data={rooms ?? []} onDelete={() => say("Rooms are shared. Leave a room, or delete your account, to take yourself out.")} action={who ? <Button kind="primary" onClick={() => setAdding(true)}><Plus size={18} aria-hidden="true" /> Room</Button> : undefined}>
      {wrong && !rooms ? <Trouble title="The rooms didn't load" text={wrong} onAgain={() => (setWrong(""), void load())} />
        : !ready ? <Waiting what="your rooms" />
        : !who ? <EmptyState title="Sign in to talk" text="Rooms are private: only people with the invite can read them." action={<Button kind="primary" onClick={openAccount}>Sign in</Button>} />
        : !rooms ? <Waiting what="your rooms" />
        : room ? <OneRoom key={room.id} room={room} me={who.id} onBack={() => setAt("")} onShare={() => void share(room)} onLeave={() => void leave(room)} />
        : <><h1>Rooms</h1>{rooms.length ? <ul className="rows">{rooms.map((r) => <Row key={r.id} title={r.name} onOpen={() => setAt(r.id)} />)}</ul> : <EmptyState title="No rooms yet" text="Make one and send the invite, or join with a code someone sent you." action={<Button kind="primary" onClick={() => setAdding(true)}>Make or join a room</Button>} />}</>}
      {adding && who ? <AddRoom name={who.name ?? ""} onClose={close} onDone={(r) => (setAdding(false), void load().then(() => setAt(r)))} /> : null}
      {toast}
    </AppShell>
  );
}

function OneRoom({ room, me, onBack, onShare, onLeave }: { room: Room; me: string; onBack: () => void; onShare: () => void; onLeave: () => void }) {
  const [lines, setLines] = useState<Line[] | null>(null), [people, setPeople] = useState(""), [wrong, setWrong] = useState(""), [sure, setSure] = useState(false);
  const [close] = useState(() => () => setSure(false));
  const look = useCallback(async () => {
    try { const next = linesOf(await (await getService()).rooms.read(room.id), me); setLines((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next)); setWrong(""); } catch (e) { setWrong(sayWhy((e as Error).message)); }
  }, [room.id, me]);
  useEffect(() => {
    void look();
    const t = setInterval(() => document.visibilityState === "visible" && void look(), 4000);
    return () => clearInterval(t);
  }, [look]);
  // Who is here: asked again when something new was said, as that may be someone new.
  useEffect(() => { void getService().then((s) => s.rooms.people(room.id)).then((p) => setPeople(p.map((x) => x.name).join(", ")), () => undefined); }, [lines, room.id]);
  const act = async (f: () => Promise<void>) => { try { await f(); } catch (e) { setWrong(sayWhy((e as Error).message)); return false; } await look(); return true; };
  return (
    <>
      <div className="split"><div><h1>{room.name}</h1>{people ? <p className="muted">{people}</p> : null}</div><div className="do"><Button onClick={onBack}>All rooms</Button><Button kind="primary" onClick={onShare}>Invite</Button><Button onClick={() => setSure(true)}>Leave</Button></div></div>
      {wrong ? <p role="alert" className="is-wrong">{wrong}</p> : null}
      {lines ? <Thread label={room.name} lines={lines} onSend={(t) => act(async () => (await getService()).rooms.say(room.id, t))} onRemove={(id) => void act(async () => (await getService()).rooms.unsay(Number(id)))} /> : wrong ? null : <Waiting what="the conversation" />}
      {sure ? <Sheet title={`Leave ${room.name}?`} onClose={close} actions={<><Button onClick={close}>Stay</Button><Button kind="danger" onClick={onLeave}>Leave</Button></>}><p>You need the invite to come back. What you wrote stays for the others; when the last person leaves, the room is deleted.</p></Sheet> : null}
    </>
  );
}

function AddRoom({ name, onClose, onDone }: { name: string; onClose: () => void; onDone: (id: string) => void }) {
  const [f, setF] = useState({ me: name, room: "", code: "" }), [wrong, setWrong] = useState(""), [busy, setBusy] = useState(false);
  const go = (join: boolean) => async (e: FormEvent) => {
    e.preventDefault();
    const code = codeIn(f.code);
    if (!f.me.trim() || (join ? !code : !f.room.trim())) return setWrong(!f.me.trim() ? "Write the name other people will see." : join ? "Paste the invite, or its code of 12 letters and numbers." : "Give the room a name.");
    setBusy(true);
    try { const s = (await getService()).rooms; onDone(join ? await s.join(code, f.me) : await s.make(f.room, f.me)); } catch (x) { setWrong(sayWhy((x as Error).message)); setBusy(false); }
  };
  const put = (k: keyof typeof f) => (e: { target: { value: string } }) => (setWrong(""), setF({ ...f, [k]: e.target.value }));
  return (
    <Sheet title="Make or join a room" onClose={onClose}>
      <div className="form"><Field label="Your name in the room" maxLength={40} autoComplete="nickname" value={f.me} onChange={put("me")} />{wrong ? <p role="alert" className="is-wrong">{wrong}</p> : null}</div>
      <form className="form" onSubmit={go(false)} noValidate><Field label="Name of the new room" maxLength={80} value={f.room} onChange={put("room")} /><Button kind="primary" type="submit" disabled={busy}>Make the room</Button></form>
      <form className="form" onSubmit={go(true)} noValidate><Field label="Or paste an invite" value={f.code} onChange={put("code")} /><Button type="submit" disabled={busy}>Join</Button></form>
    </Sheet>
  );
}
