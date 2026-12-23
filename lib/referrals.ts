import { one, q, type Row } from "./db";
import { getSettings } from "./settings";
import { mailEnabled } from "./mail";

const DISPOSABLE = new Set("mailinator.com guerrillamail.com 10minutemail.com tempmail.com temp-mail.org yopmail.com trashmail.com sharklasers.com getnada.com dispostable.com maildrop.cc throwawaymail.com fakeinbox.com mintemail.com mohmal.com emailondeck.com tempr.email moakt.com".split(" "));
export const isDisposable = (email: string) => DISPOSABLE.has(email.split("@")[1]?.toLowerCase() ?? "");

/** Records a signup from a referral link and attaches fraud flags. Flagged signups always need a manual decision. */
export async function recordSignup(code: string, clickedAt: number, userId: number, email: string, visitor: string) {
  const inf = await one<Row>("select i.id, i.user_id, u.email from influencers i join users u on u.id = i.user_id where i.code = $1 and i.status = 'active'", [code]);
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
}

export async function decideSignup(id: number, status: "valid" | "rejected") {
  const s = await getSettings();
  await q(
    `update referral_signups r set status = $2, reviewed_at = now(),
       commission = case when $2 = 'valid' then coalesce((select commission_per_signup from influencers where id = r.influencer_id), $3::numeric) else 0 end
     where r.id = $1 and r.status = 'pending'`, [id, status, Number(s.referral_commission) || 0]);
}
/** Clean signups become valid after the hold period, once the email is verified and the account was used on another day. */
export async function settleReferrals() {
  if (!mailEnabled()) return 0; // without email verification every signup is reviewed by hand
  const s = await getSettings();
  const rows = await q<{ id: number }>(
    `select r.id from referral_signups r join users u on u.id = r.user_id
     where r.status = 'pending' and r.flags = '{}' and u.status = 'active' and u.email_verified
       and u.last_login_at > u.created_at + interval '1 day' and r.created_at < now() - make_interval(days => $1)`, [Number(s.referral_hold_days) || 14]);
  for (const r of rows) await decideSignup(r.id, "valid");
  return rows.length;
}
export const influencerStats = (id: number) => one<{ clicks: number; signups: number; pending: number; valid: number; rejected: number; earned: number; withdrawn: number; balance: number }>(
  `with s as (select count(*)::int signups, count(*) filter (where status='pending')::int pending, count(*) filter (where status='valid')::int valid, count(*) filter (where status='rejected')::int rejected, coalesce(sum(commission),0)::float8 earned from referral_signups where influencer_id = $1),
        w as (select coalesce(sum(amount),0)::float8 withdrawn from withdrawals where influencer_id = $1 and status <> 'rejected')
   select (select count(*)::int from referral_clicks where influencer_id = $1 and counted) clicks, s.*, w.withdrawn, s.earned - w.withdrawn as balance from s, w`, [id]);
