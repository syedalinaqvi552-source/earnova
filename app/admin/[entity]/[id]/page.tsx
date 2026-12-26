import Link from "next/link";
import { notFound } from "next/navigation";
import { one, q } from "@/lib/db";
import { requireAdmin, requireArea } from "@/lib/security";
import { ENTITIES, PLACEMENTS, type Field } from "@/lib/admin-entities";
import { deleteEntity, markVerified, resetLink, runLinkCheck, saveEntity } from "@/app/actions/admin";
import { ActionForm, Submit } from "@/components/client";
export default async function Page({ params, searchParams }: { params: Promise<{ entity: string; id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { entity, id } = await params, sp = await searchParams;
  if (!Object.hasOwn(ENTITIES, entity)) { await requireAdmin(); notFound(); }
  const e = ENTITIES[entity]; await (e.area ? requireArea(e.area) : requireAdmin());
  const isNew = id === "new";
  if (isNew ? !e.create : !/^\d{1,9}$/.test(id)) notFound();
  const r: Record<string, any> = isNew ? {} : ((await one(`select * from ${e.from ?? e.table} t where id = $1`, [Number(id)])) ?? notFound());
  const has = (t: string) => e.fields.some((f) => f.type === t);
  const [cats, on, plats, nets] = await Promise.all([
    entity === "platforms" ? q<{ slug: string; name: string }>("select slug, name from categories order by sort") : [],
    entity === "platforms" && !isNew ? q<{ slug: string }>("select c.slug from platform_categories pc join categories c on c.id = pc.category_id where pc.platform_id = $1 order by pc.is_primary desc, c.sort", [Number(id)]) : [],
    has("platform") ? q<{ id: number; name: string }>("select id, name from platforms order by name") : [],
    has("network") ? q<{ id: number; name: string }>("select id, name from affiliate_networks order by name") : [],
  ]);
  const input = (f: Field) => {
    const v = isNew ? sp[f.k] ?? f.def ?? "" : f.k === "primary_category" ? on[0]?.slug ?? "" : r[f.k] ?? "";
    const base = { id: f.k, name: f.k, required: f.req, readOnly: f.readonly, className: `input ${f.readonly ? "bg-soft" : ""}` };
    switch (f.type) {
      case "bool": return <input id={f.k} type="checkbox" name={f.k} defaultChecked={isNew ? f.def === "1" : !!v} className="size-5 accent-neon" />;
      case "area": case "lines": case "code": return <textarea {...base} defaultValue={Array.isArray(v) ? v.join("\n") : v} className={`${base.className} ${f.tall ? "min-h-96" : "min-h-24"} ${f.type === "code" || (entity === "posts" && f.k === "body") ? "font-mono text-sm" : ""}`} />;
      case "select": return <select {...base} defaultValue={v}>{f.opts!.map((o) => <option key={o} value={o}>{f.k === "placement" ? PLACEMENTS[o] : o}</option>)}</select>;
      case "platform": case "network": return <select {...base} defaultValue={v}><option value="">{f.req ? "Choose one" : "None"}</option>{(f.type === "network" ? nets : plats).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>;
      case "tags": case "geo": return <input {...base} defaultValue={Array.isArray(v) ? v.join(", ") : v} />;
      case "cats": return <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{cats.map((c) => <label key={c.slug} className="flex items-center gap-2 text-[15px]"><input type="checkbox" name="categories" value={c.slug} defaultChecked={on.some((x) => x.slug === c.slug)} className="size-4 accent-neon" />{c.name}</label>)}</div>;
      default: return <input {...base} type={f.type === "num" ? "number" : f.type === "date" ? "date" : f.type === "url" ? "url" : "text"} step={f.type === "num" ? "any" : undefined} min={f.type === "num" ? 0 : undefined} defaultValue={String(v)} />;
    }
  };
  const groups = [...new Set(e.fields.map((f) => f.group ?? ""))];
  return (
    <><p className="mb-3 text-sm"><Link href={`/admin/${entity}`} className="link">{e.title}</Link></p>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-extrabold">{isNew ? `Add ${e.one}` : r.name || r.title || r.company || r.email}</h1><div className="flex flex-wrap items-center gap-2">
        {entity === "platforms" && !isNew && <><form action={markVerified}><input type="hidden" name="id" value={id} /><Submit className="btn btn-line btn-sm">Mark verified today</Submit></form><ActionForm action={runLinkCheck} keep inline className="flex items-center gap-2"><input type="hidden" name="id" value={id} /><Submit className="btn btn-line btn-sm">Check link</Submit></ActionForm></>}
        {e.view && !isNew && <Link href={e.view(r)} target="_blank" className="btn btn-line btn-sm">View page</Link>}</div></div>
      {sp.saved && <p role="status" className="mb-6 rounded-xl bg-go-soft px-4 py-3 font-semibold text-go">Created.</p>}
      <ActionForm key={sp.v ?? id} action={saveEntity} keep className="max-w-4xl"><input type="hidden" name="_entity" value={entity} /><input type="hidden" name="_id" value={isNew ? 0 : id} />
        {groups.map((g) => <fieldset key={g} className="mb-9">{g && <legend className="mb-4 w-full border-b border-line pb-2 font-display text-xl font-bold">{g}</legend>}<div className="grid gap-5 sm:grid-cols-2">{e.fields.filter((f) => (f.group ?? "") === g).map((f) => f.type === "bool" ? <div key={f.k}><label className="flex items-center gap-3 py-1 font-semibold">{input(f)}{f.label}</label>{f.help && <p className="text-sm text-muted">{f.help}</p>}</div> : <div key={f.k} className={["area", "lines", "code", "cats", "tags", "geo"].includes(f.type) ? "sm:col-span-2" : ""}><label className="label" htmlFor={f.type === "cats" ? undefined : f.k}>{f.label}{f.req && <span className="text-muted"> (required)</span>}</label>{input(f)}{f.help && <p className="mt-1 text-sm text-muted">{f.help}</p>}</div>)}</div></fieldset>)}
        {entity === "platforms" && isNew && <label className="mb-5 flex items-center gap-3"><input type="checkbox" name="_force" className="size-5 accent-neon" />Save even if it looks like a duplicate</label>}
        <Submit>{isNew ? `Create ${e.one}` : "Save changes"}</Submit></ActionForm>
      {entity === "users" && <section className="mt-10 max-w-2xl"><h2 className="mb-2 text-xl font-bold">Password reset link</h2><p className="mb-3 text-muted">Creates a one-time link that works for 24 hours. Send it to the user yourself.</p><ActionForm action={resetLink} keep><input type="hidden" name="id" value={id} /><Submit className="btn btn-line">Create link</Submit></ActionForm></section>}
      {e.remove && !isNew && <form action={deleteEntity} className="mt-12 border-t border-line pt-6"><input type="hidden" name="_entity" value={entity} /><input type="hidden" name="_id" value={id} /><Submit className="btn border border-bad text-bad" confirm={`Delete this ${e.one} permanently?`}>Delete {e.one}</Submit></form>}</>
  );
}
