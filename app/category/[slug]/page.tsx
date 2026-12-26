import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, getCountries, listPlatforms } from "@/lib/platforms";
import { Results, type SP } from "@/components/results";
import { Crumbs, JsonLd } from "@/components/ui";
import { Model } from "@/components/model";
import { siteUrl } from "@/lib/settings";
type P = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };
async function cat(params: P["params"]) { const { slug } = await params; return (await getCategories()).find((c) => c.slug === slug) ?? notFound(); }
export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const c = await cat(params), filtered = Object.keys(await searchParams).length > 0;
  const title = c.seo_title || `${c.name}: ${c.n} platforms compared`, description = c.seo_description || `${c.tagline}. Compare ${c.n} platforms by country, pay and payout method. ${c.description}`.slice(0, 158);
  return { title, description, alternates: { canonical: `/category/${c.slug}` }, openGraph: { title, description }, robots: filtered ? { index: false, follow: true } : undefined };
}
export default async function Page({ params, searchParams }: P) {
  const c = await cat(params), [cats, countries, top] = await Promise.all([getCategories(), getCountries(), listPlatforms({ category: c.slug, limit: 20 })]);
  const i = cats.findIndex((x) => x.slug === c.slug), related = [1, 2, 3, 4].map((n) => cats[(i + n) % cats.length]).filter((x) => x.slug !== c.slug);
  return (
    <div className="wrap py-10">
      <Crumbs items={[["Home", "/"], ["Categories", "/categories"], [c.name]]} />
      <header className="relative grid items-center gap-2 lg:grid-cols-[1.25fr_1fr]"><div className="order-2 lg:order-1"><h1 className="text-4xl font-bold sm:text-6xl">{c.name}</h1><p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">{c.description}</p></div><div className="tile relative order-1 mx-auto w-60 sm:w-72 lg:order-2 lg:w-[400px]"><Model icon={c.icon} live eager /></div></header>
      <section className="mt-10 mb-12 grid gap-6 card !rounded-3xl p-7 sm:grid-cols-2"><div><h2 className="text-xl font-bold">How it works</h2><p className="mt-2 leading-relaxed text-muted">{c.how_it_works}</p></div><div><h2 className="text-xl font-bold">How you usually apply</h2><p className="mt-2 leading-relaxed text-muted">{c.typical_process}</p></div></section>
      <Results sp={await searchParams} force={{ category: c.slug }} ad="category-top" sponsor={c.id} />
      <section className="mt-16 grid gap-10 border-t border-line pt-10 sm:grid-cols-2"><div><h2 className="mb-3 text-xl font-bold">{c.name} by country</h2><p className="flex flex-wrap gap-x-4 gap-y-2">{countries.filter((x) => x.popular).map((x) => <Link key={x.code} className="link" href={`/country/${x.slug}?category=${c.slug}`}>{x.name}</Link>)}</p></div><div><h2 className="mb-3 text-xl font-bold">Related categories</h2><p className="flex flex-wrap gap-x-4 gap-y-2">{related.map((x) => <Link key={x.slug} className="link" href={`/category/${x.slug}`}>{x.name}</Link>)}</p></div></section>
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [{ "@type": "BreadcrumbList", itemListElement: [["Home", "/"], ["Categories", "/categories"], [c.name, `/category/${c.slug}`]].map(([name, u], n) => ({ "@type": "ListItem", position: n + 1, name, item: siteUrl() + u })) }, { "@type": "ItemList", name: c.name, itemListElement: top.map((p, n) => ({ "@type": "ListItem", position: n + 1, name: p.name, url: `${siteUrl()}/platform/${p.slug}` })) }] }} />
    </div>
  );
}
