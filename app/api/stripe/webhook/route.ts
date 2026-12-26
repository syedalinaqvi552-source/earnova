import { one, q } from "@/lib/db";
import { verifyStripe } from "@/lib/payments";
import { confirmPayment, refundPayment } from "@/lib/sponsors";
import { flag } from "@/lib/ledger";

/** Stripe reports payments and refunds here. Nothing is trusted until the signature is checked, and repeats change nothing. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET, body = await req.text();
  if (!secret) return new Response("Not configured", { status: 503 });
  if (!verifyStripe(body, req.headers.get("stripe-signature"), secret)) return new Response("Bad signature", { status: 400 });
  let e: any; try { e = JSON.parse(body); } catch { return new Response("Bad body", { status: 400 }); }
  const o = e?.data?.object;
  if (!e?.id || !o) return new Response("Bad event", { status: 400 });
  if (await one("select 1 from webhook_events where provider = 'stripe' and event_id = $1", [e.id])) return Response.json({ repeat: true });
  if (["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(e.type) && o.payment_status === "paid" && Number(o.metadata?.invoice)) {
    const r = await confirmPayment({ invoiceId: Number(o.metadata.invoice), provider: "stripe", ref: String(o.id), intent: String(o.payment_intent ?? ""), amount: Number(o.amount_total) / 100, currency: String(o.currency).toUpperCase() });
    if (r.error) { await flag("Payment needs a check", `stripe:${o.id}`, "high", r.error); }
  } else if (e.type === "charge.refunded" && o.metadata?.invoice) {
    const r = await refundPayment({ intent: String(o.payment_intent ?? "") }, Number(o.amount_refunded) / 100, "Refunded in Stripe");
    if (r.error) return new Response("Payment not recorded yet", { status: 409 }); // Stripe sends it again later
  } else if (e.type === "charge.dispute.created") await flag("Card payment disputed", `stripe:${o.id}`, "high", `Payment ${String(o.payment_intent ?? "")} was disputed. Answer it in Stripe.`);
  await q("insert into webhook_events (provider, event_id) values ('stripe',$1) on conflict do nothing", [e.id]);
  return Response.json({ received: true });
}
