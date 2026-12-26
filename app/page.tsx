import Link from "next/link";
import { ArrowRight, BadgeCheck, Compass } from "lucide-react";
import { getCategories, getCountries, highestPaying, listPlatforms, siteCounts, trendingPlatforms } from "@/lib/platforms";
import { liveCampaigns, latestPosts } from "@/lib/content";
import { savedSet } from "@/lib/saved";
import { flag } from "@/lib/listing";
import { SearchBox } from "@/components/client";
import { CategoryCard } from "@/components/category-card";
import { HeroGlobe } from "@/components/hero-globe";
import { Model } from "@/components/model";
import { ConfTag, Grid, Head, Logo, Row } from "@/components/ui";
import { AdSlot } from "@/components/ad-slot";
import { SponsorBanner, Sponsors } from "@/components/sponsors";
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
  const logos = featured.slice(0, 7).map((x) => ({ slug: x.slug, name: x.name }));
  // Floating cards show live directory records, never sample data.
  const holo = trending.find((x) => x.pay_text && x.pay_confidence === "verified") ?? trending[0], camp = campaigns[0], brain = cats[0];
  const wide = new Set([0, cats.length - 1]);
  return (
    <>
      <section className="dark relative isolate -mt-[76px] overflow-hidden bg-night pt-[76px]">
        <div className="absolute inset-0 -z-30 bg-[radial-gradient(1000px_620px_at_78%_38%,rgba(124,58,237,.34),transparent_70%),radial-gradient(760px_460px_at_8%_100%,rgba(217,70,239,.20),transparent_70%),radial-gradient(520px_320px_at_30%_0%,rgba(34,211,238,.10),transparent_70%)]" aria-hidden />
        <div className="wrap grid !max-w-[1320px] gap-4 pt-12 pb-16 lg:min-h-[calc(100svh-76px)] lg:max-h-[920px] lg:grid-cols-[1.02fr_1fr] lg:items-center lg:gap-0 lg:py-10">
          <div className="relative z-10">
            <h1 className="text-[40px] leading-[1.02] font-bold text-[#f5f3ff] [text-shadow:0_0_60px_rgba(168,85,247,.45)] sm:text-6xl xl:text-[74px]">{["Your Next", "Income Opportunity", "Starts Here."].map((t, i) => <span key={t} className="rise block" style={{ "--i": i } as React.CSSProperties}>{t} </span>)}</h1>
            <p className="rise mt-6 max-w-lg text-lg leading-relaxed text-muted" style={{ "--i": 4 } as React.CSSProperties}>{n.total} platforms that pay for online work, sorted by what matters where you live: who accepts your country and how you get paid.</p>
            <div className="rise beam z-20 mt-8 max-w-[620px] rounded-2xl sm:rounded-full" style={{ "--i": 5 } as React.CSSProperties}><SearchBox hero countries={countries.map(({ code, name }) => ({ code, name }))} /></div>
            <div className="rise mt-7 flex flex-wrap items-center gap-x-6 gap-y-4" style={{ "--i": 6 } as React.CSSProperties}><Link href="/opportunities" className="btn btn-go !px-7 !py-3.5 text-base">Explore Opportunities<ArrowRight className="size-4" aria-hidden /></Link>
              <p className="flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-muted">{[["/opportunities?beginner=1&noexp=1", "No experience"], ["/opportunities?nopaypal=1", "No PayPal needed"], ["/opportunities?mobile=1", "Phone only"]].map(([h, t]) => <Link key={h} href={h} className="underline decoration-neon/60 underline-offset-4 hover:text-ink hover:decoration-cyan">{t}</Link>)}</p></div>
          </div>
          <HeroGlobe logos={logos} countries={countries.map(({ code, name, slug }) => ({ code, name, slug }))}>
            {holo && <Link href={`/platform/${holo.slug}`} className="holo glass absolute top-[3%] left-0 z-10 w-44 rounded-2xl p-3 sm:top-[4%] sm:p-4 text-ink sm:left-[2%] sm:w-60" style={{ "--depth": 26 } as React.CSSProperties}><span className="flex items-center gap-2.5"><Logo p={holo} size={34} /><b className="truncate font-semibold">{holo.name}</b></span><span className="mt-2.5 line-clamp-2 text-sm leading-snug text-[#d9cdf3]">{holo.pay_text}</span><span className="mt-2.5 block"><ConfTag c={holo.pay_confidence} /></span></Link>}
            {camp && <Link href="/campaigns" className="holo glass absolute right-0 -bottom-[5%] z-10 w-44 rounded-2xl p-3 sm:bottom-[4%] sm:p-4 text-ink sm:right-[3%] sm:w-56" style={{ "--depth": 40, animationDelay: "-3s" } as React.CSSProperties}><span className="text-sm text-[#d9cdf3]">{camp.title}</span><b className="mt-1 block leading-snug font-semibold">{camp.rate_text || "Rate not published"}</b></Link>}
            {brain && <Link href={`/category/${brain.slug}`} className="holo glass absolute bottom-[10%] left-[3%] z-10 hidden items-center gap-2 rounded-2xl p-2 pr-5 text-ink sm:flex" style={{ "--depth": 16, animationDelay: "-5s" } as React.CSSProperties}><img src={`/3d/${brain.icon}.webp`} alt="" width={64} height={64} className="size-14" /><span><b className="block text-sm font-semibold">{brain.name}</b><span className="text-sm text-[#d9cdf3]">{brain.n} platforms</span></span></Link>}
          </HeroGlobe>
        </div>
      </section>

      <section className="wrap pt-24">
        <Head title="Pick your kind of work" text={`${n.categories} ways to earn, each with its pay, requirements and platforms.`} href="/categories" cta="Compare all categories" />
        <div data-stagger className="grid [grid-auto-flow:dense] grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">{cats.map((c, i) => <CategoryCard key={c.slug} c={c} wide={wide.has(i)} />)}</div>
      </section>

      <section className="wrap pt-28"><Head title="Trending platforms" text="Ordered by visits from people here. Editors choose the list until there is enough activity." href="/opportunities" cta="Explore all platforms" /><Grid items={trending} saved={saved} /></section>
      <div className="wrap"><SponsorBanner className="pt-16" /><Sponsors place="home" className="pt-28" /><AdSlot placement="home-middle" className="mt-12" /></div>

      <section className="wrap pt-28">
        <div data-reveal className="dark relative isolate grid items-center overflow-hidden rounded-[32px] border border-line bg-night text-ink lg:grid-cols-[1fr_1.1fr]">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(640px_420px_at_22%_50%,rgba(168,85,247,.42),transparent_70%),radial-gradient(600px_300px_at_100%_110%,rgba(34,211,238,.18),transparent_70%)]" aria-hidden />
          <Model icon="BrainCircuit" live className="mx-auto w-full max-w-[420px]" />
          <div className="px-6 pb-10 sm:px-10 lg:py-14 lg:pr-14 lg:pl-0"><h2 className="text-4xl font-bold sm:text-5xl">Not sure where to start?</h2><p className="mt-5 text-lg leading-relaxed text-muted">Answer eight short questions about your country, skills, time and payout methods. The AI Side Hustle Finder compares your answers with every listing and explains why each one fits.</p><p className="mt-3 text-muted">It uses clear rules rather than a paid AI service, so it is free and needs no account.</p><Link href="/finder" className="btn btn-go mt-8 !px-6 !py-3"><Compass className="size-5" aria-hidden />Start the finder</Link></div>
        </div>
      </section>

      <section className="wrap pt-28"><Head title="Featured opportunities" text="Editor's picks from different categories." /><Grid items={feat} saved={saved} /></section>
      <section className="wrap pt-28"><Head title="Good first steps for beginners" text="No previous experience asked for, with at least one detail verified." href="/opportunities?beginner=1&noexp=1" cta="See all beginner options" /><Grid items={starters} saved={saved} /></section>

      <section className="wrap grid gap-14 pt-28 lg:grid-cols-2">
        <div><Head title="Highest published pay" text="These platforms publish their rates. The order is our estimate of what each works out to per hour, not a promise of income." />{top.map((p) => <Row key={p.id} p={p} right={<><b className="line-clamp-2 font-semibold">{p.pay_text}</b><span className="mt-1 inline-block"><ConfTag c="verified" /></span></>} />)}</div>
        <div><Head title="Recently added" text="The newest listings in the directory." href="/opportunities?sort=newest" cta="See more" />{recent.map((p) => <Row key={p.id} p={p} right={<span className="text-muted">{p.payment_methods[0] ?? "Payout not confirmed"}</span>} />)}</div>
      </section>

      <section className="wrap pt-28"><Head title="Opportunities by country" text="Each page hides platforms that exclude the country or only pay through a service that does not work there." href="/countries" cta={`All ${n.countries} countries`} />
        <div data-stagger className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{countries.filter((c) => c.popular).sort((a, b) => a.id - b.id).slice(0, 20).map((c) => <Link key={c.code} href={`/country/${c.slug}`} data-tilt="8" className="card relative flex items-center gap-3 px-4 py-3.5 font-semibold"><span className="text-2xl" aria-hidden>{flag(c.code)}</span><span className="truncate">{c.name}</span></Link>)}</div>
      </section>

      <section className="wrap pt-28"><Head title="Latest clipping campaigns" text="Campaigns close when their budget runs out, so each shows the date we last checked it." href="/campaigns" cta="All campaigns" />
        {campaigns.length ? <div className="card divide-y divide-line">{campaigns.map((c) => <CampaignRow key={c.id} c={c} />)}</div> : <p className="card p-6 text-muted">No campaigns are current right now. <Link href="/category/video-clipping" className="link">See clipping platforms</Link></p>}
      </section>
      <div className="wrap"><AdSlot placement="home-lower" className="mt-12" /></div>

      <section className="wrap pt-28"><Head title="Guides to earning online" href="/blog" cta="Read all guides" />
        <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr]">
          {posts[0] && <Link href={`/blog/${posts[0].slug}`} className="group"><img src={posts[0].cover} alt="" width={900} height={600} loading="lazy" className="aspect-[16/9] w-full rounded-3xl object-cover" /><h3 className="mt-5 text-2xl font-bold group-hover:underline">{posts[0].title}</h3><p className="mt-2 text-muted">{posts[0].excerpt}</p></Link>}
          <div>{posts.slice(1).map((p) => <Link key={p.slug} href={`/blog/${p.slug}`} className="group flex gap-4 border-t border-line py-4 first:border-0 first:pt-0"><img src={p.cover} alt="" width={150} height={100} loading="lazy" className="h-20 w-28 shrink-0 rounded-xl object-cover" /><span><b className="font-display text-lg leading-snug font-bold group-hover:underline">{p.title}</b></span></Link>)}</div>
        </div>
      </section>

      <section className="wrap pt-28"><div data-reveal className="flex flex-wrap items-center gap-6 rounded-3xl bg-go-soft p-8"><BadgeCheck className="size-10 text-go" aria-hidden /><div className="min-w-60 flex-1"><h2 className="text-2xl font-bold">{n.checked} of {n.total} listings have verified details</h2><p className="mt-1 text-muted">The rest are labelled as unverified until an editor confirms them. You can help by sending a correction with a source.</p></div><Link href="/how-we-verify" className="btn btn-ink">How we verify <ArrowRight className="size-4" aria-hidden /></Link></div></section>
    </>
  );
}
