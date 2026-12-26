import { type NextRequest } from "next/server";
import { one, q, type Row } from "@/lib/db";
import { allow, geoCountry, getUser, isBot, visitorId } from "@/lib/security";
import { activeLink, checkDestination, deviceOf, newClickId, OFFER_LIVE, ownDomain, targeted, withClickId } from "@/lib/tracking";
import { creditedInfluencer } from "@/lib/referrals";
import { flag } from "@/lib/ledger";

type Target = { url: string; kind: "direct" | "affiliate" | "referral" | "cpa"; plain: string; platform_id?: number; campaign_id?: number; link_id?: number; network_id?: number; offer_id?: number; param?: string };
const go = (location: string) => new Response(null, { status: 302, headers: { location, "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", "referrer-policy": "strict-origin-when-cross-origin" } });

/** Counts a click and sends the visitor on. An approved partner link is used when there is one. Otherwise the official website opens. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, ua = req.headers.get("user-agent"), bot = isBot(ua), device = deviceOf(ua);
  const [country, user] = await Promise.all([geoCountry(), bot ? null : getUser()]);
  const code = req.cookies.get("earnova_ref")?.value.split(".")[0] ?? "";
  const inf = !bot && (code || user) ? await creditedInfluencer(user?.id ?? null, code) : undefined;
  const id = Number(slug.match(/^(?:campaign|offer)-(\d{1,9})$/)?.[1]);
  let t: Target | undefined;
  if (id && slug.startsWith("offer-")) {
    const o = await one<Row>(`select o.*, n.click_param, n.tracking_domains from cpa_offers o join affiliate_networks n on n.id = o.network_id where o.id = $1 and ${OFFER_LIVE}`, [id]);
    if (!o || !targeted(o, country) || (o.devices.length && !o.devices.includes(device)) || (inf && o.downstream === "not_allowed") || checkDestination(o.tracking_url, o.tracking_domains, ownDomain())) return go("/offers?unavailable=1");
    t = { url: o.tracking_url, plain: "/offers", kind: "cpa", offer_id: o.id, platform_id: o.platform_id, network_id: o.network_id, param: o.click_param };
  } else if (id) {
    const c = await one<Row>("select id, platform_id, url from campaigns where id = $1 and status <> 'draft'", [id]);
    if (c) t = { url: c.url, plain: c.url, kind: "direct", campaign_id: c.id, platform_id: c.platform_id };
  } else {
    const p = await one<Row>("select id, website_url, affiliate_url from platforms where slug = $1 and status in ('active','paused')", [slug]);
    if (p) {
      const l = await activeLink(p.id, country, !!inf), n = l?.network_id ? await one<Row>("select tracking_domains from affiliate_networks where id = $1", [l.network_id]) : undefined;
      // Links are checked again here, in case a network's approved domains changed after the link was saved.
      if (l && !checkDestination(l.url, n?.tracking_domains ?? [], ownDomain())) t = { url: l.url, plain: p.website_url, kind: l.kind, link_id: l.id, platform_id: p.id, network_id: l.network_id, param: l.network_id ? l.click_param : "" };
      else t = p.affiliate_url ? { url: p.affiliate_url, plain: p.website_url, kind: "affiliate", platform_id: p.id } : { url: p.website_url, plain: p.website_url, kind: "direct", platform_id: p.id };
    }
  }
  if (!t) return go("/opportunities");
  if (bot) return go(t.plain);
  const v = await visitorId();
  if (!(await allow(`go:${v}`, 120, 3600))) { await flag("Click flood", `visitor:${v}`, "medium", "More than 120 outbound clicks within an hour. Further clicks were not counted."); return go(t.plain); }
  let from = ""; try { const r = new URL(req.headers.get("referer") ?? ""); if (r.host === req.headers.get("host")) from = r.pathname.slice(0, 200); } catch {}
  const click = newClickId();
  await q(`insert into outbound_clicks (platform_id, campaign_id, visitor, source_path, affiliate, country, click_id, link_id, network_id, offer_id, influencer_id, user_id, device, kind) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
    [t.platform_id ?? null, t.campaign_id ?? null, v, from, t.kind !== "direct", country, click, t.link_id ?? null, t.network_id ?? null, t.offer_id ?? null, t.kind === "direct" ? null : inf?.id ?? null, t.kind === "direct" ? null : user?.id ?? null, device, t.kind]);
  return go(t.network_id ? withClickId(t.url, t.param ?? "", click) : t.url);
}
