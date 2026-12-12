import { useEffect } from "react";
import { Button } from "./Button";

// A short message at the bottom, with Undo when something was removed. It goes by itself after a few seconds.
export function Toast({ text, onUndo, onDone, ms = 5000 }: { text: string; onUndo?: () => void; onDone: () => void; ms?: number }) {
  useEffect(() => {
    const t = setTimeout(onDone, ms);
    return () => clearTimeout(t);
  }, [onDone, ms]);
  return (
    <div className="toast" role="status" aria-live="polite">
      <span>{text}</span>
      {onUndo ? (
        <Button onClick={() => (onUndo(), onDone())}>Undo</Button>
      ) : null}
    </div>
  );
}
