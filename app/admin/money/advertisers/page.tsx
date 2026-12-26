import Link from "next/link";
import { q } from "@/lib/db";
import { requireArea } from "@/lib/security";
import { cash, None, Tag, Tbl, Title } from "@/components/money";
export default async function Page() {
  await requireArea("sponsors");
  const rows = await q("select a.*, (select count(*)::int from sponsor_campaigns where advertiser_id = a.id) campaigns, (select coalesce(sum(p.amount - p.refunded),0)::float8 from payments p join invoices v on v.id = p.invoice_id join sponsor_campaigns s on s.id = v.campaign_id where s.advertiser_id = a.id and p.status in ('confirmed','refunded')) paid from advertisers a order by (a.status = 'pending') desc, a.id desc limit 300");
  return <><Title t="Advertisers" x="Open a company to approve it. Check that its website is real and does not charge people for jobs." />{rows.length ? <Tbl head={["Company", "Contact", "Country", "Status", "Campaigns", "Paid"]} rows={rows.map((a) => [<><Link href={`/admin/advertisers/${a.id}`} className="font-semibold hover:underline">{a.company}</Link><br /><a href={a.website} target="_blank" rel="noopener nofollow" className="text-muted hover:underline">{a.website}</a></>, <>{a.contact_name}<br /><span className="text-muted">{a.email}</span></>, a.country, <Tag key="t" s={a.status} />, a.campaigns, cash(a.paid)])} /> : <None>No companies have registered yet.</None>}</>;
}
