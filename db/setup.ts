import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Driver, Query } from "@/lib/db";
import { CATEGORIES, KINDS, fileUnder } from "./seed/categories";
import { COUNTRIES } from "./seed/countries";
import { AI_PICKS, PLATFORMS, CODE, CHECKED } from "./seed/platforms";
import { CAMPAIGNS } from "./seed/campaigns";
import { POSTS } from "./seed/posts";
import { REFERRAL_LINKS, TOP_PICKS } from "./seed/links";
import { slugify, domainOf, searchText, derivePros, deriveCons } from "@/lib/listing";
import { hashPassword } from "@/lib/password";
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

async function ensureAdmin(q: Query) {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const pw = process.env.ADMIN_PASSWORD;
  if (!email || !pw) return;
  if (pw.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters.");
  const [exists] = await q("select 1 from users where role = 'admin' limit 1");
  if (exists) return;
  await q(
    `insert into users (email, name, password_hash, role, email_verified) values ($1,'Site owner',$2,'admin',true)
     on conflict (email) do update set role = 'admin', password_hash = excluded.password_hash, email_verified = true`,
    [email, await hashPassword(pw)]);
  console.log(`Admin account ready: ${email}`);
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
  for (const [code, name, region, currency, popular, blocked, local] of COUNTRIES)
    await q(`insert into countries (code,slug,name,region,currency,popular,blocked_methods,local_methods) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [code, slugify(name), name, region, currency, !!popular, blocked === undefined ? ["Venmo"] : list(blocked), local ?? ""]);

  const platId: Record<string, number> = {};
  for (const [name, url, cats, summary, o = {}] of PLATFORMS) {
    const kinds = cats.split(" ").map((c) => CODE[c]), filed = fileUnder(kinds, o), rest = filed.filter((s) => s !== "ai-training-jobs" || AI_PICKS.has(name)), slugs = rest.length ? rest : filed, st = o.st ?? (rest.length ? undefined : "draft"), skills = list(o.sk);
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
    const keys = Object.keys(full);
    const [r] = await q<{ id: number }>(`insert into platforms (${keys.join(",")}) values (${keys.map((_, i) => `$${i + 1}`).join(",")}) returning id`, Object.values(full));
    platId[row.slug] = r.id;
    for (const [i, s] of slugs.entries()) await q("insert into platform_categories values ($1,$2,$3)", [r.id, catId[s], i === 0]);
  }
  for (const [cat, plat] of Object.entries(TOP_PICKS)) await q("update categories set top_platform_id = $2 where id = $1", [catId[cat], platId[plat]]);
  for (const l of REFERRAL_LINKS)
    await q("insert into affiliate_links (name, platform_id, kind, url, status) values ($1,$2,'referral',$3,'active')", [`${l.platform} invite link`, platId[l.platform], l.url]);
  for (const c of CAMPAIGNS)
    await q(`insert into campaigns (title,platform_id,url,rate_text,networks,source_note,checked_at,expires_at) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [c.title, platId[c.platform], c.url, c.rate, [], c.note, c.checked, c.expires]);
  for (const p of POSTS)
    await q(`insert into posts (slug,title,excerpt,body,cover,topic,status,published_at) values ($1,$2,$3,$4,$5,$6,'published',$7)`,
      [p.slug, p.title, p.excerpt, p.body, `/img/${p.cover}.webp`, p.topic, CHECKED]);
}
