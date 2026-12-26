import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getCountries } from "@/lib/platforms";
import { getVisitor } from "@/lib/ad-plan";
import { day } from "@/lib/listing";
import { liveOffers, OFFER_TYPES } from "@/lib/offers";
import { Empty, Head } from "@/components/ui";
import type { SP } from "@/components/results";
export const metadata = { title: "Partner offers", description: "Free registrations, app installs, trials and other partner offers, filtered by country and device.", alternates: { canonical: "/offers" } };
const DEVICE = { desktop: "Computer", android: "Android", ios: "iPhone or iPad" } as Record<string, string>;
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams, s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined), [v, countries] = await Promise.all([getVisitor(), getCountries()]);
  const country = (s("country") ?? v.country).slice(0, 2), device = s("device") ?? v.device, type = s("type") ?? "", items = await liveOffers({ country, device: device in DEVICE ? device : "", type });
  const name = (c: string) => countries.find((x) => x.code === c)?.name ?? c;
  return (
    <div className="wrap py-12"><Head as="h1" title="Partner offers" text="Offers from companies we work with. We earn a commission when someone completes one, and joining costs you nothing extra." />
      <p className="mb-6 rounded-xl bg-violet-soft px-4 py-3 text-[15px] text-violet">Every link on this page is an affiliate link. An offer is not a job, and we do not promise that you will earn from it. <Link href="/affiliate-disclosure" className="underline">Affiliate disclosure</Link></p>
      {s("unavailable") && <p role="status" className="mb-6 rounded-xl bg-warn-soft px-4 py-3 text-warn">That offer has ended, or it is not open for your country or device.</p>}
      <form className="mb-8 flex flex-wrap items-end gap-3"><label><span className="label">Country</span><select name="country" defaultValue={country} className="input w-52"><option value="">Any country</option>{countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></label>
        <label><span className="label">Device</span><select name="device" defaultValue={device} className="input w-44"><option value="">Any device</option>{Object.entries(DEVICE).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
        <label><span className="label">Type</span><select name="type" defaultValue={type} className="input w-56"><option value="">Any type</option>{OFFER_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label><button className="btn btn-ink">Show offers</button></form>
      {items.length ? <div data-stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((o) => (
        <article key={o.id} data-tilt="4" className="card relative flex flex-col p-5"><div className="flex items-start gap-3">{o.logo_url && <img src={o.logo_url} alt={`${o.name} logo`} width={44} height={44} loading="lazy" className="size-11 rounded-xl border border-line bg-white object-contain p-1" />}<div className="min-w-0"><h2 className="text-lg font-bold">{o.name}</h2><p className="text-sm text-muted">{o.offer_type}</p></div></div>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">{o.description}</p><dl className="mt-4 space-y-2 border-t border-line pt-3 text-sm"><div><dt className="font-semibold">What you need to do</dt><dd className="text-muted">{o.required_action || "See the partner's page"}</dd></div><div><dt className="font-semibold">Open to</dt><dd className="text-muted">{o.countries.length ? o.countries.map(name).join(", ") : "All countries"}{o.devices.length > 0 && `. ${o.devices.map((d) => DEVICE[d] ?? d).join(", ")}`}</dd></div>{o.expires_at && <div><dt className="font-semibold">Ends</dt><dd className="text-muted">{day(o.expires_at)}</dd></div>}</dl>
          {o.terms && <details className="mt-3 text-sm"><summary className="font-semibold">Terms</summary><p className="mt-1 whitespace-pre-line text-muted">{o.terms}</p></details>}
          <p className="mt-auto pt-5"><a href={`/go/offer-${o.id}`} target="_blank" rel="sponsored nofollow noopener" className="btn btn-go btn-sm">Get started<ArrowUpRight className="size-4" aria-hidden /></a></p></article>))}</div>
        : <Empty title="No partner offers here yet" text="Nothing matches this country and device. The main directory lists platforms you can join directly."><Link href="/opportunities" className="btn btn-ink">Explore platforms</Link></Empty>}
    </div>
  );
}
