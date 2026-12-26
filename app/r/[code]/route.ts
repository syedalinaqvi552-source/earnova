import { NextResponse, type NextRequest } from "next/server";
import { one, q } from "@/lib/db";
import { allow, isBot, safeNext, visitorId } from "@/lib/security";
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toLowerCase().slice(0, 60);
  const i = await one<{ id: number }>("select id from influencers where lower(code) = $1 and status = 'active'", [code]);
  // Keeps the page's other parameters, such as a chosen country.
  const rest = new URLSearchParams(req.nextUrl.searchParams), base = safeNext(rest.get("to"), "/"); for (const k of ["to", "ref", "code"]) rest.delete(k);
  const to = rest.size ? `${base}${base.includes("?") ? "&" : "?"}${rest}` : base;
  const res = new NextResponse(null, { status: 302, headers: { location: to, "cache-control": "no-store", "x-robots-tag": "noindex" } });
  if (!i || isBot(req.headers.get("user-agent"))) return res;
  const v = await visitorId();
  if (await allow(`ref:${v}`, 30, 3600)) {
    const dup = await one("select 1 from referral_clicks where influencer_id = $1 and visitor = $2 and created_at > now() - interval '1 day' limit 1", [i.id, v]);
    await q("insert into referral_clicks (influencer_id, visitor, counted) values ($1,$2,$3)", [i.id, v, !dup]);
  }
  // First referrer keeps the credit.
  if (!req.cookies.get("earnova_ref")) res.cookies.set("earnova_ref", `${code}.${Date.now()}`, { httpOnly: true, sameSite: "lax", maxAge: 30 * 86400, path: "/" });
  return res;
}
