import Link from "next/link";
import { BadgeCheck, CircleDashed, ExternalLink, Gauge, MapPin, Monitor, Smartphone, Wallet } from "lucide-react";
import type { Conf, Platform } from "@/lib/platforms";
import { day } from "@/lib/listing";
import { SaveButton } from "./save-button";

export function Logo({ p, size = 44 }: { p: { slug: string; name: string; logo_url?: string }; size?: number }) {
  return <img src={p.logo_url || `/logo/${p.slug}`} alt={`${p.name} logo`} width={size} height={size} loading="lazy" decoding="async" className="shrink-0 rounded-xl border border-line bg-white object-contain p-1" style={{ width: size, height: size }} />;
}
const CONF: Record<Conf, { t: string; c: string; h: string }> = {
  verified: { t: "Verified", c: "bg-go-soft text-go", h: "Stated on the platform's own website or help centre" },
  estimated: { t: "Estimated", c: "bg-warn-soft text-warn", h: "Reported by third parties, not confirmed by the platform" },
  unverified: { t: "Unverified", c: "bg-soft text-muted border border-line", h: "Nobody has confirmed this yet. Check the official site." },
};
export const ConfTag = ({ c }: { c: Conf }) => (
  <span className={`tag ${CONF[c].c}`} title={CONF[c].h}>
    {c === "verified" ? <BadgeCheck className="size-3.5" aria-hidden /> : c === "estimated" ? <Gauge className="size-3.5" aria-hidden /> : <CircleDashed className="size-3.5" aria-hidden />}
    {CONF[c].t}
  </span>
);
const un = (c: Conf) => (c === "verified" ? "" : c === "estimated" ? " (reported)" : " (unverified)");
export const reach = (p: Platform) =>
  p.country_scope === "worldwide" ? (p.restricted_countries.length ? "Worldwide, with exceptions" : "Worldwide") : p.country_scope === "selected" ? `${p.supported_countries.length} ${p.supported_countries.length === 1 ? "country" : "countries"}` : "Countries not confirmed";

export function PlatformCard({ p, saved, wide }: { p: Platform; saved?: Set<number>; wide?: boolean }) {
  return (
    <article data-tilt="4" className="card group relative flex h-full flex-col p-5">
      <div className="flex items-start gap-3">
        <Logo p={p} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-bold tracking-[-.02em] [font-stretch:100%]"><Link href={`/platform/${p.slug}`} className="after:absolute after:inset-0 after:rounded-2xl">{p.name}</Link></h3>
          <p className="truncate text-sm text-muted">{p.cat_names[0]}</p>
        </div>
        <div className="relative z-10"><SaveButton id={p.id} initial={saved?.has(p.id) ?? false} name={p.name} /></div>
      </div>
      {p.pinned && !p.sponsored && <p className="mt-3"><span className="tag bg-violet-soft text-violet">Our pick{p.monetized && ", affiliate link"}</span></p>}
      {p.sponsored && <p className="mt-3"><span className="tag bg-violet-soft text-violet">Sponsored</span></p>}
      <p className={`mt-3 text-[15px] leading-relaxed text-muted ${wide ? "" : "line-clamp-3"}`}>{p.summary}</p>
      <div className="mt-auto pt-4">
        <p className="line-clamp-2 text-[15px] font-semibold">{p.pay_text || "Pay not published"}</p>
        {p.pay_text && <div className="mt-2"><ConfTag c={p.pay_confidence} /></div>}
        <ul className="mt-4 space-y-1.5 border-t border-line pt-3 text-sm text-muted">
          <li className="flex items-center gap-2"><Wallet className="size-4 shrink-0" aria-hidden /><span className="truncate">{p.payment_methods.join(", ") || "Payout methods not confirmed"}</span>{p.payment_methods.length > 0 && <span className="shrink-0">{un(p.payment_confidence)}</span>}</li>
          <li className="flex items-center gap-2"><MapPin className="size-4 shrink-0" aria-hidden /><span className="truncate">{reach(p)}{p.country_scope !== "unverified" && un(p.country_confidence)}</span>
            <span className="ml-auto flex gap-1">{p.mobile && <Smartphone className="size-4" aria-label="Works on mobile" />}{p.desktop && <Monitor className="size-4" aria-label="Works on desktop" />}</span></li>
        </ul>
        <p className="mt-2 text-xs text-muted">{p.last_verified_at ? `Checked ${day(p.last_verified_at)}` : "Details not yet verified"}</p>
      </div>
    </article>
  );
}
export const Grid = ({ items, saved }: { items: Platform[]; saved?: Set<number> }) => (
  <div data-stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((p) => <PlatformCard key={p.id} p={p} saved={saved} />)}</div>
);
export const Row = ({ p, right }: { p: Platform; right?: React.ReactNode }) => (
  <Link href={`/platform/${p.slug}`} className="flex items-center gap-3 border-t border-line py-3.5 transition first:border-0 hover:bg-soft">
    <Logo p={p} size={38} /><span className="min-w-0 flex-1"><b className="block truncate font-semibold">{p.name}</b><span className="block truncate text-sm text-muted">{p.cat_names[0]}</span></span>
    {right && <span className="max-w-[48%] text-right text-sm">{right}</span>}
  </Link>
);
export function Head({ title, text, href, cta, as: T = "h2" }: { title: string; text?: string; href?: string; cta?: string; as?: "h1" | "h2" }) {
  return (
    <div data-reveal className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <div className="max-w-2xl"><T className={T === "h1" ? "text-4xl font-bold sm:text-6xl" : "text-3xl font-bold sm:text-[42px]"}>{title}</T>{text && <p className="mt-3 text-[17px] leading-relaxed text-pretty text-muted">{text}</p>}</div>
      {href && <Link href={href} className="link">{cta}</Link>}
    </div>
  );
}
export const Crumbs = ({ items }: { items: [string, string?][] }) => (
  <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted"><ol className="flex flex-wrap gap-x-2">
    {items.map(([t, h], i) => <li key={t} className="flex gap-2">{i > 0 && <span aria-hidden>/</span>}{h ? <Link href={h} className="hover:text-ink hover:underline">{t}</Link> : <span aria-current="page" className="text-ink">{t}</span>}</li>)}
  </ol></nav>
);
export const Empty = ({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) => (
  <div className="card px-6 py-12 text-center"><h2 className="text-xl font-bold">{title}</h2><p className="mx-auto mt-2 max-w-md text-muted">{text}</p>{children && <div className="mt-5 flex flex-wrap justify-center gap-3">{children}</div>}</div>
);
/** Structured data. "<" is escaped so stored text cannot close the script element. */
export const JsonLd = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
export { ExternalLink };
