import Link from "next/link";
import { q } from "@/lib/db";
import type { Range } from "@/lib/ledger";
import { cash, None, Tag, Tbl } from "./money";
/** Clicks, unique visitors and partner-confirmed results for each link. Clicks are never treated as conversions. */
export const linkStats = (kind: "affiliate" | "referral", r: Range) => q(
  `select l.*, p.name platform, coalesce(n.name,'No network') network, c.clicks, c.uniq, v.confirmed, v.pending, v.reversed, v.earned from affiliate_links l join platforms p on p.id = l.platform_id left join affiliate_networks n on n.id = l.network_id,
   lateral (select count(*)::int clicks, count(distinct visitor)::int uniq from outbound_clicks where link_id = l.id and created_at::date between $2 and $3 and ($4::text is null or country = $4)) c,
   lateral (select count(*) filter (where x.status='confirmed')::int confirmed, count(*) filter (where x.status='pending')::int pending, count(*) filter (where x.status='reversed')::int reversed, coalesce(sum(g.amount_usd) filter (where g.status='confirmed'),0)::float8 earned from conversions x left join ledger g on g.conversion_id = x.id where x.link_id = l.id and x.created_at::date between $2 and $3 and ($4::text is null or x.country = $4)) v
   where l.kind = $1 order by v.earned desc, c.clicks desc, l.id desc limit 200`, [kind, r.from, r.to, r.country ?? null]);
export const LinkTable = ({ rows, empty }: { rows: Record<string, any>[]; empty: string }) => rows.length ? <Tbl head={["Link", "Listing", "Network", "Status", "Clicks", "Unique", "Confirmed", "Pending", "Reversed", "Earned"]} rows={rows.map((l) => [<Link key="l" href={`/admin/affiliate-links/${l.id}`} className="font-semibold hover:underline">{l.name}</Link>, l.platform, l.network, <Tag key="t" s={l.status} />, l.clicks, l.uniq, l.confirmed, l.pending, l.reversed, <b key="e" className="tabular-nums">{cash(l.earned)}</b>])} /> : <None>{empty}</None>;
