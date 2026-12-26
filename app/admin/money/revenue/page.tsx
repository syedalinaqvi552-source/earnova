import { requireArea } from "@/lib/security";
import { can } from "@/lib/roles";
import { getCountries } from "@/lib/platforms";
import { byCountry, bySource, parseRange, periodStats, series, SOURCE_NAME } from "@/lib/ledger";
import { Stat } from "@/components/bars";
import { RevenueBars, RevenueChart } from "@/components/revenue-chart";
import { cash, RangeForm, Title } from "@/components/money";
import type { SP } from "@/components/results";
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const me = await requireArea("overview"), r = parseRange(await searchParams), [p, days, src, geo, countries] = await Promise.all([periodStats(r), series(r), bySource(r), byCountry(r), getCountries()]);
  const name = (c: string) => c === "" ? "Not reported" : c === "ZZ" ? "Unknown" : countries.find((x) => x.code === c)?.name ?? c, q = new URLSearchParams({ from: r.from, to: r.to, ...(r.country && { country: r.country }), ...(r.source && { source: r.source }) });
  return <><Title t="Revenue Analytics" x={<>Confirmed money has been approved or paid. Pending waits for a partner. Estimated comes from an ad network before its final report.</>}>{can(me.role, "ledger") && <a className="btn btn-line btn-sm" href={`/admin/money/reports/export?type=ledger&${q}`}>Export CSV</a>}</Title><RangeForm r={r} />
    <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4"><Stat label="Confirmed" value={cash(p.confirmed)} /><Stat label="Pending" value={cash(p.pending)} /><Stat label="Estimated" value={cash(p.estimated)} /><Stat label="Net revenue" value={cash(p.net)} note="Confirmed, less commissions" /></div>
    <RevenueChart data={days} title={`${r.from} to ${r.to}`} /><div className="mt-5 grid gap-5 lg:grid-cols-2"><RevenueBars data={src.map((x) => ({ ...x, k: SOURCE_NAME[x.k] }))} title="By source" empty="Nothing in this period." /><RevenueBars data={geo.map((x) => ({ ...x, k: name(x.k) }))} title="By country" empty="Nothing in this period." /></div></>;
}
