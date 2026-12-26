import { q } from "@/lib/db";
import { requireArea } from "@/lib/security";
import { getSettings } from "@/lib/settings";
import { processWithdrawal } from "@/app/actions/money";
import { day } from "@/lib/listing";
import { ActionForm, Submit } from "@/components/client";
import { cash, None, Tag, Tbl, Title } from "@/components/money";
export default async function Page() {
  await requireArea("payouts");
  const s = await getSettings(), rows = await q("select w.*, u.email, (select count(*)::int from commissions where withdrawal_id = w.id) items, (select count(*)::int from fraud_flags f join commissions m on m.withdrawal_id = w.id join ledger l on l.id = m.ledger_id where f.status <> 'cleared' and f.ref in ('conversion:' || l.conversion_id, 'ledger:' || l.id)) flags from withdrawals w left join influencers i on i.id = w.influencer_id left join users u on u.id = i.user_id order by (w.status = 'requested') desc, w.id desc limit 200");
  return <><Title t="Withdrawal Requests" x="Send the money yourself first, then mark the request as paid with its reference. This site never moves money." />{s.referral_payouts !== "1" && <p className="mb-6 rounded-xl bg-warn-soft px-4 py-3 text-warn">Payouts are off, so no one can send a request. The owner can turn them on in Influencer Management.</p>}
    {rows.length ? <Tbl head={["Influencer", "Pay to", "Amount", "Requested", "Status", "Decision"]} rows={rows.map((w) => [<><b>{w.payee}</b><br /><span className="text-muted">{w.email ?? "Account deleted"}</span></>, <span key="p" className="break-all">{w.payout_method}<br /><span className="text-muted">{w.payout_details}</span></span>, <><b>{cash(w.amount)}</b><br /><span className="text-muted">{w.items} commissions{w.flags > 0 && `, ${w.flags} flagged`}</span></>, day(w.created_at), <Tag key="t" s={w.status} />, w.status === "requested" ? <ActionForm key="a" action={processWithdrawal} keep className="flex flex-wrap gap-2"><input type="hidden" name="id" value={w.id} /><input className="input w-44 py-1.5 text-sm" name="note" placeholder="Reference or reason" aria-label="Reference or reason" /><Submit className="btn btn-go btn-sm" name="verdict" value="paid">Mark as paid</Submit><Submit className="btn btn-sm text-bad" name="verdict" value="rejected">Decline</Submit></ActionForm> : w.note])} /> : <None>No requests yet.</None>}</>;
}
