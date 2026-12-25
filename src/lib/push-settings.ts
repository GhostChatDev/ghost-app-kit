import { getService, useAccount } from "../online/account.ts";
import { ONLINE } from "../online/config.ts";
import { useStored } from "./stored.ts";
import { phonePush } from "./phone.ts";
import { disablePush, enablePush, browserSubscription, type PushPreferences } from "../online/push.ts";

// A person's choices for this device. No push service: the switches are not shown.
const revive = (raw: unknown): PushPreferences & { endpoint?: string } => ({ chat: typeof raw === "object" && raw && "chat" in raw ? Boolean(raw.chat) : false, bookings: typeof raw === "object" && raw && "bookings" in raw ? Boolean(raw.bookings) : false, endpoint: typeof raw === "object" && raw && "endpoint" in raw && typeof raw.endpoint === "string" ? raw.endpoint : undefined });
export function usePush() {
  const { who } = useAccount();
  const { value: stored, set } = useStored("push:v1", revive);
  const prefs = { chat: stored.chat, bookings: stored.bookings };
  const change = async (next: PushPreferences) => {
    if (!who) throw new Error("Sign in to choose messages.");
    const before = stored;
    set({ ...next, endpoint: stored.endpoint });
    try {
      const s = await getService(), db = s.pushClient(), native = await phonePush();
      if (!next.chat && !next.bookings) {
        if (native) await native.disable(db, stored.endpoint);
        else await disablePush(db, stored.endpoint);
        set({ ...next, endpoint: undefined });
      } else if (native) {
        const endpoint = await native.register(db, next);
        set({ ...next, endpoint });
      } else {
        if (!ONLINE.pushPublicKey) throw new Error("Push messages are not set up yet.");
        if ((await enablePush(db, ONLINE.pushPublicKey, next)) !== "on") throw new Error("This browser does not allow messages.");
        const subscription = await browserSubscription();
        set({ ...next, endpoint: subscription?.endpoint });
      }
    } catch (e) { set(before); throw e; }
  };
  return { prefs, change, who };
}
