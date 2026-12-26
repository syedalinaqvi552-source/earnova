import { createHash } from "node:crypto";
import { one, q, tx, type Query, type Row } from "./db";
import { getSettings } from "./settings";
import { conversionStatus } from "./tracking";

export const SOURCES = ["affiliate", "referral", "adsense", "adsterra", "monetag", "cpa", "sponsored", "other"] as const;
export type Source = (typeof SOURCES)[number];
export const SOURCE_NAME: Record<Source, string> = { affiliate: "Affiliate", referral: "Platform referrals", adsense: "Google AdSense", adsterra: "Adsterra", monetag: "Monetag", cpa: "CPA offers", sponsored: "Sponsored listings", other: "Other" };
export const AD_SOURCES = ["adsense", "adsterra", "monetag"];
export type Status = "estimated" | "pending" | "confirmed" | "reversed";
export const round = (n: number, d = 4) => Math.round((n + Number.EPSILON) * 10 ** d) / 10 ** d;

/** Reads "EUR=1.08" lines: the value of one unit in US dollars. */
export function parseRates(text: string) {
  const out: Record<string, number> = { USD: 1 };
  for (const m of text.matchAll(/([A-Za-z]{3})\s*=\s*([\d.]+)/g)) if (Number(m[2]) > 0) out[m[1].toUpperCase()] = Number(m[2]);
  return out;
}
/** Settings are read before a transaction starts, because the embedded database runs one statement stream at a time. */
export type Money = { rates: Record<string, number>; percent: number };
export const moneyRules = async (): Promise<Money> => { const s = await getSettings(); return { rates: parseRates(s.fx_rates), percent: Number(s.referral_percent) || 0 }; };
export const toUsd = (amount: number, currency: string, m: Money) => { const r = m.rates[currency]; return r ? round(amount * r) : null; };

export async function flag(kind: string, ref: string, severity: "low" | "medium" | "high", detail: string, qq: Query = q) {
  await qq(`insert into fraud_flags (kind, ref, severity, detail) values ($1,$2,$3,$4) on conflict (kind, ref) do update set hits = fraud_flags.hits + 1, detail = excluded.detail`, [kind, ref.slice(0, 200), severity, detail.slice(0, 500)]);
}

export type Postback = { networkId: number; clickId: string; txid: string; event: string; amount: number | null; currency: string; status: string; via?: "postback" | "manual"; by?: number };
export type PostbackResult = { ok: boolean; code: number; message: string; id?: number };
/** Records one partner conversion. The same transaction can be sent again safely, and a click on its own never creates one. */
export async function recordConversion(p: Postback): Promise<PostbackResult> {
  const status = conversionStatus(p.status), m = await moneyRules();
  if (!status) return { ok: false, code: 400, message: "Unknown status" };
  if (p.amount !== null && !(p.amount >= 0 && p.amount < 1e7)) return { ok: false, code: 400, message: "Invalid amount" };
  if (!/^[A-Z]{3}$/.test(p.currency)) return { ok: false, code: 400, message: "Invalid currency" };
  const click = await one<Row>("select * from outbound_clicks where click_id = $1", [p.clickId]);
  if (!click || click.network_id !== p.networkId) { await flag("Unknown click", `${p.networkId}:${p.clickId}`, "high", "A partner reported a conversion for a click we did not send to them."); return { ok: false, code: 404, message: "Unknown click" }; }
  const offer = click.offer_id ? await one<Row>("select * from cpa_offers where id = $1", [click.offer_id]) : undefined, link = click.link_id ? await one<Row>("select * from affiliate_links where id = $1", [click.link_id]) : undefined;
  const rule = offer ? { value: Number(offer.commission), currency: offer.commission_currency } : link?.commission_type === "fixed" ? { value: Number(link.commission_value), currency: link.commission_currency } : null;
  // Partners that leave out the amount fall back to the rate the owner entered for that link or offer.
  const amount = p.amount ?? rule?.value ?? 0, currency = p.amount === null && rule ? rule.currency : p.currency;
  const external = p.txid || `click:${p.clickId}:${p.event}`, usd = toUsd(amount, currency, m);
  return tx(async (t) => {
    await t("select pg_advisory_xact_lock(hashtext($1))", [`conv:${p.networkId}:${p.clickId}`]);
    const [old] = await t("select * from conversions where network_id = $1 and external_id = $2 for update", [p.networkId, external]);
    if (old) {
      if (old.click_id !== p.clickId) { await flag("Reused transaction ID", `${p.networkId}:${external}`, "high", "One transaction ID was sent for two different clicks.", t); return { ok: false, code: 409, message: "Transaction belongs to another click" }; }
      if (old.status === status || old.status === "reversed" || (old.status === "confirmed" && status === "pending")) return { ok: true, code: 200, message: "Already recorded", id: old.id };
      const next = p.amount !== null && old.status === "pending" ? amount : Number(old.amount), cur = p.amount !== null && old.status === "pending" ? currency : old.currency;
      await t("update conversions set status = $2, amount = $3, currency = $4, updated_at = now() where id = $1", [old.id, status, next, cur]);
      const [l] = await t("update ledger set status = $2, amount = $3, currency = $4, amount_usd = $5, updated_at = now() where conversion_id = $1 returning *", [old.id, status, next, cur, toUsd(next, cur, m)]);
      if (l) await syncCommission(t, l, m);
      return { ok: true, code: 200, message: "Updated", id: old.id };
    }
    if (offer) {
      const [dup] = await t("select id from conversions where click_id = $1 and event = $2", [p.clickId, p.event]);
      if (dup) { await flag("Duplicate conversion", `${p.networkId}:${p.clickId}:${p.event}`, "medium", `Offer ${offer.name}: a second transaction (${external}) was refused.`, t); return { ok: true, code: 200, message: "Duplicate ignored", id: dup.id }; }
    }
    const source: Source = offer ? "cpa" : link?.kind === "referral" ? "referral" : "affiliate";
    const [c] = await t(`insert into conversions (network_id, external_id, event, click_id, source, link_id, offer_id, platform_id, country, status, amount, currency, via) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id`,
      [p.networkId, external, p.event, p.clickId, source, click.link_id, click.offer_id, click.platform_id, click.country, status, amount, currency, p.via ?? "postback"]);
    const age = Date.now() - +new Date(click.created_at), ref = `conversion:${c.id}`;
    if (age < 5000 && p.via !== "manual") await flag("Very fast conversion", ref, "medium", `Reported ${Math.round(age / 1000)} seconds after the click.`, t);
    if (rule && rule.value > 0 && rule.currency === currency && amount > rule.value * 3) await flag("Unusual amount", ref, "medium", `${amount} ${currency} is more than three times the agreed ${rule.value}.`, t);
    const [many] = await t("select count(*)::int n from conversions c join outbound_clicks o on o.click_id = c.click_id where o.visitor = $1 and c.created_at > now() - interval '1 day'", [click.visitor]);
    if (many.n > 5) await flag("Many conversions from one visitor", `visitor:${click.visitor}`, "high", `${many.n} conversions within a day.`, t);
    const [l] = await t(`insert into ledger (source, status, amount, currency, amount_usd, occurred_on, country, platform_id, dedupe_key, method, conversion_id, created_by, note) values ($1,$2,$3,$4,$5,current_date,$6,$7,$8,$9,$10,$11,$12) returning *`,
      [source, status, amount, currency, usd, click.country, click.platform_id, `tx:${p.networkId}:${external}`, p.via ?? "postback", c.id, p.by ?? null, offer?.name ?? link?.name ?? ""]);
    await syncCommission(t, l, m);
    return { ok: true, code: 201, message: "Recorded", id: c.id };
  });
}

/** Creates, updates or withdraws the influencer share of one ledger row. Only confirmed partner revenue counts. Ad revenue never does. */
export async function syncCommission(t: Query, l: Row, m: Money) {
  const [old] = await t("select * from commissions where ledger_id = $1 and kind = 'revenue' for update", [l.id]);
  if (old) {
    if (l.status !== "reversed") return;
    if (["pending", "approved"].includes(old.status) && !old.withdrawal_id) await t("update commissions set status = 'rejected', reason = 'The revenue was reversed', decided_at = now() where id = $1", [old.id]);
    else if (old.status !== "rejected") await t("insert into commissions (influencer_id, payee, kind, ledger_id, amount, status, reason, decided_at) select $1,$2,'adjustment',$3,$4,'approved','The revenue was reversed after payout', now() where not exists (select 1 from commissions where ledger_id = $3 and kind = 'adjustment')", [old.influencer_id, old.payee, l.id, -Number(old.amount)]);
    return;
  }
  if (l.status !== "confirmed" || !l.conversion_id || !(Number(l.amount_usd) > 0)) return;
  const [c] = await t(`select i.id, i.code, i.user_id, i.status, i.commission_percent, o.user_id click_user, coalesce(f.downstream, k.downstream, 'unknown') downstream
    from conversions c join outbound_clicks o on o.click_id = c.click_id join influencers i on i.id = o.influencer_id left join cpa_offers f on f.id = c.offer_id left join affiliate_links k on k.id = c.link_id where c.id = $1`, [l.conversion_id]);
  if (!c || c.status !== "active" || c.downstream !== "allowed") return;
  if (c.click_user && c.click_user === c.user_id) { await flag("Self-referral", `ledger:${l.id}`, "medium", `Influencer ${c.code} converted through their own link. No commission was created.`, t); return; }
  const pct = Number(c.commission_percent ?? m.percent) || 0;
  if (pct <= 0) return;
  await t("insert into commissions (influencer_id, payee, kind, ledger_id, base_usd, percent, amount) values ($1,$2,'revenue',$3,$4,$5,$6) on conflict do nothing", [c.id, c.code, l.id, l.amount_usd, pct, round(Number(l.amount_usd) * Math.min(pct, 100) / 100, 2)]);
}

export type Entry = { source: Source; status: Status; amount: number; currency: string; occurred_on: string; country?: string; platform_id?: number | null; reference?: string; note?: string };
const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 24);
export const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(+new Date(s)) && new Date(s).toISOString().slice(0, 10) === s;
/** Adds a reported amount, or explains why it would count the same money twice. */
export async function addEntry(t: Query, e: Entry, method: "manual" | "csv" | "api" | "adjustment", by: number | null, m: Money, force = false): Promise<{ action: "Add" | "Update" | "Skip" | "Error"; note: string; id?: number }> {
  if (!SOURCES.includes(e.source)) return { action: "Error", note: "Unknown source" };
  if (!["estimated", "pending", "confirmed"].includes(e.status)) return { action: "Error", note: "Status must be estimated, pending or confirmed" };
  if (!Number.isFinite(e.amount) || Math.abs(e.amount) >= 1e8 || e.amount === 0 || (e.amount < 0 && method !== "adjustment")) return { action: "Error", note: "Amount must be above zero" };
  if (!isDay(e.occurred_on) || +new Date(e.occurred_on) > Date.now() + 86400e3) return { action: "Error", note: "Date must be a real past date, as YYYY-MM-DD" };
  if (!/^[A-Z]{3}$/.test(e.currency)) return { action: "Error", note: "Currency must be three letters" };
  const usd = toUsd(e.amount, e.currency, m), country = (e.country ?? "").toUpperCase();
  if (usd === null) return { action: "Error", note: `Add an exchange rate for ${e.currency} in Integration Settings first` };
  if (country && !/^[A-Z]{2}$/.test(country)) return { action: "Error", note: "Country must be a two-letter code" };
  const ad = AD_SOURCES.includes(e.source), ref = e.reference?.trim();
  // Ad networks report one total for each day and country, so a second report replaces the first and never adds to it.
  const key = ad && method !== "adjustment" ? `day:${e.occurred_on}:${country || "*"}` : ref ? `ref:${ref}` : `row:${hash([e.occurred_on, e.amount, e.currency, country, e.platform_id ?? "", e.note ?? ""].join("|"))}`;
  if (ad && method !== "adjustment") {
    const [mix] = await t(`select 1 from ledger where source = $1 and occurred_on = $2 and status <> 'reversed' and method <> 'adjustment' and dedupe_key like 'day:%' and (dedupe_key = $3) <> $4 limit 1`, [e.source, e.occurred_on, `day:${e.occurred_on}:*`, !country]);
    if (mix) return { action: "Skip", note: country ? "This day already has a total for all countries" : "This day already has totals by country" };
  }
  if (ref && !ad) {
    const [seen] = await t("select id from ledger where source = $1 and (dedupe_key = $2 or dedupe_key like $3)", [e.source, `ref:${ref}`, `tx:%:${ref.replace(/[\\%_]/g, "\\$&")}`]);
    if (seen) return { action: "Skip", note: "This reference is already recorded", id: seen.id };
  }
  const [old] = await t("select * from ledger where source = $1 and dedupe_key = $2 for update", [e.source, key]);
  if (old) {
    if (!ad || old.status === "confirmed" || old.status === "reversed") return { action: "Skip", note: old.status === "confirmed" ? "Already recorded and confirmed" : "Already recorded", id: old.id };
    if (Number(old.amount) === e.amount && old.status === e.status) return { action: "Skip", note: "No change", id: old.id };
    await t("update ledger set amount = $2, currency = $3, amount_usd = $4, status = $5, method = $6, updated_at = now() where id = $1", [old.id, e.amount, e.currency, usd, e.status, method]);
    return { action: "Update", note: "Replaces the earlier figure for this day", id: old.id };
  }
  if (!ad && !ref && !force && method !== "adjustment" && ["affiliate", "referral", "cpa", "sponsored"].includes(e.source)) {
    const [near] = await t("select 1 from ledger where source = $1 and occurred_on = $2 and status <> 'reversed' and method in ('postback','payment') and ($3::int is null or platform_id = $3) limit 1", [e.source, e.occurred_on, e.platform_id ?? null]);
    if (near) return { action: "Error", note: "Tracked revenue already exists for this source and day. Add the partner's transaction reference, or confirm that this is separate money" };
  }
  const [r] = await t("insert into ledger (source, status, amount, currency, amount_usd, occurred_on, country, platform_id, dedupe_key, method, note, created_by) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id",
    [e.source, e.status, e.amount, e.currency, usd, e.occurred_on, country, e.platform_id ?? null, key, method, (e.note ?? "").slice(0, 300), by]);
  return { action: "Add", note: "", id: r.id };
}
/** Confirms or reverses a ledger row, together with its conversion and commission. */
export const setLedgerStatus = async (id: number, to: "confirmed" | "reversed") => { const m = await moneyRules(); return tx(async (t) => {
  const [l] = await t("select * from ledger where id = $1 for update", [id]);
  if (!l) return { error: "Entry not found." };
  if (l.payment_id) return { error: "Sponsored payments are changed from their invoice." };
  if (l.status === "reversed" || l.status === to) return { error: `This entry is already ${l.status}.` };
  if (to === "confirmed" && l.amount_usd === null) { const u = toUsd(Number(l.amount), l.currency, m); if (u === null) return { error: `Add an exchange rate for ${l.currency} first.` }; l.amount_usd = u; }
  const [n] = await t("update ledger set status = $2, amount_usd = $3, updated_at = now() where id = $1 returning *", [id, to, l.amount_usd]);
  if (l.conversion_id) await t("update conversions set status = $2, updated_at = now() where id = $1", [l.conversion_id, to]);
  await syncCommission(t, n, m);
  return { before: l.status as string, after: to };
}); };
/** Closes a month of estimated ad revenue at the amount the network really paid. */
export const settleMonth = (source: Source, month: string, paid: number, by: number) => tx(async (t) => {
  if (!AD_SOURCES.includes(source) || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !(paid >= 0 && paid < 1e8)) return { error: "Choose a network, a month and the amount paid." };
  if (month >= new Date().toISOString().slice(0, 7)) return { error: "Close a month after it has ended." };
  const [dup] = await t("select 1 from ledger where source = $1 and dedupe_key = $2", [source, `ref:settle:${month}`]);
  if (dup) return { error: "This month is already closed." };
  const [s] = await t("select coalesce(sum(amount_usd),0)::float8 total, count(*)::int n from ledger where source = $1 and to_char(occurred_on,'YYYY-MM') = $2 and status <> 'reversed'", [source, month]);
  await t("update ledger set status = 'confirmed', updated_at = now() where source = $1 and to_char(occurred_on,'YYYY-MM') = $2 and status in ('estimated','pending')", [source, month]);
  const diff = round(paid - s.total, 2), last = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).toISOString().slice(0, 10);
  await t("insert into ledger (source, status, amount, currency, amount_usd, occurred_on, dedupe_key, method, note, created_by) values ($1,'confirmed',$2,'USD',$2,$3,$4,'adjustment',$5,$6)", [source, diff, last, `ref:settle:${month}`, `Month closed at ${paid.toFixed(2)} USD. Reports added up to ${s.total.toFixed(2)}.`, by]);
  return { diff, total: s.total as number, n: s.n as number };
});

export type Range = { from: string; to: string; country?: string; source?: string };
const iso = (d: Date) => d.toISOString().slice(0, 10);
export function parseRange(sp: Record<string, string | string[] | undefined>): Range & { preset: string } {
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : ""), now = new Date(), ago = (n: number) => iso(new Date(+now - n * 86400e3)), today = iso(now);
  const presets: Record<string, [string, string]> = { today: [today, today], yesterday: [ago(1), ago(1)], "7": [ago(6), today], "30": [ago(29), today], month: [today.slice(0, 8) + "01", today], "90": [ago(89), today], year: [today.slice(0, 5) + "01-01", today] };
  let preset = presets[s("range")] ? s("range") : "30", [from, to] = presets[preset];
  if (isDay(s("from")) && isDay(s("to")) && s("from") <= s("to") && +new Date(s("to")) - +new Date(s("from")) <= 3700 * 86400e3) { from = s("from"); to = s("to"); preset = "custom"; }
  return { from, to, preset, country: /^[A-Z]{2}$/.test(s("country")) ? s("country") : undefined, source: SOURCES.includes(s("source") as Source) ? s("source") : undefined };
}
const cond = (r: Range, a = "") => `${a}occurred_on between $1 and $2 and ($3::text is null or ${a}country = $3) and ($4::text is null or ${a}source = $4)`;
const args = (r: Range) => [r.from, r.to, r.country ?? null, r.source ?? null];
export const series = (r: Range) => q<{ k: string; confirmed: number; pending: number; estimated: number }>(
  `select to_char(g, case when $2::date - $1::date > 92 then 'YYYY-MM' else 'YYYY-MM-DD' end) k, coalesce(sum(l.amount_usd) filter (where l.status='confirmed'),0)::float8 confirmed, coalesce(sum(l.amount_usd) filter (where l.status='pending'),0)::float8 pending, coalesce(sum(l.amount_usd) filter (where l.status='estimated'),0)::float8 estimated
   from generate_series($1::date, $2::date, '1 day') g left join ledger l on l.occurred_on = g::date and ($3::text is null or l.country = $3) and ($4::text is null or l.source = $4) group by 1 order by 1`, args(r));
const sums = "coalesce(sum(amount_usd) filter (where status='confirmed'),0)::float8 confirmed, coalesce(sum(amount_usd) filter (where status='pending'),0)::float8 pending, coalesce(sum(amount_usd) filter (where status='estimated'),0)::float8 estimated";
export const bySource = (r: Range) => q<{ k: Source; confirmed: number; pending: number; estimated: number }>(`select source k, ${sums} from ledger where ${cond(r)} group by 1 order by 2 desc, 3 desc, 4 desc`, args(r));
export const byCountry = (r: Range) => q<{ k: string; confirmed: number; pending: number; estimated: number }>(`select country k, ${sums} from ledger where ${cond(r)} group by 1 having sum(amount_usd) <> 0 order by 2 desc, 3 desc, 4 desc limit 30`, args(r));
/** Period figures. Clicks, conversions and visitors come from their own tables and are never turned into revenue. */
export async function periodStats(r: Range) {
  const a = [r.from, r.to, r.country ?? null], when = (c = "created_at") => `${c}::date between $1::date and $2::date`;
  const [t, m, n] = await Promise.all([
    one<Row>(`select ${sums}, coalesce(sum(amount_usd) filter (where status='confirmed' and source in ('adsense','adsterra','monetag')),0)::float8 ads, coalesce(sum(amount_usd) filter (where status='estimated' and source in ('adsense','adsterra','monetag')),0)::float8 ads_est, coalesce(sum(amount_usd) filter (where status='confirmed' and source='sponsored'),0)::float8 sponsored, count(*) filter (where amount_usd is null and status <> 'reversed')::int no_rate from ledger where ${cond(r)}`, args(r)),
    one<Row>(`select (select count(*)::int from (select distinct visitor, created_at::date from page_views where ${when()} and ($3::text is null or country = $3)) x) visitors, count(*) filter (where kind in ('affiliate','referral'))::int aff_clicks, count(*) filter (where kind = 'cpa')::int cpa_clicks, count(distinct visitor) filter (where kind in ('affiliate','referral'))::int aff_unique from outbound_clicks where ${when()} and ($3::text is null or country = $3)`, a),
    one<Row>(`select count(*) filter (where status='confirmed')::int conversions, count(*) filter (where status='pending')::int pending, count(*) filter (where status='reversed')::int reversed from conversions where ${when()} and ($3::text is null or country = $3)`, a),
  ]);
  const c = (await one<Row>(`select coalesce(sum(m.amount) filter (where m.status in ('approved','paid')),0)::float8 due, coalesce(sum(m.amount) filter (where m.status='pending'),0)::float8 waiting from commissions m left join ledger l on l.id = m.ledger_id where ${when("m.created_at")} and ($3::text is null or l.country = $3)`, a))!;
  const clicks = m!.aff_clicks + m!.cpa_clicks;
  return { ...t!, ...m!, ...n!, commissions: c.due, commissions_waiting: c.waiting, net: t!.confirmed - c.due, rate: clicks ? n!.conversions / clicks : null } as Record<string, any>;
}
export const headline = () => one<Row>(`select ${[["today", "occurred_on = current_date"], ["yesterday", "occurred_on = current_date - 1"], ["week", "occurred_on > current_date - 7"], ["month", "occurred_on >= date_trunc('month', current_date)"], ["lifetime", "true"]].flatMap(([k, w]) => [`coalesce(sum(amount_usd) filter (where status='confirmed' and ${w}),0)::float8 as "${k}"`, `coalesce(sum(amount_usd) filter (where status in ('pending','estimated') and ${w}),0)::float8 as "${k}_open"`]).join(", ")} from ledger`);
