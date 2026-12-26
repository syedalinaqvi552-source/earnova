import { q } from "@/lib/db";
import { allow, geoCountry, visitorId } from "@/lib/security";
import { region } from "@/lib/ads";
const POLICY = "2026-12";
/** Keeps a record of each cookie choice, with an anonymous visitor code instead of an address. */
export async function POST(req: Request) {
  try {
    const { choice } = JSON.parse((await req.text()).slice(0, 200)), v = await visitorId();
    if (["all", "essential"].includes(choice) && (await allow(`consent:${v}`, 10, 3600))) await q("insert into consent_log (visitor, choice, region, gpc, policy) values ($1,$2,$3,$4,$5)", [v, choice, region(await geoCountry()), req.headers.get("sec-gpc") === "1", POLICY]);
  } catch {}
  return new Response(null, { status: 204 });
}
