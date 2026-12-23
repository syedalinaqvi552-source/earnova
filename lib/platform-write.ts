import { type Query } from "./db";
import { domainOf, httpUrl, searchText, slugify } from "./listing";
import { ENTITIES } from "./admin-entities";

const F = ENTITIES.platforms.fields.filter((f) => f.type !== "cats" && f.k !== "primary_category");
const ENUM = Object.fromEntries(F.filter((f) => f.opts).map((f) => [f.k, f.opts!]));

/** Inserts or updates one listing and its categories, and refreshes its search text. */
export async function writePlatform(q: Query, data: Record<string, any>, cats: string[] | null, id?: number) {
  const row: Record<string, any> = Object.fromEntries(F.filter((f) => f.k in data).map((f) => [f.k, data[f.k]]));
  if ("website_url" in row) row.domain = domainOf(row.website_url);
  if (!id) row.slug = await freeSlug(q, row.slug || slugify(row.name));
  else if ("slug" in row) row.slug = row.slug ? slugify(row.slug) : slugify(row.name);
  const keys = Object.keys(row);
  if (id) await q(`update platforms set ${keys.map((k, i) => `${k} = $${i + 2}`).join(", ")}, updated_at = now() where id = $1`, [id, ...Object.values(row)]);
  else id = (await q<{ id: number }>(`insert into platforms (${keys.join(",")}) values (${keys.map((_, i) => `$${i + 1}`).join(",")}) returning id`, Object.values(row)))[0].id;
  if (cats) {
    await q("delete from platform_categories where platform_id = $1", [id]);
    for (const [i, s] of cats.entries()) await q("insert into platform_categories select $1, id, $3 from categories where slug = $2 on conflict do nothing", [id, s, i === 0]);
  }
  const [p] = await q("select * from platforms where id = $1", [id]);
  const names = await q<{ name: string }>("select c.name from categories c join platform_categories pc on pc.category_id = c.id where pc.platform_id = $1", [id]);
  await q("update platforms set search_text = $2 where id = $1", [id, searchText({ ...p, categories: names.map((n) => n.name) } as any)]);
  return id;
}
async function freeSlug(q: Query, base: string) {
  base = slugify(base) || "platform";
  const taken = new Set((await q<{ slug: string }>("select slug from platforms where slug = $1 or slug like $2", [base, `${base}-%`])).map((r) => r.slug));
  let s = base, i = 2;
  while (taken.has(s)) s = `${base}-${i++}`;
  return s;
}

/** Validates one imported record. Lists may be arrays or text separated by | , or ; */
export function normaliseImport(raw: Record<string, any>, categorySlugs: Set<string>) {
  const errors: string[] = [], out: Record<string, any> = {};
  const arr = (v: any, lines = false) => (Array.isArray(v) ? v : String(v ?? "").split(lines ? /[|\n]/ : /[|,;]/)).map((x: any) => String(x).trim()).filter(Boolean);
  for (const f of F) {
    const v = raw[f.k];
    if (v === undefined || v === "" || v === null) continue;
    if (f.type === "tags") out[f.k] = arr(v).map((x) => (f.k.endsWith("_countries") ? x.toUpperCase() : x));
    else if (f.type === "lines") out[f.k] = arr(v, true);
    else if (f.type === "bool") out[f.k] = /^(1|true|yes|y)$/i.test(String(v));
    else if (f.type === "num") { const n = Number(v); if (!isFinite(n) || n < 0) errors.push(`${f.k} is not a number`); else out[f.k] = n; }
    else if (f.type === "date") { if (/^\d{4}-\d{2}-\d{2}$/.test(String(v)) && !isNaN(+new Date(String(v)))) out[f.k] = String(v); else errors.push(`${f.k} must be YYYY-MM-DD`); }
    else if (f.type === "url") { const u = httpUrl(v); if (u) out[f.k] = u; else errors.push(`${f.k} is not a web address`); }
    else if (ENUM[f.k]) { if (ENUM[f.k].includes(String(v))) out[f.k] = String(v); else errors.push(`${f.k} must be one of ${ENUM[f.k].join(", ")}`); }
    else out[f.k] = String(v).slice(0, 8000);
  }
  for (const k of ["supported_countries", "restricted_countries"]) if (out[k]?.some((c: string) => !/^[A-Z]{2}$/.test(c))) errors.push(`${k} must use two-letter codes`);
  if (!out.name) errors.push("name is missing");
  if (!out.website_url && !errors.some((e) => e.startsWith("website_url"))) errors.push("website_url is missing");
  const cats = raw.categories === undefined ? null : arr(raw.categories).map(slugify);
  const unknown = cats?.filter((c) => !categorySlugs.has(c)) ?? [];
  if (unknown.length) errors.push(`unknown category: ${unknown.join(", ")}`);
  return { data: out, cats: cats?.filter((c) => categorySlugs.has(c)) ?? null, errors };
}
