import Link from "next/link";
import { one, q } from "@/lib/db";
import { requireUser } from "@/lib/security";
import { platformsByIds } from "@/lib/platforms";
import { getRecommender } from "@/lib/recommend";
import { usd } from "@/lib/listing";
import { savedSet } from "@/lib/saved";
import { Stat } from "@/components/bars";
import { Empty, Grid, Row } from "@/components/ui";
export default async function Page() {
  const u = await requireUser(), p = u.prefs;
  const [n, recentIds, saved, month] = await Promise.all([
    one<{ saved: number; apps: number; acc: number }>("select (select count(*)::int from saved_platforms where user_id=$1 and kind='saved') saved, (select count(*)::int from applications where user_id=$1) apps, (select count(*)::int from applications where user_id=$1 and status='accepted') acc", [u.id]),
    q<{ platform_id: number }>("select platform_id from recent_views where user_id = $1 order by viewed_at desc limit 5", [u.id]), savedSet(),
    q<{ currency: string; total: number }>("select currency, sum(amount)::float8 total from earnings where user_id = $1 and earned_on >= date_trunc('month', current_date) group by currency order by total desc", [u.id]),
  ]);
  const ids = recentIds.map((r) => r.platform_id), recent = (await platformsByIds(ids)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  const ready = !!(u.country && p.skills?.length);
  const rec = ready ? await getRecommender().recommend({ country: u.country, skills: p.skills, experience: p.experience ?? "none", hours: p.hours ?? 2, goal: p.goal ?? 200, devices: ["computer", "phone"], payments: p.payments ?? [], budget: 30 }) : [];
  return (
    <><h1 className="text-4xl font-extrabold">Hello, {u.name.split(" ")[0]}</h1>
      <div className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-4"><Stat label="Saved platforms" value={n!.saved} /><Stat label="Applications" value={n!.apps} /><Stat label="Accepted" value={n!.acc} /><Stat label="Earned this month" value={month[0] ? usd(month[0].total, month[0].currency) : "None yet"} note={month.length > 1 ? `plus ${month.slice(1).map((m) => usd(m.total, m.currency)).join(", ")}` : undefined} /></div>
      <section className="mt-12"><h2 className="mb-5 text-2xl font-bold">Recommended for you</h2>{rec.length ? <Grid items={rec.slice(0, 6).map((m) => m.platform)} saved={saved} /> : <Empty title={ready ? "Nothing fits your profile yet" : "Tell us what suits you"} text={ready ? "Try adding another payout method or skill to your profile." : "Add your country and skills to get recommendations here."}><Link href="/dashboard/profile" className="btn btn-go">{ready ? "Edit profile" : "Complete profile"}</Link></Empty>}</section>
      <section className="mt-12"><h2 className="mb-3 text-2xl font-bold">Recently viewed</h2>{recent.length ? recent.map((x) => <Row key={x.id} p={x} />) : <p className="text-muted">Platforms you open will appear here. <Link href="/opportunities" className="link">Explore platforms</Link></p>}</section></>
  );
}
