import type { Metadata } from "next";
import { getCountries } from "@/lib/platforms";
import { Results, type SP } from "@/components/results";
import { SearchBox } from "@/components/client";
import { Head } from "@/components/ui";
type P = { searchParams: Promise<SP> };
export async function generateMetadata({ searchParams }: P): Promise<Metadata> {
  const sp = await searchParams;
  // Filter combinations are useful to people but would create endless near-duplicate pages for search engines.
  return { title: sp.q ? `Search: ${String(sp.q).slice(0, 60)}` : "Explore online earning platforms", description: "Search online earning platforms by country, payment method, skill and experience.", alternates: { canonical: "/opportunities" }, robots: Object.keys(sp).length ? { index: false, follow: true } : undefined };
}
export default async function Page({ searchParams }: P) {
  const sp = await searchParams, countries = await getCountries();
  const c = typeof sp.country === "string" ? sp.country : undefined;
  return <div className="wrap py-12"><Head as="h1" title="Explore platforms" /><div className="mb-10 max-w-3xl"><SearchBox key={`${sp.q}${c}`} initial={String(sp.q ?? "")} countries={countries.map(({ code, name }) => ({ code, name }))} country={c} /></div><Results sp={sp} /></div>;
}
