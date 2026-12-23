import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, getCountries, listPlatforms, searchPlatforms } from "@/lib/platforms";
import { Results, type SP } from "@/components/results";
import { Crumbs, JsonLd } from "@/components/ui";
import { flag } from "@/lib/listing";
import { siteUrl } from "@/lib/settings";
type P = { params: Promise<{ slug: string }>; searchParams: Promise<SP> };
async function get(params: P["params"]) { const { slug } = await params; return (await getCountries()).find((c) => c.slug === slug) ?? notFound(); }
const the = (n: string) => (/^(United|Netherlands|Philippines)/.test(n) ? `the ${n}` : n);
export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const c = await get(params), filtered = Object.keys(await searchParams).length > 0, { count } = await searchPlatforms({ country: c.code, limit: 1 });
  const title = `Online earning platforms in ${the(c.name)}`, description = `${count} platforms listed for people in ${the(c.name)}, filtered by payout methods that work there.`;
  return { title, description, alternates: { canonical: `/country/${c.slug}` }, openGraph: { title, description }, robots: filtered ? { index: false, follow: true } : undefined };
}
export default async function Page({ params, searchParams }: P) {
  const c = await get(params), [cats, countries, top, noPay] = await Promise.all([getCategories(), getCountries(), listPlatforms({ country: c.code, limit: 20 }), searchPlatforms({ country: c.code, limit: 1, open: true })]);
  return (
    <div className="wrap py-10">
      <Crumbs items={[["Home", "/"], ["Countries", "/countries"], [c.name]]} />
      <h1 className="text-4xl font-extrabold sm:text-5xl"><span aria-hidden className="mr-3">{flag(c.code)}</span>Earning online in {the(c.name)}</h1>
      <p className="mt-5 max-w-3xl text-lg leading-relaxed text-muted">These platforms are listed as open to people in {the(c.name)}. Most have not been confirmed on the platform's own site yet, and each card says which. Another {Math.max(0, noPay.count - (await searchPlatforms({ country: c.code, limit: 1 })).count)} have no country information, so they are hidden unless you <Link href={`/opportunities?country=${c.code}&open=1`} className="link">include them</Link>.</p>
      {(c.local_methods || c.notes) && <section className="mt-8 mb-10 rounded-3xl bg-go-soft p-7"><h2 className="text-xl font-bold">Getting paid in {the(c.name)}</h2><p className="mt-2 max-w-3xl leading-relaxed">{c.local_methods} {c.notes}</p><p className="mt-2 text-sm text-muted">Payment rules change. Confirm with the provider before you rely on it. Online income may be taxable.</p></section>}
      <div className="mt-10"><Results sp={await searchParams} force={{ country: c.code }} /></div>
      <section className="mt-16 grid gap-10 border-t border-line pt-10 sm:grid-cols-2"><div><h2 className="mb-3 text-xl font-bold">Categories</h2><p className="flex flex-wrap gap-x-4 gap-y-2">{cats.map((x) => <Link key={x.slug} className="link" href={`/category/${x.slug}`}>{x.name}</Link>)}</p></div><div><h2 className="mb-3 text-xl font-bold">Nearby</h2><p className="flex flex-wrap gap-x-4 gap-y-2">{countries.filter((x) => x.region === c.region && x.id !== c.id).slice(0, 12).map((x) => <Link key={x.code} className="link" href={`/country/${x.slug}`}>{x.name}</Link>)}</p></div></section>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "ItemList", name: `Online earning platforms in ${c.name}`, itemListElement: top.map((p, n) => ({ "@type": "ListItem", position: n + 1, name: p.name, url: `${siteUrl()}/platform/${p.slug}` })) }} />
    </div>
  );
}
