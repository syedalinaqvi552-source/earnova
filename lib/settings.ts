import { publicUrl } from "./env";
import { q } from "./db";
import { cached, bust } from "./cache";

// Every owner-editable setting, with the default used until the admin changes it.
export const SETTINGS = {
  site_name: { d: "Earnova.ai", label: "Site name", group: "General" },
  tagline: { d: "Discover Opportunities. Unlock Your Income.", label: "Tagline", group: "General" },
  contact_email: { d: "", label: "Public contact email", group: "General", help: "Shown on the contact and legal pages." },
  legal_entity: { d: "", label: "Legal owner or company name", group: "General", help: "Shown in the terms and privacy policy." },
  legal_country: { d: "", label: "Governing law (country or state)", group: "General" },
  announcement: { d: "", label: "Announcement bar", group: "General", help: "Leave empty to hide." },
  social_x: { d: "", label: "X profile URL", group: "General" },
  social_instagram: { d: "", label: "Instagram URL", group: "General" },
  social_youtube: { d: "", label: "YouTube URL", group: "General" },
  social_linkedin: { d: "", label: "LinkedIn URL", group: "General" },
  google_verification: { d: "", label: "Google Search Console verification code", group: "SEO" },
  bing_verification: { d: "", label: "Bing verification code", group: "SEO" },
  ads_master: { d: "1", bool: true, label: "Advertising master switch", group: "Ad rules", help: "Turn this off to hide every advertisement at once. Sponsored listings are controlled on their own page." },
  ads_direct: { d: "0", bool: true, label: "Enable direct advertisements", group: "Ad rules", help: "Your own labelled banners. They set no cookies." },
  ads_max_page: { d: "3", num: true, label: "Most advertisements on one page", group: "Ad rules", help: "Google does not allow more advertising than content." },
  ads_mix: { d: "0", bool: true, label: "Allow more than one outside network on a page", group: "Ad rules", help: "Turn on only after each network confirms it in writing. While this is off, only the first enabled network in the order below is used." },
  ads_order: { d: "adsense, adsterra, monetag", label: "Network order", group: "Ad rules" },
  ads_adsense: { d: "0", bool: true, label: "Enable Google AdSense", group: "Google AdSense", help: "Turn on only after Google approves the site." },
  adsense_client: { d: "", label: "Publisher ID (ca-pub-…)", group: "Google AdSense" },
  cmp: { d: "builtin", opts: ["builtin", "google"], label: "Consent platform for Europe", group: "Google AdSense", help: "Google needs a certified platform for visitors in the EEA, the UK and Switzerland. Choose “google” after you publish a European message in AdSense under Privacy and messaging. Until then, AdSense stays hidden for those visitors." },
  ads_txt: { d: "", label: "ads.txt contents", group: "Google AdSense", area: true, help: "Paste the lines each network gives you. They appear at /ads.txt." },
  ads_adsterra: { d: "0", bool: true, label: "Enable Adsterra", group: "Adsterra", help: "Requires advertising consent. The master switch and network order still apply." },
  earnova_bundle: { d: "1", bool: true, label: "Use Earnova responsive banners and native ads", group: "Adsterra", help: "Replaces manual Adsterra units on public pages. Keep this off to use manual placements instead." },
  earnova_extra: { d: "0", bool: true, label: "Optional /14 unit (confirm Social Bar first)", group: "Adsterra", help: "Requires the bundle and a page limit of at least 3. Isolated below content, once per tab session." },
  ads_monetag: { d: "0", bool: true, label: "Enable Monetag", group: "Monetag", help: "In-page units only, kept inside their own frame. OnClick, push and interstitial formats cannot be added." },
  referral_open: { d: "1", bool: true, label: "Accept influencer applications", group: "Influencer program" },
  referral_percent: { d: "0", num: true, label: "Default commission (% of confirmed partner revenue)", group: "Influencer program", help: "Applies to confirmed affiliate, referral and CPA revenue where the partner allows it. Advertising revenue is never shared." },
  referral_hold_days: { d: "30", num: true, label: "Days to hold a commission before approval", group: "Influencer program" },
  referral_auto: { d: "0", bool: true, label: "Approve commissions automatically after the hold", group: "Influencer program", help: "Only commissions without a fraud flag are approved. While this is off, you approve each one." },
  referral_min_payout: { d: "50", num: true, label: "Minimum withdrawal (USD)", group: "Influencer program" },
  referral_payouts: { d: "0", bool: true, label: "Enable payouts", group: "Influencer program", help: "Keep off until the program is funded. Withdrawal requests are refused while off." },
  sponsor_open: { d: "1", bool: true, label: "Accept new sponsored campaigns", group: "Sponsorship and payments" },
  pay_gateway: { d: "off", opts: ["off", "stripe"], label: "Online payments", group: "Sponsorship and payments", help: "Stripe also needs its two secret keys in the environment variables." },
  pay_manual: { d: "", label: "Manual payment instructions", group: "Sponsorship and payments", area: true, help: "Shown on unpaid invoices, for example bank or Payoneer details. Leave empty to hide manual payment." },
  invoice_from: { d: "", label: "Your name and address on invoices", group: "Sponsorship and payments", area: true },
  invoice_due_days: { d: "7", num: true, label: "Days to pay an invoice", group: "Sponsorship and payments" },
  fx_rates: { d: "", label: "Exchange rates", group: "Exchange rates", area: true, help: "One per line, as the value of one unit in US dollars. Example: EUR=1.08" },
  link_fail_limit: { d: "3", label: "Failed link checks before a listing is flagged", group: "Maintenance" },
  link_auto_inactive: { d: "0", bool: true, label: "Mark flagged listings inactive automatically", group: "Maintenance" },
  stale_days: { d: "120", label: "Days until a listing needs re-verification", group: "Maintenance" },
} satisfies Record<string, { d: string; label: string; group: string; help?: string; bool?: boolean; area?: boolean; num?: boolean; opts?: string[] }>;

/** Groups that live in the monetization dashboard instead of the general settings page. */
export const MONEY_GROUPS = ["Ad rules", "Google AdSense", "Adsterra", "Monetag", "Influencer program", "Sponsorship and payments", "Exchange rates"];
export type SettingKey = keyof typeof SETTINGS;
export type Settings = Record<SettingKey, string>;

export const getSettings = () =>
  cached("settings", 30, async () => {
    const rows = await q<{ key: string; value: string }>("select key, value from settings");
    const saved = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    return Object.fromEntries(Object.entries(SETTINGS).map(([k, s]) => [k, saved[k] ?? s.d])) as Settings;
  });
export async function setSetting(key: string, value: string) {
  await q("insert into settings (key, value) values ($1,$2) on conflict (key) do update set value = excluded.value", [key, value]);
  bust();
}
export const siteUrl = () =>
  publicUrl() || "http://localhost:3000";
