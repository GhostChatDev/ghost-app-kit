import { getService, useAccount } from "../online/account.ts";
import { ONLINE } from "../online/config.ts";
import { useStored } from "./stored.ts";
import { phonePush } from "./phone.ts";
import { disablePush, enablePush, savePushPreferences, type PushPreferences } from "../online/push.ts";

// A person's choices for this device. No push service: the switches are not shown.
const revive = (raw: unknown): PushPreferences => ({ chat: typeof raw === "object" && raw && "chat" in raw ? Boolean(raw.chat) : true, bookings: typeof raw === "object" && raw && "bookings" in raw ? Boolean(raw.bookings) : true });
export function usePush() {
  const { who } = useAccount();
  const { value: prefs, set } = useStored("push:v1", revive);
  const change = async (next: PushPreferences) => {
    if (!who) throw new Error("Sign in to choose messages.");
    const before = prefs;
    set(next);
    try {
      const s = await getService(), db = s.pushClient();
      if (!next.chat && !next.bookings) await disablePush(db);
      else {
        const native = await phonePush();
        if (native) await native.register(db, next);
        else {
          if (!ONLINE.pushPublicKey) throw new Error("Push messages are not set up yet.");
          if ((await enablePush(db, ONLINE.pushPublicKey, next)) !== "on") throw new Error("This browser does not allow messages.");
        }
      }
    } catch (e) { set(before); throw e; }
  };
  const choose = async (kind: keyof PushPreferences, on: boolean) => {
    const next = { ...prefs, [kind]: on };
    if (who) await savePushPreferences((await getService()).pushClient(), next);
    set(next);
  };
  return { prefs, change, choose, who };
}
