import { one, q } from "@/lib/db";
import { allow, geoCountry, isBot, visitorId } from "@/lib/security";
import { countEvent } from "@/lib/sponsors";
import { deviceOf } from "@/lib/tracking";
/** Records that an advertisement or sponsored item was really on screen. Views are for reporting only and never pay anyone. */
export async function POST(req: Request) {
  const done = new Response(null, { status: 204 }), ua = req.headers.get("user-agent");
  if (isBot(ua)) return done;
  try {
    const { kind, id, place } = JSON.parse((await req.text()).slice(0, 500));
    if (!["ad", "sponsor"].includes(kind) || !Number.isInteger(id) || id < 1 || id > 2 ** 31 - 1 || typeof place !== "string" || !/^[a-z-]{1,40}$/.test(place)) return done;
    const v = await visitorId();
    if (!(await allow(`seen:${v}`, 400, 3600)) || !(await allow(`seen:${v}:${kind}:${id}:${place}`, 1, 30))) return done;
    if (!(await one(kind === "ad" ? "select 1 from ads where id = $1 and placement = $2 and enabled" : "select 1 from sponsor_campaigns where id = $1 and status = 'active' and $2 in ('home','category','banner')", [id, place]))) return done;
    await countEvent("views", kind, id, place, await geoCountry(), deviceOf(ua));
    if (kind === "ad") {
      await q("update ads set impressions = impressions + 1 where id = $1", [id]);
      await q("insert into exposures (visitor, ref, n) select $1, r, 1 from unnest($2::text[]) r on conflict (visitor, ref, day) do update set n = exposures.n + 1", [v, [`ad:${id}`, `place:${place}`]]);
    }
  } catch {}
  return done;
}
