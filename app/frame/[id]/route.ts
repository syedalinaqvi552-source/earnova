import { headers } from "next/headers";
import { adOrigin, publicUrl } from "@/lib/env";
import { one } from "@/lib/db";
import { hosts, unitHtml, unitProblem } from "@/lib/ads";
import { bundleHtml, UNIT_HOST } from "@/lib/earnova-units";
import { getSettings, type Settings } from "@/lib/settings";
import { hostOf } from "@/lib/ad-plan";

/** A unit added in the admin panel. */
async function added(id: number, s: Settings) {
  const ad = await one("select * from ads where id = $1 and enabled and network in ('adsterra','monetag') and (starts_at is null or starts_at <= current_date) and (ends_at is null or ends_at >= current_date)", [id]);
  return ad && s[`ads_${ad.network}` as "ads_adsterra"] === "1" && !unitProblem(ad) ? unitHtml(ad) : null;
}
/** One of the owner's built-in units, such as /frame/wide. */
const built = (name: string, s: Settings) => s.ads_adsterra === "1" && s.earnova_bundle === "1" && (name !== "extra" || s.earnova_extra === "1") && hosts("adsterra").includes(UNIT_HOST) ? bundleHtml(name) : null;

/** One outside unit as a page of its own. The site shows it in a frame, from a different address, so its scripts cannot reach the site. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, s = await getSettings(), none = new Response(null, { status: 404 });
  if (s.ads_master !== "1" || (await headers()).get("sec-gpc") === "1") return none;
  const html = /^\d{1,9}$/.test(id) ? await added(Number(id), s) : built(id, s);
  if (!html) return none;
  const own = adOrigin(), apart = !!own && (await hostOf()) === new URL(own).host;
  return new Response(html, { headers: {
    "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex",
    // On the site's own address the browser must treat this page as a stranger, even when it is opened directly.
    "content-security-policy": `frame-ancestors 'self' ${publicUrl()}${apart ? "" : "; sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox"}`,
  } });
}
