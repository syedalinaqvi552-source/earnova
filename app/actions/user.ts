"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { one, q, tx } from "@/lib/db";
import { allow, clientIp, getUser, newToken, requireUser } from "@/lib/security";
import { getCountries, getPlatform, type Platform } from "@/lib/platforms";
import { getRecommender, SKILLS, type Answers } from "@/lib/recommend";
import { getSettings, siteUrl } from "@/lib/settings";
import { PAYMENT_METHODS, httpUrl, slugify } from "@/lib/listing";
import { mailEnabled, sendMail } from "@/lib/mail";
import type { FormState } from "./auth";

const text = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(+new Date(s));
const emailOk = (s: string) => z.email().safeParse(s).success && s.length <= 200;

export async function toggleSave(platformId: number, kind: "saved" | "favourite"): Promise<{ on?: boolean; login?: boolean }> {
  const u = await getUser();
  if (!u) return { login: true };
  if (!Number.isInteger(platformId) || !["saved", "favourite"].includes(kind)) return {};
  const gone = await one("delete from saved_platforms where user_id=$1 and platform_id=$2 and kind=$3 returning 1", [u.id, platformId, kind]);
  if (!gone) await q("insert into saved_platforms (user_id, platform_id, kind) select $1, id, $3 from platforms where id = $2 on conflict do nothing", [u.id, platformId, kind]);
  revalidatePath("/dashboard", "layout");
  return { on: !gone };
}

const STATUSES = ["planned", "applied", "assessment", "accepted", "rejected", "paused"];
export async function saveApplication(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const title = text(f, "title", 120), date = text(f, "applied_on", 10), status = text(f, "status");
  if (!title) return { error: "Enter the platform or job name." };
  if (!STATUSES.includes(status)) return { error: "Choose a status." };
  const p = await one<{ id: number }>("select id from platforms where lower(name) = lower($1)", [title]);
  await q("insert into applications (user_id, platform_id, title, status, notes, applied_on) values ($1,$2,$3,$4,$5,$6)", [u.id, p?.id ?? null, title, status, text(f, "notes", 1000), isDate(date) ? date : null]);
  revalidatePath("/dashboard/applications");
  return { ok: "Application added." };
}
export async function updateApplication(f: FormData) {
  const u = await requireUser(), status = text(f, "status");
  if (f.get("remove")) await q("delete from applications where id = $1 and user_id = $2", [Number(f.get("id")), u.id]);
  else if (STATUSES.includes(status)) await q("update applications set status = $3, updated_at = now() where id = $1 and user_id = $2", [Number(f.get("id")), u.id, status]);
  revalidatePath("/dashboard/applications");
}
export async function addEarning(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const source = text(f, "source", 120), amount = Number(f.get("amount")), currency = text(f, "currency", 3).toUpperCase(), date = text(f, "earned_on", 10);
  if (!source) return { error: "Enter where the money came from." };
  if (!(amount > 0 && amount < 1e9)) return { error: "Enter an amount above zero." };
  if (!/^[A-Z]{3}$/.test(currency)) return { error: "Choose a currency." };
  if (!isDate(date)) return { error: "Choose the date you earned it." };
  const p = await one<{ id: number }>("select id from platforms where lower(name) = lower($1)", [source]);
  await q("insert into earnings (user_id, platform_id, source, amount, currency, earned_on, note) values ($1,$2,$3,$4,$5,$6,$7)", [u.id, p?.id ?? null, source, amount, currency, date, text(f, "note", 300)]);
  revalidatePath("/dashboard/earnings");
  return { ok: "Earning recorded." };
}
export async function removeEarning(f: FormData) {
  const u = await requireUser();
  await q("delete from earnings where id = $1 and user_id = $2", [Number(f.get("id")), u.id]);
  revalidatePath("/dashboard/earnings");
}
export async function saveProfile(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser(), name = text(f, "name", 80), country = text(f, "country", 2);
  if (!name) return { error: "Enter your name." };
  if (country && !(await getCountries()).some((c) => c.code === country)) return { error: "Choose a country from the list." };
  const prefs = {
    skills: f.getAll("skills").map(String).filter((s) => s in SKILLS), payments: f.getAll("payments").map(String).filter((m) => PAYMENT_METHODS.includes(m)),
    experience: ["none", "some", "professional"].includes(text(f, "experience")) ? text(f, "experience") : "none",
    hours: Math.min(12, Math.max(1, Number(f.get("hours")) || 2)), goal: Math.min(20000, Math.max(0, Number(f.get("goal")) || 200)),
  };
  await q("update users set name = $2, country = $3, prefs = $4 where id = $1", [u.id, name, country, JSON.stringify(prefs)]);
  revalidatePath("/dashboard", "layout");
  return { ok: "Profile saved. Recommendations now use these answers." };
}
export async function readNotifications() {
  const u = await requireUser();
  await q("update notifications set read_at = now() where user_id = $1 and read_at is null", [u.id]);
  revalidatePath("/dashboard", "layout");
}

const answers = z.object({
  country: z.string().max(2), skills: z.array(z.string()).max(13), experience: z.enum(["none", "some", "professional"]), hours: z.number().min(0.5).max(12), goal: z.number().min(0).max(50000),
  devices: z.array(z.enum(["phone", "computer"])).min(1), payments: z.array(z.string()).max(20), budget: z.number().min(0).max(100000),
});
export type SlimMatch = { slug: string; reasons: string[]; cautions: string[]; platform: Pick<Platform, "id" | "name" | "slug" | "summary" | "pay_text" | "pay_confidence" | "cat_names" | "payment_methods" | "last_verified_at"> };
export async function findMatches(input: Answers): Promise<{ error?: string; matches?: SlimMatch[] }> {
  const r = answers.safeParse(input);
  if (!r.success) return { error: "Answer each question, then try again." };
  if (!(await allow(`finder:${await clientIp()}`, 60, 600))) return { error: "Too many searches. Wait a few minutes." };
  const m = await getRecommender().recommend(r.data);
  return { matches: m.map(({ platform: p, reasons, cautions }) => ({ slug: p.slug, reasons, cautions, platform: { id: p.id, name: p.name, slug: p.slug, summary: p.summary, pay_text: p.pay_text, pay_confidence: p.pay_confidence, cat_names: p.cat_names, payment_methods: p.payment_methods, last_verified_at: p.last_verified_at } })) };
}

export async function subscribe(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { ok: "You are subscribed." };
  const email = text(f, "email", 200).toLowerCase();
  if (!emailOk(email)) return { error: "Enter a valid email address." };
  if (!(await allow(`sub:${await clientIp()}`, 5, 3600))) return { error: "Too many attempts. Try again later." };
  const token = newToken();
  const row = await one<{ token: string }>("insert into subscribers (email, token) values ($1,$2) on conflict (email) do update set status = 'active' returning token", [email, token]);
  if (row!.token === token) await sendMail(email, "You are subscribed", `You will get new listings and guides from us.\n\nUnsubscribe at any time: ${siteUrl()}/unsubscribe?token=${token}`);
  return { ok: "You are subscribed. You can unsubscribe at any time." };
}
export async function contact(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { ok: "Message sent." };
  const name = text(f, "name", 80), email = text(f, "email", 200), body = text(f, "body", 4000), topic = text(f, "topic", 40) || "general";
  if (!name) return { error: "Enter your name." };
  if (!emailOk(email)) return { error: "Enter a valid email address." };
  if (body.length < 10) return { error: "Write a little more so we can help." };
  if (!(await allow(`contact:${await clientIp()}`, 5, 3600))) return { error: "Too many messages. Try again later." };
  await q("insert into messages (name, email, topic, body) values ($1,$2,$3,$4)", [name, email, topic, body]);
  const to = (await getSettings()).contact_email;
  if (to) await sendMail(to, `Website message: ${topic}`, `From ${name} <${email}>\n\n${body}`);
  return { ok: mailEnabled() || to ? "Message sent. We will reply by email." : "Message received. We will reply to your email address." };
}
export async function submitPlatform(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website2")) return { ok: "Submission received." };
  const kind = text(f, "kind", 10), details = text(f, "details", 4000), email = text(f, "email", 200), src = text(f, "source_url", 500);
  if (!["new", "update", "report"].includes(kind)) return { error: "Choose what you are sending." };
  if (email && !emailOk(email)) return { error: "Enter a valid email address or leave it empty." };
  if (src && !httpUrl(src)) return { error: "The source must be a full web address starting with https://" };
  if (details.length < 15) return { error: "Add a few more details so we can check it." };
  if (!(await allow(`submit:${await clientIp()}`, 8, 3600))) return { error: "Too many submissions. Try again later." };
  let name = text(f, "name", 120), url = text(f, "website_url", 500), pid: number | null = null;
  if (kind === "new") {
    const ok = httpUrl(url);
    if (!name || !ok) return { error: "Enter the platform name and its full web address." };
    url = ok;
  } else {
    const p = await getPlatform(text(f, "slug", 90));
    if (!p) return { error: "That listing no longer exists." };
    pid = p.id; name = p.name; url = p.website_url;
  }
  await q("insert into submissions (kind, platform_id, name, website_url, category_slug, details, source_url, submitter_email, is_owner) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)", [kind, pid, name, url, text(f, "category", 80), details, src, email, f.get("is_owner") === "on"]);
  return { ok: "Thank you. An editor will check it before anything changes on the site." };
}

export async function applyInfluencer(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("/dashboard/influencer");
  if ((await getSettings()).referral_open !== "1") return { error: "Applications are closed at the moment." };
  const url = httpUrl(text(f, "channel_url", 300));
  if (!url) return { error: "Enter a full link to your channel or profile." };
  const code = `${slugify(u.name).replace(/-/g, "").slice(0, 12) || "creator"}${newToken().replace(/[^a-z0-9]/gi, "").slice(0, 5).toLowerCase()}`;
  await q("insert into influencers (user_id, code, channel_url, audience_note) values ($1,$2,$3,$4) on conflict (user_id) do nothing", [u.id, code, url, text(f, "audience_note", 1000)]);
  revalidatePath("/dashboard/influencer");
  return { ok: "Application sent." };
}
export async function requestWithdrawal(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("/dashboard/influencer"), s = await getSettings();
  if (s.referral_payouts !== "1") return { error: "Payouts are not open yet." };
  const amount = Math.round(Number(f.get("amount")) * 100) / 100, min = Number(s.referral_min_payout) || 0;
  const method = text(f, "payout_method", 60), details = text(f, "payout_details", 300);
  if (!(amount > 0) || amount < min) return { error: `The minimum withdrawal is $${min}.` };
  if (!method || !details) return { error: "Enter how you want to be paid." };
  const res = await tx(async (tq) => {
    // Locking the influencer row stops two requests spending the same balance.
    const [inf] = await tq<{ id: number }>("select id from influencers where user_id = $1 and status = 'active' for update", [u.id]);
    if (!inf) return "Your influencer account is not active.";
    const [b] = await tq<{ balance: number }>(`select (select coalesce(sum(commission),0) from referral_signups where influencer_id=$1 and status='valid')::float8 - (select coalesce(sum(amount),0) from withdrawals where influencer_id=$1 and status<>'rejected')::float8 as balance`, [inf.id]);
    if (amount > b.balance + 1e-9) return `Your available balance is $${b.balance.toFixed(2)}.`;
    await tq("update influencers set payout_method=$2, payout_details=$3 where id=$1", [inf.id, method, details]);
    await tq("insert into withdrawals (influencer_id, amount) values ($1,$2)", [inf.id, amount]);
    return "";
  });
  if (res) return { error: res };
  revalidatePath("/dashboard/influencer");
  return { ok: "Withdrawal requested. We will notify you when it is processed." };
}
