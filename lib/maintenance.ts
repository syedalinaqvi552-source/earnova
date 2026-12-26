import { q } from "./db";
import { getSettings } from "./settings";
import { checkLinks } from "./links";
import { settleCommissions, settleReferrals } from "./referrals";
import { expireCampaigns } from "./sponsors";
import { syncAll } from "./integrations";
import { domainOf, nameKey } from "./listing";
import { bust } from "./cache";

export async function runMaintenance() {
  const s = await getSettings();
  const expired = await q("update campaigns set status = 'expired' where status = 'active' and expires_at < current_date returning id");
  const sponsored = await q("update platforms set sponsored = false where sponsored and sponsored_until < current_date returning id");
  await q("delete from sessions where expires_at < now()");
  await q("delete from tokens where expires_at < now()");
  await q("delete from rate_limits where resets_at < now()");
  await q("delete from page_views where created_at < now() - interval '400 days'");
  await q("delete from exposures where day < current_date - 2");
  await q("delete from webhook_events where created_at < now() - interval '90 days'");
  const referrals = await settleReferrals(), commissions = await settleCommissions(), sponsors = await expireCampaigns(), offers = (await q("update cpa_offers set status = 'inactive' where status = 'active' and expires_at < current_date returning id")).length;
  const reports = await syncAll();
  const links = await checkLinks(40);
  const stale = await q("select id from platforms where status = 'active' and last_verified_at < current_date - $1::int", [Number(s.stale_days) || 120]);
  bust();
  return { campaignsExpired: expired.length, sponsorshipsEnded: sponsored.length, referralsSettled: referrals, commissionsApproved: commissions, sponsorCampaignsEnded: sponsors, offersEnded: offers, reports, needReverification: stale.length, links };
}

/** Runs upkeep at most once in 20 hours, even if several servers ask at the same time. */
export async function runDaily() {
  const [due] = await q(`insert into settings (key, value) values ('_upkeep_at', extract(epoch from now())::bigint::text)
    on conflict (key) do update set value = excluded.value where settings.value::bigint < extract(epoch from now()) - 72000 returning key`);
  return due ? runMaintenance() : null;
}

type Slim = { id: number; name: string; website_url: string };
const SHARED = new Set(["google.com", "amazon.com", "facebook.com", "apple.com", "youtube.com", "tiktok.com"]);
/** Groups listings that share a domain or a near-identical name. */
export function groupDuplicates<T extends Slim>(rows: T[]) {
  const groups = new Map<string, T[]>();
  const put = (k: string, r: T) => groups.set(k, [...(groups.get(k) ?? []), r]);
  for (const r of rows) {
    const d = domainOf(r.website_url);
    if (d && !SHARED.has(d)) put(`Same website: ${d}`, r);
    const n = nameKey(r.name);
    if (n.length > 2) put(`Similar name: ${n}`, r);
  }
  const seen = new Set<string>();
  return [...groups].filter(([, g]) => {
    const key = g.map((x) => x.id).sort().join();
    return g.length > 1 && !seen.has(key) && seen.add(key);
  }).map(([reason, items]) => ({ reason, items }));
}
export async function findSimilar(name: string, url: string, notId = 0) {
  const rows = await q<Slim & { slug: string; status: string }>("select id, name, website_url, slug, status from platforms where id <> $1", [notId]);
  const d = domainOf(url), n = nameKey(name);
  return rows.filter((r) => (d && domainOf(r.website_url) === d) || (n.length > 2 && nameKey(r.name) === n));
}
