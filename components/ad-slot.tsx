import { cookies, headers } from "next/headers";
import { q } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { isBot } from "@/lib/security";
import { AdSense } from "./adsense";

/** One labelled advertising position. Renders nothing unless an enabled ad exists for an enabled network. */
export async function AdSlot({ placement, className = "" }: { placement: string; className?: string }) {
  const s = await getSettings();
  const on = (["direct", "adsense", "monetag", "adsterra"] as const).filter((n) => s[`ads_${n}`] === "1" && (n !== "adsense" || s.adsense_client));
  if (!on.length) return null;
  const consent = (await cookies()).get("earnova_consent")?.value === "all";
  const nets = on.filter((n) => n === "direct" || consent); // third-party networks wait for permission
  if (!nets.length) return null;
  const [ad] = await q(`select * from ads where placement = $1 and enabled and network = any($2) and (starts_at is null or starts_at <= current_date) and (ends_at is null or ends_at >= current_date) order by random() limit 1`, [placement, nets]);
  if (!ad) return null;
  if (!isBot((await headers()).get("user-agent"))) await q("update ads set impressions = impressions + 1 where id = $1", [ad.id]);
  return (
    <aside aria-label="Advertisement" className={`card overflow-hidden bg-soft ${className}`}>
      <p className="px-4 pt-2.5 text-xs text-muted">Advertisement{ad.advertiser && ` · ${ad.advertiser}`}</p>
      {ad.network === "direct" ? (
        <div className="flex flex-wrap items-center gap-5 p-4">
          {ad.image_url && <img src={ad.image_url} alt="" loading="lazy" className="h-24 rounded-xl object-cover" />}
          <div className="min-w-52 flex-1"><p className="font-display text-lg font-bold">{ad.headline}</p><p className="mt-1 text-[15px] text-muted">{ad.body}</p></div>
          {ad.target_url && <a href={`/ad/${ad.id}`} target="_blank" rel="sponsored nofollow noopener" className="btn btn-line btn-sm">{ad.cta}</a>}
        </div>
      ) : ad.network === "adsense" ? <AdSense client={s.adsense_client} slot={ad.adsense_slot} height={ad.height} />
        : <iframe title="Advertisement" loading="lazy" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" className="mx-auto block w-full border-0" style={{ height: ad.height }} srcDoc={`<!doctype html><style>body{margin:0;display:grid;place-items:center}</style>${ad.embed_code}`} />}
    </aside>
  );
}
