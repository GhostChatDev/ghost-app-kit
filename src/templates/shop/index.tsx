import { useEffect, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { Art, Button, EmptyState, Sheet, Stepper, useToast, type ArtName } from "#src/components/index.ts";
import { Reveal, Tilt } from "#src/motion/index.tsx";
import { Band, Hero, Site } from "#src/web/index.tsx";
import type { Page } from "#src/lib/site.tsx";
import { count, lines, money, order, put, revive, total, type Basket, type Product } from "./logic.ts";

// A small shop with a working basket. The order goes by email until you add a payment service (skills/ship).
const NAME = "Lamp & Loaf";
const EMAIL = "orders@example.com";
export const pages: Page[] = [{ path: "/", title: `${NAME}: a few good things for the house`, description: "Lamps, cups and vases from small workshops. Six things, all in stock." }];
const THINGS: (Product & { art: ArtName; line: string })[] = [
  { id: "slow-lamp", name: "Slow Lamp", cents: 8900, art: "lamp", line: "Warm light, linen shade" },
  { id: "harbour-cup", name: "Harbour Cup", cents: 2200, art: "cup", line: "Holds a proper coffee" },
  { id: "field-vase", name: "Field Vase", cents: 4600, art: "vase", line: "Stands up to tall stems" },
  { id: "supper-plate", name: "Supper Plate", cents: 2800, art: "plate", line: "Wide rim, safe in the oven" },
  { id: "ridge-print", name: "Ridge Print", cents: 3500, art: "hills", line: "Three inks, 40 by 30 cm" },
  { id: "open-book", name: "House Notebook", cents: 1600, art: "book", line: "Lies flat, 160 pages" },
];
const KEY = "shop:basket";

export default function Shop() {
  const [basket, setBasket] = useState<Basket>({});
  const [open, setOpen] = useState(false);
  const { say, toast } = useToast();
  // The page is built without the basket, so it is read once the page is in the browser.
  useEffect(() => {
    try { setBasket(revive(JSON.parse(localStorage.getItem(KEY) ?? "null"))); } catch { /* starts empty */ }
  }, []);
  const keep = (b: Basket) => {
    setBasket(b);
    try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* lasts for this visit */ }
  };
  const n = count(basket);
  const [close] = useState(() => () => setOpen(false));
  return (
    <Site name={NAME} links={[["Everything", "#things"]]} foot={<p>{NAME}. Sample shop: change THINGS to what you sell.</p>}>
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
        <Sheet title="Your basket" onClose={close} actions={n ? <a className="btn btn-primary" href={order(EMAIL, basket, THINGS)}>Order by email</a> : <Button onClick={close}>Keep looking</Button>}>
          {n ? <><ul className="rows">{lines(basket, THINGS).map((l) => <li key={l.id} className="row"><div className="row-text"><strong>{l.name}</strong><small>{money(l.sum)}</small></div><Stepper label={l.name} min={0} max={9} value={l.n} onChange={(x) => keep(put(basket, l.id, x))} /></li>)}</ul><p className="sum">Total <strong>{money(total(basket, THINGS))}</strong></p><p className="muted">Your email app opens with the order written. We answer with how to pay.</p></> : <EmptyState title="Nothing in it yet" text="Things you add wait here, also when you close the page." />}
        </Sheet>
      ) : null}
      {open ? null : toast}
    </Site>
  );
}
