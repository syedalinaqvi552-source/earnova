import { q, one, type Row } from "./db";
import { cached } from "./cache";

export type Conf = "verified" | "estimated" | "unverified";
export type Platform = {
  id: number; slug: string; name: string; website_url: string; domain: string; logo_url: string; summary: string; description: string;
  earning_method: string; pay_text: string; pay_min_hourly: number | null; pay_max_hourly: number | null; pay_confidence: Conf;
  country_scope: "worldwide" | "selected" | "unverified"; supported_countries: string[]; restricted_countries: string[]; country_note: string; country_confidence: Conf;
  payment_methods: string[]; payment_confidence: Conf; min_withdrawal: string; min_withdrawal_confidence: Conf;
  skills: string[]; experience_level: "none" | "some" | "professional"; experience_note: string; registration_cost: string; free_registration: boolean;
  beginner_friendly: boolean; mobile: boolean; desktop: boolean; budget_required: number; application_process: string; pros: string[]; cons: string[]; sources: string[];
  status: string; status_note: string; last_verified_at: string | null; featured: boolean; trending: boolean; sponsored: boolean; affiliate_url: string; monetized: boolean; pinned?: boolean; cta: string;
  link_status: string; link_checked_at: Date | null; created_at: Date; updated_at: Date;
  cat_slugs: string[]; cat_names: string[];
};
export type Country = { id: number; code: string; slug: string; name: string; region: string; currency: string; blocked_methods: string[]; local_methods: string; notes: string; popular: boolean };
export type Category = { id: number; slug: string; name: string; tagline: string; description: string; how_it_works: string; typical_process: string; icon: string; image: string; seo_title: string; seo_description: string; top_platform_id: number | null; next_picks: string[]; n: number };

const COLS = `p.*, (p.sponsored and (p.sponsored_until is null or p.sponsored_until >= current_date)) as sponsored,
  (p.affiliate_url <> '' or exists (select 1 from affiliate_links al where al.platform_id = p.id and al.status = 'active' and (al.starts_at is null or al.starts_at <= current_date) and (al.ends_at is null or al.ends_at >= current_date))) as monetized,
  c.slugs as cat_slugs, c.names as cat_names`;
const FROM = `from platforms p left join lateral (
  select coalesce(array_agg(c.slug order by pc.is_primary desc, c.sort), '{}') slugs, coalesce(array_agg(c.name order by pc.is_primary desc, c.sort), '{}') names
  from platform_categories pc join categories c on c.id = pc.category_id where pc.platform_id = p.id) c on true`;

export const getCategories = () => cached("categories", 60, () => q<Category>(
  `select c.*, (select count(*)::int from platform_categories pc join platforms p on p.id = pc.platform_id where pc.category_id = c.id and p.status = 'active') n
   from categories c where c.active order by c.sort, c.name`));
export const getCountries = () => cached("countries", 60, () => q<Country>("select * from countries order by name"));

export type Filters = {
  q?: string; category?: string; country?: string; payment?: string; beginner?: boolean; noexp?: boolean; free?: boolean; mobile?: boolean; desktop?: boolean;
  nopaypal?: boolean; verified?: boolean; pay?: string; open?: boolean; status?: string; sort?: string; page?: number; limit?: number; exclude?: number[]; featured?: boolean; trending?: boolean;
};
const str = (v: unknown) => (Array.isArray(v) ? v[0] : v) as string | undefined;
export function parseFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const on = (k: string) => str(sp[k]) === "1";
  const s = (k: string, max = 80) => str(sp[k])?.trim().slice(0, max) || undefined;
  return {
    q: s("q", 100), category: s("category"), country: s("country"), payment: s("payment"), pay: s("pay"), sort: s("sort"),
    beginner: on("beginner"), noexp: on("noexp"), free: on("free"), mobile: on("mobile"), desktop: on("desktop"), nopaypal: on("nopaypal"), verified: on("verified"), open: on("open"),
    page: Math.min(500, Math.max(1, parseInt(str(sp.page) ?? "1", 10) || 1)),
  };
}

/** Builds the WHERE clause. Exported for tests. */
export async function buildWhere(f: Filters) {
  const w: string[] = [], p: unknown[] = [];
  const $ = (v: unknown) => `$${p.push(v)}`;
  let rank = "";
  if (f.status) w.push(`p.status = ${$(f.status)}`); else w.push("p.status = 'active'");
  if (f.q) {
    const words = f.q.toLowerCase().match(/[\p{L}\p{N}#+]+/gu)?.slice(0, 8) ?? [];
    const like = $(`%${f.q.replace(/[\\%_]/g, "\\$&")}%`);
    if (words.length) {
      const all = $(words.map((x) => `${x}:*`).join(" & "));
      // Stop words and unlisted forms can empty a tsquery, so a plain name match is always tried too.
      w.push(`(p.search_vec @@ to_tsquery('english', ${all}) or p.search_vec @@ to_tsquery('simple', ${all}) or p.name ilike ${like} or replace(p.name,' ','') ilike replace(${like},' ',''))`);
      rank = `(case when p.name ilike ${like} then 1 else 0 end) desc, ts_rank(p.search_vec, to_tsquery('english', ${all})) desc, `;
    } else w.push(`p.name ilike ${like}`);
  }
  if (f.category) w.push(`exists (select 1 from platform_categories pc join categories c2 on c2.id = pc.category_id where pc.platform_id = p.id and c2.slug = ${$(f.category)})`);
  if (f.country) {
    const c = (await getCountries()).find((x) => x.code === f.country || x.slug === f.country);
    if (c) {
      const code = $(c.code), blocked = $(c.blocked_methods);
      w.push(`not (${code} = any(p.restricted_countries))`);
      w.push(`(p.country_scope = 'worldwide' or ${code} = any(p.supported_countries)${f.open ? " or p.country_scope = 'unverified'" : ""})`);
      // Drop listings whose every known payout method is unusable in this country.
      w.push(`(p.payment_methods = '{}' or not (p.payment_methods <@ ${blocked}::text[]))`);
    } else w.push("false");
  }
  if (f.payment) w.push(`${$(f.payment)} = any(p.payment_methods)`);
  if (f.nopaypal) w.push(`p.payment_methods <> '{}' and not (p.payment_methods <@ array['PayPal','Venmo'])`);
  if (f.beginner) w.push("p.beginner_friendly");
  if (f.noexp) w.push("p.experience_level = 'none'");
  if (f.free) w.push("p.free_registration");
  if (f.mobile) w.push("p.mobile");
  if (f.desktop) w.push("p.desktop");
  if (f.verified) w.push("p.last_verified_at is not null");
  if (f.featured) w.push("p.featured");
  if (f.trending) w.push("p.trending");
  if (f.pay === "low") w.push("p.pay_max_hourly < 10");
  if (f.pay === "medium") w.push("p.pay_max_hourly >= 10 and p.pay_max_hourly < 25");
  if (f.pay === "high") w.push("p.pay_max_hourly >= 25");
  if (f.exclude?.length) w.push(`p.id <> all(${$(f.exclude)}::int[])`);
  return { where: w.join(" and "), params: p, rank };
}

const SORTS: Record<string, string> = {
  newest: "p.created_at desc, p.id desc",
  pay: "p.pay_max_hourly desc nulls last",
  name: "lower(p.name)",
  verified: "p.last_verified_at desc nulls last",
  relevant: "p.featured desc, p.trending desc, (p.last_verified_at is not null) desc, p.id",
};
export const PAGE = 24;

export async function searchPlatforms(f: Filters) {
  const { where, params, rank } = await buildWhere(f);
  const limit = f.limit ?? PAGE, offset = ((f.page ?? 1) - 1) * limit;
  const order = f.sort && SORTS[f.sort] ? SORTS[f.sort] : rank + SORTS.relevant;
  // Editor's picks lead their category in the normal order only. A search or a chosen sort ignores them.
  const cat = f.category && !f.q && !(f.sort && SORTS[f.sort]) ? (await getCategories()).find((c) => c.slug === f.category) : undefined;
  const first = Number(cat?.top_platform_id ?? 0), next = cat?.next_picks ?? [], picks = first > 0 || next.length > 0;
  const lead = picks ? `(p.id = ${first}) desc, array_position($${params.length + 1}::text[], p.slug) nulls last, ` : "";
  const count = (await one<{ n: number }>(`select count(*)::int n from platforms p where ${where}`, params))!.n;
  const rows = await q<Platform>(`select ${COLS} ${FROM} where ${where} order by ${lead}${order}, p.id limit ${limit} offset ${offset}`, picks ? [...params, next] : params);
  if (picks) for (const r of rows) r.pinned = r.id === first || next.includes(r.slug);
  return { rows, count };
}

export const listPlatforms = async (f: Filters) => (await searchPlatforms(f)).rows;
export const getPlatform = (slug: string) => one<Platform>(`select ${COLS} ${FROM} where p.slug = $1 and p.status <> 'draft'`, [slug]);
export const platformsByIds = (ids: number[]) => ids.length ? q<Platform>(`select ${COLS} ${FROM} where p.id = any($1::int[]) and p.status <> 'draft'`, [ids]) : Promise.resolve([] as Platform[]);
export const trendingPlatforms = async (limit: number) => {
  // Pinned listings come first and are labelled. Real outbound clicks lead the rest once there are enough of them. Until then the editor's picks are shown.
  const pins = (await q<{ id: number }>("select id from platforms where trending_rank is not null and status = 'active' order by trending_rank, id limit $1", [limit])).map((p) => p.id);
  const hot = await q<{ platform_id: number }>(
    `select platform_id from outbound_clicks o join platforms p on p.id = o.platform_id and p.status = 'active'
     where o.created_at > now() - interval '14 days' group by platform_id having count(distinct o.visitor) >= 5 order by count(distinct o.visitor) desc limit $1`, [limit]);
  const ids = [...new Set([...pins, ...hot.map((h) => h.platform_id)])].slice(0, limit);
  const a = (await platformsByIds(ids)).sort((x, y) => ids.indexOf(x.id) - ids.indexOf(y.id)).map((p) => ({ ...p, pinned: pins.includes(p.id) }));
  return a.length >= limit ? a : [...a, ...(await listPlatforms({ trending: true, limit: limit - a.length, exclude: ids }))];
};
export const siteCounts = () => cached("counts", 60, async () => (await one<Row>(
  `select count(*)::int total, count(*) filter (where last_verified_at is not null)::int checked, (select count(*)::int from countries) countries, (select count(*)::int from categories where active) categories
   from platforms where status = 'active'`))! as { total: number; checked: number; countries: number; categories: number });
