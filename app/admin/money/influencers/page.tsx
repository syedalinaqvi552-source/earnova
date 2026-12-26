import Link from "next/link";
import { q } from "@/lib/db";
import { requireArea } from "@/lib/security";
import { can } from "@/lib/roles";
import { getSettings } from "@/lib/settings";
import { commissionDecision } from "@/app/actions/money";
import { day } from "@/lib/listing";
import { ActionForm, Submit } from "@/components/client";
import { cash, None, Part, SettingsGroup, Tag, Tbl, Title } from "@/components/money";
export default async function Page() {
  const me = await requireArea("influencers"), pay = can(me.role, "payouts"), s = await getSettings();
  const [rows, wait] = await Promise.all([q(`select i.*, u.name, u.email, (select count(*)::int from referral_clicks where influencer_id = i.id and counted) visits, (select count(*)::int from referral_signups where influencer_id = i.id) signups, (select count(*)::int from conversions c join outbound_clicks o on o.click_id = c.click_id where o.influencer_id = i.id and c.status = 'confirmed') conv,
      (select coalesce(sum(amount),0)::float8 from commissions where influencer_id = i.id and status in ('approved','paid')) earned from influencers i join users u on u.id = i.user_id order by (i.status = 'pending') desc, earned desc, i.id desc limit 200`),
    q("select m.*, l.source, l.status revenue, l.conversion_id, (m.created_at + make_interval(days => $1))::date ready, (select count(*)::int from fraud_flags f where f.status <> 'cleared' and f.ref in ('conversion:' || l.conversion_id, 'ledger:' || l.id)) flags from commissions m left join ledger l on l.id = m.ledger_id where m.status = 'pending' order by m.created_at limit 100", [Number(s.referral_hold_days) || 0])]);
  return <><Title t="Influencer Management" x="Influencers earn a share of confirmed partner revenue. Clicks, page views and advertising never earn commission." />
    {rows.length ? <Tbl head={["Code", "Name", "Status", "Rate", "Visits", "Signups", "Conversions", "Commission"]} rows={rows.map((i) => [pay ? <Link key="c" href={`/admin/influencers/${i.id}`} className="font-semibold hover:underline">{i.code}</Link> : i.code, <>{i.name}<br /><span className="text-muted">{i.email}</span></>, <Tag key="t" s={i.status} />, `${i.commission_percent ?? s.referral_percent}%`, i.visits, i.signups, i.conv, cash(i.earned)])} /> : <None>No influencers have applied yet.</None>}
    <Part t="Commissions waiting for approval" x={`Each one is held for ${s.referral_hold_days} days, in case the partner reverses the sale.`} right={pay && wait.length > 0 && <ActionForm action={commissionDecision} keep inline><Submit className="btn btn-line btn-sm" name="verdict" value="ready">Approve all that are ready</Submit></ActionForm>}>{wait.length ? <Tbl head={["Influencer", "From", "Revenue", "Rate", "Commission", "Ready", "Flags", "Decision"]} rows={wait.map((m) => [m.payee, <span key="s" className="capitalize">{m.source}</span>, cash(m.base_usd), `${m.percent}%`, <b key="a">{cash(m.amount)}</b>, day(m.ready), m.flags || "None", pay ? <ActionForm key="d" action={commissionDecision} keep className="flex flex-wrap gap-2"><input type="hidden" name="id" value={m.id} /><Submit className="btn btn-line btn-sm" name="verdict" value="approved">Approve</Submit><Submit className="btn btn-sm text-bad" name="verdict" value="rejected">Reject</Submit></ActionForm> : ""])} /> : <None>Nothing is waiting.</None>}</Part>
    {can(me.role, "integrations") && <SettingsGroup group="Influencer program" title="Program settings" />}</>;
}
