import Link from "next/link";
import { requireArea } from "@/lib/security";
import { can, type Area } from "@/lib/roles";
import { one } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { bySource, headline, parseRange, periodStats, series, SOURCE_NAME } from "@/lib/ledger";
import { Stat } from "@/components/bars";
import { RevenueBars, RevenueChart } from "@/components/revenue-chart";
import { cash, MasterSwitch, None, Part, RangeForm, Title } from "@/components/money";
import type { SP } from "@/components/results";
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const me = await requireArea("overview"), r = parseRange(await searchParams), s = await getSettings();
  const [h, p, days, src, n] = await Promise.all([headline(), periodStats(r), series(r), bySource(r), one("select (select count(*)::int from sponsor_campaigns where status='submitted') c, (select count(*)::int from advertisers where status='pending') a, (select count(*)::int from payments where status='submitted') p, (select count(*)::int from withdrawals where status='requested') w, (select count(*)::int from influencers where status='pending') i, (select count(*)::int from commissions where status='pending') m, (select count(*)::int from fraud_flags where status='open') f, (select count(*)::int from ledger where status in ('pending','estimated')) l")]);
  const todo = ([[n!.c, "sponsored campaigns to review", "sponsored", "sponsors"], [n!.a, "companies to review", "advertisers", "sponsors"], [n!.p, "payments to verify", "transactions", "ledger"], [n!.w, "withdrawal requests", "withdrawals", "payouts"], [n!.i, "influencer applications", "influencers", "influencers"], [n!.m, "commissions waiting", "influencers", "payouts"], [n!.f, "fraud flags to check", "fraud", "fraud"], [n!.l, "revenue entries not confirmed yet", "transactions", "ledger"]] as [number, string, string, Area][]).filter(([c, , , a]) => c && can(me.role, a));
  const open = (v: number) => v ? `${cash(v)} not confirmed yet` : "Confirmed";
  return <><Title t="Monetization" x="Main figures count confirmed revenue only. Pending and estimated money is always shown separately.">{can(me.role, "ads") && <MasterSwitch />}</Title>
    {s.ads_master !== "1" && <p role="status" className="mb-6 rounded-xl bg-warn-soft px-4 py-3 text-warn">All advertisements are switched off.</p>}
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-5"><Stat label="Today" value={cash(h!.today)} note={open(h!.today_open)} /><Stat label="Yesterday" value={cash(h!.yesterday)} note={open(h!.yesterday_open)} /><Stat label="Last 7 days" value={cash(h!.week)} note={open(h!.week_open)} /><Stat label="This month" value={cash(h!.month)} note={open(h!.month_open)} /><Stat label="Lifetime" value={cash(h!.lifetime)} note={open(h!.lifetime_open)} /></div>
    <Part t="Chosen period"><RangeForm r={r} source={false} /><div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]"><RevenueChart data={days} title="Revenue" /><RevenueBars data={src.map((x) => ({ ...x, k: SOURCE_NAME[x.k] }))} title="Revenue by source" empty="Nothing yet." /></div>
      <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-5"><Stat label="Visitors" value={p.visitors} note="Counted once a day each" /><Stat label="Affiliate clicks" value={p.aff_clicks} note={`${p.aff_unique} unique`} /><Stat label="Confirmed conversions" value={p.conversions} note={`${p.pending} pending, ${p.reversed} reversed`} /><Stat label="Conversion rate" value={p.rate === null ? "No clicks" : `${(p.rate * 100).toFixed(1)}%`} note="Confirmed, of tracked clicks" /><Stat label="Net revenue" value={cash(p.net)} note="After influencer commissions" />
        <Stat label="Advertising revenue" value={cash(p.ads)} note={p.ads_est ? `${cash(p.ads_est)} estimated` : "Confirmed"} /><Stat label="Sponsored listing revenue" value={cash(p.sponsored)} note="Paid invoices, less refunds" /><Stat label="Influencer commissions" value={cash(p.commissions)} note={`${cash(p.commissions_waiting)} waiting`} /></div>
      {p.no_rate > 0 && <p className="mt-4 text-sm text-warn">{p.no_rate} entries are left out because their currency has no exchange rate. Add it in Integration Settings.</p>}</Part>
    <Part t="Needs attention">{todo.length ? <ul className="card divide-y divide-line px-5">{todo.map(([c, t, h2]) => <li key={t}><Link href={`/admin/money/${h2}`} className="flex justify-between py-3 hover:underline"><span>{t[0].toUpperCase() + t.slice(1)}</span><b>{c}</b></Link></li>)}</ul> : <None>Nothing is waiting.</None>}</Part></>;
}
