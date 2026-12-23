import { q } from "@/lib/db";
import { allow, geoCountry, isBot, visitorId } from "@/lib/security";
export async function POST(req: Request) {
  const done = new Response(null, { status: 204 });
  if (isBot(req.headers.get("user-agent"))) return done;
  try {
    const { path, ref } = JSON.parse((await req.text()).slice(0, 2000));
    if (typeof path !== "string" || !path.startsWith("/")) return done;
    const v = await visitorId();
    if (!(await allow(`view:${v}`, 300, 3600))) return done;
    let host = ""; try { const u = new URL(ref); if (u.host !== req.headers.get("host")) host = u.host.slice(0, 100); } catch {}
    await q("insert into page_views (path, visitor, referrer, country) values ($1,$2,$3,$4)", [path.split("?")[0].slice(0, 200), v, host, await geoCountry()]);
  } catch {}
  return done;
}
