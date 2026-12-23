import Link from "next/link";
import { ArrowRight, BadgeCheck, Compass } from "lucide-react";
import { getCategories, getCountries, highestPaying, listPlatforms, siteCounts, trendingPlatforms } from "@/lib/platforms";
import { liveCampaigns, latestPosts } from "@/lib/content";
import { savedSet } from "@/lib/saved";
import { flag } from "@/lib/listing";
import { Board, SearchBox } from "@/components/client";
import { CatIcon } from "@/components/icons";
import { ConfTag, Grid, Head, Row } from "@/components/ui";
import { AdSlot } from "@/components/ad-slot";
import { CampaignRow } from "@/components/campaign-row";

export default async function Home() {
  const [cats, countries, n, trending, featured, beginner, recent, top, campaigns, posts, saved] = await Promise.all([
    getCategories(), getCountries(), siteCounts(), trendingPlatforms(6), listPlatforms({ featured: true, limit: 60 }), listPlatforms({ beginner: true, noexp: true, verified: true, limit: 14 }),
    listPlatforms({ sort: "newest", limit: 6 }), highestPaying(6), liveCampaigns(4), latestPosts(4), savedSet(),
  ]);
  const seen = new Set(trending.map((p) => p.id)), used = new Set<string>();
  // One featured listing per category gives a broader first impression.
  const feat = featured.filter((p) => !seen.has(p.id) && !used.has(p.cat_names[0]) && used.add(p.cat_names[0])).slice(0, 6);
  feat.forEach((p) => seen.add(p.id));
  const starters = beginner.filter((p) => !seen.has(p.id)).slice(0, 6);
  const board = featured.filter((p) => p.payment_methods.length && p.payment_confidence !== "unverified").slice(0, 24).map((p) => ({ slug: p.slug, name: p.name, cat: p.cat_names[0], pays: p.payment_methods.slice(0, 2).join(", "), reach: "" }));
  return (
    <>
      <section className="relative isolate overflow-hidden bg-navy text-white">
        <svg className="nova pointer-events-none absolute top-1/2 left-1/2 -z-10 size-[1500px] -translate-x-1/2 -translate-y-1/2 opacity-60" viewBox="-100 -100 200 200" aria-hidden>
          {Array.from({ length: 48 }, (_, i) => <line key={i} x1={38 + (i % 3) * 7} x2={100} y1="0" y2="0" transform={`rotate(${i * 7.5})`} stroke={i % 4 === 0 ? "#8B5CF6" : "#10B981"} strokeWidth={i % 3 === 0 ? 0.35 : 0.16} opacity={i % 2 ? 0.35 : 0.7} />)}
        </svg>
        <div className="wrap grid gap-12 py-16 lg:grid-cols-[1.08fr_1fr] lg:items-center lg:py-24">
          <div>
            <h1 className="text-[42px] font-extrabold sm:text-6xl">Find online work that pays where you live</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">{n.total} earning platforms in {n.categories} categories. See who accepts your country, how they pay and which details we could verify.</p>
            <div className="mt-8 max-w-2xl"><SearchBox hero countries={countries.map(({ code, name }) => ({ code, name }))} /></div>
            <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[15px] text-slate-300">{[["/opportunities?beginner=1&noexp=1", "No experience"], ["/opportunities?nopaypal=1", "No PayPal needed"], ["/country/pakistan", "Works in Pakistan"], ["/opportunities?mobile=1", "Phone only"]].map(([h, t]) => <Link key={h} href={h} className="underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-emerald">{t}</Link>)}</p>
          </div>
          <Board rows={board} />
        </div>
      </section>

      <section className="wrap pt-16 sm:pt-20">
        <Head title="Browse by type of work" href="/categories" cta="Compare all categories" />
        <div className="grid grid-cols-2 gap-x-6 md:grid-cols-3 lg:grid-cols-4">
          {cats.map((c) => <Link key={c.slug} href={`/category/${c.slug}`} className="group flex items-center gap-3 border-t border-line py-3.5"><span className="hidden rounded-lg bg-go-soft p-2 text-go transition group-hover:bg-emerald group-hover:text-navy sm:block"><CatIcon name={c.icon} /></span><span className="min-w-0"><b className="block text-[15px] leading-snug font-semibold group-hover:underline">{c.name}</b><span className="text-sm text-muted">{c.n} platforms</span></span></Link>)}
        </div>
      </section>

      <section className="wrap pt-20"><Head title="Trending platforms" text="Ordered by visits from people here. Editors choose the list until there is enough activity." href="/opportunities" cta="Explore all platforms" /><Grid items={trending} saved={saved} /></section>
      <div className="wrap"><AdSlot placement="home-middle" className="mt-12" /></div>

      <section className="mt-20 bg-soft py-16 sm:py-20">
        <div className="wrap grid gap-10 lg:grid-cols-2 lg:items-center">
          <img src="/img/typing.webp" alt="Person typing on a laptop beside notes and a cup of tea" width={900} height={600} loading="lazy" className="aspect-[4/3] w-full rounded-3xl object-cover" />
          <div><h2 className="text-4xl font-extrabold">Not sure where to start?</h2><p className="mt-4 text-lg leading-relaxed text-muted">Answer eight short questions about your country, skills, time and payout methods. The AI Side Hustle Finder compares your answers with every listing and explains why each one fits.</p><p className="mt-4 text-muted">It uses clear rules rather than a paid AI service, so it is free and needs no account.</p><Link href="/finder" className="btn btn-go mt-7"><Compass className="size-5" aria-hidden />Start the finder</Link></div>
        </div>
      </section>

      <section className="wrap pt-20"><Head title="Featured opportunities" text="One editor's pick from each of six categories." /><Grid items={feat} saved={saved} /></section>
      <section className="wrap pt-20"><Head title="Good first steps for beginners" text="No previous experience asked for, with at least one detail verified." href="/opportunities?beginner=1&noexp=1" cta="See all beginner options" /><Grid items={starters} saved={saved} /></section>

      <section className="wrap grid gap-14 pt-20 lg:grid-cols-2">
        <div><Head title="Highest published pay" text="These platforms publish their rates. The order is our estimate of what each works out to per hour, not a promise of income." />{top.map((p) => <Row key={p.id} p={p} right={<><b className="line-clamp-2 font-semibold">{p.pay_text}</b><span className="mt-1 inline-block"><ConfTag c="verified" /></span></>} />)}</div>
        <div><Head title="Recently added" text="The newest listings in the directory." href="/opportunities?sort=newest" cta="See more" />{recent.map((p) => <Row key={p.id} p={p} right={<span className="text-muted">{p.payment_methods[0] ?? "Payout not confirmed"}</span>} />)}</div>
      </section>

      <section className="wrap pt-20"><Head title="Opportunities by country" text="Each page hides platforms that exclude the country or only pay through a service that does not work there." href="/countries" cta={`All ${n.countries} countries`} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{countries.filter((c) => c.popular).sort((a, b) => a.id - b.id).slice(0, 20).map((c) => <Link key={c.code} href={`/country/${c.slug}`} className="card flex items-center gap-3 px-4 py-3.5 font-semibold transition hover:border-emerald"><span className="text-2xl" aria-hidden>{flag(c.code)}</span><span className="truncate">{c.name}</span></Link>)}</div>
      </section>

      <section className="wrap pt-20"><Head title="Latest clipping campaigns" text="Campaigns close when their budget runs out, so each shows the date we last checked it." href="/campaigns" cta="All campaigns" />
        {campaigns.length ? <div className="card divide-y divide-line">{campaigns.map((c) => <CampaignRow key={c.id} c={c} />)}</div> : <p className="card p-6 text-muted">No campaigns are current right now. <Link href="/category/video-clipping" className="link">See clipping platforms</Link></p>}
      </section>
      <div className="wrap"><AdSlot placement="home-lower" className="mt-12" /></div>

      <section className="wrap pt-20"><Head title="Guides to earning online" href="/blog" cta="Read all guides" />
        <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]">
          {posts[0] && <Link href={`/blog/${posts[0].slug}`} className="group"><img src={posts[0].cover} alt="" width={900} height={600} loading="lazy" className="aspect-[16/9] w-full rounded-3xl object-cover" /><h3 className="mt-5 text-2xl font-bold group-hover:underline">{posts[0].title}</h3><p className="mt-2 text-muted">{posts[0].excerpt}</p></Link>}
          <div>{posts.slice(1).map((p) => <Link key={p.slug} href={`/blog/${p.slug}`} className="group flex gap-4 border-t border-line py-4 first:border-0 first:pt-0"><img src={p.cover} alt="" width={150} height={100} loading="lazy" className="h-20 w-28 shrink-0 rounded-xl object-cover" /><span><b className="font-display text-lg leading-snug font-bold group-hover:underline">{p.title}</b></span></Link>)}</div>
        </div>
      </section>

      <section className="wrap pt-20"><div className="flex flex-wrap items-center gap-6 rounded-3xl bg-go-soft p-8"><BadgeCheck className="size-10 text-go" aria-hidden /><div className="min-w-60 flex-1"><h2 className="text-2xl font-bold">{n.checked} of {n.total} listings have verified details</h2><p className="mt-1 text-muted">The rest are labelled as unverified until an editor confirms them. You can help by sending a correction with a source.</p></div><Link href="/how-we-verify" className="btn btn-ink">How we verify <ArrowRight className="size-4" aria-hidden /></Link></div></section>
    </>
  );
}
