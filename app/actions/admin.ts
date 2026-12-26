"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { one, q, tx } from "@/lib/db";
import { audit, newToken, requireAdmin, requireArea, sha } from "@/lib/security";
import { checkDestination, ownDomain } from "@/lib/tracking";
import { unitProblem } from "@/lib/ads";
import { ENTITIES } from "@/lib/admin-entities";
import { domainOf, httpUrl, slugify } from "@/lib/listing";
import { normaliseImport, writePlatform } from "@/lib/platform-write";
import { parseCsv } from "@/lib/csv";
import { checkLinks } from "@/lib/links";
import { findSimilar, runMaintenance } from "@/lib/maintenance";
import { bust } from "@/lib/cache";
import { cleanCode } from "@/lib/referrals";
import { MONEY_GROUPS, setSetting, SETTINGS, siteUrl } from "@/lib/settings";
import type { FormState } from "./auth";

const done = () => { bust(); revalidatePath("/", "layout"); };

export async function saveEntity(_: FormState, f: FormData): Promise<FormState> {
  const name = String(f.get("_entity")), id = Number(f.get("_id")) || 0;
  if (!Object.hasOwn(ENTITIES, name)) { await requireAdmin(); return { error: "Unknown section." }; }
  const e = ENTITIES[name], me = await (e.area ? requireArea(e.area) : requireAdmin());
  if (!id && !e.create) return { error: "New entries cannot be created here." };
  const data: Record<string, any> = {};
  for (const fl of e.fields) {
    if (fl.readonly || fl.type === "cats" || fl.k === "primary_category") continue;
    const raw = String(f.get(fl.k) ?? "").trim();
    if (fl.req && !raw) return { error: `${fl.label} is required.` };
    switch (fl.type) {
      case "bool": data[fl.k] = f.get(fl.k) === "on"; break;
      case "num": case "platform": case "network": {
        if (!raw) { data[fl.k] = fl.nullable ? null : 0; break; }
        const n = Number(raw); if (!isFinite(n) || n < 0) return { error: `${fl.label} must be a number.` }; data[fl.k] = n; break;
      }
      case "date": if (raw && !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return { error: `${fl.label} is not a date.` }; data[fl.k] = raw || null; break;
      case "tags": data[fl.k] = raw.split(",").map((x) => x.trim()).filter(Boolean).map((x) => (fl.k.endsWith("_countries") ? x.toUpperCase() : x)); break;
      case "geo": data[fl.k] = [...new Set(raw.toUpperCase().split(/[\s,]+/).filter(Boolean))]; if (data[fl.k].some((c: string) => !/^[A-Z]{2}$/.test(c))) return { error: `${fl.label} must be two-letter codes, for example PK.` }; break;
      case "lines": data[fl.k] = raw.split("\n").map((x) => x.trim()).filter(Boolean); break;
      case "url": { const u = raw ? httpUrl(raw) : ""; if (u === null) return { error: `${fl.label} must start with https://` }; data[fl.k] = u; break; }
      case "path": if (raw && !raw.startsWith("/") && !httpUrl(raw)) return { error: `${fl.label} must be a web address or a path such as /img/photo.webp.` }; data[fl.k] = raw; break;
      case "select": if (!fl.opts!.includes(raw)) return { error: `Choose a value for ${fl.label}.` }; data[fl.k] = raw; break;
      default: data[fl.k] = raw;
    }
  }
  if (name === "platforms" && [...data.supported_countries, ...data.restricted_countries].some((c: string) => !/^[A-Z]{2}$/.test(c))) return { error: "Country codes must be two letters, for example PK." };
  if (name === "countries") { data.code = data.code.toUpperCase(); if (!/^[A-Z]{2}$/.test(data.code)) return { error: "The country code must be two letters." }; }
  if (name === "influencers") { data.code = cleanCode(data.code); if (data.code.length < 3) return { error: "The code needs at least 3 letters or digits." }; if (data.commission_percent > 100) return { error: "The commission cannot be above 100%." }; }
  const wrong = await checkMoney(name, data);
  if (wrong) return { error: wrong };
  if (name === "users" && id === me.id && (data.role !== "admin" || data.status !== "active")) return { error: "You cannot remove your own admin access." };
  if ("slug" in data && name !== "platforms") data.slug = slugify(data.slug || data.name || data.title);
  if (name === "posts" && data.status === "published" && !data.published_at) data.published_at = new Date().toISOString().slice(0, 10);

  const before = id && e.area ? await one(`select * from ${e.table} where id = $1`, [id]) : undefined;
  let newId = id;
  try {
    if (name === "platforms") {
      if (!id && f.get("_force") !== "on") {
        const same = await findSimilar(data.name, data.website_url);
        if (same.length) return { error: `Possible duplicate of ${same.map((s) => s.name).join(", ")}. Tick “Save even if it looks like a duplicate” to continue.` };
      }
      const primary = String(f.get("primary_category") ?? "").trim(), cats = f.getAll("categories").map(String);
      if (!cats.length) return { error: "Choose at least one category." };
      if (primary && cats.includes(primary)) cats.sort((a, b) => Number(b === primary) - Number(a === primary));
      newId = await tx((tq) => writePlatform(tq, data, cats, id || undefined));
    } else {
      const keys = Object.keys(data), vals = Object.values(data);
      if (id) await q(`update ${e.table} set ${keys.map((k, i) => `${k} = $${i + 2}`).join(", ")} where id = $1`, [id, ...vals]);
      else newId = (await one<{ id: number }>(`insert into ${e.table} (${keys.join(",")}) values (${keys.map((_, i) => `$${i + 1}`).join(",")}) returning id`, vals))!.id;
      if (name === "posts") await q("update posts set updated_at = now() where id = $1", [newId]);
      if (name === "users" && data.status === "suspended") await q("delete from sessions where user_id = $1", [id]);
      if (name === "influencers" && id) await notifyInfluencer(id, data.status);
    }
  } catch (err: any) {
    if (err?.code === "23505") return { error: "Another entry already uses that name, slug or code." };
    if (err?.code === "23503") return { error: "A linked entry no longer exists." };
    console.error("Admin save failed:", err);
    return { error: "The entry could not be saved. Check the values and try again." };
  }
  await audit(me.id, `${id ? "update" : "create"} ${name}`, `#${newId} ${data.name ?? data.title ?? data.company ?? ""}`, before, e.area ? data : undefined);
  done();
  if (!id) redirect(`/admin/${name}/${newId}?saved=1`);
  return { ok: "Saved." };
}
/** Extra checks for anything that sends visitors, loads scripts or sets prices. */
async function checkMoney(name: string, d: Record<string, any>): Promise<string> {
  if (name === "platforms" && d.affiliate_url) return checkDestination(d.affiliate_url, [], ownDomain());
  if (name === "affiliate-networks") {
    d.tracking_domains = d.tracking_domains.map((x: string) => domainOf(/^https?:/.test(x) ? x : `https://${x}`) || "?");
    if (d.tracking_domains.some((x: string) => !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(x))) return "Each allowed domain must look like go.partner.com.";
    if (!/^[\w-]{0,40}$/.test(d.click_param)) return "The click ID parameter may only use letters, digits, - and _.";
  }
  if (name === "affiliate-links" || name === "cpa-offers") {
    if (!/^[A-Z]{3}$/.test(d.commission_currency = d.commission_currency.toUpperCase())) return "The currency must be three letters, for example USD.";
    if (name === "affiliate-links" && !d.platform_id) return "Choose a listing.";
    const n = d.network_id ? await one<{ tracking_domains: string[] }>("select tracking_domains from affiliate_networks where id = $1", [d.network_id]) : undefined;
    if (name === "cpa-offers") { if (!n) return "Choose a network."; if (d.devices.some((x: string) => !["desktop", "android", "ios"].includes(x))) return "Devices can be desktop, android or ios."; }
    if (d.commission_type === "percent" && d.commission_value > 100) return "The commission cannot be above 100%.";
    return checkDestination(d.url ?? d.tracking_url, n?.tracking_domains ?? [], ownDomain());
  }
  if (name === "ad-packages" && !(d.days >= 1)) return "The length must be at least 1 day.";
  if (name === "ads") { d.script_host = d.script_host.toLowerCase(); d.unit_id = d.unit_id.trim(); return d.enabled ? unitProblem(d) : ""; }
  return "";
}
async function notifyInfluencer(id: number, status: string) {
  const i = await one<{ user_id: number }>("select user_id from influencers where id = $1", [id]);
  if (!i || status === "pending") return;
  const title = status === "active" ? "Your influencer account is active" : "Your influencer application was updated";
  await q("insert into notifications (user_id, title, body, href) select $1,$2,$3,'/dashboard/influencer' where not exists (select 1 from notifications where user_id=$1 and title=$2)", [i.user_id, title, status === "active" ? "Your referral link is ready to share." : "Open your influencer page for details."]);
}
export async function deleteEntity(f: FormData) {
  const name = String(f.get("_entity")), id = Number(f.get("_id")), e = Object.hasOwn(ENTITIES, name) ? ENTITIES[name] : undefined;
  const me = await (e?.area ? requireArea(e.area) : requireAdmin());
  if (!e?.remove || (name === "users" && id === me.id)) return;
  const before = await one(`select * from ${e.table} where id = $1`, [id]);
  try { await q(`delete from ${e.table} where id = $1`, [id]); }
  catch (err: any) { if (err?.code !== "23503") throw err; redirect(`/admin/${name}?inuse=1`); }
  await audit(me.id, `delete ${name}`, `#${id}`, e.area ? before : undefined);
  done();
  redirect(`/admin/${name}`);
}
export async function markVerified(f: FormData) {
  const me = await requireAdmin(), id = Number(f.get("id"));
  await q("update platforms set last_verified_at = current_date, updated_at = now() where id = $1", [id]);
  await audit(me.id, "verify platform", `#${id}`);
  done();
  redirect(`/admin/platforms/${id}?v=${Date.now()}`); // reloads the form with the new date
}

export type ImportState = { error?: string; summary?: string; rows?: { line: number; name: string; action: string; note: string }[]; applied?: boolean } | null;
export async function importPlatforms(_: ImportState, f: FormData): Promise<ImportState> {
  const me = await requireAdmin();
  const file = f.get("file") as File | null;
  const text = file && file.size ? await file.text() : String(f.get("text") ?? "");
  if (!text.trim()) return { error: "Choose a file or paste the data." };
  let raw: Record<string, any>[];
  try {
    const t = text.trim();
    raw = /^[\[{]/.test(t) ? [JSON.parse(t)].flat() : parseCsv(t);
  } catch { return { error: "The JSON could not be read. Check for a missing comma or bracket." }; }
  if (!raw.length) return { error: "No rows were found. A CSV needs a header row." };
  if (raw.length > 5000) return { error: "Import up to 5,000 rows at a time." };
  const apply = f.get("apply") === "1", overwrite = f.get("overwrite") === "on", draft = f.get("draft") === "on";
  const slugs = new Set((await q<{ slug: string }>("select slug from categories")).map((c) => c.slug));
  const existing = await q<{ id: number; slug: string; name: string; domain: string }>("select id, slug, name, domain from platforms");
  const rows: NonNullable<NonNullable<ImportState>["rows"]> = []; const jobs: { data: any; cats: string[] | null; id?: number }[] = [];
  const seen = new Set<string>();
  raw.forEach((r, i) => {
    const { data, cats, errors } = normaliseImport(r ?? {}, slugs), line = i + 2, label = String(data.name ?? r?.name ?? "(no name)");
    const key = data.slug ? slugify(data.slug) : slugify(data.name ?? "");
    // A shared domain alone is only a warning, because large companies run several programs.
    const match = existing.find((e) => e.slug === key), sameSite = existing.find((e) => e.domain && e.domain === domainOf(data.website_url ?? "") && e !== match);
    if (errors.length) return rows.push({ line, name: label, action: "Error", note: errors.join("; ") });
    if (seen.has(key)) return rows.push({ line, name: label, action: "Skip", note: "Repeated in this file" });
    seen.add(key);
    if (match && !overwrite) return rows.push({ line, name: label, action: "Skip", note: `Already listed as ${match.name}` });
    if (!match && !cats?.length) return rows.push({ line, name: label, action: "Error", note: "categories is missing" });
    if (!match && draft) data.status = "draft";
    if (match) delete data.slug;
    jobs.push({ data, cats, id: match?.id });
    rows.push({ line, name: label, action: match ? "Update" : "Add", note: sameSite ? `Same website as ${sameSite.name}` : "" });
  });
  const count = (a: string) => rows.filter((r) => r.action === a).length;
  const summary = `${count("Add")} to add, ${count("Update")} to update, ${count("Skip")} skipped, ${count("Error")} with errors.`;
  if (!apply) return { summary, rows: rows.slice(0, 300) };
  await tx(async (tq) => { for (const j of jobs) await writePlatform(tq, j.data, j.cats, j.id); });
  await audit(me.id, "import platforms", summary);
  done();
  return { summary: `Import finished: ${summary}`, rows: rows.slice(0, 300), applied: true };
}

export async function reviewSubmission(f: FormData) {
  const me = await requireAdmin(), id = Number(f.get("id")), verdict = String(f.get("verdict")), note = String(f.get("note") ?? "").slice(0, 500);
  const s = await one<Record<string, any>>("select * from submissions where id = $1 and status = 'pending'", [id]);
  if (!s || !["approved", "rejected"].includes(verdict)) return;
  let to = "/admin/submissions";
  if (verdict === "approved") {
    if (s.kind === "new") {
      const cat = (await one("select 1 from categories where slug = $1", [s.category_slug])) ? [s.category_slug] : [];
      const pid = await tx((tq) => writePlatform(tq, { name: s.name, website_url: s.website_url, summary: s.details.slice(0, 280), sources: s.source_url ? [s.source_url] : [], status: "draft" }, cat));
      to = `/admin/platforms/${pid}`; // opens as a draft so nothing is published unchecked
    } else if (s.platform_id) to = `/admin/platforms/${s.platform_id}`;
  }
  await q("update submissions set status = $2, admin_note = $3, reviewed_at = now() where id = $1", [id, verdict, note]);
  await audit(me.id, `${verdict} submission`, `#${id} ${s.name}`);
  done();
  redirect(to);
}
export async function runLinkCheck(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireAdmin(), id = Number(f.get("id"));
  const r = await checkLinks(40, id ? [id] : undefined);
  await audit(me.id, "check links", JSON.stringify(r));
  done();
  if (r.offline) return { error: "No website could be reached, so this server probably has no outbound access. Nothing was changed." };
  return { ok: `Checked ${r.checked}: ${r.ok} working, ${r.blocked} blocking robots, ${r.broken} broken, ${r.unknown} not answered.` };
}
export async function runAll(): Promise<FormState> {
  const me = await requireAdmin(), r = await runMaintenance();
  await audit(me.id, "run maintenance");
  done();
  return { ok: `${r.campaignsExpired} campaigns expired, ${r.sponsorshipsEnded} sponsorships ended, ${r.referralsSettled} referrals settled, ${r.commissionsApproved} commissions approved, ${r.sponsorCampaignsEnded} sponsor campaigns ended, ${r.needReverification} listings need re-verification. Links: ${r.links.offline ? "no outbound access" : `${r.links.checked} checked`}.` };
}
export async function saveSettings(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireAdmin();
  for (const [k, s] of Object.entries(SETTINGS) as [string, { bool?: boolean; label: string; group: string }][]) {
    if (MONEY_GROUPS.includes(s.group)) continue; // saved from the monetization dashboard
    const v = s.bool ? (f.get(k) === "on" ? "1" : "0") : String(f.get(k) ?? "").trim().slice(0, 5000);
    if (k.startsWith("social_") && v && !httpUrl(v)) return { error: `${s.label} must be a full web address.` };
    if (/^(link_fail_limit|stale_days)$/.test(k) && !(Number(v) >= 0)) return { error: `${s.label} must be a number.` };
    await setSetting(k, v);
  }
  await audit(me.id, "update settings");
  done();
  return { ok: "Settings saved." };
}
export async function resetLink(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireAdmin(), id = Number(f.get("id")), t = newToken();
  await q("delete from tokens where user_id = $1 and kind = 'reset'", [id]);
  await q("insert into tokens (token_hash, user_id, kind, expires_at) values ($1,$2,'reset', now() + interval '24 hours')", [sha(t), id]);
  await audit(me.id, "create reset link", `user #${id}`);
  return { ok: `${siteUrl()}/reset?token=${t}` };
}
