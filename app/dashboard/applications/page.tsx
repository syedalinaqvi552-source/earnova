import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/security";
import { saveApplication, updateApplication } from "@/app/actions/user";
import { day } from "@/lib/listing";
import { ActionForm, Submit } from "@/components/client";
const S = [["planned", "Planned"], ["applied", "Applied"], ["assessment", "In assessment"], ["accepted", "Accepted"], ["rejected", "Not accepted"], ["paused", "Paused"]];
export default async function Page() {
  const u = await requireUser("/dashboard/applications");
  const [rows, names] = await Promise.all([q("select a.*, p.slug from applications a left join platforms p on p.id = a.platform_id where a.user_id = $1 order by a.updated_at desc", [u.id]), q<{ name: string }>("select name from platforms where status = 'active' order by name")]);
  return (
    <><h1 className="mb-8 text-4xl font-extrabold">Applications</h1>
      <ActionForm action={saveApplication} className="card grid gap-4 p-5 sm:grid-cols-2"><label><span className="label">Platform or job</span><input className="input" name="title" list="pl" required maxLength={120} /><datalist id="pl">{names.map((n) => <option key={n.name} value={n.name} />)}</datalist></label><div className="grid grid-cols-2 gap-4"><label><span className="label">Status</span><select className="input" name="status" defaultValue="applied">{S.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label><label><span className="label">Date applied</span><input className="input" type="date" name="applied_on" /></label></div><label className="sm:col-span-2"><span className="label">Notes</span><input className="input" name="notes" maxLength={1000} /></label><div><Submit>Add application</Submit></div></ActionForm>
      <h2 className="mt-10 mb-2 text-2xl font-bold">Your list</h2>{rows.length ? <ul>{rows.map((r) => <li key={r.id} className="flex flex-wrap items-center gap-4 border-t border-line py-4"><div className="min-w-48 flex-1"><b className="font-semibold">{r.slug ? <Link className="hover:underline" href={`/platform/${r.slug}`}>{r.title}</Link> : r.title}</b><p className="text-sm text-muted">{r.applied_on && `Applied ${day(r.applied_on)}. `}{r.notes}</p></div><form action={updateApplication} className="flex gap-2"><input type="hidden" name="id" value={r.id} /><select key={r.status} aria-label={`Status of ${r.title}`} className="input py-1.5 text-sm" name="status" defaultValue={r.status}>{S.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select><Submit className="btn btn-line btn-sm">Update</Submit><Submit name="remove" value="1" className="btn btn-sm text-bad" confirm={`Remove ${r.title}?`}>Remove</Submit></form></li>)}</ul> : <p className="text-muted">Add your first application above.</p>}</>
  );
}
