import Link from "next/link";
import { q } from "@/lib/db";
import { requireArea } from "@/lib/security";
import { can } from "@/lib/roles";
import { parseRange } from "@/lib/ledger";
import { LinkTable, linkStats } from "@/components/link-table";
import { ManualConversion } from "@/components/manual-conversion";
import { None, Part, RangeForm, Tag, Tbl, Title } from "@/components/money";
import type { SP } from "@/components/results";
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const me = await requireArea("links"), r = parseRange(await searchParams), [rows, nets, old] = await Promise.all([linkStats("affiliate", r), q("select n.*, (select count(*)::int from affiliate_links where network_id = n.id) links from affiliate_networks n order by name"), q("select id, name from platforms where affiliate_url <> '' order by name")]);
  return <><Title t="Affiliate Marketing" x="An active link is used on its listing's button, with a disclosure. Every other listing opens the official website."><Link href="/admin/affiliate-links" className="btn btn-line btn-sm">All links</Link><Link href="/admin/affiliate-links/new?kind=affiliate" className="btn btn-go btn-sm">Add affiliate link</Link></Title>
    <RangeForm r={r} source={false} /><LinkTable rows={rows} empty="No affiliate links yet. Join a partner program, add its network below, then add your link." />
    <Part t="Networks" right={<Link href="/admin/affiliate-networks/new" className="btn btn-line btn-sm">Add network</Link>}>{nets.length ? <Tbl head={["Name", "Type", "Allowed domains", "Links", "Callback"]} rows={nets.map((n) => [<Link key="a" href={`/admin/affiliate-networks/${n.id}`} className="font-semibold hover:underline">{n.name}</Link>, n.kind, n.tracking_domains.join(", "), n.links, <Tag key="t" s={n.callback_enabled ? "active" : "off"} />])} /> : <None>No networks yet.</None>}</Part>
    {old.length > 0 && <Part t="Simple links on listings" x="These count clicks but cannot track conversions."><p className="flex flex-wrap gap-x-4 gap-y-1">{old.map((p) => <Link key={p.id} href={`/admin/platforms/${p.id}`} className="link">{p.name}</Link>)}</p></Part>}
    {can(me.role, "ledger") && <ManualConversion />}</>;
}
