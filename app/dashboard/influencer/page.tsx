import Link from "next/link";
import { one, q } from "@/lib/db";
import { requireUser } from "@/lib/security";
import { getSettings, siteUrl } from "@/lib/settings";
import { influencerStats } from "@/lib/referrals";
import { applyInfluencer, requestWithdrawal } from "@/app/actions/user";
import { day, usd } from "@/lib/listing";
import { ActionForm, CopyButton, Submit } from "@/components/client";
import { Bars, Stat } from "@/components/bars";
export default async function Page() {
  const u = await requireUser("/dashboard/influencer"), [s, inf] = await Promise.all([getSettings(), one("select * from influencers where user_id = $1", [u.id])]);
  const h = <h1 className="mb-6 text-4xl font-extrabold">Influencer program</h1>;
  if (!inf) return <>{h}{s.referral_open === "1" ? <><p className="mb-6 max-w-xl text-muted">Tell us where you publish. An editor reviews each application. <Link href="/influencers" className="link">Read the rules</Link></p><ActionForm action={applyInfluencer} className="max-w-xl space-y-5"><label className="block"><span className="label">Main channel or profile link</span><input className="input" name="channel_url" type="url" required placeholder="https://" /></label><label className="block"><span className="label">Who is your audience?</span><textarea className="input min-h-28" name="audience_note" maxLength={1000} /></label><Submit>Apply</Submit></ActionForm></> : <p className="text-muted">Applications are closed at the moment.</p>}</>;
  if (inf.status !== "active") return <>{h}<p className="rounded-2xl bg-soft p-6">{inf.status === "pending" ? "Your application is waiting for review. We will notify you here." : inf.status === "suspended" ? "Your influencer account is suspended. Contact us for details." : "Your application was not accepted this time."}</p></>;
  const [st, days, w] = await Promise.all([influencerStats(inf.id), q<{ k: string; v: number }>("select to_char(d,'DD Mon') k, count(c.id)::int v from generate_series(current_date - 29, current_date, '1 day') d left join referral_clicks c on c.influencer_id = $1 and c.counted and c.created_at::date = d::date group by d order by d", [inf.id]), q("select *, amount::float8 amount from withdrawals where influencer_id = $1 order by id desc", [inf.id])]);
  const link = `${siteUrl()}/r/${inf.code}`, rate = Number(inf.commission_per_signup ?? s.referral_commission);
  return (
    <>{h}<div className="mb-10 flex flex-wrap items-center gap-4 rounded-2xl bg-go-soft p-5"><div className="min-w-0 flex-1"><p className="text-sm font-semibold">Your referral link</p><p className="font-semibold break-all">{link}</p></div><CopyButton text={link} /></div>
      <div className="grid grid-cols-2 gap-6 md:grid-cols-4"><Stat label="Visits" value={st!.clicks} note="Once per person a day" /><Stat label="Signups" value={st!.signups} note={`${st!.pending} being checked`} /><Stat label="Valid signups" value={st!.valid} note={`${st!.rejected} rejected`} /><Stat label="Balance" value={usd(st!.balance)} note={rate ? `${usd(rate)} per valid signup` : "Commission rate not set yet"} /></div>
      <div className="mt-10"><Bars data={days} label="Visits in the last 30 days" /></div>
      <section className="mt-12"><h2 className="mb-3 text-2xl font-bold">Withdrawals</h2>{s.referral_payouts === "1" ? <ActionForm action={requestWithdrawal} className="card grid gap-4 p-5 sm:grid-cols-3"><label><span className="label">Amount (USD)</span><input className="input" name="amount" type="number" step="0.01" min={s.referral_min_payout} required /></label><label><span className="label">Method</span><input className="input" name="payout_method" defaultValue={inf.payout_method} required placeholder="Payoneer, bank transfer" /></label><label><span className="label">Account details</span><input className="input" name="payout_details" defaultValue={inf.payout_details} required placeholder="Account email or IBAN" /></label><div><Submit>Request withdrawal</Submit></div></ActionForm> : <p className="rounded-xl bg-warn-soft px-4 py-3 text-warn">Payouts are not open yet. Your results are still recorded.</p>}
        {w.length > 0 && <table className="tbl mt-6"><thead><tr><th>Date</th><th>Amount</th><th>Status</th><th>Note</th></tr></thead><tbody>{w.map((x) => <tr key={x.id}><td>{day(x.created_at)}</td><td>{usd(x.amount)}</td><td className="capitalize">{x.status}</td><td>{x.note}</td></tr>)}</tbody></table>}</section></>
  );
}
