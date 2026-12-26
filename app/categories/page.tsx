import Link from "next/link";
import { getCategories } from "@/lib/platforms";
import { Expand } from "@/components/expand";
import { Model } from "@/components/model";
import { Head } from "@/components/ui";
export const metadata = { title: "All online earning categories", description: "Compare ways to earn online, from AI training and remote jobs to clipping, tutoring and passive opportunities.", alternates: { canonical: "/categories" } };
export default async function Page() {
  const cats = await getCategories();
  return <div className="wrap py-12"><Head as="h1" title="Ways to earn online" text="Each category explains how the work pays, what you need and which platforms offer it." /><div data-stagger className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">{cats.map((c) => <article key={c.slug} data-tilt="5" data-model-area className="card tile group relative p-5"><div className="mx-auto w-48 transition duration-500 group-hover:scale-105"><Model icon={c.icon} /></div><h2 className="text-xl font-bold"><Link href={`/category/${c.slug}`} className="after:absolute after:inset-0 after:rounded-2xl">{c.name}</Link></h2><p className="mt-1.5 text-muted">{c.tagline}</p><p className="mt-3 text-sm font-semibold text-go">{c.n} platforms</p><Expand label="How it works">{c.how_it_works}</Expand></article>)}</div></div>;
}
