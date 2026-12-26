import Link from "next/link";
import { getCategories, getCountries, PAGE, parseFilters, searchPlatforms, type Filters } from "@/lib/platforms";
import { PAYMENT_METHODS } from "@/lib/listing";
import { savedSet } from "@/lib/saved";
import { FilterPanel, SortSelect } from "./filters";
import { AdSlot } from "./ad-slot";
import { Sponsors } from "./sponsors";
import { Empty, Grid } from "./ui";

export type SP = Record<string, string | string[] | undefined>;
/** Filterable results used by search, category and country pages. */
export async function Results({ sp, force = {}, ad, sponsor }: { sp: SP; force?: Partial<Filters>; ad?: string; sponsor?: number }) {
  const f = { ...parseFilters(sp), ...force };
  const [cats, countries, { rows, count }, saved] = await Promise.all([getCategories(), getCountries(), searchPlatforms(f), savedSet()]);
  const pages = Math.ceil(count / PAGE), page = f.page ?? 1;
  const link = (n: number) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries(sp)) if (v && k !== "page") u.set(k, String(Array.isArray(v) ? v[0] : v)); if (n > 1) u.set("page", String(n)); return `?${u}`; };
  const country = f.country ? countries.find((c) => c.code === f.country || c.slug === f.country) : undefined;
  return (
    <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
      <aside aria-label="Filters"><FilterPanel categories={cats.map((c) => [c.slug, c.name])} countries={countries.map((c) => [c.code, c.name])} payments={PAYMENT_METHODS.slice(0, 11)} fixed={{ category: !!force.category, country: !!force.country }} /><AdSlot placement="sidebar" className="max-lg:hidden" /></aside>
      <div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><p role="status" className="font-semibold">{count} {count === 1 ? "platform" : "platforms"}{country && ` for ${country.name}`}</p><SortSelect /></div>
        {country && country.blocked_methods.includes("PayPal") && <p className="mb-5 rounded-xl bg-warn-soft px-4 py-3 text-[15px] text-warn">Platforms that only pay through PayPal are hidden, because it cannot receive payouts in {country.name}.</p>}
        <AdSlot placement={ad ?? "directory-top"} className="mb-5" />
        {sponsor && page === 1 && <Sponsors place="category" categoryId={sponsor} className="mb-9" />}
        {rows.length ? <Grid items={rows} saved={saved} /> : <Empty title="No platforms match" text="Remove a filter or try a broader search. If you searched for a specific platform, you can suggest it."><Link href="/opportunities" className="btn btn-ink">Clear search</Link><Link href="/submit" className="btn btn-line">Suggest a platform</Link></Empty>}
        {pages > 1 && <nav aria-label="Pages" className="mt-10 flex flex-wrap items-center justify-center gap-3">{page > 1 && <Link rel="prev" className="btn btn-line btn-sm" href={link(page - 1)}>Previous</Link>}<span className="text-sm text-muted">Page {page} of {pages}</span>{page < pages && <Link rel="next" className="btn btn-line btn-sm" href={link(page + 1)}>Next</Link>}</nav>}
        <AdSlot placement="directory-bottom" className="mt-8" />
      </div>
    </div>
  );
}
