"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { one, q, type Row } from "@/lib/db";
import { allow, clientIp, requireUser } from "@/lib/security";
import { getSettings, siteUrl } from "@/lib/settings";
import { getCountries } from "@/lib/platforms";
import { httpUrl } from "@/lib/listing";
import { saveUpload } from "@/lib/uploads";
import { checkDestination, ownDomain } from "@/lib/tracking";
import { onlinePayments, stripeCheckout } from "@/lib/payments";
import { isDay } from "@/lib/ledger";
import { sendMail } from "@/lib/mail";
import type { FormState } from "./auth";

const text = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);
const tellOwner = async (subject: string, body: string) => { const to = (await getSettings()).contact_email; if (to) await sendMail(to, subject, body); };

export async function registerCompany(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("/dashboard/advertiser");
  if ((await getSettings()).sponsor_open !== "1") return { error: "We are not accepting new sponsors at the moment." };
  const d = { company: text(f, "company", 120), website: httpUrl(text(f, "website", 300)), contact_name: text(f, "contact_name", 80), email: text(f, "email", 200).toLowerCase(), country: text(f, "country", 2), address: text(f, "address", 400), tax_id: text(f, "tax_id", 60) };
  if (!d.company || !d.contact_name) return { error: "Enter the company and contact name." };
  if (!d.website) return { error: "Enter the company website as a full address, starting with https://" };
  if (!z.email().safeParse(d.email).success) return { error: "Enter a valid billing email address." };
  if (!(await getCountries()).some((c) => c.code === d.country)) return { error: "Choose a country." };
  if (!d.address) return { error: "Enter the billing address. It appears on your invoices." };
  // Editing company details sends the account back for review, so approval always covers what is on file.
  await q(`insert into advertisers (user_id, company, website, contact_name, email, country, address, tax_id) values ($1,$2,$3,$4,$5,$6,$7,$8)
    on conflict (user_id) do update set company=$2, website=$3, contact_name=$4, email=$5, country=$6, address=$7, tax_id=$8, status = case when advertisers.status in ('suspended','rejected') then advertisers.status when advertisers.company <> $2 or advertisers.website <> $3 then 'pending' else advertisers.status end`, [u.id, ...Object.values(d)]);
  await tellOwner("New advertiser to review", `${d.company} (${d.website})\n\n${siteUrl()}/admin/money/advertisers`);
  revalidatePath("/dashboard/advertiser");
  return { ok: "Company details saved." };
}
export async function submitCampaign(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser("/dashboard/advertiser"), a = await one<Row>("select * from advertisers where user_id = $1", [u.id]);
  if ((await getSettings()).sponsor_open !== "1") return { error: "We are not accepting new campaigns at the moment." };
  if (!a || ["suspended", "rejected"].includes(a.status)) return { error: "Your company account cannot send campaigns. Contact us for help." };
  const p = await one<Row>("select * from ad_packages where id = $1 and active", [Number(f.get("package")) || 0]), name = text(f, "name", 80), tagline = text(f, "tagline", 180), url = text(f, "target_url", 500), start = text(f, "starts_on", 10), cat = Number(f.get("category")) || null;
  if (!p) return { error: "Choose a package." };
  if (!name || !tagline) return { error: "Enter a title and a short text." };
  const bad = checkDestination(url, [], ownDomain());
  if (bad) return { error: bad.replace("Tracking links", "The destination") };
  if (!isDay(start) || start < new Date().toISOString().slice(0, 10) || +new Date(start) > Date.now() + 180 * 86400e3) return { error: "Choose a start date from today to 180 days ahead." };
  if (p.category_slot && !(cat && (await one("select 1 from categories where id = $1 and active", [cat])))) return { error: "Choose the category page for your placement." };
  if (f.get("agree") !== "on") return { error: "Accept the advertising policy and refund policy to continue." };
  if (!(await allow(`camp:${u.id}`, 10, 86400))) return { error: "You can send ten campaigns a day. Try again tomorrow." };
  const logo = await saveUpload(f.get("logo"), u.id, "The logo"); if (logo.error) return { error: logo.error };
  if (!logo.id) return { error: "Add your logo as a PNG, JPEG or WebP image." };
  const banner = p.banner_slot ? await saveUpload(f.get("banner"), u.id, "The banner") : {}; if (banner.error) return { error: banner.error };
  if (p.banner_slot && !banner.id) return { error: "This package includes a banner. Add an image, ideally 1200 by 300 pixels." };
  await q(`insert into sponsor_campaigns (advertiser_id, package_id, package_name, price, days, category_slot, home_slot, banner_slot, report, priority, name, tagline, target_url, category_id, logo_id, banner_id, starts_on, ends_on)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17::date,$17::date + $5::int - 1)`, [a.id, p.id, p.name, p.price, p.days, p.category_slot, p.home_slot, p.banner_slot, p.report, p.priority, name, tagline, url, cat, logo.id, banner.id ?? null, start]);
  await tellOwner("New sponsored campaign to review", `${a.company}: ${name}\n\n${siteUrl()}/admin/money/sponsored`);
  revalidatePath("/dashboard/advertiser");
  return { ok: "Campaign sent for review. We will notify you here." };
}
export async function payInvoice(_: FormState, f: FormData): Promise<FormState> {
  const v = await one<Row>("select * from invoices where token = $1", [text(f, "token", 60)]);
  if (!v || v.status !== "unpaid") return { error: "This invoice cannot be paid." };
  if (!(await onlinePayments())) return { error: "Online payment is not available." };
  if (!(await allow(`pay:${v.id}:${await clientIp()}`, 10, 3600))) return { error: "Too many attempts. Try again later." };
  const url = await stripeCheckout(v);
  if (!url) return { error: "The payment page could not be opened. Try again in a few minutes." };
  redirect(url);
}
export async function reportPayment(_: FormState, f: FormData): Promise<FormState> {
  const v = await one<Row>("select * from invoices where token = $1", [text(f, "token", 60)]), ref = text(f, "reference", 120);
  if (!v || v.status !== "unpaid" || !(await getSettings()).pay_manual) return { error: "This invoice cannot be paid." };
  if (ref.length < 4) return { error: "Enter the reference from your bank or payment service." };
  if (!(await allow(`pay:${v.id}:${await clientIp()}`, 10, 3600))) return { error: "Too many attempts. Try again later." };
  const r = await one("insert into payments (invoice_id, provider, provider_ref, amount, currency, note) values ($1,'manual',$2,$3,$4,$5) on conflict (provider, provider_ref) do nothing returning id", [v.id, ref, v.amount, v.currency, text(f, "note", 300)]);
  if (!r) return { error: "That reference was already sent." };
  await tellOwner("Payment to verify", `${v.number}: reference ${ref}\n\n${siteUrl()}/admin/money/transactions`);
  revalidatePath(`/invoice/${v.token}`);
  return { ok: "Thank you. We check the payment by hand before the campaign starts." };
}
