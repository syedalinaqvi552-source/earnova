import { allow, geoCountry, isBot, visitorId } from "@/lib/security";
import { countEvent, liveSponsor } from "@/lib/sponsors";
import { deviceOf } from "@/lib/tracking";
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id), ua = req.headers.get("user-agent"), c = Number.isInteger(id) && id > 0 && id < 2 ** 31 ? await liveSponsor(id) : undefined;
  // One counted click for each visitor every ten minutes.
  if (c && !isBot(ua) && (await allow(`s:${id}:${await visitorId()}`, 1, 600))) await countEvent("clicks", "sponsor", id, new URL(req.url).searchParams.get("p") === "home" ? "home" : new URL(req.url).searchParams.get("p") === "banner" ? "banner" : "category", await geoCountry(), deviceOf(ua));
  return new Response(null, { status: 302, headers: { location: c?.target_url || "/", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } });
}
