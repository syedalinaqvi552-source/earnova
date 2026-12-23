import { type NextRequest } from "next/server";
import { one, q } from "@/lib/db";
import { allow, geoCountry, isBot, visitorId } from "@/lib/security";
/** Counts an outbound click, then sends the visitor to the stored address. The target is never taken from the request. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, m = slug.match(/^campaign-(\d{1,9})$/);
  const t = m ? await one(`select id as campaign_id, platform_id, url, false as affiliate from campaigns where id = $1 and status = 'active'`, [Number(m[1])])
    : await one(`select id as platform_id, null as campaign_id, case when affiliate_url <> '' then affiliate_url else website_url end url, affiliate_url <> '' as affiliate from platforms where slug = $1 and status in ('active','paused')`, [slug]);
  if (!t) return new Response(null, { status: 302, headers: { location: "/opportunities" } });
  const v = await visitorId();
  if (!isBot(req.headers.get("user-agent")) && (await allow(`go:${v}`, 120, 3600))) {
    let from = ""; try { const r = new URL(req.headers.get("referer") ?? ""); if (r.host === req.headers.get("host")) from = r.pathname.slice(0, 200); } catch {}
    await q("insert into outbound_clicks (platform_id, campaign_id, visitor, source_path, affiliate, country) values ($1,$2,$3,$4,$5,$6)", [t.platform_id, t.campaign_id, v, from, t.affiliate, await geoCountry()]);
  }
  return new Response(null, { status: 302, headers: { location: t.url, "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } });
}
