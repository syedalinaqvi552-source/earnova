import Link from "next/link";
import { q } from "@/lib/db";
import { requireArea } from "@/lib/security";
import { can } from "@/lib/roles";
import { parseRange } from "@/lib/ledger";
import { decideReferral } from "@/app/actions/money";
import { day } from "@/lib/listing";
import { Submit } from "@/components/client";
import { LinkTable, linkStats } from "@/components/link-table";
import { None, Part, RangeForm, Tbl, Title } from "@/components/money";
import type { SP } from "@/components/results";
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const me = await requireArea("influencers"), r = parseRange(await searchParams), [rows, signups] = await Promise.all([linkStats("referral", r), q("select r.*, u.email, i.code from referral_signups r join users u on u.id = r.user_id join influencers i on i.id = r.influencer_id where r.status = 'pending' order by cardinality(r.flags) desc, r.created_at limit 100")]);
  return <><Title t="Referral Management" x="Your invite links on other platforms, and the people who joined Earnova through an influencer.">{can(me.role, "links") && <Link href="/admin/affiliate-links/new?kind=referral" className="btn btn-go btn-sm">Add platform referral link</Link>}</Title>
    <h2 className="mb-4 text-xl font-bold">Platform referral links</h2><RangeForm r={r} source={false} /><LinkTable rows={rows} empty="No referral links yet. Add the invite link a platform gave you, then set it to active." />
    <Part t="Influencer signups to check" x="Signups confirm the audience. Commission comes only from verified partner revenue.">{signups.length ? <Tbl head={["User", "Influencer", "Date", "Flags", "Decision"]} rows={signups.map((x) => [x.email, x.code, day(x.created_at), <span key="f" className={x.flags.length ? "font-semibold text-bad" : "text-muted"}>{x.flags.join(", ") || "None"}</span>, <form key="d" action={decideReferral} className="flex gap-2"><input type="hidden" name="id" value={x.id} /><Submit className="btn btn-line btn-sm" name="verdict" value="valid">Valid</Submit><Submit className="btn btn-sm text-bad" name="verdict" value="rejected">Reject</Submit></form>])} /> : <None>No signups are waiting.</None>}</Part></>;
}
