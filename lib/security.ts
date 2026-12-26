import { createHash, createHmac, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { one, q } from "./db";
import { cached } from "./cache";
import { can, isStaff, type Area, type Role } from "./roles";

const COOKIE = "earnova_session";
const DAYS = 30;
export const newToken = () => randomBytes(32).toString("base64url");
export const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export type User = {
  id: number; email: string; name: string; role: Role; status: string;
  email_verified: boolean; country: string; prefs: Record<string, any>; created_at: Date;
};

export async function startSession(userId: number) {
  const token = newToken();
  await q("insert into sessions (token_hash, user_id, expires_at) values ($1,$2, now() + make_interval(days => $3))", [sha(token), userId, DAYS]);
  await q("update users set last_login_at = now() where id = $1", [userId]);
  await q("delete from sessions where expires_at < now()");
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: DAYS * 86400,
    secure: process.env.NODE_ENV === "production" && !process.env.INSECURE_COOKIES,
  });
}
export async function endSession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await q("delete from sessions where token_hash = $1", [sha(t)]);
  jar.delete(COOKIE);
}
export const getUser = cache(async (): Promise<User | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  return (
    (await one<User>(
      `select u.id, u.email, u.name, u.role, u.status, u.email_verified, u.country, u.prefs, u.created_at
       from sessions s join users u on u.id = s.user_id
       where s.token_hash = $1 and s.expires_at > now() and u.status = 'active'`, [sha(t)])) ?? null
  );
});
export async function requireUser(next = "/dashboard") {
  const u = await getUser();
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`);
  return u;
}
export async function requireAdmin() {
  const u = await getUser();
  if (!u) redirect("/login?next=/admin");
  if (u.role !== "admin") redirect(isStaff(u.role) ? "/admin/money" : "/dashboard");
  return u;
}
/** Staff check for one part of the monetization dashboard. */
export async function requireArea(area: Area) {
  const u = await getUser();
  if (!u) redirect("/login?next=/admin/money");
  if (!can(u.role, area)) redirect(isStaff(u.role) && area !== "overview" ? "/admin/money" : "/dashboard");
  return u;
}
export async function requireStaff() {
  const u = await getUser();
  if (!u) redirect("/login?next=/admin");
  if (!isStaff(u.role)) redirect("/dashboard");
  return u;
}
export const safeNext = (n: unknown, fallback = "/dashboard") =>
  typeof n === "string" && /^\/(?![/\\])/.test(n) ? n : fallback;

// Used for visitor hashing. Generated once and stored when APP_SECRET is not set.
export const appSecret = () =>
  cached("secret", 3600, async () => {
    if (process.env.APP_SECRET) return process.env.APP_SECRET;
    await q("insert into settings (key, value) values ('_secret',$1) on conflict (key) do nothing", [newToken()]);
    return (await one<{ value: string }>("select value from settings where key = '_secret'"))!.value;
  });

export async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}
/** Anonymous visitor id. `daily` rotates each day so page views cannot be linked over time. */
export async function visitorId(daily = true) {
  const h = await headers();
  const day = daily ? new Date().toISOString().slice(0, 10) : "";
  return createHmac("sha256", await appSecret()).update(`${await clientIp()}|${h.get("user-agent") ?? ""}|${day}`).digest("hex").slice(0, 24);
}
export async function geoCountry() {
  const h = await headers();
  const c = (h.get("x-vercel-ip-country") ?? h.get("cf-ipcountry") ?? "").toUpperCase();
  return /^[A-Z]{2}$/.test(c) && c !== "XX" ? c : "";
}
export const isBot = (ua: string | null) => !ua || /bot|crawl|spider|slurp|preview|headlesschrome-lighthouse|curl|wget|python|facebookexternalhit/i.test(ua);

/** Returns false once `max` calls were made with this key inside the window. */
export async function allow(key: string, max: number, seconds: number) {
  const r = await one<{ count: number }>(
    `insert into rate_limits (key, count, resets_at) values ($1, 1, now() + make_interval(secs => $2))
     on conflict (key) do update set
       count = case when rate_limits.resets_at < now() then 1 else rate_limits.count + 1 end,
       resets_at = case when rate_limits.resets_at < now() then excluded.resets_at else rate_limits.resets_at end
     returning count`, [key, seconds]);
  return r!.count <= max;
}
export const audit = (userId: number, action: string, detail = "", before?: unknown, after?: unknown) =>
  q("insert into audit_log (user_id, action, detail, before, after) values ($1,$2,$3,$4,$5)", [userId, action, detail.slice(0, 500), before === undefined ? null : JSON.stringify(before), after === undefined ? null : JSON.stringify(after)]);
