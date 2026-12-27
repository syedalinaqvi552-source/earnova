import { cookies, headers } from "next/headers";
import { cache } from "react";
import { q, type Row } from "./db";
import { adsenseTag, allowedNetworks, chooseAd, hosts, OUTSIDE, region, type Visitor } from "./ads";
import { getSettings } from "./settings";
import { geoCountry, visitorId } from "./security";
import { deviceOf } from "./tracking";
import { adOrigin } from "./env";
import { UNIT_HOST } from "./earnova-units";

export const getVisitor = cache(async (): Promise<Visitor> => {
  const h = await headers(), jar = await cookies();
  return { country: await geoCountry(), device: deviceOf(h.get("user-agent")), consent: jar.get("earnova_consent")?.value ?? "", gpc: h.get("sec-gpc") === "1" };
});
/** The cookie choice is shown only when an outside network is on and our own banner is the one that asks. */
export async function consentState() {
  const [s, v] = await Promise.all([getSettings(), getVisitor()]), on = OUTSIDE.filter((n) => s[`ads_${n}`] === "1" && (n !== "adsense" || s.adsense_client));
  const google = region(v.country) === "europe" && s.cmp === "google" && on.length === 1 && on[0] === "adsense";
  // The built-in units use the same approved-host list as units added by hand.
  const bundled = s.earnova_bundle === "1" && hosts("adsterra").includes(UNIT_HOST) && allowedNetworks(s, v).includes("adsterra");
  const slots = bundled ? Math.max(0, Math.min(Math.floor(Number(s.ads_max_page) || 0), s.earnova_extra === "1" ? 3 : 2)) : 0;
  const origin = slots > 0 ? adOrigin() : "";
  const frameOrigin = origin && new URL(origin).host !== (await hostOf()) ? origin : "";
  return { slots, frameOrigin, needed: s.ads_master === "1" && on.length > 0 && !v.gpc && !google, gpc: v.gpc, us: region(v.country) === "us", tag: adsenseTag(s, v) };
}
/** The address the visitor typed. */
export const hostOf = async () => { const h = await headers(); return (h.get("x-forwarded-host") ?? h.get("host") ?? "").toLowerCase(); };
/** Where a unit's frame is served, and whether that is a different address from the page around it. */
export async function frameFor(id: number) {
  const own = adOrigin(), apart = !!own && new URL(own).host !== (await hostOf());
  return { src: `${apart ? own : ""}/frame/${id}`, own: apart };
}
const LAYOUT = ["footer", "newsletter"]; // these two are part of every page, so their space is set aside first

/** Loads everything one page needs to choose its advertisements, once per request. */
const plan = cache(async () => {
  const s = await getSettings(), v = await getVisitor(), nets = allowedNetworks(s, v);
  const slots = (await consentState()).slots;
  if (slots > 0 && nets.includes("adsterra")) nets.splice(nets.indexOf("adsterra"), 1);
  if (!nets.length) return null;
  const [places, ads] = await Promise.all([
    q("select * from ad_placements"),
    q("select * from ads where enabled and network = any($1) and (starts_at is null or starts_at <= current_date) and (ends_at is null or ends_at >= current_date)", [nets]),
  ]);
  if (!ads.length) return null;
  const capped = [...places, ...ads].some((x) => x.daily_cap > 0);
  const seen = capped ? Object.fromEntries((await q("select ref, n from exposures where visitor = $1 and day = current_date", [await visitorId()])).map((r) => [r.ref, r.n])) : {};
  const choose = (key: string) => chooseAd(places.find((p) => p.key === key), ads.filter((a) => a.placement === key), nets, v, seen);
  const max = Math.max(0, Number(s.ads_max_page) || 0), picked = new Map<string, ReturnType<typeof choose>>();
  let left = max - slots;
  for (const k of LAYOUT) { const a = left > 0 ? choose(k) : null; if (a) left--; picked.set(k, a); }
  return { client: s.adsense_client, places, take: (key: string) => { if (picked.has(key)) return picked.get(key)!; const a = left > 0 ? choose(key) : null; if (a) left--; picked.set(key, a); return a; } };
});
export async function adFor(key: string): Promise<{ ad: Row; backup?: Row; client: string; minHeight: number } | null> {
  const p = await plan(), a = p?.take(key);
  return a ? { ...a, client: p!.client, minHeight: p!.places.find((x) => x.key === key)!.min_height } : null;
}
