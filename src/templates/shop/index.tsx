import { useEffect, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { Art, Button, EmptyState, Sheet, Stepper, useToast } from "#src/components/index.ts";
import { Reveal, Tilt } from "#src/motion/index.tsx";
import { Band, Hero, Site } from "#src/web/index.tsx";
import type { Page } from "#src/lib/site.tsx";
import { ONLINE } from "#src/online/config.ts";
import { checkout, paidNow } from "#src/online/pay.ts";
import { lines, money, order, put, revive, total, type Basket } from "./logic.ts";
import { THINGS } from "./things.ts";

// A small shop with a working basket. What you sell is in things.ts. Orders go by email until you connect Stripe (PAY.md).
const NAME = "Lamp & Loaf";
const EMAIL = "orders@example.com";
export const pages: Page[] = [{ path: "/", title: `${NAME}: a few good things for the house`, description: "Lamps, cups and vases from small workshops. Six things, all in stock." }];
const KEY = "shop:basket";

export default function Shop() {
  const [basket, setBasket] = useState<Basket>({});
  const [open, setOpen] = useState(false);
  const [pay, setPay] = useState<{ busy?: boolean; wrong?: string }>({}), [paid, setPaid] = useState("");
  const { say, toast } = useToast();
  // The page is built without the basket, so it is read once the page is in the browser.
  useEffect(() => {
    try { setBasket(revive(JSON.parse(localStorage.getItem(KEY) ?? "null"))); } catch { /* starts empty */ }
    const back = paidNow(location.search);
    if (!back) return;
    setPaid(back);
    if (back === "yes") { setBasket({}); try { localStorage.removeItem(KEY); } catch { /* it was never kept */ } }
    history.replaceState(null, "", location.pathname + location.hash); // loading the page again doesn't say it twice
  }, []);
  useEffect(() => { const again = (e: PageTransitionEvent) => e.persisted && setPay({}); addEventListener("pageshow", again); return () => removeEventListener("pageshow", again); }, []);
  const keep = (b: Basket) => {
    setBasket(b);
    try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* lasts for this visit */ }
  };
  const goPay = async () => {
    setPay({ busy: true });
    const r = await checkout(Object.fromEntries(lines(basket, THINGS).map((l) => [l.id, l.n])), total(basket, THINGS), ONLINE.pay);
    if (r.url) location.href = r.url;
    else setPay({ wrong: r.wrong });
  };
  const n = lines(basket, THINGS).reduce((a, l) => a + l.n, 0); // only what is still sold
  const [close] = useState(() => () => setOpen(false));
  return (
    <Site name={NAME} links={[["Everything", "#things"]]} foot={<p>{NAME}. Sample shop: change things.ts to what you sell.</p>}>
      {paid ? <p className="paid" role="status">{paid === "yes" ? "Thank you, your order is in. We'll write when it's on its way." : "You stopped before paying. Your basket is still here."}</p> : null}
      <Hero layout="split" tone="sage" title="Six good things for the house" text="Made in small workshops and packed by us. If something arrives broken, we send another." actions={[["Look around", "#things"]]} art={<Art name="vase" alt="A white vase with one orange flower" />} />
      <Band id="things" title="Everything we sell" wide>
        <ul className="goods">
          {THINGS.map((t, i) => (
            <Reveal key={t.id} as="li" i={i % 3}>
              <Tilt most={5}><Art name={t.art} alt={t.name} /></Tilt>
              <div className="good"><div><h3>{t.name}</h3><p>{t.line}</p></div><strong>{money(t.cents)}</strong></div>
              <Button aria-label={`Add to basket: ${t.name}`} onClick={() => (keep(put(basket, t.id, (basket[t.id] ?? 0) + 1)), say(`${t.name} is in your basket`, () => keep(basket)))}>Add to basket</Button>
            </Reveal>
          ))}
        </ul>
      </Band>
      <Button kind="primary" className="bag" onClick={() => setOpen(true)}><ShoppingBag size={20} aria-hidden="true" /> Basket <span key={n} className="pop">{n}</span></Button>
      {open ? (
        <Sheet title="Your basket" onClose={close} actions={n ? <><a className={`btn ${ONLINE.pay ? "btn-quiet" : "btn-primary"}`} href={order(EMAIL, basket, THINGS)}>Order by email</a>{ONLINE.pay ? <Button kind="primary" disabled={pay.busy} onClick={() => void goPay()}>{pay.busy ? "Opening" : `Pay ${money(total(basket, THINGS))}`}</Button> : null}</> : <Button onClick={close}>Keep looking</Button>}>
          {n ? <><ul className="rows">{lines(basket, THINGS).map((l) => <li key={l.id} className="row"><div className="row-text"><strong>{l.name}</strong><small>{money(l.sum)}</small></div><Stepper label={l.name} min={0} max={9} value={l.n} onChange={(x) => keep(put(basket, l.id, x))} /></li>)}</ul><p className="sum">Total <strong>{money(total(basket, THINGS))}</strong></p>{pay.wrong ? <p role="alert" className="is-wrong">{pay.wrong}</p> : null}<p className="muted">{ONLINE.pay ? "You pay on Stripe's own page. We never see your card." : "Your email app opens with the order written. We answer with how to pay."}</p></> : <EmptyState title="Nothing in it yet" text="Things you add wait here, also when you close the page." />}
        </Sheet>
      ) : null}
      {open ? null : toast}
    </Site>
  );
}
