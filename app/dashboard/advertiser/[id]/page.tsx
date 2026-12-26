import Link from "next/link";
import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { requireUser } from "@/lib/security";
import { campaignStats } from "@/lib/sponsors";
import { getCountries } from "@/lib/platforms";
import { day } from "@/lib/listing";
import { Bars, Stat } from "@/components/bars";
import { Tag, Tbl } from "@/components/money";
/** Every package shows totals. Homepage packages add the daily charts, and packages with a full report add the breakdown and the file. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser("/dashboard/advertiser"), id = Number((await params).id), c = Number.isInteger(id) && id < 2 ** 31 ? await one("select s.* from sponsor_campaigns s join advertisers a on a.id = s.advertiser_id where s.id = $1 and a.user_id = $2", [id, u.id]) : undefined;
  if (!c) notFound();
  const [rows, countries] = await Promise.all([campaignStats(id), getCountries()]), v = rows.reduce((a, r) => a + r.views, 0), k = rows.reduce((a, r) => a + r.clicks, 0);
  const days: string[] = []; for (let d = +new Date(c.starts_on), e = Math.min(+new Date(c.ends_on), Date.now()); d <= e; d += 86400e3) days.push(new Date(d).toISOString().slice(0, 10));
  const daily = (f: "views" | "clicks") => days.map((d) => ({ k: day(d).replace(/ \d{4}$/, ""), v: rows.filter((r) => r.day === d).reduce((a, r) => a + r[f], 0) }));
  const by = (f: "placement" | "country" | "device") => Object.entries(rows.reduce<Record<string, [number, number]>>((a, r) => { const x = (a[r[f]] ??= [0, 0]); x[0] += r.views; x[1] += r.clicks; return a; }, {})).sort((a, b) => b[1][0] - a[1][0]);
  const table = (t: string, f: "placement" | "country" | "device") => <section key={f}><h2 className="mb-2 text-xl font-bold">{t}</h2><Tbl head={[t, "Views", "Clicks"]} rows={by(f).map(([n, [a, b]]) => [<span key="n" className="capitalize">{(f === "country" && countries.find((x) => x.code === n)?.name) || n || "Unknown"}</span>, a, b])} /></section>;
  return <><p className="mb-3 text-sm"><Link href="/dashboard/advertiser" className="link">Advertiser</Link></p><div className="mb-8 flex flex-wrap items-center gap-3"><h1 className="text-4xl font-extrabold">{c.name}</h1><Tag s={c.status} /></div><p className="mb-6 text-muted">{day(c.starts_on)} to {day(c.ends_on)}. A view counts after half of the placement has been on screen for one second.</p>
    <div className="grid grid-cols-3 gap-4"><Stat label="Views" value={v} /><Stat label="Clicks" value={k} /><Stat label="Click rate" value={v ? `${((k / v) * 100).toFixed(1)}%` : "No views"} /></div>
    {(c.home_slot || c.report) && days.length > 0 && <div className="mt-10 grid gap-10 lg:grid-cols-2"><Bars data={daily("views")} label="Views by day" /><Bars data={daily("clicks")} label="Clicks by day" /></div>}
    {c.report && rows.length > 0 && <><div className="mt-12 grid gap-10 lg:grid-cols-3">{table("Placement", "placement")}{table("Country", "country")}{table("Device", "device")}</div><p className="mt-8"><a href={`/dashboard/advertiser/${id}/report`} className="btn btn-line">Download report (CSV)</a></p></>}</>;
}
