"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { one, q } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import { allow, clientIp, endSession, getUser, newToken, safeNext, sha, startSession, visitorId } from "@/lib/security";
import { sendMail, mailEnabled } from "@/lib/mail";
import { siteUrl } from "@/lib/settings";
import { recordSignup } from "@/lib/referrals";

export type FormState = { error?: string; ok?: string } | null;
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")).pipe(z.string().max(200));
const password = z.string().min(10, "Use at least 10 characters for the password.").max(200);
const first = (e: z.ZodError) => e.issues[0].message;
const BUSY = { error: "Too many attempts. Wait 15 minutes and try again." };
// A real-looking hash keeps the response time the same when the email is unknown.
const dummy = hashPassword("not-a-real-password");

async function issue(userId: number, kind: "reset" | "verify", hours: number) {
  const t = newToken();
  await q("delete from tokens where user_id = $1 and kind = $2", [userId, kind]);
  await q("insert into tokens (token_hash, user_id, kind, expires_at) values ($1,$2,$3, now() + make_interval(hours => $4))", [sha(t), userId, kind, hours]);
  return t;
}
async function sendVerify(id: number, to: string) {
  if (!mailEnabled()) return false;
  const t = await issue(id, "verify", 72);
  return sendMail(to, "Confirm your email address", `Open this link to confirm your email address:\n${siteUrl()}/verify?token=${t}\n\nThe link works for 3 days.`);
}

export async function register(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { error: "The form could not be sent." };
  const r = z.object({ name: z.string().trim().min(1, "Enter your name.").max(80), email, password, country: z.string().max(2) }).safeParse(Object.fromEntries(f));
  if (!r.success) return { error: first(r.error) };
  if (f.get("terms") !== "on") return { error: "Accept the terms to create an account." };
  if (!(await allow(`reg:${await clientIp()}`, 6, 3600))) return BUSY;
  const d = r.data;
  const u = await one<{ id: number }>("insert into users (email, name, password_hash, country) values ($1,$2,$3,$4) on conflict (email) do nothing returning id", [d.email, d.name, await hashPassword(d.password), d.country]);
  if (!u) return { error: "An account with this email already exists. Sign in or reset the password." };
  const jar = await cookies(), ref = jar.get("earnova_ref")?.value.split(".");
  if (ref?.[0]) { await recordSignup(ref[0], Number(ref[1]) || Date.now(), u.id, d.email, await visitorId(false)); jar.delete("earnova_ref"); }
  await q("insert into notifications (user_id, title, body, href) values ($1,'Welcome to Earnova','Add your country and payout methods so recommendations fit you.','/dashboard/profile')", [u.id]);
  await sendVerify(u.id, d.email);
  await startSession(u.id);
  redirect(safeNext(f.get("next")));
}
export async function login(_: FormState, f: FormData): Promise<FormState> {
  const r = z.object({ email, password: z.string().min(1, "Enter your password.").max(200) }).safeParse(Object.fromEntries(f));
  if (!r.success) return { error: first(r.error) };
  if (!(await allow(`login:${await clientIp()}`, 20, 900)) || !(await allow(`login:${r.data.email}`, 8, 900))) return BUSY;
  const u = await one<{ id: number; password_hash: string; status: string; role: string }>("select id, password_hash, status, role from users where email = $1", [r.data.email]);
  const good = await verifyPassword(r.data.password, u?.password_hash ?? (await dummy));
  if (!u || !good) return { error: "The email or password is not correct." };
  if (u.status !== "active") return { error: "This account is suspended. Contact us if you think this is a mistake." };
  await startSession(u.id);
  redirect(safeNext(f.get("next"), u.role === "admin" ? "/admin" : "/dashboard"));
}
export async function logout() { await endSession(); redirect("/"); }

export async function forgot(_: FormState, f: FormData): Promise<FormState> {
  const r = email.safeParse(f.get("email"));
  if (!r.success) return { error: first(r.error) };
  if (!(await allow(`forgot:${await clientIp()}`, 5, 3600))) return BUSY;
  if (!mailEnabled()) return { error: "Email is not set up on this site yet. Use the contact page and the site owner can send you a reset link." };
  const u = await one<{ id: number }>("select id from users where email = $1 and status = 'active'", [r.data]);
  if (u) await sendMail(r.data, "Reset your password", `Open this link to choose a new password:\n${siteUrl()}/reset?token=${await issue(u.id, "reset", 1)}\n\nThe link works for 1 hour. If you did not ask for it, ignore this email.`);
  return { ok: "If an account uses that address, a reset link is on its way." };
}
export async function reset(_: FormState, f: FormData): Promise<FormState> {
  const r = password.safeParse(f.get("password"));
  if (!r.success) return { error: first(r.error) };
  const t = await one<{ user_id: number }>("delete from tokens where token_hash = $1 and kind = 'reset' and expires_at > now() returning user_id", [sha(String(f.get("token")))]);
  if (!t) return { error: "This link has expired or was already used. Request a new one." };
  await q("update users set password_hash = $2 where id = $1", [t.user_id, await hashPassword(r.data)]);
  await q("delete from sessions where user_id = $1", [t.user_id]);
  redirect("/login?reset=1");
}
export async function resendVerify(): Promise<FormState> {
  const u = await getUser();
  if (!u) return { error: "Sign in first." };
  if (!(await allow(`verify:${u.id}`, 3, 3600))) return BUSY;
  return (await sendVerify(u.id, u.email)) ? { ok: "Confirmation email sent." } : { error: "The email could not be sent." };
}
export async function changePassword(_: FormState, f: FormData): Promise<FormState> {
  const u = await getUser();
  if (!u) return { error: "Sign in first." };
  const r = password.safeParse(f.get("password"));
  if (!r.success) return { error: first(r.error) };
  if (!(await allow(`pw:${u.id}`, 6, 900))) return BUSY;
  const row = await one<{ password_hash: string }>("select password_hash from users where id = $1", [u.id]);
  if (!(await verifyPassword(String(f.get("current") ?? ""), row!.password_hash))) return { error: "The current password is not correct." };
  await q("update users set password_hash = $2 where id = $1", [u.id, await hashPassword(r.data)]);
  await q("delete from sessions where user_id = $1", [u.id]);
  await startSession(u.id);
  return { ok: "Password changed. Other devices were signed out." };
}
export async function deleteAccount(_: FormState, f: FormData): Promise<FormState> {
  const u = await getUser();
  if (!u) return { error: "Sign in first." };
  if (u.role === "admin") return { error: "An admin account cannot be deleted here. Change its role first." };
  const row = await one<{ password_hash: string }>("select password_hash from users where id = $1", [u.id]);
  if (!(await verifyPassword(String(f.get("current") ?? ""), row!.password_hash))) return { error: "The password is not correct." };
  await endSession();
  await q("delete from users where id = $1", [u.id]);
  redirect("/?deleted=1");
}
