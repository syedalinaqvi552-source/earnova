import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { q } from "./db";
import { getSettings } from "./settings";

export function privateIp(ip: string) {
  if (ip.startsWith("::ffff:")) ip = ip.slice(7);
  if (isIP(ip) === 6) return /^(::1?$|f[cd]|fe[89ab]|ff)/i.test(ip);
  const [a, b] = ip.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b < 128);
}
async function assertPublic(u: URL) {
  if (!/^https?:$/.test(u.protocol)) throw new Error("Unsupported protocol");
  if (u.port && !["80", "443"].includes(u.port)) throw new Error("Unsupported port");
  const ips = await lookup(u.hostname, { all: true });
  if (!ips.length || ips.some((i) => privateIp(i.address))) throw Object.assign(new Error("Private address"), { code: "EPRIVATE" });
}
/** 401, 403, 405, 429 and 5xx mean the site answered but refused a robot, so they are not reported as broken. */
export const classify = (status: number) => (status >= 200 && status < 400 ? "ok" : [404, 410, 451].includes(status) ? "broken" : "blocked");

export async function checkUrl(url: string): Promise<{ status: "ok" | "blocked" | "broken" | "unknown"; http: number | null }> {
  try {
    let u = new URL(url);
    for (let hop = 0; hop < 6; hop++) {
      await assertPublic(u);
      const r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(12000), headers: { "user-agent": "Mozilla/5.0 (compatible; EarnovaLinkCheck/1.0)", accept: "text/html,*/*" } });
      await r.body?.cancel();
      const loc = r.headers.get("location");
      if (r.status >= 300 && r.status < 400 && loc) { u = new URL(loc, u); continue; }
      return { status: classify(r.status), http: r.status };
    }
    return { status: "blocked", http: null };
  } catch (e: any) {
    const code = e?.code ?? e?.cause?.code;
    // Only a missing domain or refused connection counts against a listing. Timeouts and DNS outages do not.
    if (["ENOTFOUND", "ECONNREFUSED", "ERR_INVALID_URL"].includes(code)) return { status: "broken", http: null };
    return { status: "unknown", http: null };
  }
}

/** Checks the listings that were checked longest ago. Skips recording when nothing could be reached at all. */
export async function checkLinks(limit = 20, ids?: number[]) {
  const rows = ids
    ? await q<{ id: number; website_url: string }>("select id, website_url from platforms where id = any($1::int[])", [ids])
    : await q<{ id: number; website_url: string }>("select id, website_url from platforms where status in ('active','paused') order by link_checked_at asc nulls first, id limit $1", [limit]);
  const results: { id: number; status: string; http: number | null }[] = [];
  for (let i = 0; i < rows.length; i += 8)
    results.push(...(await Promise.all(rows.slice(i, i + 8).map(async (r) => ({ id: r.id, ...(await checkUrl(r.website_url)) })))));
  const offline = results.length > 3 && results.every((r) => r.http === null);
  const out = { checked: results.length, ok: 0, blocked: 0, broken: 0, unknown: 0, offline, flagged: 0 };
  for (const r of results) (out as any)[r.status]++;
  if (offline) return out;
  const s = await getSettings(), max = Math.max(1, Number(s.link_fail_limit) || 3);
  for (const r of results) {
    if (r.status === "unknown") { await q("update platforms set link_checked_at = now() where id = $1", [r.id]); continue; }
    const [p] = await q<{ link_fails: number }>(
      `update platforms set link_status = $2, link_http = $3, link_checked_at = now(), link_fails = case when $2 = 'broken' then link_fails + 1 else 0 end where id = $1 returning link_fails`, [r.id, r.status, r.http]);
    if (p.link_fails >= max) {
      out.flagged++;
      if (s.link_auto_inactive === "1") await q("update platforms set status = 'inactive', status_note = 'The official website stopped responding to our checks.' where id = $1 and status = 'active'", [r.id]);
    }
  }
  return out;
}
