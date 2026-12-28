import "./globals.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { getSettings, siteUrl } from "@/lib/settings";
import { getUser } from "@/lib/security";
import { getCategories, getCountries } from "@/lib/platforms";
import { one } from "@/lib/db";
import { Header } from "@/components/chrome";
import { ActionForm, Beacon, Consent, ConsentLink, Submit } from "@/components/client";
import { consentState } from "@/lib/ad-plan";
import { AdSlot } from "@/components/ad-slot";
import { EarnovaAds } from "@/components/earnova-ads";
import { AdSenseTag } from "@/components/adsense-tag";
import { Fx } from "@/components/fx";
import { Mark } from "@/components/icons";
import { JsonLd } from "@/components/ui";
import { subscribe } from "./actions/user";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#090514" };
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${s.site_name}: find real ways to earn online`, template: `%s | ${s.site_name}` },
    description: "A free global directory of online earning platforms. Search by country, skill and payout method, and see which details are verified.",
    openGraph: { type: "website", siteName: s.site_name }, twitter: { card: "summary_large_image" },
    verification: { google: s.google_verification || undefined, other: s.bing_verification ? { "msvalidate.01": s.bing_verification } : undefined },
    other: {
  ...(s.adsense_client
    ? { "google-adsense-account": s.adsense_client }
    : {}),
  monetag: "e35febdab4bc1cdcafe516e296442461",
}, // lets Google confirm ownership before any ad is shown
  };
}
// Netlify writes a comment and blank lines into the head. React reads blank lines there as a mismatch (error 418), so they go first.
const theme = `[].slice.call(document.head.childNodes).forEach(function(n){if(n.nodeType===3)n.remove()});try{if(localStorage.getItem('theme')==='light')document.documentElement.classList.remove('dark')}catch(e){}`;

export default async function Layout({ children }: { children: React.ReactNode }) {
  const [s, user, cats, countries, consent] = await Promise.all([getSettings(), getUser(), getCategories(), getCountries(), consentState()]);
  const unread = user ? (await one<{ n: number }>("select count(*)::int n from notifications where user_id = $1 and read_at is null", [user.id]))!.n : 0;
  const col = (title: string, links: [string, string][]) => <div><p className="mb-3 font-semibold text-white">{title}</p><ul className="space-y-2">{links.map(([h, t]) => <li key={h + t}><Link href={h} className="hover:text-white hover:underline">{t}</Link></li>)}</ul></div>;
  const social = ([["social_x", "X"], ["social_instagram", "Instagram"], ["social_youtube", "YouTube"], ["social_linkedin", "LinkedIn"]] as const).filter(([k]) => s[k]);
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head><meta name="mitgo-verification" content="ab44daf8-940a-4734-9d35-28afc9b2a2e1" /><script dangerouslySetInnerHTML={{ __html: theme }} /></head>
      <body className="flex min-h-screen flex-col">
        <div className="aurora" aria-hidden><i /><i /><i /></div>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-neon focus:px-4 focus:py-2 focus:text-night">Skip to content</a>
        {s.announcement && <p className="bg-violet-soft px-5 py-2 text-center text-sm font-semibold text-violet">{s.announcement}</p>}
        {consent.slots >= 1 && <EarnovaAds origin={consent.frameOrigin} position="top" />}
        <Header user={user && { name: user.name, role: user.role }} unread={unread} />
        <main id="main" className="flex-1">{children}</main>
        {consent.slots >= 2 && <EarnovaAds origin={consent.frameOrigin} position="bottom" />}
        {consent.slots >= 3 && <EarnovaAds origin={consent.frameOrigin} position="extra" />}
        <div className="wrap"><AdSlot placement="footer" className="!mt-20 !mb-0" /></div>
        <footer className="dark relative mt-28 overflow-hidden border-t border-line bg-night text-[15px] text-[#c9bde4]">
          <div className="pointer-events-none absolute -top-72 left-1/2 h-[480px] w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(124,58,237,.45),transparent)]" aria-hidden />
          <div className="relative wrap grid gap-10 border-b border-white/10 py-12 lg:grid-cols-[1fr_1fr] lg:items-center" id="newsletter">
            <div><h2 className="text-2xl font-bold text-white">New platforms and guides by email</h2><p className="mt-2 max-w-md">Free, and you can unsubscribe with one click.</p></div>
            <div><ActionForm action={subscribe}><div className="flex flex-col gap-2 sm:flex-row"><label className="flex-1"><span className="sr-only">Email address</span><input name="email" type="email" required placeholder="you@example.com" className="w-full rounded-full border border-white/20 bg-white/8 px-5 py-2.5 text-white outline-none placeholder:text-[#a497c4] focus:border-neon" /></label><input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" /><Submit>Subscribe</Submit></div></ActionForm><AdSlot placement="newsletter" className="mt-4 text-ink" /></div>
          </div>
          <div className="wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
            <div><p className="flex items-center gap-2 font-display text-xl font-extrabold text-white"><Mark className="size-7" />{s.site_name}</p><p className="mt-3 max-w-xs">{s.tagline}</p><p className="mt-3 max-w-xs text-sm">We are a directory. We do not hire, pay workers or guarantee income.</p>{social.length > 0 && <p className="mt-4 flex gap-4">{social.map(([k, t]) => <a key={k} href={s[k]} rel="noopener" target="_blank" className="hover:text-white">{t}</a>)}</p>}</div>
            {col("Popular categories", cats.slice(0, 6).map((c) => [`/category/${c.slug}`, c.name]))}
            {col("Countries", [...countries.filter((c) => c.popular).sort((a, b) => a.id - b.id).slice(0, 6).map((c) => [`/country/${c.slug}`, c.name] as [string, string]), ["/countries", "All countries"]])}
            {col("Earnova", [["/how-we-verify", "How we verify"], ["/submit", "Submit a platform"], ["/offers", "Partner offers"], ["/advertise", "Advertise with us"], ["/partners", "Become a partner"], ["/influencers", "Influencer program"]])}
            {col("Policies", [["/cookies", "Cookie policy"], ["/advertising-policy", "Advertising policy"], ["/earnings-disclaimer", "Earnings disclaimer"], ["/referral-terms", "Referral program terms"], ["/refund-policy", "Refund policy"]])}
          </div>
          <nav aria-label="Site information" className="wrap flex flex-wrap gap-x-7 gap-y-3 border-t border-white/10 py-6 font-semibold text-white">{[["/about", "About Us"], ["/contact", "Contact Us"], ["/privacy", "Privacy Policy"], ["/terms", "Terms & Conditions"], ["/affiliate-disclosure", "Affiliate Disclosure"]].map(([h, t]) => <Link key={h} href={h} className="hover:underline">{t}</Link>)}</nav>
          <div className="wrap flex flex-wrap justify-between gap-3 border-t border-white/10 py-6 text-sm"><span>© {new Date().getFullYear()} {s.legal_entity || s.site_name}</span><ConsentLink us={consent.us} /></div>
        </footer>
        <Consent needed={consent.needed} gpc={consent.gpc} />
        {consent.tag && <AdSenseTag client={s.adsense_client} />}
        <Beacon />
        <Fx />
        <JsonLd data={{ "@context": "https://schema.org", "@graph": [{ "@type": "Organization", "@id": `${siteUrl()}/#org`, name: s.site_name, url: siteUrl(), logo: `${siteUrl()}/icon.svg`, sameAs: social.map(([k]) => s[k]) }, { "@type": "WebSite", url: siteUrl(), name: s.site_name, publisher: { "@id": `${siteUrl()}/#org` }, potentialAction: { "@type": "SearchAction", target: `${siteUrl()}/opportunities?q={query}`, "query-input": "required name=query" } }] }} />
      </body>
    </html>
  );
}
