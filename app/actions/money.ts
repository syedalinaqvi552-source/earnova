"use server";
import { revalidatePath } from "next/cache";
import { one, q, tx, type Row } from "@/lib/db";
import { audit, requireArea } from "@/lib/security";
import type { Area } from "@/lib/roles";
import { bust } from "@/lib/cache";
import { getSettings, setSetting, SETTINGS } from "@/lib/settings";
import { parseCsv } from "@/lib/csv";
import { addEntry, moneyRules, recordConversion, setLedgerStatus, settleMonth, SOURCES, type Entry, type Source } from "@/lib/ledger";
import { closeWithdrawal, decideCommission, decideSignup, READY } from "@/lib/referrals";
import { approveCampaign, confirmPayment, refundPayment, refuseCampaign } from "@/lib/sponsors";
import { syncReport } from "@/lib/integrations";
import { stripeReady } from "@/lib/payments";
import type { FormState } from "./auth";

const text = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);
const id = (f: FormData, k = "id") => { const n = Number(f.get(k)); return Number.isInteger(n) && n > 0 && n < 2 ** 31 ? n : 0; };
const done = () => { bust(); revalidatePath("/", "layout"); };

const GROUP_AREA: Record<string, Area> = { "Ad rules": "ads", "Google AdSense": "ads", Adsterra: "ads", Monetag: "ads", "Influencer program": "integrations", "Sponsorship and payments": "integrations", "Exchange rates": "integrations" };
/** Saves one group of settings. Other groups are left alone. */
export async function saveMoneySettings(_: FormState, f: FormData): Promise<FormState> {
  const group = text(f, "_group");
  const area = Object.hasOwn(GROUP_AREA, group) ? GROUP_AREA[group] : "integrations", me = await requireArea(area);
  if (!Object.hasOwn(GROUP_AREA, group)) return { error: "Unknown group." };
  const s = await getSettings(), next: Record<string, string> = {};
  for (const [k, x] of Object.entries(SETTINGS) as [keyof typeof SETTINGS, { bool?: boolean; num?: boolean; opts?: string[]; label: string; group: string }][]) {
    if (x.group !== group) continue;
    const v = x.bool ? (f.get(k) === "on" ? "1" : "0") : text(f, k, 5000);
    if (x.num && !(v !== "" && Number(v) >= 0)) return { error: `${x.label} must be a number, zero or higher.` };
    if (x.opts && !x.opts.includes(v)) return { error: `Choose a value for ${x.label}.` };
    next[k] = v;
  }
  if (next.adsense_client && !/^ca-pub-\d{10,20}$/.test(next.adsense_client)) return { error: "The publisher ID looks like ca-pub-1234567890123456." };
  if (next.ads_adsense === "1" && !next.adsense_client) return { error: "Enter your publisher ID before you turn AdSense on." };
  if (Number(next.referral_percent) > 100) return { error: "The commission cannot be above 100%." };
  if (next.pay_gateway === "stripe" && !stripeReady()) return { error: "Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET on the server first." };
  if (next.fx_rates && next.fx_rates.split("\n").some((l) => l.trim() && !/^\s*[A-Za-z]{3}\s*=\s*\d+(\.\d+)?\s*$/.test(l))) return { error: "Write one rate per line, for example EUR=1.08." };
  const changed = Object.entries(next).filter(([k, v]) => s[k as "cmp"] !== v);
  for (const [k, v] of changed) await setSetting(k, v);
  if (changed.length) await audit(me.id, "change settings", group, Object.fromEntries(changed.map(([k]) => [k, s[k as "cmp"]])), Object.fromEntries(changed));
  done();
  return { ok: "Settings saved." };
}
export async function toggleAds(f: FormData) {
  const me = await requireArea("ads"), on = f.get("on") === "1";
  await setSetting("ads_master", on ? "1" : "0");
  await audit(me.id, on ? "turn all ads on" : "turn all ads off");
  done();
}
export async function savePlacement(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireArea("ads"), key = text(f, "key", 40), old = await one("select * from ad_placements where key = $1", [key]);
  if (!old) return { error: "Unknown placement." };
  const geo = (k: string) => [...new Set(text(f, k, 1500).toUpperCase().split(/[\s,]+/).filter(Boolean))], a = geo("countries"), b = geo("excluded_countries");
  if ([...a, ...b].some((c) => !/^[A-Z]{2}$/.test(c))) return { error: "Use two-letter country codes, for example PK." };
  const nets = text(f, "networks").toLowerCase().split(/[\s,]+/).filter(Boolean), device = text(f, "device"), cap = Number(f.get("daily_cap")), h = Number(f.get("min_height"));
  if (nets.some((n) => !["direct", "adsense", "adsterra", "monetag"].includes(n))) return { error: "Networks can be direct, adsense, adsterra and monetag." };
  if (!["all", "desktop", "mobile"].includes(device) || !Number.isInteger(cap) || cap < 0 || !Number.isInteger(h) || h < 50 || h > 1200) return { error: "Check the device, the daily limit and the height (50 to 1200)." };
  const n = { enabled: f.get("enabled") === "on", networks: [...new Set(nets)], device, countries: a, excluded_countries: b, daily_cap: cap, min_height: h };
  await q("update ad_placements set enabled=$2, networks=$3, device=$4, countries=$5, excluded_countries=$6, daily_cap=$7, min_height=$8 where key=$1", [key, ...Object.values(n)]);
  await audit(me.id, "change placement", key, old, n);
  done();
  return { ok: "Placement saved." };
}

export async function ledgerDecision(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireArea("ledger"), to = text(f, "to");
  if (to !== "confirmed" && to !== "reversed") return null;
  const r = await setLedgerStatus(id(f), to);
  if ("error" in r) return { error: r.error as string };
  await audit(me.id, `revenue ${to}`, `ledger #${id(f)}`, { status: r.before }, { status: r.after });
  revalidatePath("/admin/money", "layout");
  return { ok: `Marked as ${to}.` };
}
export async function addRevenue(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireArea("ledger"), m = await moneyRules(), name = text(f, "platform", 120);
  const p = name ? await one<{ id: number }>("select id from platforms where lower(name) = lower($1)", [name]) : undefined;
  if (name && !p) return { error: "No listing has that name." };
  const e: Entry = { source: text(f, "source") as Source, status: text(f, "status") as "confirmed", amount: Number(f.get("amount")), currency: (text(f, "currency", 3) || "USD").toUpperCase(), occurred_on: text(f, "date", 10), country: text(f, "country", 2), platform_id: p?.id, reference: text(f, "reference", 120), note: text(f, "note", 300) };
  const r = await tx((t) => addEntry(t, e, "manual", me.id, m, f.get("separate") === "on"));
  if (r.action === "Error" || r.action === "Skip") return { error: `${r.note}.` };
  await audit(me.id, "add revenue", `ledger #${r.id}`, undefined, e);
  revalidatePath("/admin/money", "layout");
  return { ok: r.action === "Update" ? "The earlier figure for that day was replaced." : "Revenue added." };
}
export type RevenueImport = { error?: string; summary?: string; rows?: { line: number; label: string; action: string; note: string }[]; applied?: boolean } | null;
class Rollback extends Error {}
export async function importRevenue(_: RevenueImport, f: FormData): Promise<RevenueImport> {
  const me = await requireArea("ledger"), m = await moneyRules(), file = f.get("file") as File | null;
  if (file && file.size > 3e6) return { error: "The file must be smaller than 3 MB." };
  const body = file?.size ? await file.text() : String(f.get("text") ?? ""), source = text(f, "source"), apply = f.get("apply") === "1";
  if (!body.trim()) return { error: "Choose a file or paste the rows." };
  const raw = parseCsv(body);
  if (!raw.length) return { error: "No rows were found. The file needs a header row." };
  if (raw.length > 2000) return { error: "Import up to 2,000 rows at a time." };
  const rows: NonNullable<NonNullable<RevenueImport>["rows"]> = [];
  // Preview runs the real import and then undoes it, so what you see is exactly what will happen.
  try {
    await tx(async (t) => {
      for (const [i, x] of raw.entries()) {
        const r = Object.fromEntries(Object.entries(x).map(([k, v]) => [k.toLowerCase().trim().replace(/\s+/g, "_"), v])), pick = (...k: string[]) => k.map((y) => r[y]).find((y) => y) ?? "";
        const e: Entry = { source: (pick("source") || source).toLowerCase() as Source, status: (pick("status") || text(f, "status") || "estimated").toLowerCase() as "estimated", amount: Number(pick("amount", "revenue", "earnings", "estimated_earnings").replace(/[$,\s]/g, "") || NaN), currency: (pick("currency") || "USD").toUpperCase(), occurred_on: pick("date", "day").slice(0, 10), country: pick("country", "country_code"), reference: pick("reference", "transaction_id", "txid"), note: pick("note") };
        const out = await addEntry(t, e, "csv", me.id, m);
        rows.push({ line: i + 2, label: `${e.occurred_on} ${e.source} ${x.amount ?? pick("revenue", "earnings")} ${e.country}`.trim(), action: out.action, note: out.note });
      }
      if (!apply) throw new Rollback();
    });
  } catch (e) { if (!(e instanceof Rollback)) { console.error("Revenue import failed:", e); return { error: "The import failed and nothing was saved." }; } }
  const n = (a: string) => rows.filter((r) => r.action === a).length, summary = `${n("Add")} to add, ${n("Update")} to update, ${n("Skip")} skipped, ${n("Error")} with errors.`;
  if (!apply) return { summary, rows: rows.slice(0, 300) };
  await audit(me.id, "import revenue", summary);
  revalidatePath("/admin/money", "layout");
  return { summary: `Import finished: ${summary.replace(" to add", " added").replace(" to update", " updated")}`, rows: rows.slice(0, 300), applied: true };
}
export async function closeMonth(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireArea("ledger"), paid = f.get("paid") === "" ? NaN : Number(f.get("paid")), r = await settleMonth(text(f, "source") as Source, text(f, "month", 7), paid, me.id);
  if ("error" in r) return { error: r.error };
  await audit(me.id, "close month", `${text(f, "source")} ${text(f, "month", 7)}: ${paid}`);
  revalidatePath("/admin/money", "layout");
  return { ok: `Closed. ${r.n} entries confirmed, with an adjustment of ${r.diff.toFixed(2)} USD.` };
}
export async function manualConversion(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireArea("ledger"), c = await one<Row>("select network_id from outbound_clicks where click_id = $1", [text(f, "click_id", 24)]);
  if (!c?.network_id) return { error: "No tracked click has that ID." };
  const tx_id = text(f, "txid", 120);
  if (!tx_id) return { error: "Enter the partner's transaction reference, so it cannot be counted twice." };
  const r = await recordConversion({ networkId: c.network_id, clickId: text(f, "click_id", 24), txid: tx_id, event: "", amount: f.get("amount") ? Number(f.get("amount")) : null, currency: (text(f, "currency", 3) || "USD").toUpperCase(), status: text(f, "status"), via: "manual", by: me.id });
  if (!r.ok) return { error: `${r.message}.` };
  await audit(me.id, "record conversion", `#${r.id} ${tx_id}`);
  revalidatePath("/admin/money", "layout");
  return { ok: `${r.message}.` };
}
export async function syncNow(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireArea("ads"), p = text(f, "provider");
  if (p !== "adsense" && p !== "adsterra") return { error: "This network has no automatic import." };
  const r = await syncReport(p);
  await audit(me.id, `sync ${p}`, r.message);
  revalidatePath("/admin/money", "layout");
  return r.ok ? { ok: r.message } : { error: r.message };
}
export async function rotateKey(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireArea("integrations"), n = await one("update affiliate_networks set key_version = key_version + 1 where id = $1 returning name", [id(f)]);
  if (!n) return { error: "Unknown network." };
  await audit(me.id, "replace callback key", n.name);
  revalidatePath("/admin/money/integrations");
  return { ok: "New key created. Give the new address to the network, because the old one no longer works." };
}

export async function decideCampaign(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireArea("sponsors"), cid = id(f), v = text(f, "verdict"), note = text(f, "note"), c = await one<Row>("select * from sponsor_campaigns where id = $1", [cid]);
  if (!c) return { error: "Campaign not found." };
  if (v === "approve") { const r = await approveCampaign(cid, note); if (r.error) return { error: r.error }; }
  else if (v === "reject") { if (!note) return { error: "Tell the company why." }; if (!(await refuseCampaign(cid, note))) return { error: "Only submitted campaigns can be rejected." }; }
  else if (v === "pause" || v === "resume") { if (!(await one("update sponsor_campaigns set status = $2 where id = $1 and status = $3 returning id", [cid, v === "pause" ? "paused" : "active", v === "pause" ? "active" : "paused"]))) return { error: "The campaign has another status now. Reload the page." }; }
  else if (v === "cancel") await tx(async (t) => { await t("update sponsor_campaigns set status = 'cancelled' where id = $1 and status in ('submitted','approved')", [cid]); await t("update invoices set status = 'void' where campaign_id = $1 and status = 'unpaid'", [cid]); });
  else return null;
  await audit(me.id, `${v} campaign`, `#${cid} ${c.name}`, { status: c.status });
  done();
  return { ok: "Updated." };
}
export async function reviewPayment(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireArea("ledger"), p = await one<Row>("select * from payments where id = $1", [id(f)]), v = text(f, "verdict"), note = text(f, "note");
  if (!p) return { error: "Payment not found." };
  if (v === "confirm") { const r = await confirmPayment({ invoiceId: p.invoice_id, provider: p.provider, ref: p.provider_ref, amount: Number(p.amount), currency: p.currency, by: me.id, note }); if (r.error) return { error: r.error }; }
  else if (v === "reject") { if (!(await one("update payments set status = 'rejected', reviewed_by = $2, note = $3 where id = $1 and status = 'submitted' returning id", [p.id, me.id, note]))) return { error: "This payment was already reviewed." }; }
  else if (v === "refund") { if (p.provider === "stripe") return { error: "Refund this in Stripe. The result arrives here by itself." }; const r = await refundPayment({ id: p.id }, null, note, me.id); if (r.error || r.repeat) return { error: r.error ?? "Already refunded." }; }
  else return null;
  await audit(me.id, `${v} payment`, `#${p.id}`, { status: p.status });
  done();
  return { ok: "Updated." };
}
/** Records a bank transfer the owner has already seen in the account. */
export async function recordPayment(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireArea("ledger"), v = await one<Row>("select * from invoices where number = $1", [text(f, "number", 40).toUpperCase()]), ref = text(f, "reference", 120);
  if (!v) return { error: "No invoice has that number." };
  if (!ref) return { error: "Enter the bank reference." };
  const r = await confirmPayment({ invoiceId: v.id, provider: "manual", ref, amount: Number(f.get("amount")), currency: v.currency, by: me.id });
  if (r.error || r.repeat) return { error: r.error ?? "This payment is already recorded." };
  await audit(me.id, "record payment", `${v.number} ${ref}`);
  done();
  return { ok: "Payment recorded. The campaign is active from its start date." };
}

export async function decideReferral(f: FormData) {
  const me = await requireArea("influencers"), v = text(f, "verdict");
  if (v !== "valid" && v !== "rejected") return;
  await decideSignup(id(f), v);
  await audit(me.id, `referral ${v}`, `#${id(f)}`);
  revalidatePath("/admin/money", "layout");
}
export async function commissionDecision(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireArea("payouts"), v = text(f, "verdict");
  if (v === "ready") {
    const n = (await q(`update commissions m set status = 'approved', decided_at = now(), reason = 'Approved together' where ${READY} returning id`, [Number((await getSettings()).referral_hold_days) || 0])).length;
    if (n) await audit(me.id, "approve commissions", `${n} together`);
    revalidatePath("/admin/money", "layout");
    return { ok: n === 1 ? "1 commission approved." : `${n} commissions approved.` };
  }
  if (v !== "approved" && v !== "rejected") return null;
  if (!(await decideCommission(id(f), v, text(f, "note", 200)))) return { error: v === "approved" ? "Not ready. The hold must be over, the revenue confirmed and any fraud flag cleared." : "This commission can no longer be changed." };
  await audit(me.id, `commission ${v}`, `#${id(f)}`);
  revalidatePath("/admin/money", "layout");
  return { ok: "Updated." };
}
export async function processWithdrawal(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireArea("payouts"), v = text(f, "verdict"), note = text(f, "note", 300);
  if (v !== "paid" && v !== "rejected") return null;
  if (v === "paid" && (await getSettings()).referral_payouts !== "1") return { error: "Payouts are switched off in the influencer settings." };
  if (!note) return { error: v === "paid" ? "Enter the payment reference." : "Enter a reason." };
  const w = await closeWithdrawal(id(f), v, note);
  if (!w) return { error: "This request was already processed." };
  if (w.influencer_id) await q("insert into notifications (user_id, title, body, href) select user_id, $2, $3, '/dashboard/influencer' from influencers where id = $1", [w.influencer_id, v === "paid" ? "Withdrawal paid" : "Withdrawal declined", `Your request for $${w.amount.toFixed(2)} was marked as ${v}. ${note}`]);
  await audit(me.id, `withdrawal ${v}`, `#${id(f)} ${note}`);
  revalidatePath("/admin/money", "layout");
  return { ok: "Updated." };
}
export async function reviewFlag(f: FormData) {
  const me = await requireArea("fraud"), v = text(f, "verdict");
  if (v !== "cleared" && v !== "confirmed") return;
  const r = await one("update fraud_flags set status = $2, reviewed_by = $3, reviewed_at = now() where id = $1 returning kind, ref", [id(f), v, me.id]);
  if (r) await audit(me.id, `fraud flag ${v}`, `${r.kind} ${r.ref}`);
  revalidatePath("/admin/money", "layout");
}
