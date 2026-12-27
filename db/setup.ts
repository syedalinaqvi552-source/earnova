import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Driver, Query } from "@/lib/db";
import { CATEGORIES, KINDS, fileUnder } from "./seed/categories";
import { COUNTRIES } from "./seed/countries";
import { PICKS, PLATFORMS, CODE, CHECKED } from "./seed/platforms";
import { CAMPAIGNS } from "./seed/campaigns";
import { POSTS } from "./seed/posts";
import { NEXT_PICKS, REFERRAL_LINKS, TOP_PICKS, TRENDING_PINS } from "./seed/links";
import { slugify, domainOf, searchText, derivePros, deriveCons } from "@/lib/listing";
import { hashPassword, verifyPassword } from "@/lib/password";
import { migrate } from "@/lib/migrate";

const conf = (x?: "v" | "e") => (x === "v" ? "verified" : x === "e" ? "estimated" : "unverified");
const list = (s?: string, by = ",") => (s ? s.split(by).map((x) => x.trim()).filter(Boolean) : []);

/** Creates tables, loads the starter directory into an empty database, and ensures the first admin exists. */
export async function setup(d: Driver) {
  await d.exec(await readFile(path.join(process.cwd(), "db/schema.sql"), "utf8"));
  const applied = await migrate(d);
  if (applied.length) console.log(`Migrations applied: ${applied.join(", ")}`);
  const [{ n }] = await d.q<{ n: number }>("select count(*)::int n from categories");
  if (!n) await d.tx(seed);
  await ensureAdmin(d.q);
}

/**
 * Creates the first admin from ADMIN_EMAIL and ADMIN_PASSWORD. It also lets an owner who is locked out set a new password there:
 * a pair is applied once, so a password changed later on the site is kept until the variables change again.
 */
export async function ensureAdmin(q: Query) {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const pw = process.env.ADMIN_PASSWORD;
  if (!email || !pw) return;
  if (pw.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters.");
  const pair = `${email}\n${pw}`, [last] = await q<{ value: string }>("select value from settings where key = '_admin_login'");
  if (last && await verifyPassword(pair, last.value)) return;
  const [u] = await q<{ id: number }>(
    `insert into users (email, name, password_hash, role, email_verified) values ($1,'Site owner',$2,'admin',true)
     on conflict (email) do update set role = 'admin', status = 'active', password_hash = excluded.password_hash, email_verified = true returning id`,
    [email, await hashPassword(pw)]);
  await q("delete from sessions where user_id = $1", [u.id]);
  await q("insert into settings (key, value) values ('_admin_login', $1) on conflict (key) do update set value = excluded.value", [await hashPassword(pair)]);
  console.log("Admin account ready.");
}

/** Inserts many rows per request, so loading stays quick when the database is in another region. */
async function insertAll(q: Query, table: string, keys: string[], rows: unknown[][], returning = "") {
  const out: Record<string, any>[] = [];
  for (let i = 0; i < rows.length; i += 100) {
    const part = rows.slice(i, i + 100), n = keys.length;
    const values = part.map((_, r) => `(${keys.map((_, c) => `$${r * n + c + 1}`).join(",")})`).join(",");
    out.push(...await q(`insert into ${table} (${keys.join(",")}) values ${values} ${returning}`, part.flat()));
  }
  return out;
}

async function seed(q: Query) {
  const catId: Record<string, number> = {};
  const catBy = Object.fromEntries(CATEGORIES.map((c) => [c.slug, c]));
  for (const [i, c] of CATEGORIES.entries()) {
    const [r] = await q<{ id: number }>(
      `insert into categories (slug,name,tagline,description,how_it_works,typical_process,icon,image,sort) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
      [c.slug, c.name, c.tagline, c.description, c.how, c.process, c.icon, `/img/${c.image}.webp`, (i + 1) * 10]);
    catId[c.slug] = r.id;
  }
  await insertAll(q, "countries", ["code", "slug", "name", "region", "currency", "popular", "blocked_methods", "local_methods"],
    COUNTRIES.map(([code, name, region, currency, popular, blocked, local]) => [code, slugify(name), name, region, currency, !!popular, blocked === undefined ? ["Venmo"] : list(blocked), local ?? ""]));

  const platId: Record<string, number> = {}, rows: Record<string, unknown>[] = [], filedUnder: [string, string[]][] = [];
  for (const [name, url, cats, summary, o = {}] of PLATFORMS) {
    const kinds = cats.split(" ").map((c) => CODE[c]), filed = fileUnder(kinds, o), rest = filed.filter((s) => !PICKS[s] || PICKS[s].has(name)), slugs = rest.length ? rest : filed, st = o.st ?? (rest.length ? undefined : "draft"), skills = list(o.sk);
    for (const k of kinds.slice(0, 1)) { const s = KINDS[k]?.skill; if (s && !skills.some((x) => x.toLowerCase().includes(s.toLowerCase()))) skills.push(s); }
    const hasVerified = [o.pc, o.mc, o.minc, o.cc].includes("v");
    const row = {
      slug: slugify(name), name, website_url: url, domain: domainOf(url), summary, description: o.d ?? "",
      earning_method: o.m ?? (KINDS[kinds[0]] ?? catBy[kinds[0]]).method,
      pay_text: o.pay ?? "", pay_min_hourly: o.h?.[0] ?? null, pay_max_hourly: o.h?.[1] ?? null, pay_confidence: conf(o.pay ? o.pc : undefined),
      country_scope: o.c === "W" ? "worldwide" : o.c ? "selected" : "unverified",
      supported_countries: o.c && o.c !== "W" ? o.c.split(" ") : [], restricted_countries: list(o.r, " "),
      country_note: o.cn ?? "", country_confidence: conf(o.cc),
      payment_methods: list(o.pm), payment_confidence: conf(o.mc),
      min_withdrawal: o.min ?? "", min_withdrawal_confidence: conf(o.min ? o.minc : undefined),
      skills, experience_level: o.x === "p" ? "professional" : o.x === "s" ? "some" : "none", experience_note: o.xn ?? "",
      registration_cost: o.cost ?? "", free_registration: !o.paid, beginner_friendly: !!o.b, mobile: !!o.mob, desktop: !o.nodesk,
      budget_required: o.bud ?? 0, application_process: o.ap ?? "",
      pros: list(o.pro, "|"), cons: list(o.con, "|"), sources: list(o.src, "|"),
      status: st ?? "active", status_note: o.sn ?? "", last_verified_at: hasVerified ? o.ck ?? CHECKED : null,
      featured: !!o.f && !st, trending: !!o.t && !st,
    };
    row.pros = derivePros(row); row.cons = deriveCons(row);
    const full = { ...row, search_text: searchText({ ...row, categories: [...slugs.map((s) => catBy[s].name), ...kinds.flatMap((k) => KINDS[k]?.name ?? [])] }) };
    rows.push(full); filedUnder.push([row.slug, slugs]);
  }
  for (const p of await insertAll(q, "platforms", Object.keys(rows[0]), rows.map((r) => Object.values(r)), "returning id, slug")) platId[p.slug] = p.id;
  await insertAll(q, "platform_categories", ["platform_id", "category_id", "is_primary"], filedUnder.flatMap(([p, slugs]) => slugs.map((s, i) => [platId[p], catId[s], i === 0])));
  for (const [cat, plat] of Object.entries(TOP_PICKS)) await q("update categories set top_platform_id = $2 where id = $1", [catId[cat], platId[plat]]);
  for (const [cat, slugs] of Object.entries(NEXT_PICKS)) await q("update categories set next_picks = $2 where id = $1", [catId[cat], slugs]);
  for (const [i, slug] of TRENDING_PINS.entries()) await q("update platforms set trending_rank = $2 where slug = $1", [slug, i + 1]);
  for (const l of REFERRAL_LINKS)
    await q("insert into affiliate_links (name, platform_id, kind, url, status) values ($1,$2,'referral',$3,'active')", [`${l.platform} invite link`, platId[l.platform], l.url]);
  for (const c of CAMPAIGNS)
    await q(`insert into campaigns (title,platform_id,url,rate_text,networks,source_note,checked_at,expires_at) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [c.title, platId[c.platform], c.url, c.rate, [], c.note, c.checked, c.expires]);
  for (const p of POSTS)
    await q(`insert into posts (slug,title,excerpt,body,cover,topic,status,published_at) values ($1,$2,$3,$4,$5,$6,'published',$7)`,
      [p.slug, p.title, p.excerpt, p.body, `/img/${p.cover}.webp`, p.topic, CHECKED]);
}
