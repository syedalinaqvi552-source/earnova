import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/security";
import { readNotifications } from "@/app/actions/user";
import { day } from "@/lib/listing";
import { Submit } from "@/components/client";
export default async function Page() {
  const u = await requireUser("/dashboard/notifications"), rows = await q("select * from notifications where user_id = $1 order by created_at desc limit 100", [u.id]);
  return <><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-4xl font-extrabold">Notifications</h1>{rows.some((r) => !r.read_at) && <form action={readNotifications}><Submit className="btn btn-line btn-sm">Mark all as read</Submit></form>}</div>{rows.length ? <ul>{rows.map((r) => <li key={r.id} className="flex gap-3 border-t border-line py-4"><span className={`mt-2 size-2 shrink-0 rounded-full ${r.read_at ? "bg-line" : "bg-emerald"}`} title={r.read_at ? "Read" : "New"} /><div><b className="font-semibold">{r.href ? <Link href={r.href} className="hover:underline">{r.title}</Link> : r.title}</b><p className="text-muted">{r.body}</p><p className="mt-1 text-sm text-muted">{day(r.created_at)}</p></div></li>)}</ul> : <p className="text-muted">Updates to platforms you saved will appear here.</p>}</>;
}
