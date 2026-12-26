import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Check, Minus } from "lucide-react";
import { getCategories, getCountries, getPlatform, listPlatforms, type Conf } from "@/lib/platforms";
import { q } from "@/lib/db";
import { getUser } from "@/lib/security";
import { savedIds } from "@/lib/recommend";
import { savedSet } from "@/lib/saved";
import { day } from "@/lib/listing";
import { getSettings, siteUrl } from "@/lib/settings";
import { ConfTag, Crumbs, Grid, JsonLd, Logo } from "@/components/ui";
import { SaveButton } from "@/components/save-button";
import { AdSlot } from "@/components/ad-slot";
type P = { params: Promise<{ slug: string }> };
const load = async (params: P["params"]) => (await getPlatform((await params).slug)) ?? notFound();
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await load(params), title = p.status === "closed" ? `${p.name} has closed: what to know` : `${p.name}: pay, countries and payout methods`;
  const description = `${p.summary} ${p.pay_text ? `Pay: ${p.pay_text}.` : ""} ${p.payment_methods.length ? `Pays through ${p.payment_methods.join(", ")}.` : ""}`.trim().slice(0, 158);
  return { title, description, alternates: { canonical: `/platform/${p.slug}` }, openGraph: { title, description } };
}
const LEVEL = { none: "None asked for on record", some: "Some experience or a skills test", professional: "Professional experience" };
export default async function Page({ params }: P) {
  const p = await load(params), [cats, countries, user, s, savedCards] = await Promise.all([getCategories(), getCountries(), getUser(), getSettings(), savedSet()]);
  const main = cats.find((c) => c.slug === p.cat_slugs[0]);
  const alike = await listPlatforms({ category: p.cat_slugs[0], limit: 3, exclude: [p.id] });
  const mine = user ? (await savedIds(user.id)).filter((x) => x.platform_id === p.id).map((x) => x.kind) : [];
  if (user) await q("insert into recent_views (user_id, platform_id) values ($1,$2) on conflict (user_id, platform_id) do update set viewed_at = now()", [user.id, p.id]);
  const name = (c: string) => { const x = countries.find((y) => y.code === c); return x ? <Link key={c} href={`/country/${x.slug}`} className="underline decoration-line underline-offset-4 hover:decoration-ink">{x.name}</Link> : <span key={c}>{new Intl.DisplayNames("en", { type: "region" }).of(c) ?? c}</span>; };
  const names = (l: string[]) => <span className="flex flex-wrap gap-x-3 gap-y-1">{l.map(name)}</span>;
  const none = <span className="text-muted">Not verified</span>;
  const facts: [string, React.ReactNode, Conf?][] = [
    ["How it pays", p.earning_method || none],
    ["Pay rates", p.pay_text || none, p.pay_text ? p.pay_confidence : "unverified"],
    ["Payment methods", p.payment_methods.length ? p.payment_methods.join(", ") : none, p.payment_confidence],
    ["Minimum withdrawal", p.min_withdrawal || none, p.min_withdrawal_confidence],
    ["Supported countries", <>{p.country_scope === "worldwide" ? "Worldwide" : p.country_scope === "selected" ? names(p.supported_countries) : none}{p.country_note && <span className="mt-1.5 block text-[15px] text-muted">{p.country_note}</span>}</>, p.country_confidence],
    ["Restricted countries", p.restricted_countries.length ? names(p.restricted_countries) : <span className="text-muted">None on record</span>, p.restricted_countries.length ? p.country_confidence : undefined],
    ["Skills", p.skills.length ? p.skills.join(", ") : "No specific skill on record"],
    ["Experience", p.experience_note || LEVEL[p.experience_level]],
    ["Registration cost", p.registration_cost || (p.free_registration ? "Free on record" : none)],
    ["Devices", [p.desktop && "Desktop", p.mobile && "Mobile"].filter(Boolean).join(" and ")],
  ];
  const stale = p.last_verified_at && Date.now() - +new Date(p.last_verified_at) > Number(s.stale_days) * 86400e3;
  const open = p.status === "active" || p.status === "paused";
  const cta = <a href={`/go/${p.slug}`} target="_blank" rel={`noopener nofollow${p.monetized || p.sponsored ? " sponsored" : ""}`} className="btn btn-go w-full py-3 text-base">{p.status === "paused" ? "Visit website" : p.cta}<ArrowUpRight className="size-5" aria-hidden /></a>;
  return (
    <div className="wrap py-10">
      <Crumbs items={[["Home", "/"], ...(main ? [[main.name, `/category/${main.slug}`] as [string, string]] : []), [p.name]]} />
      {p.status !== "active" && <div className={`mb-8 rounded-2xl px-5 py-4 ${p.status === "paused" ? "bg-warn-soft text-warn" : "bg-bad-soft text-bad"}`}><b>{p.status === "closed" ? "This platform has closed." : p.status === "paused" ? "Check before you apply." : "This listing is inactive."}</b> {p.status_note}</div>}
      <div className="grid gap-10 lg:grid-cols-[1fr_330px]">
        <div>
          <header className="flex flex-wrap items-center gap-5"><Logo p={p} size={76} /><div className="min-w-0 flex-1"><h1 className="text-4xl font-extrabold sm:text-5xl">{p.name}</h1><p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-muted">{p.cat_slugs.map((c, i) => <Link key={c} href={`/category/${c}`} className="hover:text-ink hover:underline">{p.cat_names[i]}</Link>)}</p></div></header>
          {p.sponsored && <p className="mt-4"><span className="tag bg-violet-soft text-violet">Sponsored listing</span></p>}
          <p className="mt-7 text-xl leading-relaxed">{p.summary}</p>
          {p.description && <div className="mt-4 text-[17px] leading-relaxed whitespace-pre-line text-muted">{p.description}</div>}
          <h2 className="mt-12 mb-2 text-2xl font-bold">Key details</h2>
          <dl>{facts.map(([k, v, c]) => <div key={k} className="grid gap-1.5 border-t border-line py-4 sm:grid-cols-[180px_1fr_auto] sm:gap-5"><dt className="font-semibold">{k}</dt><dd className="min-w-0">{v}</dd>{c && <dd><ConfTag c={c} /></dd>}</div>)}</dl>
          {(p.pros.length > 0 || p.cons.length > 0) && <div className="mt-12 grid gap-8 sm:grid-cols-2">{([["Advantages", p.pros, Check, "text-go"], ["Disadvantages", p.cons, Minus, "text-bad"]] as const).map(([t, l, I, c]) => l.length > 0 && <section key={t}><h2 className="mb-3 text-2xl font-bold">{t}</h2><ul className="space-y-2.5">{l.map((x) => <li key={x} className="flex gap-2.5"><I className={`mt-1 size-4.5 shrink-0 ${c}`} aria-hidden />{x}</li>)}</ul></section>)}</div>}
          {open && <section className="mt-12"><h2 className="mb-3 text-2xl font-bold">How to apply</h2><p className="leading-relaxed">{p.application_process || main?.typical_process}</p>{!p.application_process && <p className="mt-2 text-sm text-muted">This is the usual process for {main?.name.toLowerCase()}. We have not confirmed the steps for {p.name}.</p>}</section>}
          <AdSlot placement="platform-lower" className="!mt-12" />
          <section className="mt-12"><h2 className="mb-3 text-2xl font-bold">Sources</h2>{p.sources.length ? <ul className="space-y-1.5">{p.sources.map((u) => <li key={u} className="truncate"><a href={u} rel="nofollow noopener" target="_blank" className="link">{u.replace(/^https?:\/\/(www\.)?/, "")}</a></li>)}</ul> : <p className="text-muted">No sources have been recorded yet. Treat the details as a starting point and confirm them on the official website.</p>}</section>
        </div>
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            {open ? cta : <p className="text-muted">New applications are not possible.</p>}
            <p className="mt-2 truncate text-center text-sm text-muted">{p.domain}</p>
            <div className="mt-4 grid gap-2"><SaveButton id={p.id} name={p.name} initial={mine.includes("saved")} label /><SaveButton id={p.id} name={p.name} initial={mine.includes("favourite")} kind="favourite" label /></div>
            {p.monetized && <p className="mt-4 rounded-xl bg-violet-soft p-3 text-sm text-violet">This may be an affiliate link. We may earn a commission if you join, at no cost to you. <Link href="/affiliate-disclosure" className="underline">Disclosure</Link></p>}
            <p className="mt-4 border-t border-line pt-4 text-sm"><b className="font-semibold">Last verified:</b> {p.last_verified_at ? day(p.last_verified_at) : "Not yet verified"}</p>
            {stale && <p className="mt-1 text-sm text-warn">These details may be out of date.</p>}
            <p className="mt-3 flex flex-col gap-1 text-sm"><Link href={`/submit?kind=update&slug=${p.slug}`} className="link">Suggest a correction</Link><Link href={`/submit?kind=report&slug=${p.slug}`} className="link">Report a problem</Link></p>
          </div>
          <p className="rounded-2xl bg-soft p-4 text-sm leading-relaxed text-muted">Genuine platforms pay you. Do not send a deposit or a fee to release earnings. <Link href="/blog/how-to-spot-online-earning-scams" className="link">Spot scams</Link></p>
          <AdSlot placement="platform-side" />
        </aside>
      </div>
      {alike.length > 0 && <section className="mt-20"><h2 className="mb-6 text-3xl font-bold">More in {main?.name}</h2><Grid items={alike} saved={savedCards} /></section>}
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [{ "@type": "BreadcrumbList", itemListElement: [["Home", "/"], ...(main ? [[main.name, `/category/${main.slug}`]] : []), [p.name, `/platform/${p.slug}`]].map(([n, u], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: siteUrl() + u })) }, { "@type": "WebPage", name: p.name, description: p.summary, url: `${siteUrl()}/platform/${p.slug}`, ...(p.last_verified_at && { lastReviewed: p.last_verified_at }), about: { "@type": "Organization", name: p.name, url: p.website_url } }] }} />
    </div>
  );
}
