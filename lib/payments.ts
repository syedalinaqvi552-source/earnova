import { createHmac, timingSafeEqual } from "node:crypto";
import { getSettings, siteUrl } from "./settings";
import type { Row } from "./db";

export const stripeReady = () => !!(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
export const onlinePayments = async () => (await getSettings()).pay_gateway === "stripe" && stripeReady();
const api = () => process.env.STRIPE_API_BASE ?? "https://api.stripe.com";

/** Opens a Stripe Checkout page for one invoice. The price always comes from the saved invoice. */
export async function stripeCheckout(v: Row): Promise<string | null> {
  const back = `${siteUrl()}/invoice/${v.token}`;
  const body = new URLSearchParams({
    mode: "payment", success_url: `${back}?paid=1`, cancel_url: back, client_reference_id: String(v.id), "metadata[invoice]": String(v.id), "payment_intent_data[metadata][invoice]": String(v.id), customer_email: v.bill_to.email,
    "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": v.currency.toLowerCase(), "line_items[0][price_data][unit_amount]": String(Math.round(Number(v.amount) * 100)), "line_items[0][price_data][product_data][name]": `${v.number}: ${v.description}`.slice(0, 240),
  });
  try {
    const r = await fetch(`${api()}/v1/checkout/sessions`, { method: "POST", signal: AbortSignal.timeout(15000), headers: { authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, "content-type": "application/x-www-form-urlencoded" }, body });
    const j = await r.json();
    if (!r.ok || typeof j.url !== "string") { console.error("Stripe checkout failed:", r.status, j?.error?.type ?? ""); return null; }
    return j.url;
  } catch (e) { console.error("Stripe checkout failed:", (e as Error).message); return null; }
}
/** Checks Stripe's signature and refuses messages older than five minutes. */
export function verifyStripe(payload: string, header: string | null, secret: string, now = Date.now()) {
  const parts = (header ?? "").split(",").map((x) => x.split("=")), t = Number(parts.find(([k]) => k === "t")?.[1]);
  if (!t || Math.abs(now / 1000 - t) > 300) return false;
  const want = createHmac("sha256", secret).update(`${t}.${payload}`).digest();
  return parts.some(([k, v]) => { if (k !== "v1" || !/^[0-9a-f]{64}$/.test(v ?? "")) return false; return timingSafeEqual(want, Buffer.from(v, "hex")); });
}
