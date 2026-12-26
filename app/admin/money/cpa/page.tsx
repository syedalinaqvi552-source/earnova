import Link from "next/link";
import { q } from "@/lib/db";
import { requireArea } from "@/lib/security";
import { can } from "@/lib/roles";
import { parseRange } from "@/lib/ledger";
import { day } from "@/lib/listing";
import { Stat } from "@/components/bars";
import { ManualConversion } from "@/components/manual-conversion";
import { cash, None, Part, RangeForm, Tag, Tbl, Title } from "@/components/money";
import type { SP } from "@/components/results";
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const me = await requireArea("offers"), r = parseRange(await searchParams), a = [r.from, r.to, r.country ?? null];
  const [rows, log] = await Promise.all([q(`select o.*, n.name network, c.clicks, c.uniq, v.confirmed, v.pending, v.reversed, v.earned, v.waiting from cpa_offers o join affiliate_networks n on n.id = o.network_id,
     lateral (select count(*)::int clicks, count(distinct visitor)::int uniq from outbound_clicks where offer_id = o.id and created_at::date between $1 and $2 and ($3::text is null or country = $3)) c,
     lateral (select count(*) filter (where x.status='confirmed')::int confirmed, count(*) filter (where x.status='pending')::int pending, count(*) filter (where x.status='reversed')::int reversed, coalesce(sum(g.amount_usd) filter (where g.status='confirmed'),0)::float8 earned, coalesce(sum(g.amount_usd) filter (where g.status='pending'),0)::float8 waiting from conversions x left join ledger g on g.conversion_id = x.id where x.offer_id = o.id and x.created_at::date between $1 and $2 and ($3::text is null or x.country = $3)) v
     order by v.earned desc, c.clicks desc, o.id desc limit 200`, a), q("select c.*, o.name offer, l.name link, n.name network from conversions c join affiliate_networks n on n.id = c.network_id left join cpa_offers o on o.id = c.offer_id left join affiliate_links l on l.id = c.link_id where c.source = 'cpa' order by c.id desc limit 50")]);
  const sum = (k: string) => rows.reduce((x, y) => x + y[k], 0);
  return <><Title t="CPA Offers" x="A click is only a click. A conversion counts once the partner reports it, and the commission stays private."><Link href="/offers" className="btn btn-line btn-sm">View public page</Link><Link href="/admin/cpa-offers/new" className="btn btn-go btn-sm">Add offer</Link></Title><RangeForm r={r} source={false} />
    <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4"><Stat label="Clicks" value={sum("clicks")} /><Stat label="Confirmed conversions" value={sum("confirmed")} note={`${sum("pending")} pending, ${sum("reversed")} reversed`} /><Stat label="Confirmed revenue" value={cash(sum("earned"))} /><Stat label="Pending revenue" value={cash(sum("waiting"))} /></div>
    {rows.length ? <Tbl head={["Offer", "Type", "Network", "Status", "Commission", "Clicks", "Unique", "Confirmed", "Pending", "Earned"]} rows={rows.map((o) => [<Link key="n" href={`/admin/cpa-offers/${o.id}`} className="font-semibold hover:underline">{o.name}</Link>, o.offer_type, o.network, <Tag key="t" s={o.status} />, cash(o.commission, o.commission_currency), o.clicks, o.uniq, o.confirmed, o.pending, cash(o.earned)])} /> : <None>No offers yet. Add a network first, then an offer with its tracking link.</None>}
    <Part t="Latest conversions">{log.length ? <Tbl head={["Date", "Offer", "Country", "Reference", "Amount", "Status"]} rows={log.map((c) => [day(c.created_at), c.offer ?? "Deleted offer", c.country || "Unknown", <span key="x" className="break-all">{c.external_id}</span>, cash(c.amount, c.currency), <Tag key="t" s={c.status} />])} /> : <None>No conversions have been reported.</None>}</Part>{can(me.role, "ledger") && <ManualConversion />}</>;
}
