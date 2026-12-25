import { useEffect } from "react";
import { getService, useAccount } from "../online/account.ts";
import { ONLINE } from "../online/config.ts";
import { choicesOf, inTurn, PUSH_KEY, revivePush } from "../online/push-away.ts";
import { useStored } from "./stored.ts";
import { phonePush } from "./phone.ts";
import { disablePush, enablePush, browserSubscription, type PushPreferences } from "../online/push.ts";

// A person's choices for this device. No push service: the switches are not shown.
export function usePush() {
  const { who } = useAccount();
  const { value: stored, set, again } = useStored(PUSH_KEY, revivePush);
  useEffect(() => again(), [who?.id, again]); // signing out clears them
  const mine = choicesOf(stored, who?.id), prefs = { chat: mine.chat, bookings: mine.bookings };
  const change = (next: PushPreferences) => inTurn(async () => {
    if (!who) throw new Error("Sign in to choose messages.");
    const before = stored, owner = who.id;
    set({ ...next, owner, endpoint: mine.endpoint });
    try {
      const s = await getService(), db = s.pushClient(), native = await phonePush();
      if (!next.chat && !next.bookings) {
        if (native) await native.disable(db, mine.endpoint);
        else await disablePush(db, mine.endpoint);
        set({ ...next, owner, endpoint: undefined });
      } else if (native) {
        const endpoint = await native.register(db, next);
        set({ ...next, owner, endpoint });
      } else {
        if (!ONLINE.pushPublicKey) throw new Error("Push messages are not set up yet.");
        if ((await enablePush(db, ONLINE.pushPublicKey, next)) !== "on") throw new Error("This browser does not allow messages.");
        const subscription = await browserSubscription();
        set({ ...next, owner, endpoint: subscription?.endpoint });
      }
    } catch (e) { set(before); throw e; }
  });
  return { prefs, change, who };
}
