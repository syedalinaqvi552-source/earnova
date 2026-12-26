import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { liveSponsors, type Sponsor } from "@/lib/sponsors";
import { Seen } from "./seen";

const Badge = () => <span className="tag bg-violet-soft text-violet">Sponsored</span>;
const link = (s: Sponsor, place: string) => ({ href: `/s/${s.id}?p=${place}`, target: "_blank", rel: "sponsored nofollow noopener" });
/** Paid placements, always in their own labelled block and never mixed into the listings below or above. */
export async function Sponsors({ place, categoryId, className = "" }: { place: "home" | "category"; categoryId?: number; className?: string }) {
  const items = await liveSponsors(place, place === "home" ? 3 : 2, place === "category" ? categoryId ?? -1 : null);
  if (!items.length) return null;
  return (
    <section aria-label="Sponsored placements" className={className}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3"><h2 className={place === "home" ? "text-3xl font-bold sm:text-[42px]" : "text-xl font-bold"}>Sponsored</h2><p className="text-sm text-muted">Companies paid for these places. They do not affect our listings. <Link href="/advertising-policy" className="link">Advertising policy</Link></p></div>
      <div className={`grid gap-4 sm:grid-cols-2 ${place === "home" ? "lg:grid-cols-3" : ""}`}>{items.map((s) => (
        <Seen key={s.id} kind="sponsor" id={s.id} place={place}><article data-tilt="4" className="card relative flex h-full flex-col p-5">
          <div className="flex items-center gap-3">{s.logo_id && <img src={`/u/${s.logo_id}`} alt={`${s.company} logo`} width={44} height={44} className="size-11 shrink-0 rounded-xl border border-line bg-white object-contain p-1" />}<div className="min-w-0 flex-1"><h3 className="truncate font-bold">{s.name}</h3><p className="truncate text-sm text-muted">{s.company}</p></div><Badge /></div>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">{s.tagline}</p>
          <p className="mt-auto pt-4"><a {...link(s, place)} className="btn btn-line btn-sm">Visit advertiser<ArrowUpRight className="size-4" aria-hidden /></a></p>
        </article></Seen>))}</div>
    </section>
  );
}
export async function SponsorBanner({ className = "" }: { className?: string }) {
  const [s] = await liveSponsors("banner", 1);
  if (!s) return null;
  return <aside aria-label="Sponsored banner" className={className}><Seen kind="sponsor" id={s.id} place="banner"><div className="card overflow-hidden"><p className="flex items-center gap-2 px-4 py-2.5 text-sm text-muted"><Badge />{s.company}</p><a {...link(s, "banner")} className="block"><img src={`/u/${s.banner_id}`} alt={`${s.name}. ${s.tagline}`} width={1200} height={300} className="aspect-[4/1] w-full object-cover" /></a></div></Seen></aside>;
}
