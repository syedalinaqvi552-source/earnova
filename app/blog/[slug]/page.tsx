import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost, latestPosts, renderPost } from "@/lib/content";
import { day } from "@/lib/listing";
import { savedSet } from "@/lib/saved";
import { siteUrl } from "@/lib/settings";
import { Crumbs, JsonLd, PlatformCard } from "@/components/ui";
import { AdSlot } from "@/components/ad-slot";
type P = { params: Promise<{ slug: string }> };
const get = async (p: P["params"]) => (await getPost((await p).slug)) ?? notFound();
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await get(params), title = p.seo_title || p.title, description = p.seo_description || p.excerpt;
  return { title, description, alternates: { canonical: `/blog/${p.slug}` }, openGraph: { type: "article", title, description, publishedTime: p.published_at, images: p.cover ? [p.cover] : undefined } };
}
export default async function Page({ params }: P) {
  const p = await get(params), [parts, more, saved] = await Promise.all([renderPost(p.body), latestPosts(12), savedSet()]);
  const next = more.filter((x) => x.id !== p.id).sort((a, b) => Number(b.topic === p.topic) - Number(a.topic === p.topic)).slice(0, 3);
  return (
    <article className="wrap max-w-[860px] py-10">
      <Crumbs items={[["Home", "/"], ["Guides", "/blog"], [p.title]]} />
      <h1 className="text-4xl font-extrabold sm:text-5xl">{p.title}</h1><p className="mt-4 text-xl leading-relaxed text-muted">{p.excerpt}</p><p className="mt-5 text-sm text-muted">{p.author}, updated {day(p.updated_at)}</p>
      {p.cover && <img src={p.cover} alt="" width={1200} height={600} className="mt-8 aspect-[2/1] w-full rounded-3xl object-cover" />}
      <div className="mt-6">{parts.map((x, i) => "html" in x ? <div key={i} className="prose" dangerouslySetInnerHTML={{ __html: x.html }} /> : <div key={i} className="my-8 grid gap-4 sm:grid-cols-2">{x.platforms.map((y) => <PlatformCard key={y.id} p={y} saved={saved} />)}</div>)}</div>
      <AdSlot placement="blog-body" className="mt-12" />
      <section className="mt-16 border-t border-line pt-8"><h2 className="mb-5 text-2xl font-bold">Read next</h2><div className="grid gap-6 sm:grid-cols-3">{next.map((n) => <Link key={n.slug} href={`/blog/${n.slug}`} className="group"><img src={n.cover} alt="" width={300} height={200} loading="lazy" className="aspect-[3/2] w-full rounded-xl object-cover" /><b className="mt-3 block font-display font-bold group-hover:underline">{n.title}</b></Link>)}</div></section>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: p.title, description: p.excerpt, image: p.cover ? new URL(p.cover, siteUrl()).toString() : undefined, datePublished: p.published_at, dateModified: new Date(p.updated_at).toISOString(), author: { "@type": "Organization", name: p.author }, publisher: { "@id": `${siteUrl()}/#org` }, mainEntityOfPage: `${siteUrl()}/blog/${p.slug}` }} />
    </article>
  );
}
