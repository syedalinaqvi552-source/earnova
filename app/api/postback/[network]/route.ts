import { one, type Row } from "@/lib/db";
import { allow, appSecret, clientIp } from "@/lib/security";
import { callbackKey, callbackSignature, sameKey } from "@/lib/tracking";
import { flag, recordConversion } from "@/lib/ledger";

/** Server-to-server conversion callback. Needs the network's own key, and refuses clicks that were not sent to that network. */
async function handle(req: Request, { params }: { params: Promise<{ network: string }> }) {
  const reply = (code: number, message: string) => Response.json({ ok: code < 300, message }, { status: code, headers: { "cache-control": "no-store" } });
  const ip = await clientIp(), id = Number((await params).network);
  if (!(await allow(`pb:${ip}`, 600, 60))) return reply(429, "Too many requests");
  const p = new URL(req.url).searchParams;
  if (req.method === "POST") {
    const raw = (await req.text()).slice(0, 10000);
    try { for (const [k, v] of /^\s*\{/.test(raw) ? Object.entries(JSON.parse(raw)) : new URLSearchParams(raw)) if (["string", "number"].includes(typeof v)) p.set(k, String(v)); } catch { return reply(400, "Unreadable body"); }
  }
  const get = (...k: string[]) => { for (const x of k) { const v = p.get(x)?.trim(); if (v) return v; } return ""; };
  const n = Number.isInteger(id) && id > 0 && id < 2 ** 31 ? await one<Row>("select * from affiliate_networks where id = $1", [id]) : undefined;
  const key = n && callbackKey(await appSecret(), n.id, n.key_version);
  if (!n || !key || !n.callback_enabled || !sameKey(get("key"), key)) {
    if (n && !(await allow(`pbf:${ip}`, 5, 600))) await flag("Wrong callback key", `ip:${ip}`, "high", `Repeated callbacks to ${n.name} without a valid key.`);
    return reply(401, "Unauthorized");
  }
  if (n.allowed_ips.length && !n.allowed_ips.includes(ip)) { await flag("Callback from an unknown address", `ip:${ip}`, "high", `${n.name} only accepts its listed addresses.`); return reply(403, "Address not allowed"); }
  const click_id = get("click_id", "clickid", "subid"), txid = get("txid", "transaction_id"), amount = get("amount", "payout"), status = get("status");
  if (n.require_signature && !sameKey(get("sig"), callbackSignature(key, { click_id, txid, amount, status }))) { await flag("Wrong callback signature", `ip:${ip}`, "high", `${n.name} sent a callback with a wrong signature.`); return reply(401, "Unauthorized"); }
  if (!/^[0-9a-f]{24}$/.test(click_id)) return reply(400, "Invalid click ID");
  if (txid.length > 120 || (amount && !/^\d{1,8}(\.\d{1,6})?$/.test(amount))) return reply(400, "Invalid transaction or amount");
  const r = await recordConversion({ networkId: n.id, clickId: click_id, txid, event: get("event", "goal").slice(0, 60), amount: amount ? Number(amount) : null, currency: (get("currency") || "USD").toUpperCase(), status });
  return reply(r.code, r.message);
}
export { handle as GET, handle as POST };
