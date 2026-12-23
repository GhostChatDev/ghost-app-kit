import { empty, revive, type State } from "./logic.ts";

// Kept on this device only (localStorage): no account, nothing uploaded. If the browser won't save (a private window,
// storage full), the app still works for this visit and says so once.
const KEY = "app:lists";

export function load(): State {
  try {
    return revive(JSON.parse(localStorage.getItem(KEY) ?? "null"));
  } catch {
    return empty();
  }
}

export function save(s: State): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
