import { StrictMode, Suspense, lazy, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/components.css";
import "./styles/app.css";
import { App } from "./App";
import { APP } from "./app.config.ts";
import { loadFonts } from "./lib/fonts.ts";
import { shownStyle } from "./lib/theme.ts";

// The kit (style gallery and idea picker) is its own bundle: your app never loads it. Turn it off in app.config.ts.
const Kit = lazy(() => import("./kit/Kit.tsx"));
const atKit = () => APP.showKit && location.hash.startsWith("#/kit");

function Root() {
  const [kit, setKit] = useState(atKit);
  useEffect(() => {
    const on = () => setKit(atKit());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return kit ? (
    <Suspense fallback={null}>
      <Kit />
    </Suspense>
  ) : (
    <App />
  );
}

void loadFonts(shownStyle());
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
