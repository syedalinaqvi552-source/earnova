import Link from "next/link";
import { q } from "@/lib/db";
import { requireAdmin } from "@/lib/security";
import { getSettings } from "@/lib/settings";
import { groupDuplicates } from "@/lib/maintenance";
import { runAll, runLinkCheck } from "@/app/actions/admin";
import { day } from "@/lib/listing";
import { ActionForm, Submit } from "@/components/client";
export const maxDuration = 60;
export default async function Page() {
  await requireAdmin();
  const s = await getSettings(), [all, bad, stale, sum] = await Promise.all([q<{ id: number; name: string; website_url: string; status: string }>("select id, name, website_url, status from platforms where status <> 'closed'"), q("select * from platforms where link_status = 'broken' order by link_fails desc, name limit 100"), q("select id, name, last_verified_at from platforms where status = 'active' and (last_verified_at is null or last_verified_at < current_date - $1::int) order by (last_verified_at is null), featured desc, last_verified_at, name limit 60", [Number(s.stale_days) || 120]), q("select link_status, count(*)::int n from platforms group by 1")]);
  const dups = groupDuplicates(all), n = (k: string) => sum.find((x) => x.link_status === k)?.n ?? 0;
  return <><h1 className="text-3xl font-extrabold">Links and duplicates</h1><p className="mt-1 mb-6 text-muted">{n("ok")} links working, {n("blocked")} block robots, {n("broken")} broken, {n("unchecked")} not checked yet.</p><div className="flex flex-wrap items-start gap-3"><ActionForm action={runLinkCheck} keep><Submit className="btn btn-go">Check the next 40 links</Submit></ActionForm><ActionForm action={runAll as any} keep><Submit className="btn btn-line">Run all maintenance</Submit></ActionForm></div>
    <section className="mt-10"><h2 className="mb-2 text-xl font-bold">Broken links</h2>{bad.length ? <table className="tbl"><tbody>{bad.map((r) => <tr key={r.id}><td><Link href={`/admin/platforms/${r.id}`} className="font-semibold hover:underline">{r.name}</Link></td><td className="break-all">{r.website_url}</td><td>{r.link_http ?? "No answer"}</td><td>{r.link_fails} in a row{r.link_fails >= Number(s.link_fail_limit) && <b className="text-bad">, flagged</b>}</td></tr>)}</tbody></table> : <p className="text-muted">None found.</p>}</section>
    <section className="mt-10"><h2 className="mb-2 text-xl font-bold">Possible duplicates</h2><p className="mb-3 text-sm text-muted">Some companies run several programs on one website, so check before removing anything.</p>{dups.length ? <ul>{dups.map((d) => <li key={d.reason} className="border-t border-line py-2.5"><span className="text-sm text-muted">{d.reason}</span><br />{d.items.map((p, i) => <span key={p.id}>{i > 0 && ", "}<Link className="font-semibold hover:underline" href={`/admin/platforms/${p.id}`}>{p.name}</Link></span>)}</li>)}</ul> : <p className="text-muted">None found.</p>}</section>
    <section className="mt-10"><h2 className="mb-2 text-xl font-bold">Needs verification</h2><p className="mb-3 text-sm text-muted">Oldest checks first, then listings that were never verified. Up to 60 are shown.</p><ul className="columns-2 gap-8 md:columns-3">{stale.map((p) => <li key={p.id} className="py-1"><Link href={`/admin/platforms/${p.id}`} className="hover:underline">{p.name}</Link> {p.last_verified_at && <span className="text-sm text-muted">{day(p.last_verified_at)}</span>}</li>)}</ul></section></>;
}
