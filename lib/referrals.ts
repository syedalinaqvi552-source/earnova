import { one, q, tx, type Row } from "./db";
import { getSettings } from "./settings";
import { mailEnabled } from "./mail";
import { flag } from "./ledger";

const DISPOSABLE = new Set("mailinator.com guerrillamail.com 10minutemail.com tempmail.com temp-mail.org yopmail.com trashmail.com sharklasers.com getnada.com dispostable.com maildrop.cc throwawaymail.com fakeinbox.com mintemail.com mohmal.com emailondeck.com tempr.email moakt.com".split(" "));
export const isDisposable = (email: string) => DISPOSABLE.has(email.split("@")[1]?.toLowerCase() ?? "");

/** Records a signup from a referral link and attaches fraud flags. Flagged signups always need a manual decision. */
export async function recordSignup(code: string, clickedAt: number, userId: number, email: string, visitor: string) {
  const inf = await one<Row>("select i.id, i.user_id, u.email from influencers i join users u on u.id = i.user_id where lower(i.code) = lower($1) and i.status = 'active'", [code]);
  if (!inf || inf.user_id === userId) return;
  const flags: string[] = [];
  if (isDisposable(email)) flags.push("Disposable email");
  if (Date.now() - clickedAt < 8000) flags.push("Signed up within 8 seconds");
  if (Date.now() - clickedAt > 30 * 86400e3) return;
  if (email.replace(/\+.*@/, "@") === inf.email.replace(/\+.*@/, "@")) flags.push("Same mailbox as influencer");
  const same = await one<{ n: number }>("select count(*)::int n from referral_signups where visitor = $1", [visitor]);
  if (same!.n > 0) flags.push("Repeated device or network");
  const burst = await one<{ n: number }>("select count(*)::int n from referral_signups where influencer_id = $1 and created_at > now() - interval '1 hour'", [inf.id]);
  if (burst!.n >= 20) flags.push("Unusual signup burst");
  await q("insert into referral_signups (influencer_id, user_id, flags, visitor) values ($1,$2,$3,$4) on conflict (user_id) do nothing", [inf.id, userId, flags, visitor]);
  if (flags.length) await flag("Suspicious signup", `user:${userId}`, flags.length > 1 ? "high" : "medium", `${flags.join(", ")}. Influencer ${code}.`);
}

/** Confirms or refuses a referred account. A refused account stops earning commission for the influencer. */
export const decideSignup = (id: number, status: "valid" | "rejected") => tx(async (t) => {
  const [r] = await t<{ user_id: number }>("update referral_signups set status = $2, reviewed_at = now() where id = $1 and status = 'pending' returning user_id", [id, status]);
  if (r && status === "rejected") await t(`update commissions set status = 'rejected', reason = 'The referred account was rejected', decided_at = now() where status = 'pending' and ledger_id in (select l.id from ledger l join conversions c on c.id = l.conversion_id join outbound_clicks o on o.click_id = c.click_id where o.user_id = $1)`, [r.user_id]);
});
/** Clean signups become valid after the hold period, once the email is verified and the account was used on another day. */
export async function settleReferrals() {
  if (!mailEnabled()) return 0; // without email verification every signup is reviewed by hand
  const s = await getSettings();
  const rows = await q<{ id: number }>(
    `select r.id from referral_signups r join users u on u.id = r.user_id
     where r.status = 'pending' and r.flags = '{}' and u.status = 'active' and u.email_verified
       and u.last_login_at > u.created_at + interval '1 day' and r.created_at < now() - make_interval(days => $1)`, [Number(s.referral_hold_days) || 0]);
  for (const r of rows) await decideSignup(r.id, "valid");
  return rows.length;
}
/** A commission can be approved once its hold has passed, its revenue is still confirmed and no fraud flag is open. */
export const READY = `m.status = 'pending' and m.created_at <= now() - make_interval(days => $1) and exists (select 1 from ledger l where l.id = m.ledger_id and l.status = 'confirmed'
  and not exists (select 1 from fraud_flags f where f.status <> 'cleared' and f.ref in ('conversion:' || l.conversion_id, 'ledger:' || l.id)))`;
export async function settleCommissions() {
  const s = await getSettings(); if (s.referral_auto !== "1") return 0;
  return (await q(`update commissions m set status = 'approved', decided_at = now(), reason = 'Hold finished' where ${READY} returning id`, [Number(s.referral_hold_days) || 0])).length;
}
export async function decideCommission(id: number, v: "approved" | "rejected", reason: string) {
  const days = Number((await getSettings()).referral_hold_days) || 0;
  const r = v === "approved" ? await one(`update commissions m set status = 'approved', reason = $3, decided_at = now() where m.id = $2 and ${READY} returning id`, [days, id, reason]) : await one("update commissions set status = 'rejected', reason = $2, decided_at = now() where id = $1 and status in ('pending','approved') and withdrawal_id is null returning id", [id, reason || "Rejected by an editor"]);
  return !!r;
}
export const influencerStats = (id: number) => one<{ clicks: number; signups: number; valid: number; checking: number; conversions: number; pending: number; approved: number; rejected: number; paid: number; requested: number }>(
  `select (select count(*)::int from referral_clicks where influencer_id = $1 and counted) clicks,
     (select count(*)::int from referral_signups where influencer_id = $1) signups, (select count(*)::int from referral_signups where influencer_id = $1 and status = 'valid') valid, (select count(*)::int from referral_signups where influencer_id = $1 and status = 'pending') checking,
     (select count(*)::int from conversions c join outbound_clicks o on o.click_id = c.click_id where o.influencer_id = $1 and c.status = 'confirmed') conversions,
     coalesce(sum(amount) filter (where status = 'pending'),0)::float8 pending, coalesce(sum(amount) filter (where status = 'approved' and withdrawal_id is null),0)::float8 approved,
     coalesce(sum(amount) filter (where status = 'rejected'),0)::float8 rejected, coalesce(sum(amount) filter (where status = 'paid'),0)::float8 paid, coalesce(sum(amount) filter (where status = 'approved' and withdrawal_id is not null),0)::float8 requested
   from commissions where influencer_id = $1`, [id]);
/** Moves every approved commission into one withdrawal request, so each payment can be traced to the revenue behind it. */
export const openWithdrawal = (userId: number, method: string, details: string, min: number) => tx(async (t) => {
  // Locking the influencer row stops two requests spending the same balance.
  const [i] = await t<{ id: number; code: string }>("select id, code from influencers where user_id = $1 and status = 'active' for update", [userId]);
  if (!i) return "Your influencer account is not active.";
  const [b] = await t<{ total: number }>("select coalesce(sum(amount),0)::float8 total from commissions where influencer_id = $1 and status = 'approved' and withdrawal_id is null", [i.id]);
  if (!(b.total > 0) || b.total < min) return `Your approved balance is $${b.total.toFixed(2)}. The minimum withdrawal is $${min.toFixed(2)}.`;
  await t("update influencers set payout_method = $2, payout_details = $3 where id = $1", [i.id, method, details]);
  const [w] = await t<{ id: number }>("insert into withdrawals (influencer_id, amount, payout_method, payout_details, payee) values ($1,$2,$3,$4,$5) returning id", [i.id, b.total, method, details, i.code]);
  await t("update commissions set withdrawal_id = $2 where influencer_id = $1 and status = 'approved' and withdrawal_id is null", [i.id, w.id]);
  return "";
});
export const closeWithdrawal = (id: number, v: "paid" | "rejected", note: string) => tx(async (t) => {
  const [w] = await t<{ influencer_id: number | null; amount: number; payee: string }>("update withdrawals set status = $2, note = $3, processed_at = now() where id = $1 and status = 'requested' returning influencer_id, amount::float8 amount, payee", [id, v, note]);
  if (!w) return null;
  if (v === "paid") await t("update commissions set status = 'paid' where withdrawal_id = $1", [id]);
  else {
    const back = await t<{ amount: number }>("update commissions set withdrawal_id = null where withdrawal_id = $1 returning amount::float8 amount", [id]);
    const gap = Math.round((w.amount - back.reduce((a, x) => a + x.amount, 0)) * 100) / 100;
    // Requests made before commissions were itemised have nothing attached, so the amount is returned as one line.
    if (gap > 0) await t("insert into commissions (influencer_id, payee, kind, amount, status, reason, decided_at) values ($1,$2,'adjustment',$3,'approved','Declined withdrawal returned', now())", [w.influencer_id, w.payee, gap]);
  }
  return w;
});
/** The influencer credited for this visitor: the account's own referrer first, then the link they opened. */
export const creditedInfluencer = (userId: number | null, code: string) => one<{ id: number }>(
  `select i.id from influencers i where i.status = 'active' and ($1::int is null or i.user_id <> $1) and (i.id = (select influencer_id from referral_signups where user_id = $1 and status <> 'rejected') or (lower(i.code) = lower($2) and not exists (select 1 from referral_signups where user_id = $1)))  limit 1`, [userId, code]);
export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
