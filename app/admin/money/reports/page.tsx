import { q } from "@/lib/db";
import { requireArea } from "@/lib/security";
import { can } from "@/lib/roles";
import { parseRange } from "@/lib/ledger";
import { REPORTS } from "@/lib/reports";
import { day } from "@/lib/listing";
import { cash, None, Part, RangeForm, Tbl, Title } from "@/components/money";
import type { SP } from "@/components/results";
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const me = await requireArea("ledger"), r = parseRange(await searchParams), qs = new URLSearchParams({ from: r.from, to: r.to, ...(r.country && { country: r.country }) });
  const [months, log] = await Promise.all([q(`select m.k, m.confirmed, m.pending, m.estimated, coalesce(c.amount,0) commissions from (select to_char(occurred_on,'YYYY-MM') k, coalesce(sum(amount_usd) filter (where status='confirmed'),0)::float8 confirmed, coalesce(sum(amount_usd) filter (where status='pending'),0)::float8 pending, coalesce(sum(amount_usd) filter (where status='estimated'),0)::float8 estimated from ledger group by 1) m
      left join (select to_char(created_at,'YYYY-MM') k, sum(amount)::float8 amount from commissions where status in ('approved','paid') group by 1) c on c.k = m.k order by 1 desc limit 24`), can(me.role, "integrations") ? q("select l.*, u.email from audit_log l left join users u on u.id = l.user_id order by l.id desc limit 40") : []]);
  return <><Title t="Reports" x="Choose the dates, then download. Files open in Excel or Google Sheets." /><RangeForm r={r} source={false} />
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Object.entries(REPORTS).filter(([, x]) => can(me.role, x.area)).map(([k, x]) => <li key={k} className="card flex items-center justify-between gap-3 p-5"><span><b>{x.title}</b><span className="block text-sm text-muted">{x.note}</span></span><a href={`/admin/money/reports/export?type=${k}&${qs}`} className="btn btn-line btn-sm" aria-label={`Download ${x.title}`}>CSV</a></li>)}</ul>
    <Part t="Month by month">{months.length ? <Tbl head={["Month", "Confirmed", "Pending", "Estimated", "Commissions", "Net"]} rows={months.map((m) => [m.k, cash(m.confirmed), cash(m.pending), cash(m.estimated), cash(m.commissions), <b key="n">{cash(m.confirmed - m.commissions)}</b>])} /> : <None>No revenue has been recorded yet.</None>}</Part>
    {log.length > 0 && <Part t="Latest changes by staff"><Tbl head={["Date", "Person", "Action", "Details"]} rows={log.map((l) => [day(l.created_at), l.email ?? "Deleted user", l.action, <span key="d" className="break-all">{l.detail}</span>])} /></Part>}</>;
}
