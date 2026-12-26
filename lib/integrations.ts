import { one, q, tx } from "./db";
import { getSettings } from "./settings";
import { addEntry, moneyRules, type Entry } from "./ledger";

// Report imports use each network's own API and only run when its keys are set. Monetag has no public
// revenue API that we could confirm, so its figures are entered by hand or from a CSV file.
export const KEYS = {
  adsense: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "ADSENSE_REFRESH_TOKEN"], adsterra: ["ADSTERRA_API_KEY"],
  stripe: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"], email: ["SMTP_HOST", "MAIL_FROM"], security: ["APP_SECRET", "CRON_SECRET", "SITE_URL"],
} as const;
export const ready = (k: keyof typeof KEYS) => KEYS[k].every((x) => !!process.env[x]);
const iso = (n: number) => new Date(Date.now() - n * 86400e3).toISOString().slice(0, 10);
type Fetch = typeof fetch;
const json = async (r: Response, who: string) => { if (!r.ok) throw new Error(`${who} answered ${r.status}`); return r.json(); };

export async function adsenseRows(client: string, days = 35, get: Fetch = fetch): Promise<Entry[]> {
  const token = await json(await get("https://oauth2.googleapis.com/token", { method: "POST", signal: AbortSignal.timeout(20000), body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, refresh_token: process.env.ADSENSE_REFRESH_TOKEN!, grant_type: "refresh_token" }) }), "Google sign-in");
  const p = new URLSearchParams({ dateRange: "CUSTOM", currencyCode: "USD" });
  for (const [k, d] of [["startDate", iso(days)], ["endDate", iso(0)]]) { const [y, m, x] = d.split("-").map(Number); p.set(`${k}.year`, String(y)); p.set(`${k}.month`, String(m)); p.set(`${k}.day`, String(x)); }
  p.append("dimensions", "DATE"); p.append("dimensions", "COUNTRY_CODE"); p.append("metrics", "ESTIMATED_EARNINGS");
  const j = await json(await get(`https://adsense.googleapis.com/v2/accounts/${client.replace(/^ca-/, "")}/reports:generate?${p}`, { signal: AbortSignal.timeout(30000), headers: { authorization: `Bearer ${token.access_token}` } }), "AdSense");
  return (j.rows ?? []).map((r: any) => { const [d, c, v] = r.cells.map((x: any) => x.value ?? ""); return { source: "adsense", status: "estimated", occurred_on: d, country: /^[A-Z]{2}$/.test(c) ? c : "ZZ", amount: Number(v), currency: "USD" }; });
}
export async function adsterraRows(days = 35, get: Fetch = fetch): Promise<Entry[]> {
  const p = new URLSearchParams({ start_date: iso(days), finish_date: iso(0), group_by: "date" });
  const j = await json(await get(`https://api3.adsterratools.com/publisher/stats.json?${p}`, { signal: AbortSignal.timeout(30000), headers: { accept: "application/json", "x-api-key": process.env.ADSTERRA_API_KEY! } }), "Adsterra");
  if (!Array.isArray(j.items)) throw new Error("Adsterra sent a report in an unknown format");
  return j.items.map((r: any) => ({ source: "adsterra", status: "estimated", occurred_on: String(r.date ?? "").slice(0, 10), amount: Number(r.revenue), currency: "USD" }));
}
/** Imports the last five weeks. Networks correct recent days, so estimated figures are replaced and confirmed ones are left alone. */
export async function syncReport(provider: "adsense" | "adsterra", get: Fetch = fetch): Promise<{ ok: boolean; message: string }> {
  const s = await getSettings(), m = await moneyRules();
  try {
    if (!ready(provider)) return { ok: false, message: "The API keys are not set in the environment variables." };
    if (provider === "adsense" && !s.adsense_client) return { ok: false, message: "Enter the publisher ID first." };
    const rows = (provider === "adsense" ? await adsenseRows(s.adsense_client, 35, get) : await adsterraRows(35, get)).filter((r) => r.amount > 0);
    const n = { Add: 0, Update: 0, Skip: 0, Error: 0 };
    await tx(async (t) => { for (const r of rows) n[(await addEntry(t, r, "api", null, m)).action]++; });
    const message = `${n.Add} added, ${n.Update} updated, ${n.Skip} unchanged${n.Error ? `, ${n.Error} refused` : ""}.`;
    await q("insert into integration_runs (provider, ok, message, rows) values ($1,$2,$3,$4)", [provider, !n.Error, message, rows.length]);
    return { ok: !n.Error, message };
  } catch (e) {
    const message = (e as Error).message.slice(0, 200);
    await q("insert into integration_runs (provider, ok, message) values ($1,false,$2)", [provider, message]);
    return { ok: false, message };
  }
}
export async function syncAll() {
  const out: Record<string, string> = {};
  for (const p of ["adsense", "adsterra"] as const) if (ready(p)) out[p] = (await syncReport(p)).message;
  return out;
}
export const lastRun = (provider: string) => one("select * from integration_runs where provider = $1 order by id desc limit 1", [provider]);
