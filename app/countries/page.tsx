import Link from "next/link";
import { getCountries } from "@/lib/platforms";
import { flag } from "@/lib/listing";
import { Head } from "@/components/ui";
export const metadata = { title: "Online earning platforms by country", description: "Find online earning platforms that accept your country and pay through a method that works there.", alternates: { canonical: "/countries" } };
export default async function Page() {
  const all = await getCountries(), regions = [...new Set(all.map((c) => c.region))].sort();
  return <div className="wrap py-12"><Head as="h1" title="Choose your country" text="Eligibility and payouts depend on where you live. Country pages apply both checks for you." />{regions.map((r) => <section key={r} className="mb-10"><h2 className="mb-4 text-2xl font-bold">{r}</h2><div data-stagger className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{all.filter((c) => c.region === r).map((c) => <Link key={c.code} href={`/country/${c.slug}`} data-tilt="8" className="card relative flex items-center gap-3 px-4 py-3 font-semibold"><span className="text-xl" aria-hidden>{flag(c.code)}</span><span className="truncate">{c.name}</span></Link>)}</div></section>)}<p className="text-muted">Country missing? <Link href="/contact" className="link">Tell us</Link> and we will add it.</p></div>;
}
