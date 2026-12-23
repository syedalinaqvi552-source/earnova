import Link from "next/link";
import type { Campaign } from "@/lib/content";
import { day } from "@/lib/listing";
export const CampaignRow = ({ c, full }: { c: Campaign; full?: boolean }) => (
  <article className="flex flex-wrap items-center gap-x-6 gap-y-3 p-5">
    <div className="min-w-60 flex-1"><h3 className="text-lg font-bold">{c.title}</h3>
      <p className="mt-0.5 text-sm text-muted">{c.platform_slug && <>On <Link className="underline underline-offset-2" href={`/platform/${c.platform_slug}`}>{c.platform}</Link>. </>}{c.checked_at && `Checked ${day(c.checked_at)}. `}{c.expires_at && `Listed until ${day(c.expires_at)}.`}</p>
      {full && (c.description || c.source_note) && <p className="mt-2 max-w-2xl text-[15px] text-muted">{c.description} {c.source_note}</p>}
      {c.sponsored && <span className="tag mt-2 bg-violet-soft text-violet">Sponsored</span>}</div>
    <div className="text-[15px]"><b className="font-semibold">{c.rate_text || "Rate not published"}</b><span className="block text-sm text-muted">{c.budget_text || "Budget not confirmed"}</span></div>
    <a href={`/go/campaign-${c.id}`} target="_blank" rel={`nofollow noopener${c.sponsored ? " sponsored" : ""}`} className="btn btn-line btn-sm">View campaign</a>
  </article>
);
