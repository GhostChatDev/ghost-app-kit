// Takes a basket and answers with the address of Stripe's payment page. The secret key and the prices stay on this side.
// A visitor sends only what and how many; the names and prices come from products.json (npm run pay writes it).
export type Sold = { currency: string; ship: string[]; things: { id: string; name: string; cents: number }[] };
export type Env = { STRIPE_SECRET_KEY?: string; SITE_URL?: string };

export async function answer(req: Request, sold: Sold, env: Env, web: typeof fetch = fetch): Promise<Response> {
  const site = (env.SITE_URL ?? "").trim(), home = URL.canParse(site) ? new URL(site) : null;
  const headers = { "Content-Type": "application/json", Vary: "Origin", "Access-Control-Allow-Origin": home?.origin ?? "null", "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "content-type" };
  const say = (status: number, body: object) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
  if (req.method === "OPTIONS") return say(204, {});
  if (req.method !== "POST") return say(405, { wrong: "method" });
  if (!home || !env.STRIPE_SECRET_KEY) return say(503, { wrong: "not set up" });
  if (req.headers.get("origin") !== home.origin) return say(403, { wrong: "website" });

  let body: { items?: unknown; total?: unknown };
  try { body = JSON.parse((await req.text()).slice(0, 10_000)) ?? {}; } catch { return say(400, { wrong: "basket" }); }
  const items = body.items && typeof body.items === "object" && !Array.isArray(body.items) ? Object.entries(body.items) : [];
  const lines = items.map(([id, n]) => ({ thing: sold.things.find((t) => t.id === id), n: n as number }));
  if (!lines.length || lines.some((l) => !l.thing || !Number.isInteger(l.n) || l.n < 1 || l.n > 99)) return say(400, { wrong: "basket" });
  if (lines.reduce((a, l) => a + l.thing!.cents * l.n, 0) !== body.total) return say(409, { wrong: "price" });

  const back = (paid: string) => { const u = new URL(home); u.searchParams.set("paid", paid); return String(u); };
  const p = new URLSearchParams({ mode: "payment", success_url: back("yes"), cancel_url: back("no") });
  lines.forEach(({ thing, n }, i) => {
    p.set(`line_items[${i}][quantity]`, String(n));
    p.set(`line_items[${i}][price_data][currency]`, sold.currency);
    p.set(`line_items[${i}][price_data][unit_amount]`, String(thing!.cents));
    p.set(`line_items[${i}][price_data][product_data][name]`, thing!.name);
  });
  sold.ship.forEach((c, i) => p.set(`shipping_address_collection[allowed_countries][${i}]`, c));
  try {
    const r = await web("https://api.stripe.com/v1/checkout/sessions", { method: "POST", headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" }, body: p.toString() });
    const out = (await r.json()) as { url?: string; error?: { type?: string; code?: string } };
    if (r.ok && out.url) return say(200, { url: out.url });
    console.error("Stripe said no:", r.status, out.error?.type, out.error?.code); // for the function's own log, never the visitor
  } catch { console.error("Stripe didn't answer"); }
  return say(502, { wrong: "payment service" });
}
