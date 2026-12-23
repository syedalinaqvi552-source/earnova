import Link from "next/link";
import { latestPosts } from "@/lib/content";
import { day } from "@/lib/listing";
import { Empty, Head } from "@/components/ui";
export const metadata = { title: "Guides to earning online", description: "Practical guides to AI training, clipping, remote jobs, payouts and avoiding scams.", alternates: { canonical: "/blog", types: { "application/rss+xml": "/blog/feed.xml" } } };
export default async function Page() {
  const posts = await latestPosts();
  return <div className="wrap py-12"><Head as="h1" title="Guides" text="Practical advice with live listings from the directory." />{posts.length ? <div className="grid gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{posts.map((p, i) => <Link key={p.slug} href={`/blog/${p.slug}`} className={`group ${i === 0 ? "sm:col-span-2" : ""}`}><img src={p.cover || "/img/study.webp"} alt="" width={900} height={500} loading={i ? "lazy" : "eager"} className={`w-full rounded-2xl object-cover ${i === 0 ? "aspect-[2/1]" : "aspect-[3/2]"}`} /><p className="mt-4 text-sm text-muted">{p.topic}, {day(p.published_at)}</p><h2 className={`mt-1 font-bold group-hover:underline ${i === 0 ? "text-3xl" : "text-xl"}`}>{p.title}</h2><p className="mt-2 text-muted">{p.excerpt}</p></Link>)}</div> : <Empty title="No guides yet" text="New articles will appear here." />}</div>;
}
