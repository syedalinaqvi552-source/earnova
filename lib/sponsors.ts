import { one, q, tx, type Query, type Row } from "./db";
import { getSettings, siteUrl } from "./settings";
import { sendMail } from "./mail";
import { flag, moneyRules, toUsd } from "./ledger";
import { newClickId } from "./tracking";

export type Sponsor = { id: number; name: string; tagline: string; company: string; logo_id: string | null; banner_id: string | null; category: string | null };
const LIVE = "s.status = 'active' and s.starts_on <= current_date and s.ends_on >= current_date and a.status = 'approved'";
/** Paid placements for one position. They are shown in their own labelled block and never enter search results, ratings or the finder. */
export const liveSponsors = (slot: "category" | "home" | "banner", limit: number, categoryId: number | null = null) => q<Sponsor>(
  `select s.id, s.name, s.tagline, a.company, s.logo_id, s.banner_id, c.name category from sponsor_campaigns s join advertisers a on a.id = s.advertiser_id left join categories c on c.id = s.category_id
   where ${LIVE} and s.${slot}_slot and ($2::int is null or s.category_id = $2) ${slot === "banner" ? "and s.banner_id is not null" : ""} order by s.priority desc, random() limit $1`, [limit, categoryId]);
export const liveSponsor = (id: number) => one<Row>(`select s.* from sponsor_campaigns s join advertisers a on a.id = s.advertiser_id where s.id = $1 and ${LIVE}`, [id]);

const tell = async (advertiserId: number, title: string, body: string, href = "/dashboard/advertiser") => {
  const a = await one<Row>("select user_id, email from advertisers where id = $1", [advertiserId]);
  if (a?.user_id) await q("insert into notifications (user_id, title, body, href) values ($1,$2,$3,$4)", [a.user_id, title, body, href]);
  if (a) await sendMail(a.email, title, `${body}\n\n${siteUrl()}${href}`);
};
export async function approveCampaign(id: number, note: string) {
  const days = Math.max(0, Number((await getSettings()).invoice_due_days) || 7), token = newClickId() + newClickId();
  const r = await tx(async (t) => {
    const [c] = await t("select s.*, a.company, a.contact_name, a.email, a.address, a.country, a.tax_id, a.status company_status from sponsor_campaigns s join advertisers a on a.id = s.advertiser_id where s.id = $1 for update of s", [id]);
    if (!c || c.status !== "submitted") return { error: "Only submitted campaigns can be approved." };
    if (c.company_status !== "approved") return { error: "Approve the company first." };
    const free = !(Number(c.price) > 0);
    await t("update sponsor_campaigns set status = $2, review_note = $3 where id = $1", [id, free ? "active" : "approved", note]);
    if (free) return { c, free };
    const [{ n }] = await t<{ n: number }>("select nextval('invoice_seq')::int n"), number = `INV-${new Date().getUTCFullYear()}-${String(n).padStart(4, "0")}`;
    await t("insert into invoices (number, token, campaign_id, bill_to, description, amount, due_on) values ($1,$2,$3,$4,$5,$6, current_date + $7::int)",
      [number, token, id, JSON.stringify({ company: c.company, contact: c.contact_name, email: c.email, address: c.address, country: c.country, tax_id: c.tax_id }), `${c.package_name} sponsorship, ${c.days} days: ${c.name}`, c.price, days]);
    return { c, number };
  });
  if ("error" in r) return { error: r.error as string };
  if (r.free) await tell(r.c.advertiser_id, "Your campaign is approved", `${r.c.name} runs from its start date.`);
  else await tell(r.c.advertiser_id, "Your campaign is approved", `Invoice ${r.number} is ready. ${r.c.name} starts once it is paid.`, `/invoice/${token}`);
  return { number: r.number };
}
export async function refuseCampaign(id: number, note: string) {
  const c = await one<Row>("update sponsor_campaigns set status = 'rejected', review_note = $2 where id = $1 and status = 'submitted' returning advertiser_id, name", [id, note]);
  if (c) await tell(c.advertiser_id, "Your campaign was not approved", `${c.name}: ${note || "Contact us for details."}`);
  return !!c;
}

export type Paid = { invoiceId: number; provider: "stripe" | "manual"; ref: string; amount: number; currency: string; intent?: string; by?: number; note?: string };
/** Confirms one payment, records the revenue and starts the campaign. Sending the same payment twice changes nothing. */
export async function confirmPayment(p: Paid): Promise<{ error?: string; repeat?: boolean }> {
  const m = await moneyRules();
  const r = await tx(async (t) => {
    const [v] = await t("select * from invoices where id = $1 for update", [p.invoiceId]);
    if (!v) return { error: "Invoice not found." };
    const [old] = await t("select * from payments where provider = $1 and provider_ref = $2 for update", [p.provider, p.ref]);
    if (old && (!(old.status === "submitted" || (old.status === "rejected" && p.by)) || old.invoice_id !== v.id)) return old.invoice_id === v.id ? { repeat: true } : { error: "This payment reference belongs to another invoice." };
    if (p.provider === "manual" && v.status !== "unpaid") return { error: `This invoice is already ${v.status}.` };
    const full = p.currency === v.currency && Math.abs(p.amount - Number(v.amount)) < 0.005;
    if (p.provider === "manual" && !full) return { error: `The payment must match the invoice: ${Number(v.amount).toFixed(2)} ${v.currency}.` };
    const [pay] = old ? await t("update payments set status = 'confirmed', confirmed_at = now(), reviewed_by = $2, note = coalesce(nullif($3,''), note) where id = $1 returning id", [old.id, p.by ?? null, p.note ?? ""])
      : await t("insert into payments (invoice_id, provider, provider_ref, amount, currency, status, intent, note, reviewed_by, confirmed_at) values ($1,$2,$3,$4,$5,'confirmed',$6,$7,$8, now()) returning id", [v.id, p.provider, p.ref, p.amount, p.currency, p.intent ?? "", p.note ?? "", p.by ?? null]);
    await t("insert into ledger (source, status, amount, currency, amount_usd, occurred_on, dedupe_key, method, payment_id, note, created_by) values ('sponsored','confirmed',$1,$2,$3,current_date,$4,'payment',$5,$6,$7)", [p.amount, p.currency, toUsd(p.amount, p.currency, m), `payment:${pay.id}`, pay.id, v.number, p.by ?? null]);
    if (v.status !== "unpaid" || !full) { await flag(v.status !== "unpaid" ? "Invoice paid twice" : "Payment amount differs", `invoice:${v.id}`, "high", `${v.number}: received ${p.amount} ${p.currency} for ${v.amount} ${v.currency}. The campaign was not changed.`, t); return { held: true }; }
    await t("update invoices set status = 'paid', paid_at = now() where id = $1", [v.id]);
    // A late payment moves the dates so the company still gets every day it paid for.
    const [c] = await t("update sponsor_campaigns set status = 'active', ends_on = greatest(starts_on, current_date) + days - 1, starts_on = greatest(starts_on, current_date) where id = $1 and status = 'approved' returning advertiser_id, name, starts_on, ends_on", [v.campaign_id]);
    return { c };
  });
  if (r.c) await tell(r.c.advertiser_id, "Payment received", `${r.c.name} runs from ${r.c.starts_on} to ${r.c.ends_on}.`);
  return { error: r.error as string | undefined, repeat: !!r.repeat };
}
/** Records a refund as its own negative line, so the original payment stays in the history. `total` is the full amount refunded so far. */
export async function refundPayment(find: { id?: number; intent?: string }, total: number | null, note: string, by: number | null = null) {
  const m = await moneyRules();
  return tx(async (t) => {
    const [p] = await t("select * from payments where (id = $1::int or ($2 <> '' and intent = $2)) and status in ('confirmed','refunded') for update", [find.id ?? null, find.intent ?? ""]);
    if (!p) return { error: "Payment not found." };
    const all = Math.min(total ?? Number(p.amount), Number(p.amount)), step = Math.round((all - Number(p.refunded)) * 100) / 100;
    if (step <= 0) return { repeat: true };
    const done = all >= Number(p.amount) - 0.005;
    await t("update payments set refunded = $2, status = $3 where id = $1", [p.id, all, done ? "refunded" : "confirmed"]);
    await t("insert into ledger (source, status, amount, currency, amount_usd, occurred_on, dedupe_key, method, payment_id, note, created_by) values ('sponsored','confirmed',$1,$2,$3,current_date,$4,'payment',$5,$6,$7)", [-step, p.currency, toUsd(-step, p.currency, m), `refund:${p.id}:${all}`, p.id, note || "Refund", by]);
    // Returning an extra or wrong payment leaves the invoice alone while another payment still covers it.
    if (done) { const [v] = await t("update invoices v set status = 'refunded' where id = $1 and status = 'paid' and not exists (select 1 from payments x where x.invoice_id = v.id and x.id <> $2 and x.status = 'confirmed' and x.currency = v.currency and x.amount - x.refunded >= v.amount - 0.005) returning campaign_id", [p.invoice_id, p.id]); if (v) await t("update sponsor_campaigns set status = 'cancelled' where id = $1 and status in ('active','paused','approved')", [v.campaign_id]); }
    return { refunded: step };
  });
}
export async function expireCampaigns() {
  const rows = await q<Row>("update sponsor_campaigns set status = 'expired' where status in ('active','paused') and ends_on < current_date returning id, advertiser_id, name");
  for (const c of rows) await tell(c.advertiser_id, "Your campaign has ended", `${c.name} has finished. Its results stay in your dashboard.`);
  return rows.length;
}
export const campaignStats = (id: number) => q<{ day: string; placement: string; country: string; device: string; views: number; clicks: number }>("select day, placement, country, device, views, clicks from impressions where kind = 'sponsor' and ref_id = $1 order by day", [id]);
/** Adds one counted view or click to the daily totals. */
export const countEvent = (what: "views" | "clicks", kind: "ad" | "sponsor", id: number, placement: string, country: string, device: string, qq: Query = q) => qq(
  `insert into impressions (kind, ref_id, placement, country, device, ${what}) values ($1,$2,$3,$4,$5,1) on conflict (kind, ref_id, day, placement, country, device) do update set ${what} = impressions.${what} + 1`, [kind, id, placement.slice(0, 40), country, device]);
