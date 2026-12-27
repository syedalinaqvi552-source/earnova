import type { Row } from "./db";
import type { Settings } from "./settings";
import { isPhone, targeted, type Device } from "./tracking";

export const EUROPE = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH".split(" "));
export const OUTSIDE = ["adsense", "adsterra", "monetag"] as const;
export type Network = "direct" | (typeof OUTSIDE)[number];
/** Visitors whose country is unknown get the strictest rules. */
export const region = (country: string) => (!country || EUROPE.has(country) ? "europe" : country === "US" ? "us" : "other");
export type Visitor = { country: string; device: Device; consent: string; gpc: boolean };

/** Which networks this visitor may see. Outside networks need permission, and by default only one of them is used at a time. */
export function allowedNetworks(s: Settings, v: Visitor): Network[] {
  if (s.ads_master !== "1") return [];
  const order = [...new Set(s.ads_order.toLowerCase().split(/[\s,]+/))].filter((n): n is (typeof OUTSIDE)[number] => (OUTSIDE as readonly string[]).includes(n));
  const agreed = v.consent === "all" && !v.gpc;
  const out = order.filter((n) => {
    if (s[`ads_${n}`] !== "1") return false;
    if (n !== "adsense") return agreed;
    if (!s.adsense_client) return false;
    // In Europe, Google's certified message asks for consent itself, so ours is not enough on its own.
    return region(v.country) === "europe" ? s.cmp === "google" && v.consent !== "essential" && !v.gpc : agreed;
  });
  return [...(s.ads_direct === "1" ? (["direct"] as const) : []), ...(s.ads_mix === "1" ? out : out.slice(0, 1))];
}
/** Whether Google's site code may load. Europe waits for Google's certified message, and a refusal is respected everywhere. */
export const adsenseTag = (s: Settings, v: Visitor) => !!s.adsense_client && v.consent !== "essential" && !v.gpc && (region(v.country) !== "europe" || s.cmp === "google");
export const hosts = (n: "adsterra" | "monetag") => (process.env[`${n.toUpperCase()}_SCRIPT_HOSTS`] ?? (n === "adsterra" ? "www.highperformanceformat.com" : "")).toLowerCase().split(/[\s,]+/).filter((h) => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h));
/** Returns a problem, or "" when the unit can run. */
export function unitProblem(a: Row): string {
  if (a.network === "direct") return a.headline || a.image_url ? "" : "Add a headline or an image.";
  if (a.network === "adsense") return /^\d{6,20}$/.test(a.adsense_slot) ? "" : "Enter the numeric AdSense slot ID.";
  const adsterra = a.network === "adsterra";
  if (adsterra ? !/^[a-f0-9]{32}$/i.test(a.unit_id) : !/^\d{4,12}$/.test(a.unit_id)) return adsterra ? "The Adsterra unit key has 32 letters and digits." : "The Monetag zone ID is a number.";
  if (adsterra ? !["banner", "native"].includes(a.unit_format) : a.unit_format !== "inpage") return adsterra ? "Adsterra units must be a banner or a native unit." : "Monetag units must use the in-page format.";
  if (!hosts(a.network).includes(String(a.script_host).toLowerCase())) return `The script host is not approved. Add it to ${a.network.toUpperCase()}_SCRIPT_HOSTS on the server.`;
  if (!(a.width >= 100 && a.width <= 1200 && a.height >= 50 && a.height <= 1200)) return "Enter a width from 100 to 1200 and a height from 50 to 1200.";
  return "";
}
/** Builds the network's tag from checked values only. Nothing typed into the admin panel is run as code. */
export function unitHtml(a: Row) {
  const src = (p: string) => `https://${String(a.script_host).toLowerCase()}/${p}`, id = String(a.unit_id);
  const body = a.network === "monetag" ? `<script async data-zone="${id}" src="${src("tag.min.js")}"></script>`
    : a.unit_format === "native" ? `<script async data-cfasync="false" src="${src(`${id}/invoke.js`)}"></script><div id="container-${id}"></div>`
        : `<script>atOptions={key:"${id}",format:"iframe",height:${Number(a.height)},width:${Number(a.width)},params:{}}</script><script data-cfasync="false" src="${src(a.script_host === "bauval.org" ? `22/${id}` : `${id}/invoke.js`)}"></script>`;
  // The page is dark and the unit is light. Naming the same scheme on both sides keeps the frame transparent instead of white.
  const report = `(()=>{let n=0;const say=(m)=>parent.postMessage("earnova-ad:"+m,"*"),big=(e)=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1},t=setInterval(()=>{const f=[...document.querySelectorAll("iframe,img,a,ins,video,canvas,object,embed,#container-${id} *")].some(big);if(f)say("filled");else if(++n===${a.network === "monetag" ? 30 : 12})say("empty");else return;clearInterval(t)},500)})()`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="color-scheme" content="light"><title>Advertisement</title><style>html,body{margin:0;background:transparent;overflow:hidden}body{display:grid;place-items:center}</style></head><body><script>${report}</script>${body}</body></html>`;
}
/** Chooses what to show in one position. `seen` holds today's views for this visitor. */
export function chooseAd(place: Row | undefined, ads: Row[], nets: Network[], v: Visitor, seen: Record<string, number>, rand = Math.random): { ad: Row; backup?: Row } | null {
  if (!place?.enabled || (place.device !== "all" && (place.device === "mobile") !== isPhone(v.device)) || !targeted(place, v.country)) return null;
  if (place.daily_cap > 0 && (seen[`place:${place.key}`] ?? 0) >= place.daily_cap) return null;
  const fits = ads.filter((a) => nets.includes(a.network) && !unitProblem(a) && targeted(a, v.country) && (a.device === "all" || (a.device === "mobile") === isPhone(v.device)) && !(a.daily_cap > 0 && (seen[`ad:${a.id}`] ?? 0) >= a.daily_cap)
    && !(isPhone(v.device) && ["adsterra", "monetag"].includes(a.network) && a.width > 336) && !(a.unit_format === "inpage" && nets.includes("adsense")));
  const pick = (n: string) => { const l = fits.filter((a) => a.network === n); return l[Math.floor(rand() * l.length)]; };
  for (const [i, n] of (place.networks as string[]).entries()) {
    const ad = pick(n);
    if (ad) return { ad, backup: n === "adsense" && place.networks.slice(i + 1).includes("direct") ? pick("direct") : undefined };
  }
  return null;
}
