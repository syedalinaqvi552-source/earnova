import { one } from "@/lib/db";
import { allow, geoCountry, isBot, visitorId } from "@/lib/security";
import { countEvent } from "@/lib/sponsors";
import { deviceOf } from "@/lib/tracking";
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id), ua = req.headers.get("user-agent");
  const a = Number.isInteger(id) && id > 0 && id < 2 ** 31 ? await one<{ target_url: string; placement: string }>("select target_url, placement from ads where id = $1 and enabled and network = 'direct'", [id]) : undefined;
  if (a && !isBot(ua) && (await allow(`ad:${id}:${await visitorId()}`, 1, 600))) { await one("update ads set clicks = clicks + 1 where id = $1", [id]); await countEvent("clicks", "ad", id, a.placement, await geoCountry(), deviceOf(ua)); }
  return new Response(null, { status: 302, headers: { location: a?.target_url || "/", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}
