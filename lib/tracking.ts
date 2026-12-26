import { publicUrl } from "./env";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { one, type Row } from "./db";
import { domainOf } from "./listing";

const SHORT = new Set("bit.ly tinyurl.com t.co goo.gl is.gd ow.ly buff.ly cutt.ly rebrand.ly shorturl.at rb.gy t.ly tiny.cc".split(" "));
export const inDomain = (host: string, d: string) => host === d || host.endsWith(`.${d}`);
/** Returns a problem, or "" when the address is safe to send visitors to. */
export function checkDestination(url: string, allowed: string[] = [], own = "") {
  let u: URL; try { u = new URL(url); } catch { return "The link is not a web address."; }
  const h = u.hostname.toLowerCase().replace(/^www\./, "");
  if (u.protocol !== "https:") return "Tracking links must start with https://";
  if (u.username || u.password) return "The link must not contain a username or password.";
  if (u.port) return "The link must not use a custom port.";
  if (isIP(h.replace(/^\[|\]$/g, "")) || !h.includes(".") || /\.(local|internal|localhost|test)$/.test(h)) return "The link must use a public domain name.";
  if (own && h === own) return "The link points back to this website.";
  if (SHORT.has(h)) return "Short links hide the real destination. Use the full link from the partner.";
  if (allowed.length && !allowed.some((d) => inDomain(h, d.toLowerCase().replace(/^www\./, "")))) return `The link must use one of these domains: ${allowed.join(", ")}.`;
  return "";
}
export const newClickId = () => randomBytes(12).toString("hex");
/** Puts our click ID into the partner link: at {click_id} if present, otherwise in the network's parameter. */
export function withClickId(url: string, param: string, id: string) {
  if (/\{click_id\}|%7Bclick_id%7D/i.test(url)) return url.replace(/\{click_id\}|%7Bclick_id%7D/gi, id);
  if (!param) return url;
  const u = new URL(url); u.searchParams.set(param, id); return u.toString();
}
export type Device = "desktop" | "android" | "ios";
export const deviceOf = (ua: string | null): Device => (/iphone|ipad|ipod/i.test(ua ?? "") ? "ios" : /android/i.test(ua ?? "") ? "android" : "desktop");
export const isPhone = (d: Device) => d !== "desktop";
/** An unknown country passes, because the partner makes the final check. */
export const targeted = (row: { countries?: string[]; excluded_countries?: string[] }, country: string) =>
  !(country && (row.excluded_countries ?? []).includes(country)) && (!row.countries?.length || !country || row.countries.includes(country));

const LIVE = "status = 'active' and (starts_at is null or starts_at <= current_date) and (ends_at is null or ends_at >= current_date)";
/** The approved partner link for a listing in this country, if there is one. */
export const activeLink = (platformId: number, country: string, referred: boolean) => one<Row>(
  `select l.*, n.click_param from affiliate_links l left join affiliate_networks n on n.id = l.network_id where l.platform_id = $1 and l.${LIVE}
     and (l.countries = '{}' or $2 = '' or $2 = any(l.countries)) and ($3 = false or l.downstream <> 'not_allowed') order by l.priority, l.id limit 1`, [platformId, country, referred]);
export const OFFER_LIVE = "o.status = 'active' and (o.expires_at is null or o.expires_at >= current_date)";

const eq = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
/** Callback keys are worked out from APP_SECRET, so they are never stored. */
export const callbackKey = (secret: string, id: number, version: number) => createHmac("sha256", secret).update(`callback:${id}:${version}`).digest("base64url").slice(0, 32);
export const callbackSignature = (key: string, p: { click_id: string; txid: string; amount: string; status: string }) => createHmac("sha256", key).update([p.click_id, p.txid, p.amount, p.status].join("|")).digest("hex");
export const sameKey = eq;
export const conversionStatus = (v: string): "pending" | "confirmed" | "reversed" | null => {
  const s = v.trim().toLowerCase();
  if (["confirmed", "approved", "paid", "completed", "1"].includes(s)) return "confirmed";
  if (["", "pending", "hold", "0"].includes(s)) return "pending";
  if (["reversed", "rejected", "declined", "cancelled", "canceled", "chargeback", "refunded", "2", "-1"].includes(s)) return "reversed";
  return null;
};
export const ownDomain = () => domainOf(publicUrl());
