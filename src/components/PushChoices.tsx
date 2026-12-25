import { useState } from "react";
import { Bell } from "lucide-react";
import { Switch } from "./parts.tsx";
import { Button } from "./Button.tsx";
import { usePush } from "../lib/push-settings.ts";
import { ONLINE, hasAccounts } from "../online/config.ts";

// Explicit choices, not a permission prompt on page load.
export function PushChoices() {
  const { prefs, change, who } = usePush();
  const [busy, setBusy] = useState(false), [wrong, setWrong] = useState("");
  if (!hasAccounts || !who) return null;
  const flip = async (kind: "chat" | "bookings", on: boolean) => {
    setBusy(true); setWrong("");
    try { await change({ ...prefs, [kind]: on }); }
    catch (e) { setWrong((e as Error).message); }
    finally { setBusy(false); }
  };
  return <section className="form" aria-label="Push messages">
    <h2><Bell size={18} aria-hidden="true" /> Messages while you're away</h2>
    <p className="muted">New room messages and bookings, on this device. Turn both off to stop them.</p>
    <Switch label="Chat messages" on={prefs.chat} onChange={(on) => void flip("chat", on)} />
    <Switch label="New bookings" on={prefs.bookings} onChange={(on) => void flip("bookings", on)} />
    {wrong ? <p role="alert" className="is-wrong">{wrong}</p> : null}
    {busy ? <p role="status">Saving your choices…</p> : null}
    {!ONLINE.pushPublicKey ? <p className="muted">The owner still needs to connect browser push.</p> : null}
    <Button kind="ghost" disabled={busy || (!prefs.chat && !prefs.bookings)} onClick={() => void change({ chat: false, bookings: false }).catch((e) => setWrong((e as Error).message))}>Turn off on this device</Button>
  </section>;
}
