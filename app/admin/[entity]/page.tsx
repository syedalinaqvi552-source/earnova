import Link from "next/link";
import { notFound } from "next/navigation";
import { one, q } from "@/lib/db";
import { requireAdmin, requireArea } from "@/lib/security";
import { ENTITIES } from "@/lib/admin-entities";
import { day } from "@/lib/listing";
const show = (v: any) => v === true ? "Yes" : v === false || v == null || v === "" ? <span className="text-muted">{v === false ? "No" : "Not set"}</span> : v instanceof Date ? day(v) : Array.isArray(v) ? v.join(", ") || <span className="text-muted">None</span> : /^\d{4}-\d{2}-\d{2}$/.test(v) ? day(v) : String(v).slice(0, 90);
export default async function Page({ params, searchParams }: { params: Promise<{ entity: string }>; searchParams: Promise<{ q?: string; f?: string; page?: string; inuse?: string }> }) {
  const { entity } = await params, sp = await searchParams;
  if (!Object.hasOwn(ENTITIES, entity)) { await requireAdmin(); notFound(); }
  const e = ENTITIES[entity]; await (e.area ? requireArea(e.area) : requireAdmin());
  const page = Math.max(1, Number(sp.page) || 1), w: string[] = ["true"], a: unknown[] = [];
  if (sp.q) { a.push(`%${sp.q}%`); w.push(`(${e.search.map((c) => `${c} ilike $${a.length}`).join(" or ")})`); }
  if (sp.f && e.filter?.opts.includes(sp.f)) { a.push(sp.f); w.push(`${e.filter.col} = $${a.length}`); }
  const from = `from ${e.from ?? e.table} t where ${w.join(" and ")}`;
  const [{ n }, rows] = await Promise.all([one<{ n: number }>(`select count(*)::int n ${from}`, a) as Promise<{ n: number }>, q(`select * ${from} order by ${e.order} limit 50 offset ${(page - 1) * 50}`, a)]);
  const url = (p: number) => `?${new URLSearchParams({ ...(sp.q && { q: sp.q }), ...(sp.f && { f: sp.f }), page: String(p) })}`;
  return (
    <><div className="mb-6 flex flex-wrap items-start justify-between gap-3"><div>{e.back && <p className="mb-2 text-sm"><Link href={e.back[0]} className="link">{e.back[1]}</Link></p>}<h1 className="text-3xl font-extrabold">{e.title}</h1><p className="mt-1 text-muted">{e.intro}</p></div><div className="flex gap-2">{["platforms", "subscribers"].includes(entity) && <a className="btn btn-line btn-sm" href={`/admin/export?type=${entity}&format=csv`}>Export CSV</a>}{e.create && <Link href={`/admin/${entity}/new`} className="btn btn-go btn-sm">Add {e.one}</Link>}</div></div>
      {sp.inuse && <p role="alert" className="mb-5 rounded-xl bg-warn-soft px-4 py-3 text-warn">That {e.one} cannot be deleted because other records depend on it. Switch it off instead.</p>}
      <form className="mb-4 flex flex-wrap gap-2"><input className="input max-w-xs" name="q" defaultValue={sp.q} placeholder="Search" aria-label="Search" />{e.filter && <select className="input w-auto" name="f" defaultValue={sp.f ?? ""} aria-label={`Filter by ${e.filter.col}`}><option value="">Any {e.filter.col}</option>{e.filter.opts.map((o) => <option key={o}>{o}</option>)}</select>}<button className="btn btn-line">Apply</button><span className="self-center text-sm text-muted">{n} found</span></form>
      {rows.length ? <div className="overflow-x-auto"><table className="tbl"><thead><tr>{e.list.map(([, l]) => <th key={l}>{l}</th>)}{e.view && <th><span className="sr-only">View</span></th>}</tr></thead><tbody>{rows.map((r) => <tr key={r.id} className="hover:bg-soft">{e.list.map(([c], i) => <td key={c}>{i === 0 ? <Link href={`/admin/${entity}/${r.id}`} className="font-semibold hover:underline">{show(r[c])}</Link> : show(r[c])}</td>)}{e.view && <td className="text-right"><Link className="text-muted hover:underline" href={e.view(r)} target="_blank">View</Link></td>}</tr>)}</tbody></table></div> : <p className="card p-8 text-center text-muted">Nothing here yet.</p>}
      {n > 50 && <nav aria-label="Pages" className="mt-6 flex items-center gap-3">{page > 1 && <Link className="btn btn-line btn-sm" href={url(page - 1)}>Previous</Link>}<span className="text-sm text-muted">Page {page} of {Math.ceil(n / 50)}</span>{page * 50 < n && <Link className="btn btn-line btn-sm" href={url(page + 1)}>Next</Link>}</nav>}</>
  );
}
