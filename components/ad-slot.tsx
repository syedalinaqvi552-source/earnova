import { TopBanner } from "./top-banner";
import { AdFrame } from "./ad-frame";
import { adFor, frameFor } from "@/lib/ad-plan";
import type { Row } from "@/lib/db";
import { AdSense } from "./adsense";
import { Seen } from "./seen";

const Direct = ({ ad }: { ad: Row }) => (
  <div className="flex flex-wrap items-center gap-5 p-4">
    {ad.image_url && <img src={ad.image_url} alt="" width={160} height={96} loading="lazy" className="h-24 w-40 rounded-xl object-cover" />}
    <div className="min-w-52 flex-1"><p className="font-display text-lg font-bold">{ad.headline}</p><p className="mt-1 text-[15px] text-muted">{ad.body}</p></div>
    {ad.target_url && <a href={`/ad/${ad.id}`} target="_blank" rel="sponsored nofollow noopener" className="btn btn-line btn-sm">{ad.cta}</a>}
  </div>
);
/** One labelled advertising position. Renders nothing unless the rules in lib/ads.ts allow an advertisement here. */
export async function AdSlot({ placement, className = "" }: { placement: string; className?: string }) {
  const p = await adFor(placement);
  if (!p) return null;
  const { ad, backup } = p, frame = await frameFor(ad.id);
  if (placement === "home-middle" && ad.network === "adsterra" &&
      ad.unit_format === "banner" && Number(ad.width) <= 728 && Number(ad.height) <= 90) {
    return (
      <TopBanner width={Number(ad.width)}>
        <aside aria-label="Advertisement" data-network="adsterra"
          className="no-print relative z-10 mx-auto pt-1 pb-1 text-center" style={{ width: Number(ad.width) }}>
          <Seen kind="ad" id={ad.id} place={placement}>
            <p className="text-[10px] leading-4 text-muted">Advertisement</p>
            <AdFrame {...frame} width={Number(ad.width)} height={Number(ad.height)} />
          </Seen>
        </aside>
      </TopBanner>
    );
  }
  return (
    // The height is fixed before the advertisement loads, so the page does not jump, and the space around it prevents mistaken taps.
    <aside aria-label="Advertisement" data-network={ad.network} className={`card my-6 overflow-hidden bg-soft ${className}`}>
      <Seen kind="ad" id={ad.id} place={placement}>
        <p className="px-4 pt-2.5 pb-1.5 text-xs text-muted">Advertisement{ad.advertiser && ` · ${ad.advertiser}`}</p>
        {ad.network === "direct" ? <Direct ad={ad} />
          : ad.network === "adsense" ? <AdSense client={p.client} slot={ad.adsense_slot} height={Math.max(ad.height, p.minHeight)}>{backup && <Direct ad={backup} />}</AdSense>
          // The frame may open the advertiser in a new tab after a click. It cannot redirect or cover this page, or read its data.
          : <AdFrame {...frame} width={ad.width} height={ad.height} className="mx-auto mb-4" />}
      </Seen>
    </aside>
  );
}
