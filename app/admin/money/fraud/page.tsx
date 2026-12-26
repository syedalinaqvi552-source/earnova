import { q } from "@/lib/db";
import { requireArea } from "@/lib/security";
import { reviewFlag } from "@/app/actions/money";
import { day } from "@/lib/listing";
import { Submit } from "@/components/client";
import { None, Part, Tag, Tbl, Title } from "@/components/money";
export default async function Page() {
  await requireArea("fraud");
  const rows = await q("select f.*, u.email from fraud_flags f left join users u on u.id = f.reviewed_by order by (f.status = 'open') desc, case f.severity when 'high' then 0 when 'medium' then 1 else 2 end, f.id desc limit 200"), open = rows.filter((r) => r.status === "open"), old = rows.filter((r) => r.status !== "open");
  return <><Title t="Fraud Monitoring" x="A flag asks you to look. An open or confirmed flag on a conversion blocks its commission until you clear it." />
    {open.length ? <Tbl head={["Reason", "Details", "Level", "Times", "First seen", "Decision"]} rows={open.map((f) => [<><b>{f.kind}</b><br /><span className="text-xs break-all text-muted">{f.ref}</span></>, f.detail, <span key="l" className="capitalize">{f.severity}</span>, f.hits, day(f.created_at), <form key="d" action={reviewFlag} className="flex gap-2"><input type="hidden" name="id" value={f.id} /><Submit className="btn btn-line btn-sm" name="verdict" value="cleared">Clear</Submit><Submit className="btn btn-sm text-bad" name="verdict" value="confirmed">Confirm fraud</Submit></form>])} /> : <None>No open flags.</None>}
    {old.length > 0 && <Part t="Reviewed"><Tbl head={["Reason", "Details", "Result", "By"]} rows={old.map((f) => [f.kind, f.detail, <Tag key="t" s={f.status} />, f.email])} /></Part>}
    <Part t="Automatic checks"><ul className="list-disc space-y-1.5 pl-5 text-muted"><li>Callbacks with a wrong key, wrong signature or unknown click</li><li>One transaction reported twice, or for two clicks</li><li>Conversions within five seconds, unusual amounts and many from one visitor</li><li>Influencers who convert through their own link</li><li>Signups with disposable emails, repeated devices or sudden bursts</li><li>Click floods, invoices paid twice and disputed cards</li></ul></Part></>;
}
