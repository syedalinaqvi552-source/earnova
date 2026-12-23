import Link from "next/link";
import { requireUser } from "@/lib/security";
import { savedIds } from "@/lib/recommend";
import { platformsByIds } from "@/lib/platforms";
import { Empty, Grid } from "@/components/ui";
export default async function Page() {
  const u = await requireUser("/dashboard/saved"), rows = await savedIds(u.id);
  const get = (k: string) => platformsByIds(rows.filter((r) => r.kind === k).map((r) => r.platform_id));
  const [saved, fav] = await Promise.all([get("saved"), get("favourite")]), set = new Set(saved.map((s) => s.id));
  return <><h1 className="mb-8 text-4xl font-extrabold">Saved</h1><h2 className="mb-4 text-2xl font-bold">Saved opportunities</h2>{saved.length ? <Grid items={saved} saved={set} /> : <Empty title="Nothing saved yet" text="Use the bookmark on any platform to keep it here."><Link href="/opportunities" className="btn btn-go">Explore platforms</Link></Empty>}<h2 className="mt-12 mb-4 text-2xl font-bold">Favourite platforms</h2>{fav.length ? <Grid items={fav} saved={set} /> : <p className="text-muted">Add platforms you use often from their page.</p>}</>;
}
