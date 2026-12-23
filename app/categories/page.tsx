import Link from "next/link";
import { getCategories } from "@/lib/platforms";
import { Head } from "@/components/ui";
export const metadata = { title: "All online earning categories", description: "Compare 24 ways to earn online, from AI training and freelancing to clipping, tutoring and print on demand.", alternates: { canonical: "/categories" } };
export default async function Page() {
  const cats = await getCategories();
  return <div className="wrap py-12"><Head as="h1" title="Ways to earn online" text="Each category explains how the work pays, what you need and which platforms offer it." /><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{cats.map((c) => <Link key={c.slug} href={`/category/${c.slug}`} className="card group overflow-hidden transition hover:border-emerald"><img src={c.image} alt="" width={600} height={300} loading="lazy" className="h-40 w-full object-cover" /><div className="p-5"><h2 className="text-xl font-bold group-hover:underline">{c.name}</h2><p className="mt-1.5 text-muted">{c.tagline}</p><p className="mt-3 text-sm font-semibold text-go">{c.n} platforms</p></div></Link>)}</div></div>;
}
